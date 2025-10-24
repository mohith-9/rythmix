export const WaveformSVG = ({ className = "" }: { className?: string }) => {
  return (
    <svg
      className={`absolute bottom-0 left-0 right-0 opacity-20 ${className}`}
      viewBox="0 0 1200 100"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="waveGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.8" />
          <stop offset="50%" stopColor="hsl(var(--secondary))" stopOpacity="0.6" />
          <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity="0.8" />
        </linearGradient>
      </defs>
      <path
        d="M0 50 L50 30 L100 60 L150 20 L200 70 L250 40 L300 55 L350 25 L400 65 L450 35 L500 50 L550 30 L600 60 L650 20 L700 70 L750 40 L800 55 L850 25 L900 65 L950 35 L1000 50 L1050 30 L1100 60 L1150 40 L1200 50"
        fill="none"
        stroke="url(#waveGradient)"
        strokeWidth="3"
        strokeLinecap="round"
      >
        <animate
          attributeName="d"
          dur="3s"
          repeatCount="indefinite"
          values="
            M0 50 L50 30 L100 60 L150 20 L200 70 L250 40 L300 55 L350 25 L400 65 L450 35 L500 50 L550 30 L600 60 L650 20 L700 70 L750 40 L800 55 L850 25 L900 65 L950 35 L1000 50 L1050 30 L1100 60 L1150 40 L1200 50;
            M0 50 L50 70 L100 30 L150 65 L200 25 L250 60 L300 40 L350 70 L400 30 L450 60 L500 50 L550 70 L600 30 L650 65 L700 25 L750 60 L800 40 L850 70 L900 30 L950 60 L1000 50 L1050 70 L1100 30 L1150 60 L1200 50;
            M0 50 L50 30 L100 60 L150 20 L200 70 L250 40 L300 55 L350 25 L400 65 L450 35 L500 50 L550 30 L600 60 L650 20 L700 70 L750 40 L800 55 L850 25 L900 65 L950 35 L1000 50 L1050 30 L1100 60 L1150 40 L1200 50
          "
        />
      </path>
    </svg>
  );
};
