import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { clampDuration, POWERS, type PowerUpId } from '../lib/constants';
import { PowerIcon } from './PowerIcon';

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  durations: Record<PowerUpId, number>;
  allowAllVerified: boolean;
  isAdmin: boolean;
  canControl: boolean;
  onSaveDuration: (powerId: PowerUpId, secs: number) => void;
  onToggleAllowAll: (next: boolean) => void;
}

export function SettingsPanel({
  open,
  onClose,
  durations,
  allowAllVerified,
  isAdmin,
  canControl,
  onSaveDuration,
  onToggleAllowAll,
}: SettingsPanelProps) {
  const [drafts, setDrafts] = useState<Record<PowerUpId, string>>(() => ({
    immunity: String(durations.immunity),
    any: String(durations.any),
    shield: String(durations.shield),
    move: String(durations.move),
    twin: String(durations.twin),
  }));

  useEffect(() => {
    setDrafts({
      immunity: String(durations.immunity),
      any: String(durations.any),
      shield: String(durations.shield),
      move: String(durations.move),
      twin: String(durations.twin),
    });
  }, [durations]);

  if (!open) return null;

  const commitDuration = (powerId: PowerUpId) => {
    const clamped = clampDuration(Number(drafts[powerId]));
    setDrafts((prev) => ({ ...prev, [powerId]: String(clamped) }));
    if (clamped !== durations[powerId]) {
      onSaveDuration(powerId, clamped);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Game Settings"
      className="fixed right-3 top-[68px] z-30 w-[min(340px,calc(100vw-24px))] rounded-2xl border border-[#07324b]/15 bg-white/95 p-4 text-[#07324b] shadow-2xl backdrop-blur-md"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <strong className="font-display text-base font-bold text-[#052c44]">
          Duration in seconds
        </strong>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#07324b]/15 bg-[#f0f9ff] text-[#07324b] hover:bg-[#e0f2fe]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <p className="mb-3 text-xs text-[#245773]">Shared live across all connected devices.</p>

      <div className="space-y-2">
        {POWERS.map((power) => (
          <label
            key={power.id}
            className="flex items-center justify-between gap-3 text-sm font-semibold text-[#07324b]"
          >
            <span className="flex min-w-0 items-center gap-2 truncate">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#04202f]"
                style={{ background: power.gradient }}
              >
                <PowerIcon id={power.id} className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">{power.name}</span>
            </span>
            <input
              type="number"
              min={1}
              max={600}
              disabled={!canControl}
              value={drafts[power.id]}
              onChange={(e) => setDrafts((prev) => ({ ...prev, [power.id]: e.target.value }))}
              onBlur={() => commitDuration(power.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  (e.currentTarget as HTMLInputElement).blur();
                }
              }}
              className="w-[74px] rounded-lg border border-[#07324b]/20 bg-[#f0f9ff] px-2.5 py-1.5 text-right font-mono text-sm tabular-nums text-[#07324b] disabled:opacity-50"
            />
          </label>
        ))}
      </div>

      {isAdmin && (
        <div className="mt-4 border-t border-[#07324b]/12 pt-3">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-medium text-[#07324b]">
            <span>Allow any signed-in Google account to control</span>
            <input
              type="checkbox"
              checked={allowAllVerified}
              onChange={(e) => onToggleAllowAll(e.target.checked)}
              className="h-4 w-4 accent-[#ff6b5a]"
            />
          </label>
        </div>
      )}

      <p className="mt-4 border-t border-[#07324b]/12 pt-3 text-xs leading-relaxed text-[#245773]">
        Each CG can use each power-up once per round. Tap an active one twice to stop it; within
        5 seconds, this also gives the use back. Keys 1–3 or arrow keys change slides, and P
        toggles Projector mode. Turn on Award mode to choose which power-ups appear.
      </p>
    </div>
  );
}
