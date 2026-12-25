interface CountdownRingProps {
  secondsLeft: number;
  progress: number;
  label: string;
  size: number;
  strokeWidth?: number;
}

export function CountdownRing({
  progress,
  label,
  size,
  strokeWidth = 4,
}: CountdownRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, progress));
  const offset = circumference * (1 - clamped);
  const fontSize = label.length > 3 ? Math.round(size * 0.24) : Math.round(size * 0.34);

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="rgba(4, 32, 47, 0.16)"
          stroke="rgba(4, 32, 47, 0.22)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#04202f"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-200 ease-linear"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-mono font-bold tabular-nums text-[#04202f] leading-none"
        style={{ fontSize }}
      >
        {label}
      </span>
    </span>
  );
}
