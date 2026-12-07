import {
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowRight, Compass } from 'lucide-react';
import type { OrgProject } from '../data/orgData';
import type { LanguageStat } from '../utils/projectLogic';

const EASE_OUT_EXPO: [number, number, number, number] = [0.23, 1, 0.32, 1];

/**
 * Spring-smoothed reading progress hairline (motion/react useScroll + useSpring).
 * Explicitly bypasses spring MotionValue under prefers-reduced-motion.
 */
export function ScrollProgressBar() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left bg-gradient-to-r from-accent via-accent-soft to-signal will-change-transform"
      style={{ scaleX: prefersReduced ? scrollYProgress : smoothProgress }}
    />
  );
}

/**
 * Kinetic masked line-reveal headline (scroll-craft devices.md §5).
 * Descender-safe overflow mask so g, y, p, j are never clipped.
 */
export function KineticHeadline({
  lines,
  className = '',
}: {
  lines: { text: string; className?: string }[];
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <h1 className={className}>
      {lines.map((line, idx) => (
        <span key={line.text} className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
          <motion.span
            className={`block ${line.className ?? ''}`}
            initial={prefersReduced ? false : { y: '105%', opacity: 0.01 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: prefersReduced ? 0 : 0.62,
              delay: prefersReduced ? 0 : idx * 0.075,
              ease: EASE_OUT_EXPO,
            }}
          >
            {line.text}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

/**
 * Verified real-number counter (scroll-craft devices.md §7).
 * Hard cubic ease-out over 1.35s, fires once at visibility, instant value under reduced motion.
 */
export function CountUpNumber({
  value,
  durationMs = 1350,
}: {
  value: number;
  durationMs?: number;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState<number>(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    if (!inView) return;

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * value));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [inView, value, durationMs, prefersReduced]);

  return (
    <span ref={ref} className="tabular-nums">
      {display.toLocaleString()}
    </span>
  );
}

function useMagneticOffset(strength = 0.24) {
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 280, damping: 22, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 280, damping: 22, mass: 0.4 });

  const canMagnet = () =>
    !prefersReduced &&
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const onMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (!canMagnet()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(Math.max(-10, Math.min(10, dx * strength)));
    y.set(Math.max(-6, Math.min(6, dy * strength)));
  };

  const onMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return {
    style: prefersReduced ? undefined : { x: springX, y: springY },
    onMouseMove,
    onMouseLeave,
  };
}

/**
 * Magnetic Primary CTA Button (scroll-craft devices.md §9 — primary CTA only).
 */
export function MagneticButton({
  children,
  className = '',
  strength = 0.24,
  onClick,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  strength?: number;
}) {
  const mag = useMagneticOffset(strength);
  return (
    <motion.button
      type={type}
      onClick={onClick}
      onMouseMove={mag.onMouseMove}
      onMouseLeave={mag.onMouseLeave}
      style={mag.style}
      className={className}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}

/**
 * Magnetic Primary CTA Link (scroll-craft devices.md §9 — primary CTA only).
 */
export function MagneticLink({
  children,
  className = '',
  strength = 0.24,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  children: ReactNode;
  strength?: number;
}) {
  const mag = useMagneticOffset(strength);
  return (
    <motion.a
      onMouseMove={mag.onMouseMove}
      onMouseLeave={mag.onMouseLeave}
      style={mag.style}
      className={className}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.a>
  );
}

/**
 * THE ONE ENGINEERED PEAK (scroll-craft feel.md §2 + devices.md §2 pin & §4 reveal).
 * Desktop (>= 1024px & motion-safe): 240vh scroll-scrubbed 100svh sticky Observatory stage
 * with 3 overlapping narrative beats, continuous SVG meridian pathLength drawing,
 * and scroll-driven clip-path reveal.
 * Mobile & prefers-reduced-motion: clean static 3-row typographic hairline stack (zero scroll trap).
 */
export function ScrollCraftPeakChapter({
  projects,
  languageStats,
  totalStars,
  totalDownloads,
  onOpenArchive,
}: {
  projects: OrgProject[];
  languageStats: LanguageStat[];
  totalStars: number;
  totalDownloads: number;
  onOpenArchive: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start start', 'end end'],
  });

  const smoothP = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
    restDelta: 0.001,
  });

  // Beat 1 (greet at p=0 -> plateau -> fade out 0.28..0.40)
  const beat1Opacity = useTransform(smoothP, [0, 0.28, 0.4], [1, 1, 0]);
  const beat1Y = useTransform(smoothP, [0, 0.28, 0.4], [0, 0, -24]);

  // Beat 2 (fade in 0.30..0.42 -> plateau -> fade out 0.64..0.76)
  const beat2Opacity = useTransform(smoothP, [0.3, 0.42, 0.64, 0.76], [0, 1, 1, 0]);
  const beat2Y = useTransform(smoothP, [0.3, 0.42, 0.64, 0.76], [24, 0, 0, -24]);

  // Beat 3 (fade in 0.66..0.78 -> hold cleanly to 1.0)
  const beat3Opacity = useTransform(smoothP, [0.66, 0.78, 1], [0, 1, 1]);
  const beat3Y = useTransform(smoothP, [0.66, 0.78, 1], [24, 0, 0]);

  // Continuous scroll-scrubbed geometry: SVG orbital meridian & iris ring
  const outerRingDraw = useTransform(smoothP, [0, 0.65], [0.18, 1]);
  const innerRingDraw = useTransform(smoothP, [0.2, 0.85], [0.1, 1]);
  const reticleRotate = useTransform(smoothP, [0, 1], [0, 96]);
  const reticleScale = useTransform(smoothP, [0, 0.5, 1], [0.94, 1.05, 1.0]);

  // Continuous clip-path wipe on Beat 2 language spectrum bars
  const wipeRight = useTransform(smoothP, [0.34, 0.62], [100, 0]);
  const spectrumClip = useMotionTemplate`inset(0% ${wipeRight}% 0% 0%)`;

  // Progress indicators for the 3 chapters
  const bar1Scale = useTransform(smoothP, [0, 0.36], [0.15, 1]);
  const bar2Scale = useTransform(smoothP, [0.32, 0.68], [0, 1]);
  const bar3Scale = useTransform(smoothP, [0.66, 1], [0, 1]);

  const topLangs = languageStats.slice(0, 5);
  const safeTotal = Math.max(1, projects.length);
  const demoCount = projects.filter((p) => Boolean(p.demoUrl)).length;

  // Clean static editorial stack on mobile (<1024px) or prefers-reduced-motion
  if (prefersReduced || !isDesktop) {
    return (
      <section
        aria-label="Engineering craft manifesto"
        className="border-b border-hairline bg-canvas-subtle/50 py-14"
      >
        <div className="mx-auto grid w-full max-w-[1280px] gap-8 px-4 sm:px-6 lg:px-10">
          <div className="border-l border-accent pl-4">
            <p className="font-mono text-xs text-accent-soft">01 · Open Source Architecture</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
              {projects.length} open repositories. Zero black boxes.
            </h2>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
              Every tool, MCP server, and web studio ships with public source, reproducible builds,
              and live GitHub telemetry.
            </p>
          </div>
          <div className="border-l border-signal pl-4">
            <p className="font-mono text-xs text-signal">02 · Polyglot Systems</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
              Built across {languageStats.length} languages. Rebuilt until they hold.
            </h2>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
              From TypeScript, Rust, and Go network relays to C++23 DSP and Python agent workflows.
            </p>
          </div>
          <div className="border-l border-positive pl-4">
            <p className="font-mono text-xs text-positive">03 · Verifiable Delivery</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
              {totalStars} stars · {totalDownloads} npm downloads · {demoCount} live demos.
            </h2>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={stageRef}
      aria-label="Scroll-driven engineering observatory"
      className="relative h-[230vh] border-b border-hairline bg-canvas"
    >
      <div className="sticky top-16 flex h-[calc(100svh-4rem)] w-full items-center overflow-hidden">
        {/* Background Atmospheric Radial Light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 62% 58% at 72% 50%, color-mix(in oklch, var(--color-accent) 9%, transparent), transparent 72%), radial-gradient(ellipse 46% 52% at 24% 60%, color-mix(in oklch, var(--color-signal) 7%, transparent), transparent 70%)',
          }}
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] grid-cols-12 items-center gap-12 px-10">
          {/* Left 7 Columns: Overlapping Scroll-Scrubbed Narrative Beats */}
          <div className="relative col-span-7 min-h-[320px]">
            {/* Beat 01 — Greet at p=0 */}
            <motion.div
              style={{ opacity: beat1Opacity, y: beat1Y }}
              className="absolute inset-0 flex flex-col justify-center"
            >
              <p className="font-mono text-xs uppercase tracking-widest text-accent-soft">
                Observatory · Beat 01
              </p>
              <h2 className="mt-3 font-display text-5xl font-bold leading-[1.02] text-ink xl:text-6xl">
                {projects.length} open repositories.
                <span className="block text-accent">Zero black boxes.</span>
              </h2>
              <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-ink-muted">
                Every developer utility, Blender MCP pipeline, and spatial web experiment is
                documented in the open, synchronized automatically from GitHub and npm every six
                hours.
              </p>
            </motion.div>

            {/* Beat 02 — Polyglot Spectrum with Scroll-Scrubbed Clip-Path Wipe */}
            <motion.div
              style={{ opacity: beat2Opacity, y: beat2Y }}
              className="pointer-events-none absolute inset-0 flex flex-col justify-center"
            >
              <p className="font-mono text-xs uppercase tracking-widest text-signal">
                Polyglot Craft · Beat 02
              </p>
              <h2 className="mt-3 font-display text-5xl font-bold leading-[1.02] text-ink xl:text-6xl">
                Built across {languageStats.length} languages.
                <span className="block text-ink-secondary">Rebuilt until they hold.</span>
              </h2>

              <motion.div
                style={{ clipPath: spectrumClip }}
                className="mt-7 flex max-w-xl flex-col gap-3 border-t border-hairline pt-5"
              >
                {topLangs.map((lang) => {
                  const pct = Math.max(8, Math.round((lang.count / safeTotal) * 100));
                  return (
                    <div key={lang.language} className="flex items-center gap-4 font-mono text-xs">
                      <span className="w-24 shrink-0 text-ink-secondary">{lang.language}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-raised">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-accent to-signal"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-16 text-right text-ink-subtle tabular-nums">
                        {lang.count} repos
                      </span>
                    </div>
                  );
                })}
              </motion.div>
            </motion.div>

            {/* Beat 03 — Verifiable Delivery Resolution */}
            <motion.div
              style={{ opacity: beat3Opacity, y: beat3Y }}
              className="absolute inset-0 flex flex-col justify-center"
            >
              <p className="font-mono text-xs uppercase tracking-widest text-positive">
                Verified Telemetry · Beat 03
              </p>
              <h2 className="mt-3 font-display text-5xl font-bold leading-[1.02] text-ink xl:text-6xl">
                Shipped in production.
                <span className="block text-accent">Ready to fork.</span>
              </h2>
              <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-ink-muted">
                {totalStars} verified GitHub stars, {totalDownloads} monthly npm downloads, and{' '}
                {demoCount} live zero-config browser apps. Scroll into the flagship releases below.
              </p>
              <div className="mt-7">
                <button
                  type="button"
                  onClick={onOpenArchive}
                  className="press-tactile inline-flex items-center gap-2 rounded-lg border border-hairline-strong bg-surface px-4 py-2.5 font-mono text-xs font-medium text-accent-soft hover:border-accent hover:text-ink"
                >
                  Inspect full {projects.length}-repo index
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          </div>

          {/* Right 5 Columns: Scroll-Scrubbed Precision Astrolabe Reticle SVG */}
          <div className="col-span-5 flex flex-col items-center justify-center">
            <motion.div
              style={{ scale: reticleScale }}
              className="relative flex aspect-square w-full max-w-[400px] items-center justify-center"
            >
              <motion.svg
                viewBox="0 0 360 360"
                fill="none"
                aria-hidden="true"
                style={{ rotate: reticleRotate }}
                className="h-full w-full"
              >
                {/* Static calibration crosshairs */}
                <line x1="180" y1="16" x2="180" y2="344" stroke="var(--color-hairline)" strokeWidth="1" />
                <line x1="16" y1="180" x2="344" y2="180" stroke="var(--color-hairline)" strokeWidth="1" />
                <circle cx="180" cy="180" r="158" stroke="var(--color-hairline)" strokeWidth="1" strokeDasharray="3 7" />

                {/* Scroll-drawn primary amber meridian */}
                <motion.circle
                  cx="180"
                  cy="180"
                  r="132"
                  stroke="var(--color-accent)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  style={{ pathLength: outerRingDraw }}
                />

                {/* Scroll-drawn secondary cyan orbital ring */}
                <motion.circle
                  cx="180"
                  cy="180"
                  r="92"
                  stroke="var(--color-signal)"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  style={{ pathLength: innerRingDraw }}
                />

                {/* Orbital satellite nodes */}
                <circle cx="180" cy="48" r="4.5" fill="var(--color-accent-soft)" />
                <circle cx="272" cy="180" r="4" fill="var(--color-signal)" />
                <circle cx="114" cy="246" r="3.5" fill="var(--color-positive)" />
              </motion.svg>

              {/* Stationary center emblem */}
              <div className="pointer-events-none absolute flex size-24 flex-col items-center justify-center rounded-full border border-hairline-strong bg-surface/95">
                <Compass className="size-6 text-accent" aria-hidden="true" />
                <span className="mt-1 font-mono text-[10px] text-ink-subtle tabular-nums">
                  {projects.length} NODES
                </span>
              </div>
            </motion.div>

            {/* 3-Beat Scroll Chapter Rail */}
            <div className="mt-6 grid w-full max-w-[340px] grid-cols-3 gap-3 font-mono text-[10px] text-ink-subtle">
              <div>
                <div className="h-[2px] w-full overflow-hidden bg-hairline">
                  <motion.div
                    style={{ scaleX: bar1Scale }}
                    className="h-full origin-left bg-accent"
                  />
                </div>
                <span className="mt-1.5 block">01 · Open</span>
              </div>
              <div>
                <div className="h-[2px] w-full overflow-hidden bg-hairline">
                  <motion.div
                    style={{ scaleX: bar2Scale }}
                    className="h-full origin-left bg-signal"
                  />
                </div>
                <span className="mt-1.5 block">02 · Polyglot</span>
              </div>
              <div>
                <div className="h-[2px] w-full overflow-hidden bg-hairline">
                  <motion.div
                    style={{ scaleX: bar3Scale }}
                    className="h-full origin-left bg-positive"
                  />
                </div>
                <span className="mt-1.5 block">03 · Shipped</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
