import { useRef, useState } from 'react';

interface CustomReticlePreviewProps {
  compact?: boolean;
}

export function CustomReticlePreview({ compact = false }: CustomReticlePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 50, y: 50 });
  const [isInside, setIsInside] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(12, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
    setCoords({ x, y });
  };

  return (
    <div
      ref={containerRef}
      onPointerEnter={() => setIsInside(true)}
      onPointerLeave={() => {
        setIsInside(false);
        setIsPressed(false);
        setCoords({ x: 50, y: 50 });
      }}
      onPointerMove={handlePointerMove}
      onPointerDown={() => setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      className={`relative w-full overflow-hidden bg-[#121215] select-none cursor-crosshair ${
        compact ? 'h-full min-h-[210px]' : 'h-64 rounded-lg border border-[var(--border-subtle)]'
      }`}
      role="region"
      aria-label="Interactive triangular reticle cursor demonstration"
    >
      {/* Subtle technical coordinate grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Interactive calibration targets */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-between px-8 pointer-events-none"
      >
        <div className="h-12 w-12 rounded-md border border-dashed border-zinc-700/80" />
        <div className="h-16 w-16 rounded-full border border-dashed border-zinc-700/80" />
        <div className="h-12 w-12 rounded-md border border-dashed border-zinc-700/80" />
      </div>

      {/* Live Triangular Reticle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 ease-out"
        style={{
          left: `${coords.x}%`,
          top: `${coords.y}%`,
          transform: `translate(-50%, -50%) scale(${isPressed ? 0.85 : isInside ? 1.08 : 1})`,
        }}
      >
        <svg
          width="52"
          height="52"
          viewBox="0 0 52 52"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="overflow-visible"
        >
          {/* Outer triangular reticle */}
          <polygon
            points="26,6 46,42 6,42"
            stroke="#F97316"
            strokeWidth="1.75"
            fill="rgba(249, 115, 22, 0.08)"
          />
          {/* Inner precision crosshair triangle */}
          <polygon
            points="26,15 37,36 15,36"
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          <circle cx="26" cy="29" r="2" fill="#F97316" />
        </svg>
      </div>

      {/* Quiet coordinate readout */}
      <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between text-xs text-zinc-400">
        <span>{isInside ? 'Tracking pointer' : 'Move pointer to test reticle'}</span>
        <span className="font-mono-tabular text-zinc-300">
          X:{Math.round(coords.x)} Y:{Math.round(coords.y)}
        </span>
      </div>
    </div>
  );
}
