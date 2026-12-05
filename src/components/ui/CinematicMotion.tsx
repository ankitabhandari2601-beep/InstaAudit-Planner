import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

interface BurstItem {
  id: number;
  x: number;
  y: number;
  interactive: boolean;
}

const SPARK_ANGLES = [0, 60, 120, 180, 240, 300];
const SPARK_COLORS = ['#E1306C', '#F56040', '#FCAF45', '#C13584', '#FB7185', '#FBBF24'];

export function ClickBurstLayer() {
  const [bursts, setBursts] = useState<BurstItem[]>([]);
  const shouldReduceMotion = useReducedMotion();
  const nextId = useRef(1);

  useEffect(() => {
    if (shouldReduceMotion) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest('button, a, [role="button"], select, summary')
      );

      const id = nextId.current++;
      setBursts((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY, interactive: isInteractive }]);

      setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 520);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [shouldReduceMotion]);

  if (shouldReduceMotion) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-[100] overflow-hidden no-print"
      aria-hidden="true"
    >
      <AnimatePresence>
        {bursts.map((burst) => (
          <div
            key={burst.id}
            style={{ left: burst.x, top: burst.y }}
            className="fixed -translate-x-1/2 -translate-y-1/2"
          >
            {/* Expanding radial shockwave ring */}
            <motion.span
              initial={{ scale: 0.2, opacity: burst.interactive ? 0.65 : 0.35 }}
              animate={{ scale: burst.interactive ? 2.4 : 1.7, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="block w-8 h-8 rounded-full border border-rose-500/70 dark:border-rose-400/70"
            />

            {/* Micro-sparks on interactive clicks */}
            {burst.interactive &&
              SPARK_ANGLES.map((deg, idx) => {
                const rad = (deg * Math.PI) / 180;
                const dist = 22;
                return (
                  <motion.span
                    key={deg}
                    initial={{ x: 0, y: 0, scale: 1, opacity: 0.9 }}
                    animate={{
                      x: Math.cos(rad) * dist,
                      y: Math.sin(rad) * dist,
                      scale: 0,
                      opacity: 0,
                    }}
                    transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
                    style={{ backgroundColor: SPARK_COLORS[idx % SPARK_COLORS.length] }}
                    className="absolute left-1/2 top-1/2 w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full"
                  />
                );
              })}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function CinematicStage({
  children,
  stageKey,
}: {
  children: React.ReactNode;
  stageKey: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div>{children}</div>;
  }

  return (
    <motion.div
      key={stageKey}
      initial={{ opacity: 0, y: 12, filter: 'blur(5px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -8, filter: 'blur(3px)' }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function CinematicCard({
  children,
  className = '',
  onClick,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  delay?: number;
}) {
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [pulseCount, setPulseCount] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
      onMouseMove={(e) => {
        if (shouldReduceMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setMousePos(null)}
      onClick={() => {
        setPulseCount((c) => c + 1);
        onClick?.();
      }}
      className={`relative overflow-hidden ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {/* Mouse-following radial spotlight */}
      {mousePos && !shouldReduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(220px circle at ${mousePos.x}px ${mousePos.y}px, rgba(225, 48, 108, 0.09), transparent 70%)`,
          }}
        />
      )}

      {/* Subtle click pulse sweep */}
      <AnimatePresence>
        {pulseCount > 0 && !shouldReduceMotion && (
          <motion.div
            key={pulseCount}
            aria-hidden="true"
            initial={{ opacity: 0.45, scale: 0.85 }}
            animate={{ opacity: 0, scale: 1.25 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 rounded-2xl border border-rose-500/40"
          />
        )}
      </AnimatePresence>

      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

export function AnimatedCounter({
  value,
  replayTrigger = 0,
  formatter = (n: number) => Math.round(n).toLocaleString(),
}: {
  value: number;
  replayTrigger?: number;
  formatter?: (n: number) => string;
}) {
  const [display, setDisplay] = useState(value);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const duration = 620;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, replayTrigger, shouldReduceMotion]);

  return <>{formatter(display)}</>;
}

export function CinematicHeroSpotlight({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const [waveKey, setWaveKey] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={(e) => {
        if (shouldReduceMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setSpot(null)}
      onClick={() => setWaveKey((k) => k + 1)}
      className={`relative overflow-hidden ${className}`}
    >
      {/* Ambient subtle aurora backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-16 w-72 h-72 rounded-full aurora-glow blur-3xl bg-gradient-to-tr from-rose-500/15 via-orange-400/10 to-amber-300/15 dark:from-rose-500/20 dark:via-fuchsia-500/10 dark:to-amber-400/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full aurora-glow blur-3xl bg-gradient-to-tr from-fuchsia-500/10 via-rose-500/10 to-transparent"
      />

      {/* Interactive mouse spotlight */}
      {spot && !shouldReduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(360px circle at ${spot.x}px ${spot.y}px, rgba(225, 48, 108, 0.10), transparent 70%)`,
          }}
        />
      )}

      {/* Clickable cinematic light wave */}
      <AnimatePresence>
        {waveKey > 0 && !shouldReduceMotion && (
          <motion.div
            key={waveKey}
            aria-hidden="true"
            initial={{ opacity: 0.45, scale: 0.4 }}
            animate={{ opacity: 0, scale: 2.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 m-auto w-64 h-64 rounded-full bg-gradient-to-r from-rose-500/20 via-orange-400/15 to-amber-300/20 blur-2xl"
          />
        )}
      </AnimatePresence>

      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
