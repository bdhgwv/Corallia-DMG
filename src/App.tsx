import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Presentation,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CgCard } from './components/CgCard';
import { PowerIcon } from './components/PowerIcon';
import { ReefBackdrop } from './components/ReefBackdrop';
import { SettingsPanel } from './components/SettingsPanel';
import { playChime, unlockAudio } from './lib/audio';
import {
  ADMIN_EMAIL,
  DEFAULT_DURATIONS,
  HOUSE_KEYS,
  isPowerUpActive,
  LOCAL_PREFS_KEY,
  POWERS,
  ROUNDS,
  SLIDE_COUNT,
  type LocalPrefs,
  type PowerUpDefinition,
  type PowerUpId,
  type PowerUpUse,
} from './lib/constants';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isPermissionDeniedError,
  isQuotaError,
  OperationType,
  testConnection,
} from './lib/firebase';

type SyncStatus = 'connecting' | 'synced' | 'offline' | 'error';

interface BannerState {
  title: string;
  subtitle?: string;
  gradient?: string;
  glow?: string;
  powerId?: PowerUpId;
  variant: 'stage' | 'ended' | 'toast';
}

function loadPrefs(): LocalPrefs {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalPrefs>;
      return {
        round:
          typeof parsed.round === 'number' && parsed.round >= 0 && parsed.round < SLIDE_COUNT
            ? parsed.round
            : 0,
        mute: Boolean(parsed.mute),
      };
    }
  } catch {
    // Ignore storage read errors.
  }
  return { round: 0, mute: false };
}

function savePrefs(prefs: LocalPrefs): void {
  try {
    localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage write errors.
  }
}

function logStructuredError(error: unknown, op: OperationType, path: string): void {
  try {
    handleFirestoreError(error, op, path);
  } catch {
    // Structured error already logged by handleFirestoreError.
  }
}

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [round, setRound] = useState<number>(initialPrefs.round);
  const [mute, setMute] = useState<boolean>(initialPrefs.mute);
  const [awarding, setAwarding] = useState(false);
  const [projectorMode, setProjectorMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [usesLoaded, setUsesLoaded] = useState(false);
  const [uses, setUses] = useState<Record<string, PowerUpUse>>({});
  const [durations, setDurations] = useState<Record<PowerUpId, number>>({ ...DEFAULT_DURATIONS });
  const [allowAllVerified, setAllowAllVerified] = useState(true);
  const [settingsExists, setSettingsExists] = useState(false);

  const [now, setNow] = useState<number>(() => Date.now());
  const [armedKey, setArmedKey] = useState<string | null>(null);
  const [resetArmed, setResetArmed] = useState(false);
  const [banner, setBanner] = useState<BannerState | null>(null);

  const armTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const liveKeysRef = useRef<Set<string>>(new Set());
  const seededRef = useRef(false);
  const muteRef = useRef(mute);

  useEffect(() => {
    muteRef.current = mute;
  }, [mute]);

  const showBanner = useCallback((next: BannerState, ms = 2100) => {
    setBanner(next);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBanner(null), ms);
  }, []);

  const showToast = useCallback(
    (title: string) => showBanner({ title, variant: 'toast' }, 1900),
    [showBanner],
  );

  const toggleProjectorMode = useCallback(() => {
    setProjectorMode((prev) => {
      const next = !prev;
      if (next) {
        setAwarding(false);
        setSettingsOpen(false);
      }
      return next;
    });
  }, []);

  const isAdmin = Boolean(user && user.emailVerified && user.email === ADMIN_EMAIL);
  const canControl = Boolean(user && user.emailVerified && (isAdmin || allowAllVerified));

  // Save local display preferences (slide index & mute toggle)
  useEffect(() => {
    savePrefs({ round, mute });
  }, [round, mute]);

  // Unlock Web Audio on first user interaction
  useEffect(() => {
    const onPointerDown = () => unlockAudio();
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // Track fullscreen changes
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // Cleanup transient timers
  useEffect(() => {
    return () => {
      if (armTimerRef.current) window.clearTimeout(armTimerRef.current);
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  // Startup connection check & Auth subscription
  useEffect(() => {
    let active = true;
    void testConnection().then((ok) => {
      if (active && !ok) setSyncStatus('offline');
    });
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Live Firestore listeners (cleanly unsubscribed on unmount)
  useEffect(() => {
    const slowTimer = window.setTimeout(() => {
      setSyncStatus((prev) => (prev === 'connecting' ? 'offline' : prev));
    }, 10000);

    const usesQuery = query(
      collection(db, 'uses'),
      where('earned', '==', true),
      limit(100),
    );
    const unsubUses = onSnapshot(
      usesQuery,
      (snap) => {
        const nextUses: Record<string, PowerUpUse> = {};
        snap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.earned === true) {
            nextUses[docSnap.id] = {
              round: Number(data.round),
              cg: String(data.cg),
              powerId: data.powerId as PowerUpId,
              earned: true,
              ...(typeof data.start === 'number' ? { start: data.start } : {}),
              ...(typeof data.end === 'number' ? { end: data.end } : {}),
              ...(typeof data.stopped === 'boolean' ? { stopped: data.stopped } : {}),
            };
          }
        });
        setUses(nextUses);
        if (!snap.metadata.fromCache) {
          window.clearTimeout(slowTimer);
          setUsesLoaded(true);
          setSyncStatus('synced');
        }
      },
      (error) => {
        window.clearTimeout(slowTimer);
        setSyncStatus('error');
        logStructuredError(error, OperationType.LIST, 'uses');
      },
    );

    const unsubSettings = onSnapshot(
      doc(db, 'config', 'settings'),
      (snap) => {
        if (!snap.exists()) {
          setSettingsExists(false);
          setAllowAllVerified(true);
          return;
        }
        setSettingsExists(true);
        const data = snap.data();
        if (data?.dur && typeof data.dur === 'object') {
          setDurations({
            immunity: Number(data.dur.immunity) || DEFAULT_DURATIONS.immunity,
            any: Number(data.dur.any) || DEFAULT_DURATIONS.any,
            shield: Number(data.dur.shield) || DEFAULT_DURATIONS.shield,
            move: Number(data.dur.move) || DEFAULT_DURATIONS.move,
            twin: Number(data.dur.twin) || DEFAULT_DURATIONS.twin,
          });
        }
        if (typeof data?.allowAllVerified === 'boolean') {
          setAllowAllVerified(data.allowAllVerified);
        }
      },
      (error) => {
        logStructuredError(error, OperationType.GET, 'config/settings');
      },
    );

    return () => {
      window.clearTimeout(slowTimer);
      unsubUses();
      unsubSettings();
    };
  }, []);

  // Local 200ms countdown tick (strictly UI state, zero Firestore writes)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, []);

  // Detect activation & natural expiration transitions for full-width stage takeover banner + chimes
  useEffect(() => {
    const nextLive = new Set<string>();
    const powerById = new Map(POWERS.map((p) => [p.id, p]));

    for (const [key, u] of Object.entries(uses)) {
      const power = powerById.get(u.powerId);
      if (!power) continue;

      if (isPowerUpActive(u, now)) {
        nextLive.add(key);
        if (seededRef.current && !liveKeysRef.current.has(key)) {
          showBanner(
            {
              title: `${u.cg} activated ${power.name}!`,
              subtitle: `${power.desc} · Round ${u.round + 1}`,
              gradient: power.gradient,
              glow: power.glow,
              powerId: power.id,
              variant: 'stage',
            },
            2200,
          );
          playChime(880, 2, muteRef.current);
        }
      } else if (liveKeysRef.current.has(key) && !u.stopped) {
        showBanner(
          {
            title: `${u.cg}: ${power.name} ended`,
            subtitle: `Round ${u.round + 1}`,
            powerId: power.id,
            variant: 'ended',
          },
          2100,
        );
        playChime(330, 3, muteRef.current);
      }
    }

    liveKeysRef.current = nextLive;
    if (usesLoaded) {
      seededRef.current = true;
    }
  }, [uses, now, usesLoaded, showBanner]);

  // Keyboard shortcuts (1-3, arrow keys, P for projector mode)
  const changeSlide = useCallback((index: number) => {
    setRound((index + SLIDE_COUNT) % SLIDE_COUNT);
    setResetArmed(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') changeSlide(round + 1);
      else if (e.key === 'ArrowLeft') changeSlide(round - 1);
      else if (e.key === '1' || e.key === '2' || e.key === '3') {
        changeSlide(Number(e.key) - 1);
      } else if (e.key === 'p' || e.key === 'P') {
        toggleProjectorMode();
      } else if (e.key === 'Escape') {
        if (settingsOpen) setSettingsOpen(false);
        else if (projectorMode) setProjectorMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [round, changeSlide, settingsOpen, projectorMode, toggleProjectorMode]);

  const handleWriteError = useCallback(
    (error: unknown, op: OperationType, path: string) => {
      logStructuredError(error, op, path);
      if (isQuotaError(error)) {
        showToast('Daily sync limit reached. Try again after midnight PT');
      } else if (isPermissionDeniedError(error)) {
        showToast('This account can only watch, not control');
      } else {
        showToast('Couldn’t sync. Check the internet and try again');
      }
    },
    [showToast],
  );

  const requireControl = useCallback((): boolean => {
    if (!usesLoaded && syncStatus === 'connecting') {
      showToast('Still connecting, one moment');
      return false;
    }
    if (!user) {
      showToast('Sign in with Google to control the board');
      return false;
    }
    if (!user.emailVerified) {
      showToast('Verify your Google email to control');
      return false;
    }
    if (!canControl) {
      showToast('This account can only watch, not control');
      return false;
    }
    return true;
  }, [usesLoaded, syncStatus, user, canControl, showToast]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in');
    } catch {
      showToast('Sign-in was cancelled');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setAwarding(false);
      showToast('Signed out · Watch mode');
    } catch {
      showToast('Could not sign out');
    }
  };

  const handlePressPower = async (
    power: PowerUpDefinition,
    key: string,
    roundIdx: number,
    cg: string,
  ) => {
    const u = uses[key];
    const currentNow = Date.now();
    const active = isPowerUpActive(u, currentNow);

    if (active && u && typeof u.start === 'number') {
      if (!requireControl() || !user) return;
      if (armedKey !== key) {
        setArmedKey(key);
        if (armTimerRef.current) window.clearTimeout(armTimerRef.current);
        armTimerRef.current = window.setTimeout(() => setArmedKey(null), 2500);
        return;
      }
      if (armTimerRef.current) window.clearTimeout(armTimerRef.current);
      setArmedKey(null);

      try {
        const withinUndoWindow = currentNow - u.start < 5000;
        if (withinUndoWindow) {
          await updateDoc(doc(db, 'uses', key), {
            start: deleteField(),
            end: deleteField(),
            stopped: deleteField(),
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
          showToast(`${cg}: ${power.name} restored`);
        } else {
          await updateDoc(doc(db, 'uses', key), {
            stopped: true,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        }
      } catch (error) {
        handleWriteError(error, OperationType.UPDATE, `uses/${key}`);
      }
      return;
    }

    if (awarding) {
      if (!requireControl() || !user) return;
      try {
        if (!u) {
          await setDoc(doc(db, 'uses', key), {
            round: roundIdx,
            cg,
            powerId: power.id,
            earned: true,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        } else if (!u.start) {
          await deleteDoc(doc(db, 'uses', key));
        }
      } catch (error) {
        handleWriteError(error, !u ? OperationType.CREATE : OperationType.DELETE, `uses/${key}`);
      }
      return;
    }

    if (!u) {
      showToast('Not earned yet. Turn on Award mode to give it');
      return;
    }

    if (!u.start) {
      if (!requireControl() || !user) return;
      const startMs = Date.now();
      const endMs = startMs + durations[power.id] * 1000;
      try {
        await updateDoc(doc(db, 'uses', key), {
          start: startMs,
          end: endMs,
          stopped: false,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
      } catch (error) {
        handleWriteError(error, OperationType.UPDATE, `uses/${key}`);
      }
    }
  };

  const handleResetRound = async () => {
    if (!resetArmed) {
      setResetArmed(true);
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(() => setResetArmed(false), 2500);
      return;
    }
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    setResetArmed(false);
    if (!requireControl()) return;

    const prefix = `r${round}-`;
    const keys = Object.keys(uses).filter((k) => k.startsWith(prefix));
    if (keys.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const key of keys) {
        batch.delete(doc(db, 'uses', key));
      }
      await batch.commit();
      showToast(`Round ${round + 1} reset`);
    } catch (error) {
      handleWriteError(error, OperationType.DELETE, 'uses');
    }
  };

  const handleSaveDuration = async (powerId: PowerUpId, secs: number) => {
    if (!requireControl() || !user) return;
    const nextDur = { ...durations, [powerId]: secs };
    try {
      if (settingsExists) {
        await updateDoc(doc(db, 'config', 'settings'), {
          dur: nextDur,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
      } else {
        await setDoc(doc(db, 'config', 'settings'), {
          dur: nextDur,
          allowAllVerified,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
      }
    } catch (error) {
      handleWriteError(error, OperationType.WRITE, 'config/settings');
    }
  };

  const handleToggleAllowAll = async (nextAllow: boolean) => {
    if (!user || !isAdmin) return;
    try {
      if (settingsExists) {
        await updateDoc(doc(db, 'config', 'settings'), {
          allowAllVerified: nextAllow,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
      } else {
        await setDoc(doc(db, 'config', 'settings'), {
          dur: durations,
          allowAllVerified: nextAllow,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
      }
    } catch (error) {
      handleWriteError(error, OperationType.WRITE, 'config/settings');
    }
  };

  const handleToggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      showToast('Full screen isn’t available here');
    }
  };

  // Count active power-ups per round for tab counters
  const activeCounts = [0, 0, 0];
  for (const u of Object.values(uses)) {
    if (isPowerUpActive(u, now) && u.round >= 0 && u.round <= 2) {
      activeCounts[u.round] += 1;
    }
  }

  const syncLabel =
    syncStatus === 'synced'
      ? 'Synced'
      : syncStatus === 'connecting'
        ? 'Connecting…'
        : syncStatus === 'offline'
          ? 'Offline'
          : 'Sync lost';

  return (
    <div className="relative flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <ReefBackdrop />

      <header
        className={`relative z-20 flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 lg:flex-nowrap lg:px-5 ${
          projectorMode ? 'py-2' : 'py-2.5'
        }`}
      >
        <div className="flex shrink-0 items-baseline gap-2.5">
          <h1
            className={`font-display font-extrabold leading-none tracking-wide text-[#052c44] whitespace-nowrap drop-shadow-[0_1px_0_rgba(255,255,255,0.7)] ${
              projectorMode ? 'text-2xl lg:text-3xl' : 'text-2xl'
            }`}
          >
            CORALLIA
          </h1>
          {!projectorMode && (
            <span className="hidden text-xs font-semibold text-[#0c4a6e]/85 xl:inline whitespace-nowrap">
              One reef, one EJ family
            </span>
          )}
        </div>

        <nav
          role="tablist"
          aria-label="Rounds"
          className={`flex items-center justify-center gap-1.5 overflow-x-auto ${
            projectorMode
              ? 'mx-auto'
              : 'order-3 w-full lg:order-2 lg:mx-auto lg:w-auto'
          }`}
        >
          {['Round 1', 'Round 2', 'Round 3'].map((label, idx) => {
            const selected = round === idx;
            const count = activeCounts[idx];
            return (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => changeSlide(idx)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-4 py-1.5 text-sm font-bold transition-all duration-150 ${
                  selected
                    ? 'border-[#e04f3e] bg-[#ff6b5a] text-white shadow-[0_4px_14px_rgba(224,79,62,0.38)]'
                    : 'border-[#07324b]/15 bg-white/78 text-[#07324b] hover:bg-white shadow-sm backdrop-blur-md'
                }`}
              >
                <span>{label}</span>
                {count > 0 && (
                  <span
                    className={`inline-flex min-w-[18px] items-center justify-center rounded-md px-1 font-mono text-[11px] font-bold tabular-nums ${
                      selected ? 'bg-[#fef08a] text-[#713f12]' : 'bg-[#07324b] text-white'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {projectorMode ? (
          <button
            type="button"
            onClick={toggleProjectorMode}
            title="Show toolbar (P)"
            aria-label="Exit projector mode"
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg border border-[#07324b]/15 bg-white/78 px-2.5 py-1.5 text-[#07324b] shadow-sm backdrop-blur-md transition hover:bg-white"
          >
            <Presentation className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <div className="order-2 ml-auto flex shrink-0 items-center gap-1.5 lg:order-3 lg:ml-0">
            <span
              role="status"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2 py-1 text-xs font-semibold text-[#07324b]"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  syncStatus === 'synced'
                    ? 'bg-[#16a34a]'
                    : syncStatus === 'connecting'
                      ? 'bg-[#f59e0b]'
                      : 'bg-[#dc2626]'
                }`}
                aria-hidden="true"
              />
              {syncLabel}
            </span>

            <button
              type="button"
              aria-pressed={awarding}
              onClick={() => {
                if (!awarding && !user) {
                  showToast('Sign in with Google to use Award mode');
                }
                setAwarding((prev) => !prev);
              }}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold shadow-sm transition-colors duration-150 ${
                awarding
                  ? 'border-[#d97706] bg-[#fbbf24] text-[#451a03]'
                  : 'border-[#07324b]/15 bg-white/78 text-[#07324b] hover:bg-white backdrop-blur-md'
              }`}
            >
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{awarding ? 'Award on' : 'Award'}</span>
            </button>

            <button
              type="button"
              onClick={toggleProjectorMode}
              title="Projector mode (P)"
              aria-label="Enter projector mode"
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#07324b]/15 bg-white/78 px-2.5 py-1.5 text-xs font-bold text-[#07324b] shadow-sm hover:bg-white backdrop-blur-md"
            >
              <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Projector</span>
            </button>

            <button
              type="button"
              aria-label={mute ? 'Turn sound on' : 'Turn sound off'}
              onClick={() => setMute((prev) => !prev)}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#07324b]/15 bg-white/78 px-2.5 py-1.5 text-xs font-bold text-[#07324b] shadow-sm hover:bg-white backdrop-blur-md"
            >
              {mute ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{mute ? 'Muted' : 'Sound'}</span>
            </button>

            <button
              type="button"
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              onClick={handleToggleFullscreen}
              className="hidden min-h-[36px] shrink-0 items-center justify-center rounded-lg border border-[#07324b]/15 bg-white/78 px-2.5 py-1.5 text-[#07324b] shadow-sm hover:bg-white backdrop-blur-md sm:inline-flex"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              aria-label="Settings"
              aria-expanded={settingsOpen}
              onClick={() => setSettingsOpen((prev) => !prev)}
              className={`inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg border px-2.5 py-1.5 shadow-sm transition-colors duration-150 ${
                settingsOpen
                  ? 'border-[#07324b] bg-[#07324b] text-white'
                  : 'border-[#07324b]/15 bg-white/78 text-[#07324b] hover:bg-white backdrop-blur-md'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleResetRound}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold shadow-sm transition-colors duration-150 ${
                resetArmed
                  ? 'border-[#b91c1c] bg-[#dc2626] text-white'
                  : 'border-[#07324b]/15 bg-white/78 text-[#07324b] hover:bg-white backdrop-blur-md'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{resetArmed ? 'Tap again' : 'Reset'}</span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={`Signed in as ${user.email ?? 'account'}`}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#07324b]/15 bg-white/78 px-2.5 py-1.5 text-xs font-bold text-[#07324b] shadow-sm hover:bg-white backdrop-blur-md"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{canControl ? 'Sign out' : 'Watch only'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#07324b] bg-[#07324b] px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#0c4a6e]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in</span>
              </button>
            )}
          </div>
        )}
      </header>

      <main className="relative z-10 min-h-0 flex-1 px-2.5 pb-3 lg:px-4 lg:pb-3.5">
        <section
          aria-label={`Round ${round + 1}`}
          className="grid h-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-flow-col lg:grid-cols-5 lg:grid-rows-2"
        >
          {HOUSE_KEYS.map((house) =>
            ROUNDS[round].map((num, idx) => (
              <CgCard
                key={`${round}-${house}${num}`}
                round={round}
                house={house}
                groupNum={num}
                slotIndex={idx === 0 ? 0 : 1}
                uses={uses}
                now={now}
                armedKey={armedKey}
                awarding={awarding}
                onPressPower={handlePressPower}
              />
            )),
          )}
        </section>
      </main>

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        durations={durations}
        allowAllVerified={allowAllVerified}
        isAdmin={isAdmin}
        canControl={canControl}
        onSaveDuration={handleSaveDuration}
        onToggleAllowAll={handleToggleAllowAll}
      />

      {/* Full-width stage takeover banner for power-up activations & expirations */}
      {banner && banner.variant !== 'toast' ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-1/2 z-40 -translate-y-1/2 flex justify-center px-4"
        >
          <div
            className="flex w-full max-w-5xl items-center justify-center gap-5 rounded-3xl border-2 border-white px-8 py-6 shadow-2xl backdrop-blur-md"
            style={
              banner.variant === 'stage' && banner.gradient
                ? {
                    background: banner.gradient,
                    boxShadow: `0 0 70px ${banner.glow ?? 'rgba(245,158,11,0.5)'}, 0 24px 50px rgba(7,50,75,0.32)`,
                  }
                : {
                    background: 'linear-gradient(135deg, #991b1b 0%, #dc2626 100%)',
                    boxShadow: '0 0 50px rgba(220, 38, 38, 0.42), 0 20px 40px rgba(7,50,75,0.35)',
                  }
            }
          >
            {banner.powerId && (
              <span
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border ${
                  banner.variant === 'stage'
                    ? 'border-[#04202f]/20 bg-white/50 text-[#04202f]'
                    : 'border-white/30 bg-white/20 text-white'
                }`}
              >
                <PowerIcon id={banner.powerId} className="h-9 w-9" />
              </span>
            )}
            <div className="min-w-0 text-left">
              <div
                className={`font-display text-[clamp(24px,4.2vw,48px)] font-extrabold leading-tight ${
                  banner.variant === 'stage' ? 'text-[#04202f]' : 'text-white'
                }`}
              >
                {banner.title}
              </div>
              {banner.subtitle && (
                <div
                  className={`mt-1 text-[clamp(14px,1.9vw,20px)] font-semibold ${
                    banner.variant === 'stage' ? 'text-[#04202f]/80' : 'text-white/90'
                  }`}
                >
                  {banner.subtitle}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed bottom-5 left-1/2 z-40 max-w-[90vw] -translate-x-1/2 rounded-2xl border border-[#07324b]/15 bg-[#07324b]/95 px-6 py-3 text-center text-sm font-semibold text-white shadow-xl backdrop-blur-md transition-all duration-200 ${
            banner?.variant === 'toast' ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
          }`}
        >
          {banner?.variant === 'toast' ? banner.title : ''}
        </div>
      )}
    </div>
  );
}
