import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cpu } from 'lucide-react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { DragonFlightScene } from '../avatar/DragonFlightScene';
import { AVATAR_PORTRAIT_PATH, JarvisAvatarScene } from '../avatar/JarvisAvatarScene';

export const JARVIS_CHARACTER_IMAGE_PATH =
  '/assets/aistudio/Gemini_Generated_Image_6onyqw6onyqw6ony_df587f54.png';

type FlightLockState = 'idle' | 'flying' | 'completed';

export function JarvisAvatarViewport() {
  const mountRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragonMountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<JarvisAvatarScene | null>(null);
  const dragonSceneRef = useRef<DragonFlightScene | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const isHoveringRef = useRef(false);
  const flightLockRef = useRef<FlightLockState>('idle');

  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [characterImgError, setCharacterImgError] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isDragonFlying, setIsDragonFlying] = useState(false);
  const [transitionCycle, setTransitionCycle] = useState(0);
  const [portalPulseCycle, setPortalPulseCycle] = useState(0);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  // GPU-accelerated 3D parallax motion values (zero React re-renders per frame)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springX = useSpring(pointerX, { stiffness: 135, damping: 22, mass: 0.65 });
  const springY = useSpring(pointerY, { stiffness: 135, damping: 22, mass: 0.65 });

  const parallaxRotateY = useTransform(springX, [-1, 1], [-5.5, 5.5]);
  const parallaxRotateX = useTransform(springY, [-1, 1], [-4.2, 4.2]);
  const parallaxTranslateX = useTransform(springX, [-1, 1], [-10, 10]);
  const parallaxTranslateY = useTransform(springY, [-1, 1], [8, -8]);

  const backdropShiftX = useTransform(springX, [-1, 1], [12, -12]);
  const backdropShiftY = useTransform(springY, [-1, 1], [-10, 10]);

  useEffect(() => {
    setPortalTarget(document.body);
  }, []);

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

  useEffect(() => {
    const dragonEl = dragonMountRef.current;
    if (!dragonEl || !portalTarget) return;

    const dragonScene = new DragonFlightScene(dragonEl, {
      onPortalPulse: () => {
        setPortalPulseCycle((c) => c + 1);
      },
      onFlightComplete: () => {
        setIsDragonFlying(false);
        // Enforce strict one-time rule: stay 'completed' until mouse leaves
        if (isHoveringRef.current) {
          flightLockRef.current = 'completed';
        } else {
          flightLockRef.current = 'idle';
        }
      },
    });
    dragonSceneRef.current = dragonScene;

    return () => {
      dragonScene.dispose();
      dragonSceneRef.current = null;
    };
  }, [portalTarget]);

  const triggerDragonEscapeOnce = useCallback(() => {
    if (prefersReducedMotion) return;
    if (flightLockRef.current !== 'idle') return;
    const rect = containerRef.current?.getBoundingClientRect();
    const dragon = dragonSceneRef.current;
    if (!rect || !dragon) return;

    flightLockRef.current = 'flying';
    setIsDragonFlying(true);
    dragon.playOnce({
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    });
  }, [prefersReducedMotion]);

  const updatePointerCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, -(((e.clientY - rect.top) / rect.height) * 2 - 1)));
    sceneRef.current?.setPointerNormalized(nx, ny);
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const activateState = (next: boolean) => {
    setIsActive(next);
    setTransitionCycle((c) => c + 1);
    sceneRef.current?.setHovered(next);
    if (!next) {
      pointerX.set(0);
      pointerY.set(0);
    }
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    isHoveringRef.current = true;
    activateState(true);
    updatePointerCoords(e);
    triggerDragonEscapeOnce();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    updatePointerCoords(e);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    isHoveringRef.current = false;
    activateState(false);
    // Reset lock ONLY on leave (if still flying, onFlightComplete resets to 'idle')
    if (flightLockRef.current === 'completed') {
      flightLockRef.current = 'idle';
    }
  };

  const handleTouchToggle = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      const next = !isActive;
      isHoveringRef.current = next;
      activateState(next);
      if (next) {
        updatePointerCoords(e);
        triggerDragonEscapeOnce();
      } else if (flightLockRef.current === 'completed') {
        flightLockRef.current = 'idle';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const next = !isActive;
      isHoveringRef.current = next;
      activateState(next);
      if (next) {
        triggerDragonEscapeOnce();
      } else if (flightLockRef.current === 'completed') {
        flightLockRef.current = 'idle';
      }
    }
  };

  const showFallback = hasError || contextLost;

  return (
    <>
      <div
        ref={containerRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handleTouchToggle}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="button"
        aria-pressed={isActive}
        aria-label="Interactive 3D holographic AI avatar of Shubham Kamble. Hover or tap to activate JARVIS transformation and mechanical dragon flight."
        className={`relative h-full min-h-[460px] w-full cursor-pointer touch-pan-y overflow-hidden rounded-xl border bg-[#040814] transition-[border-color,box-shadow] duration-300 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:min-h-[520px] lg:min-h-[580px] ${
          isActive
            ? 'border-cyan-400/65 shadow-[0_0_34px_rgba(34,211,238,0.22)]'
            : 'border-cyan-500/25 shadow-[0_0_16px_rgba(14,165,233,0.08)]'
        }`}
      >
        {/* Preload second character texture invisibly so reveal is instant at 60 FPS */}
        <img
          src={JARVIS_CHARACTER_IMAGE_PATH}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute h-0 w-0 opacity-0"
        />

        {/* Layer 0: Isolated WebGL Mount Container (Default Portrait + Particle Dissolve + Emitter Pedestal) */}
        <div ref={mountRef} className="absolute inset-0 z-0 h-full w-full" />

        {/* Fallback Portrait if WebGL Context is Lost or Unavailable */}
        {showFallback && (
          <motion.div
            animate={{ opacity: isActive ? 0 : 1 }}
            transition={{ duration: 0.45 }}
            className="absolute inset-0 z-10 flex items-center justify-center bg-[#040814]"
          >
            <img
              src={AVATAR_PORTRAIT_PATH}
              alt="Holographic portrait of Shubham Kamble"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-90"
            />
          </motion.div>
        )}

        {/* Loading Backdrop while Texture Initializes */}
        {!isReady && !showFallback && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#040814]">
            <p className="font-mono-tabular text-xs tracking-wider text-cyan-300">
              INITIALIZING HOLOGRAM
            </p>
          </div>
        )}

        {/* Step 1: Circular Cyan Scanning Ring & Counter-Parallax Depth Backdrop */}
        <motion.div
          aria-hidden="true"
          style={
            prefersReducedMotion
              ? undefined
              : { x: backdropShiftX, y: backdropShiftY }
          }
          animate={{
            opacity: isActive ? 0.72 : 0.22,
            scale: isActive ? 1.03 : 0.92,
          }}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.65,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
        >
          <svg
            className="h-[88%] w-[88%] max-h-[450px] max-w-[450px] text-cyan-400/35"
            viewBox="0 0 200 200"
            fill="none"
          >
            <circle
              cx="100"
              cy="100"
              r="95"
              stroke="currentColor"
              strokeWidth="0.55"
              strokeDasharray="6 6"
            />
            <circle
              cx="100"
              cy="100"
              r="84"
              stroke="currentColor"
              strokeWidth="0.65"
              strokeDasharray="24 14 4 14"
            />
            <circle
              cx="100"
              cy="100"
              r="72"
              stroke="currentColor"
              strokeWidth="0.4"
              strokeDasharray="2 8"
            />
          </svg>
        </motion.div>

        {/* Step 1: One-Shot Radial Energy Pulse on Activation / Reversal */}
        {transitionCycle > 0 && !prefersReducedMotion && (
          <motion.div
            key={`energy-pulse-${transitionCycle}`}
            aria-hidden="true"
            initial={{ scale: 0.38, opacity: 0.55 }}
            animate={{ scale: 1.42, opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          >
            <div className="h-72 w-72 rounded-full border border-cyan-300/70 shadow-[0_0_28px_rgba(34,211,238,0.45)]" />
          </motion.div>
        )}

        {/* Dragon Emergence / Re-entry Cyan Dimensional Rift behind Character */}
        {portalPulseCycle > 0 && !prefersReducedMotion && (
          <motion.div
            key={`dragon-rift-${portalPulseCycle}`}
            aria-hidden="true"
            initial={{ scale: 0.25, opacity: 0.8 }}
            animate={{ scale: 1.45, opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute top-[44%] left-[48%] z-10 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="h-36 w-36 rounded-full border border-cyan-300/80 bg-[radial-gradient(circle,rgba(103,232,249,0.42),rgba(14,165,233,0.12)_55%,transparent_75%)] shadow-[0_0_32px_rgba(34,211,238,0.55)]" />
          </motion.div>
        )}

        {/* Step 2 & 3: Cinematic Reveal of Uploaded JARVIS Character with 3D Depth & Parallax */}
        <motion.div
          aria-hidden={!isActive}
          initial={false}
          animate={{
            opacity: isActive ? 1 : 0,
            scale: isActive ? 1 : 0.93,
            filter: isActive ? 'brightness(1) saturate(1.04)' : 'brightness(1.08) saturate(1.1)',
          }}
          transition={{
            opacity: {
              duration: prefersReducedMotion ? 0.25 : isActive ? 0.56 : 0.45,
              delay: prefersReducedMotion ? 0 : isActive ? 0.34 : 0,
              ease: [0.16, 1, 0.3, 1],
            },
            scale: {
              duration: prefersReducedMotion ? 0.25 : isActive ? 0.68 : 0.45,
              delay: prefersReducedMotion ? 0 : isActive ? 0.32 : 0,
              ease: [0.16, 1, 0.3, 1],
            },
            filter: {
              duration: 0.55,
              ease: 'easeOut',
            },
          }}
          style={{ perspective: 1100 }}
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-2.5 sm:p-4"
        >
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : {
                    rotateX: parallaxRotateX,
                    rotateY: parallaxRotateY,
                    x: parallaxTranslateX,
                    y: parallaxTranslateY,
                    transformStyle: 'preserve-3d',
                  }
            }
            className="relative flex h-full w-full items-center justify-center"
          >
            {/* Subtle Blue Backlight Glow behind Character */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-2xl bg-[radial-gradient(circle_at_50%_46%,rgba(34,211,238,0.22),rgba(14,165,233,0.06)_54%,transparent_76%)]"
            />

            {/* Preserved Full Uploaded Artwork (object-contain, zero cropping) */}
            {!characterImgError ? (
              <div
                className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-lg"
                style={{
                  maskImage:
                    'linear-gradient(to bottom, transparent 0%, black 4%, black 96%, transparent 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to bottom, transparent 0%, black 4%, black 96%, transparent 100%)',
                }}
              >
                <img
                  src={JARVIS_CHARACTER_IMAGE_PATH}
                  alt="Shubham Kamble JARVIS futuristic holographic character"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setCharacterImgError(true)}
                  className="h-full w-full object-contain drop-shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                />

                {/* Subtle Horizontal Holographic Scanlines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(to bottom, rgba(103, 232, 249, 0.08) 0px, rgba(103, 232, 249, 0.08) 1px, transparent 1px, transparent 4px)',
                  }}
                />

                {/* Step 3: One-Shot Cinematic Specular Light Sweep across Character */}
                {isActive && !prefersReducedMotion && (
                  <motion.div
                    key={`light-sweep-${transitionCycle}`}
                    aria-hidden="true"
                    initial={{ x: '-115%', opacity: 0.85 }}
                    animate={{ x: '115%', opacity: 0 }}
                    transition={{
                      duration: 0.9,
                      delay: 0.56,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="pointer-events-none absolute inset-y-0 w-2/3"
                    style={{
                      background:
                        'linear-gradient(108deg, transparent 28%, rgba(165, 243, 252, 0.22) 50%, transparent 72%)',
                    }}
                  />
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-lg border border-cyan-500/30 bg-[#061428]/90 px-6 py-8 text-center">
                <Cpu className="mb-2 h-6 w-6 text-cyan-400" aria-hidden="true" />
                <p className="font-mono-tabular text-xs tracking-wider text-cyan-200">
                  J.A.R.V.I.S. HOLOGRAM ACTIVE
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>

        {/* Step 2: Synchronized Horizontal Holographic Energy Wave Beam */}
        {transitionCycle > 0 && !prefersReducedMotion && (
          <motion.div
            key={`scan-wave-${transitionCycle}`}
            aria-hidden="true"
            initial={{ y: isActive ? '100%' : '-100%', opacity: 0 }}
            animate={{
              y: isActive ? ['100%', '-100%'] : ['-100%', '100%'],
              opacity: [0, 0.78, 0.78, 0],
            }}
            transition={{
              duration: 0.78,
              delay: isActive ? 0.1 : 0.05,
              ease: [0.25, 0.1, 0.25, 1],
            }}
            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-full"
          >
            <div
              className="h-12 w-full"
              style={{
                background:
                  'linear-gradient(to bottom, transparent, rgba(56, 189, 248, 0.32) 45%, rgba(165, 243, 252, 0.85) 50%, rgba(56, 189, 248, 0.32) 55%, transparent)',
              }}
            />
          </motion.div>
        )}

        {/* Gradual Illuminating Corner HUD Reticle Brackets */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-3 z-30 transition-opacity duration-500 ${
            isActive ? 'opacity-90' : 'opacity-35'
          }`}
        >
          <span className="absolute top-0 left-0 h-4 w-4 border-t border-l border-cyan-400/75" />
          <span className="absolute top-0 right-0 h-4 w-4 border-t border-r border-cyan-400/75" />
          <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-cyan-400/75" />
          <span className="absolute bottom-0 right-0 h-4 w-4 border-b border-r border-cyan-400/75" />
        </div>

        {/* Top-Left HUD Status Badge (No backdrop-blur over WebGL, no pulsing dots) */}
        <div className="pointer-events-none absolute top-4 left-4 z-30">
          <div
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono-tabular text-xs font-medium tracking-wider transition-colors duration-300 ${
              isActive
                ? 'border-cyan-400/65 bg-[#061428]/90 text-cyan-200'
                : 'border-cyan-500/25 bg-[#050d1e]/85 text-cyan-400/80'
            }`}
          >
            <Cpu className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            <span>{isActive ? 'JARVIS ONLINE' : 'STANDBY'}</span>
          </div>
        </div>

        {/* Top-Right HUD Readout */}
        <div className="pointer-events-none absolute top-4 right-4 z-30">
          <div
            className={`rounded-md border px-2.5 py-1 font-mono-tabular text-[11px] transition-colors duration-300 ${
              isActive
                ? 'border-cyan-400/50 bg-[#061428]/90 text-cyan-200'
                : 'border-cyan-500/20 bg-[#050d1e]/85 text-cyan-300/80'
            }`}
          >
            <span className="hidden sm:inline">
              {isDragonFlying
                ? 'UNIT ESCAPE ACTIVE'
                : isActive
                  ? 'J.A.R.V.I.S. ACTIVE'
                  : 'HOVER TO ENGAGE'}
            </span>
            <span className="sm:hidden">
              {isActive ? 'TAP TO RESTORE' : 'TAP TO ENGAGE'}
            </span>
          </div>
        </div>
      </div>

      {/* Full-Viewport Portal Overlay for 3D Mechanical Dragon Escape (zero layout shift, unclipped flight) */}
      {portalTarget &&
        createPortal(
          <div
            ref={dragonMountRef}
            aria-hidden="true"
            className={`pointer-events-none fixed inset-0 z-40 transition-opacity duration-150 ${
              isDragonFlying ? 'opacity-100' : 'opacity-0'
            }`}
          />,
          portalTarget
        )}
    </>
  );
}
