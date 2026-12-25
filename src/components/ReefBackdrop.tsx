import { useState, type CSSProperties } from 'react';

const BACKDROP_SRC = '/src/assets/images/corallia_lagoon_light_1798140644677.jpg';

const BUBBLES: readonly {
  left: string;
  size: number;
  dur: string;
  delay: string;
}[] = [
  { left: '4%', size: 11, dur: '17s', delay: '0s' },
  { left: '11%', size: 19, dur: '22s', delay: '-6s' },
  { left: '19%', size: 9, dur: '14s', delay: '-3s' },
  { left: '26%', size: 15, dur: '19s', delay: '-11s' },
  { left: '34%', size: 8, dur: '15s', delay: '-8s' },
  { left: '42%', size: 22, dur: '25s', delay: '-14s' },
  { left: '51%', size: 12, dur: '18s', delay: '-4s' },
  { left: '58%', size: 16, dur: '21s', delay: '-9s' },
  { left: '66%', size: 10, dur: '16s', delay: '-1s' },
  { left: '74%', size: 20, dur: '24s', delay: '-15s' },
  { left: '81%', size: 13, dur: '17s', delay: '-7s' },
  { left: '88%', size: 9, dur: '13s', delay: '-2s' },
  { left: '94%', size: 17, dur: '20s', delay: '-12s' },
];

export function ReefBackdrop() {
  const [failed, setFailed] = useState(false);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {!failed ? (
        <img
          src={BACKDROP_SRC}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-bottom"
        />
      ) : (
        <div
          className="h-full w-full"
          style={{
            background:
              'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(255, 255, 255, 0.72), transparent 70%), linear-gradient(180deg, #b8f2f7 0%, #7ae2ee 50%, #38b8cc 100%)',
          }}
        />
      )}

      {/* Bright sunlit drifting ocean rays */}
      <div
        className="reef-ray absolute -top-[16%] left-[8%] h-[88vh] w-[26vw] rounded-full blur-3xl"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(224, 250, 255, 0.25) 55%, transparent 100%)',
        }}
      />
      <div
        className="reef-ray-alt absolute -top-[18%] left-[38%] h-[92vh] w-[22vw] rounded-full blur-3xl"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 251, 232, 0.65) 0%, rgba(224, 250, 255, 0.2) 50%, transparent 100%)',
        }}
      />
      <div
        className="reef-ray absolute -top-[14%] right-[10%] h-[85vh] w-[24vw] rounded-full blur-3xl"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 255, 255, 0.62) 0%, rgba(206, 245, 255, 0.18) 55%, transparent 100%)',
        }}
      />

      {/* Soft sunlit rising bubbles */}
      {BUBBLES.map((bubble, idx) => (
        <span
          key={idx}
          className="reef-bubble absolute bottom-[-24px] rounded-full border border-white/75"
          style={
            {
              left: bubble.left,
              width: bubble.size,
              height: bubble.size,
              '--dur': bubble.dur,
              '--delay': bubble.delay,
              background:
                'radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0.18) 70%, transparent)',
            } as CSSProperties
          }
        />
      ))}

      {/* Gentle airy mist overlay so header and cards stay razor-sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(236, 252, 255, 0.42) 0%, rgba(222, 249, 254, 0.18) 45%, rgba(192, 238, 247, 0.28) 100%)',
        }}
      />
    </div>
  );
}
