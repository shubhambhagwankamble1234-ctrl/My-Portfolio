import { useEffect, useRef, useState } from 'react';
import { Cpu } from 'lucide-react';
import { AVATAR_PORTRAIT_PATH, JarvisAvatarScene } from '../avatar/JarvisAvatarScene';

export function JarvisAvatarViewport() {
  const mountRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<JarvisAvatarScene | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const avatarScene = new JarvisAvatarScene(mountEl, {
      onReady: () => setIsReady(true),
      onError: () => setHasError(true),
      onContextLost: (lost) => setContextLost(lost),
    });
    sceneRef.current = avatarScene;

    return () => {
      avatarScene.dispose();
      sceneRef.current = null;
    };
  }, []);

  const updatePointerCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    sceneRef.current?.setPointerNormalized(nx, ny);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsHovered(true);
    sceneRef.current?.setHovered(true);
    updatePointerCoords(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updatePointerCoords(e);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    sceneRef.current?.setHovered(false);
  };

  const handleTouchToggle = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      const next = !isHovered;
      setIsHovered(next);
      sceneRef.current?.setHovered(next);
      if (next) {
        updatePointerCoords(e);
      }
    }
  };

  const showFallback = hasError || contextLost;

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handleTouchToggle}
      className={`relative h-full min-h-[460px] w-full overflow-hidden rounded-xl border bg-[#040814] transition-shadow duration-300 select-none sm:min-h-[520px] lg:min-h-[580px] ${
        isHovered
          ? 'border-cyan-400/55 shadow-[0_0_28px_rgba(6,182,212,0.16)]'
          : 'border-cyan-500/25 shadow-[0_0_16px_rgba(14,165,233,0.08)]'
      }`}
      role="region"
      aria-label="Interactive 3D holographic AI avatar of Shubham Kamble"
    >
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Fallback Portrait if WebGL Context is Lost or Unavailable */}
      {showFallback && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#040814]">
          <img
            src={AVATAR_PORTRAIT_PATH}
            alt="Holographic portrait of Shubham Kamble"
            className="h-full w-full object-cover opacity-90"
          />
        </div>
      )}

      {/* Loading Backdrop while Texture Initializes */}
      {!isReady && !showFallback && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#040814]">
          <p className="font-mono-tabular text-xs tracking-wider text-cyan-300">
            INITIALIZING HOLOGRAM
          </p>
        </div>
      )}

      {/* Top-Left HUD Badge */}
      <div className="pointer-events-none absolute top-4 left-4 z-20">
        <div
          className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono-tabular text-xs font-medium tracking-wider transition-colors duration-200 ${
            isHovered
              ? 'border-cyan-400/55 bg-[#061428]/90 text-cyan-200'
              : 'border-cyan-500/25 bg-[#050d1e]/85 text-cyan-400/80'
          }`}
        >
          <Cpu className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          <span>{isHovered ? 'JARVIS ONLINE' : 'STANDBY'}</span>
        </div>
      </div>

      {/* Top-Right Subtle HUD Readout */}
      <div className="pointer-events-none absolute top-4 right-4 z-20 hidden sm:block">
        <div className="rounded-md border border-cyan-500/20 bg-[#050d1e]/85 px-2.5 py-1 font-mono-tabular text-[11px] text-cyan-300/80">
          {isHovered ? 'OPTICAL TRACKING' : 'HOVER TO ENGAGE'}
        </div>
      </div>

      {/* Subtle Circular Scanning Ring Frame Overlay */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-300 ${
          isHovered ? 'opacity-65' : 'opacity-20'
        }`}
      >
        <svg
          className="h-[88%] w-[88%] max-h-[440px] max-w-[440px] text-cyan-400/30"
          viewBox="0 0 200 200"
          fill="none"
        >
          <circle
            cx="100"
            cy="100"
            r="94"
            stroke="currentColor"
            strokeWidth="0.5"
            strokeDasharray="6 6"
          />
          <circle
            cx="100"
            cy="100"
            r="84"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeDasharray="24 14 4 14"
          />
        </svg>
      </div>
    </div>
  );
}
