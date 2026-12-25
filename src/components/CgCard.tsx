import { Lock } from 'lucide-react';
import {
  buildUseKey,
  HOUSE_CARD_TONES,
  HOUSES,
  isPowerUpActive,
  POWERS,
  type HouseId,
  type PowerUpDefinition,
  type PowerUpUse,
} from '../lib/constants';
import { CountdownRing } from './CountdownRing';
import { PowerIcon } from './PowerIcon';

interface CgCardProps {
  round: number;
  house: HouseId;
  groupNum: number;
  slotIndex: 0 | 1;
  uses: Record<string, PowerUpUse>;
  now: number;
  armedKey: string | null;
  awarding: boolean;
  onPressPower: (power: PowerUpDefinition, key: string, round: number, cg: string) => void;
}

export function CgCard({
  round,
  house,
  groupNum,
  slotIndex,
  uses,
  now,
  armedKey,
  awarding,
  onPressPower,
}: CgCardProps) {
  const cg = `${house}${groupNum}`;
  const tone = HOUSE_CARD_TONES[house][slotIndex];
  const sanctuaryKey = buildUseKey(round, cg, 'immunity');
  const isProtected = isPowerUpActive(uses[sanctuaryKey], now);

  const visiblePowers = awarding
    ? POWERS
    : POWERS.filter((power) => Boolean(uses[buildUseKey(round, cg, power.id)]));

  const count = visiblePowers.length;
  const isSingle = !awarding && count === 1;
  const isFew = !awarding && count > 1 && count <= 2;
  const isMedium = !awarding && count === 3;

  return (
    <article
      className="relative flex min-h-0 flex-col gap-2 overflow-hidden rounded-2xl border-2 px-3 py-2.5 transition-shadow duration-200"
      style={{
        backgroundColor: tone.bg,
        borderColor: isProtected ? '#f59e0b' : tone.border,
        boxShadow: isProtected
          ? '0 0 0 3px #fef08a, 0 0 28px rgba(245, 158, 11, 0.58), 0 12px 24px rgba(7, 50, 75, 0.16)'
          : '0 8px 22px rgba(7, 50, 75, 0.16)',
      }}
    >
      {isProtected && (
        <span
          aria-hidden="true"
          className="sanctuary-glow-ring pointer-events-none absolute inset-0 rounded-2xl border-[3px] border-[#fef08a]"
        />
      )}

      {/* Bold class & house header */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2
            className="font-display text-[clamp(22px,3.2vh,32px)] font-extrabold leading-none tracking-tight"
            style={{ color: tone.title }}
          >
            {cg}
          </h2>
          <span
            className="truncate text-[clamp(12px,1.5vh,14px)] font-bold"
            style={{ color: tone.subtitle }}
          >
            {HOUSES[house]}
          </span>
        </div>

        {isProtected && (
          <span className="shrink-0 whitespace-nowrap rounded-md bg-[#fef08a] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[#713f12] shadow-sm">
            PROTECTED
          </span>
        )}
      </div>

      {/* Power-up slots */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-2">
        {count === 0 ? (
          <div
            className="flex flex-1 items-center justify-center rounded-xl border border-dashed px-3 py-4 text-center text-xs font-semibold"
            style={{
              backgroundColor: tone.emptyBg,
              borderColor: tone.emptyBorder,
              color: tone.emptyText,
            }}
          >
            No power-ups
          </div>
        ) : (
          visiblePowers.map((power) => {
            const key = buildUseKey(round, cg, power.id);
            const u = uses[key];
            const active = isPowerUpActive(u, now);
            const left = active && u?.end ? Math.max(0, Math.ceil((u.end - now) / 1000)) : 0;
            const totalMs = active && u?.end && u?.start ? Math.max(1, u.end - u.start) : 1;
            const progress = active && u?.end ? Math.max(0, Math.min(1, (u.end - now) / totalMs)) : 0;
            const isEnding = active && left <= 5;
            const isSpent = Boolean(u && u.start && !active);
            const isLocked = !u;
            const isReady = Boolean(u && !u.start);
            const isArmed = armedKey === key;

            let stateLabel: string | null = null;
            if (active) stateLabel = isArmed ? 'Stop?' : `${left}s`;
            else if (isLocked) stateLabel = awarding ? 'Give' : 'Locked';
            else if (isSpent) stateLabel = 'Used';
            else if (awarding) stateLabel = 'Remove';

            const stackVertically = isSingle || isFew;
            const flairClass = active
              ? power.flair === 'shimmer'
                ? 'pu-shimmer'
                : 'pu-wave'
              : '';

            let buttonClass = `relative flex flex-1 min-h-[44px] overflow-hidden rounded-xl border transition-all duration-150 ${flairClass} ${
              stackVertically
                ? 'flex-col items-center justify-center gap-2 px-3 py-3 text-center '
                : isMedium
                  ? 'items-center gap-3 px-3 py-2 text-left '
                  : 'items-center gap-2 px-2.5 py-1 text-left '
            }`;

            if (active) {
              buttonClass += 'border-white text-[#04202f] cursor-pointer ';
              if (isEnding) buttonClass += 'pu-ending ';
            } else if (isReady) {
              buttonClass += 'bg-white text-[#0f172a] hover:bg-white/95 cursor-pointer ';
            } else if (isSpent) {
              buttonClass += 'border-transparent cursor-not-allowed ';
            } else {
              buttonClass += 'border-dashed hover:brightness-105 cursor-pointer ';
            }

            const iconBoxSize = isSingle
              ? 'h-16 w-16 rounded-2xl'
              : isFew
                ? 'h-12 w-12 rounded-xl'
                : isMedium
                  ? 'h-9 w-9 rounded-xl'
                  : 'h-7 w-7 rounded-lg';

            const iconSize = isSingle
              ? 'h-9 w-9'
              : isFew
                ? 'h-6 w-6'
                : isMedium
                  ? 'h-5 w-5'
                  : 'h-[clamp(14px,2vh,18px)] w-[clamp(14px,2vh,18px)]';

            const titleClass = isSingle
              ? 'font-display text-[clamp(20px,3vh,29px)] font-extrabold leading-tight'
              : isFew
                ? 'font-display text-[clamp(16px,2.25vh,23px)] font-extrabold leading-tight'
                : isMedium
                  ? 'text-[clamp(13px,1.9vh,17px)] font-bold leading-tight'
                  : 'text-[clamp(11px,1.6vh,14px)] font-bold leading-tight';

            const descClass = isSingle
              ? 'text-[clamp(13px,1.9vh,18px)] font-medium leading-snug'
              : isFew
                ? 'text-[clamp(12px,1.6vh,15px)] font-medium leading-snug'
                : isMedium
                  ? 'text-[clamp(11px,1.4vh,13px)] font-medium leading-tight'
                  : 'text-[clamp(10px,1.25vh,12px)] font-medium leading-tight truncate';

            const ringSize = isSingle ? 72 : isFew ? 54 : isMedium ? 44 : 38;

            const buttonStyle = active
              ? {
                  background: power.gradient,
                  boxShadow: `0 0 22px ${power.glow}, inset 0 1px 0 rgba(255,255,255,0.75)`,
                }
              : isReady
                ? {
                    borderColor: power.color,
                    borderWidth: '2px',
                    boxShadow: '0 4px 10px rgba(15, 23, 42, 0.1)',
                  }
                : isSpent
                  ? {
                      backgroundColor: tone.spentBg,
                      color: tone.spentText,
                    }
                  : {
                      backgroundColor: tone.lockedBg,
                      borderColor: tone.lockedBorder,
                      color: tone.lockedText,
                    };

            const descColorClass = active
              ? 'text-[#04202f]/85 font-semibold'
              : isReady
                ? 'text-[#334155]'
                : 'opacity-85';

            return (
              <button
                key={key}
                type="button"
                onClick={() => onPressPower(power, key, round, cg)}
                aria-pressed={active}
                className={buttonClass}
                style={buttonStyle}
              >
                <span
                  className={`relative z-10 flex shrink-0 items-center justify-center border ${iconBoxSize}`}
                  style={{
                    color: '#04202f',
                    borderColor: active ? 'rgba(4, 32, 47, 0.2)' : 'rgba(15, 23, 42, 0.08)',
                    background: active ? 'rgba(255, 255, 255, 0.5)' : power.gradient,
                    opacity: isSpent || (isLocked && !awarding) ? 0.55 : 1,
                    boxShadow: active ? 'none' : '0 2px 6px rgba(15, 23, 42, 0.12)',
                  }}
                >
                  <PowerIcon id={power.id} className={iconSize} />
                </span>

                <span
                  className={`relative z-10 ${
                    stackVertically ? 'min-w-0 max-w-full px-1' : 'min-w-0 flex-1'
                  }`}
                >
                  <span className={`block ${titleClass}`}>{power.name}</span>
                  <span className={`mt-0.5 block ${descClass} ${descColorClass}`}>
                    {power.desc}
                  </span>
                </span>

                {active && stateLabel !== null ? (
                  <span className="relative z-10">
                    <CountdownRing
                      secondsLeft={left}
                      progress={progress}
                      label={stateLabel}
                      size={ringSize}
                      strokeWidth={isSingle ? 5 : 4}
                    />
                  </span>
                ) : (
                  stateLabel !== null && (
                    <span
                      className={`relative z-10 shrink-0 whitespace-nowrap font-mono font-bold tabular-nums flex items-center gap-1 ${
                        isSingle
                          ? 'text-[clamp(20px,3.2vh,30px)] mt-1'
                          : isFew
                            ? 'text-[clamp(15px,2.2vh,22px)]'
                            : isMedium
                              ? 'text-[clamp(13px,1.9vh,18px)]'
                              : 'text-[clamp(11px,1.8vh,16px)]'
                      }`}
                    >
                      {isLocked && !awarding && (
                        <Lock className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                      )}
                      <span>{stateLabel}</span>
                    </span>
                  )
                )}

                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 z-10 h-1.5 origin-left bg-[#04273f]/50 transition-transform duration-200 ease-linear"
                    style={{ transform: `scaleX(${progress})` }}
                  />
                )}
              </button>
            );
          })
        )}
      </div>
    </article>
  );
}
