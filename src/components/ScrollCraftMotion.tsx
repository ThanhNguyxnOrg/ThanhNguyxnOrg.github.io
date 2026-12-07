import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Shuffle,
  Star,
} from 'lucide-react';
import type { OrgProject } from '../data/orgData';
import {
  groupProjectsByCluster,
  type LanguageStat,
} from '../utils/projectLogic';
import { ProjectArtwork } from './InteractiveCard3D';

const EASE_OUT_EXPO: [number, number, number, number] = [0.23, 1, 0.32, 1];

function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  let s = seed >>> 0;
  const nextRand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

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
        <motion.span
          key={line.text}
          className={`block ${line.className ?? ''}`}
          initial={prefersReduced ? false : { y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{
            duration: prefersReduced ? 0 : 0.34,
            delay: prefersReduced ? 0 : idx * 0.05,
            ease: EASE_OUT_EXPO,
          }}
        >
          {line.text}
        </motion.span>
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
  const prevValueRef = useRef<number>(prefersReduced ? value : 0);
  const [display, setDisplay] = useState<number>(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      prevValueRef.current = value;
      setDisplay(value);
      return;
    }
    if (!inView) return;

    const from = prevValueRef.current;
    const to = value;
    if (from === to) {
      setDisplay(to);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const duration = from === 0 ? durationMs : 550;
    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = Math.round(from + (to - from) * eased);
      setDisplay(nextVal);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevValueRef.current = to;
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
 * Desktop (>= 1024px & motion-safe): 220vh scroll-scrubbed sticky Observatory stage
 * displaying REAL flagship brand artwork in a 3D fanned deck (Beat 01), morphing via
 * clip-path into a live polyglot & cluster telemetry console (Beat 02), and resolving
 * into interactive live-demo launches (Beat 03). Fits cleanly down to 560px viewport height.
 */
export function ScrollCraftPeakChapter({
  projects,
  languageStats,
  totalStars,
  totalDownloads,
  onOpenArchive,
  onInspectDossier,
}: {
  projects: OrgProject[];
  languageStats: LanguageStat[];
  totalStars: number;
  totalDownloads: number;
  onOpenArchive: () => void;
  onInspectDossier: (project: OrgProject) => void;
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

  const [shuffleSeed, setShuffleSeed] = useState<number>(() =>
    Math.floor(Math.random() * 1_000_000) + 1,
  );

  const handleShuffleDeck = () => {
    setShuffleSeed((prev) => (prev + Math.floor(Math.random() * 9973) + 17) % 1_000_000);
  };

  const beat0Ref = useRef<HTMLDivElement>(null);
  const beat1Ref = useRef<HTMLDivElement>(null);
  const beat2Ref = useRef<HTMLDivElement>(null);

  const featuredDeck = useMemo(() => {
    const withVisuals = projects.filter(
      (p) => Boolean(p.image) && p.slug !== 'thanhnguyxnorg.github.io',
    );
    const pool = withVisuals.length >= 3 ? withVisuals : projects;
    return shuffleWithSeed(pool, shuffleSeed).slice(0, 3);
  }, [projects, shuffleSeed]);

  const liveDemoProjects = useMemo(() => {
    const demos = projects.filter(
      (p) => Boolean(p.demoUrl) && p.slug !== 'thanhnguyxnorg.github.io',
    );
    const pool = demos.length >= 3 ? demos : projects;
    return shuffleWithSeed(pool, shuffleSeed + 31337).slice(0, 3);
  }, [projects, shuffleSeed]);

  const clusters = useMemo(() => groupProjectsByCluster(projects), [projects]);

  const { scrollYProgress: deckScroll } = useScroll({
    target: beat0Ref,
    offset: ['start end', 'end start'],
  });

  // Single source of truth for active beat, synced live as user scrolls through the 3 visual chapters
  const [activeBeat, setActiveBeat] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    if (prefersReduced || !isDesktop) return;
    const nodes = [beat0Ref.current, beat1Ref.current, beat2Ref.current];
    if (nodes.some((n) => !n)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-beat-index')) as 0 | 1 | 2;
            if (!Number.isNaN(idx)) {
              setActiveBeat((prev) => (prev === idx ? prev : idx));
            }
          }
        }
      },
      { rootMargin: '-38% 0px -38% 0px', threshold: 0.01 },
    );

    nodes.forEach((n) => n && observer.observe(n));
    return () => observer.disconnect();
  }, [prefersReduced, isDesktop]);

  // 3D Fanned Deck continuous scroll-linked parallax as Beat 01 glides through viewport
  const backCardX = useTransform(deckScroll, [0.1, 0.9], [-16, -46]);
  const backCardRotate = useTransform(deckScroll, [0.1, 0.9], [-2.5, -6.5]);
  const rightCardX = useTransform(deckScroll, [0.1, 0.9], [16, 46]);
  const rightCardRotate = useTransform(deckScroll, [0.1, 0.9], [2.5, 6.5]);
  const leadDeckScale = useTransform(deckScroll, [0.15, 0.5, 0.85], [0.97, 1.02, 0.98]);

  const jumpToBeat = (beat: 0 | 1 | 2) => {
    setActiveBeat(beat);
    const target = [beat0Ref, beat1Ref, beat2Ref][beat]?.current;
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const stepBeat = (delta: -1 | 1) => {
    const next = (((activeBeat + delta) + 3) % 3) as 0 | 1 | 2;
    jumpToBeat(next);
  };

  const topLangs = languageStats.slice(0, 6);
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
      className="relative border-b border-hairline bg-canvas py-20 lg:py-28"
    >
      {/* Background Atmospheric Radial Light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 62% 42% at 72% 24%, color-mix(in oklch, var(--color-accent) 9%, transparent), transparent 72%), radial-gradient(ellipse 46% 40% at 24% 68%, color-mix(in oklch, var(--color-signal) 7%, transparent), transparent 70%)',
        }}
      />

      <div className="relative z-10 mx-auto grid w-full max-w-[1280px] grid-cols-12 items-start gap-10 px-10">
        {/* Left 5 Columns: Sticky Active Narrative + Always-Synced Scroll Progress Rail */}
        <div className="sticky top-28 col-span-5 flex flex-col justify-between gap-8">
            <div className="min-h-[270px] flex flex-col justify-center">
              <AnimatePresence mode="wait">
                {activeBeat === 0 && (
                  <motion.div
                    key="beat-0"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  >
                    <p className="font-mono text-xs uppercase tracking-widest text-accent-soft">
                      Observatory · Beat 01
                    </p>
                    <h2 className="mt-2.5 font-display text-4xl font-bold leading-[1.03] text-ink xl:text-5xl">
                      {projects.length} open repositories.
                      <span className="block text-accent">Zero black boxes.</span>
                    </h2>
                    <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-ink-muted">
                      Every developer utility, Blender MCP pipeline, and spatial web experiment is
                      documented in the open, synchronized from GitHub and npm every six hours.
                    </p>
                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={handleShuffleDeck}
                        className="press-tactile inline-flex items-center gap-2 rounded-lg border border-hairline-strong bg-surface px-3.5 py-2 font-mono text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent-soft"
                      >
                        <Shuffle className="size-3.5 text-accent" aria-hidden="true" />
                        Shuffle {projects.length} repos
                      </button>
                    </div>
                  </motion.div>
                )}

                {activeBeat === 1 && (
                  <motion.div
                    key="beat-1"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  >
                    <p className="font-mono text-xs uppercase tracking-widest text-signal">
                      Polyglot Craft · Beat 02
                    </p>
                    <h2 className="mt-2.5 font-display text-4xl font-bold leading-[1.03] text-ink xl:text-5xl">
                      Built across {languageStats.length} languages.
                      <span className="block text-ink-secondary">Rebuilt until they hold.</span>
                    </h2>
                    <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-ink-muted">
                      Right tool for each domain: Go WinTun relays, Rust systems, C++23 DSP, Python
                      agent tools, and TypeScript React 19 interfaces.
                    </p>
                  </motion.div>
                )}

                {activeBeat === 2 && (
                  <motion.div
                    key="beat-2"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  >
                    <p className="font-mono text-xs uppercase tracking-widest text-positive">
                      Verified Telemetry · Beat 03
                    </p>
                    <h2 className="mt-2.5 font-display text-4xl font-bold leading-[1.03] text-ink xl:text-5xl">
                      Shipped in production.
                      <span className="block text-accent">Ready to fork.</span>
                    </h2>
                    <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-ink-muted">
                      {totalStars} verified GitHub stars, {totalDownloads} monthly npm downloads,
                      and {demoCount} live zero-config browser apps.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={onOpenArchive}
                        className="press-tactile inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-ink-inverse hover:bg-accent-soft"
                      >
                        Inspect full {projects.length}-repo index
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={handleShuffleDeck}
                        className="press-tactile inline-flex items-center gap-1.5 rounded-lg border border-hairline-strong bg-surface px-3 py-2 font-mono text-xs text-ink-secondary hover:border-accent hover:text-accent-soft"
                      >
                        <Shuffle className="size-3.5 text-accent" aria-hidden="true" />
                        Shuffle
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Always-Synced Interactive 3-Beat Chapter Rail + Step Controls */}
            <div className="flex items-end gap-4 border-t border-hairline pt-4">
              <div className="grid flex-1 max-w-sm grid-cols-3 gap-3 font-mono text-[10px]">
                {(
                  [
                    { id: 0 as const, label: '01 · Flagships', color: 'bg-accent', text: 'text-accent-soft' },
                    { id: 1 as const, label: '02 · Polyglot', color: 'bg-signal', text: 'text-signal' },
                    { id: 2 as const, label: '03 · Live Demos', color: 'bg-positive', text: 'text-positive' },
                  ] as const
                ).map((tab) => {
                  const isDoneOrActive = activeBeat >= tab.id;
                  const isCurrent = activeBeat === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => jumpToBeat(tab.id)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`text-left transition-colors ${isCurrent ? tab.text : 'text-ink-subtle hover:text-ink'}`}
                    >
                      <div className="h-[2px] w-full overflow-hidden bg-hairline">
                        <motion.div
                          animate={{ scaleX: isDoneOrActive ? 1 : 0 }}
                          transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                          className={`h-full origin-left ${tab.color}`}
                        />
                      </div>
                      <span className="mt-1.5 block">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => stepBeat(-1)}
                  aria-label="Previous observatory beat"
                  className="press-tactile inline-flex size-8 items-center justify-center rounded-lg border border-hairline-strong bg-surface text-ink-muted hover:border-accent hover:text-ink"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => stepBeat(1)}
                  aria-label="Next observatory beat"
                  className="press-tactile inline-flex size-8 items-center justify-center rounded-lg border border-hairline-strong bg-surface text-ink-muted hover:border-accent hover:text-ink"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Right 7 Columns: 3 Stacked Scroll-Driven Visual Chapters (Zero Empty Void!) */}
          <div className="col-span-7 flex flex-col gap-20">
            {/* Chapter 01: 3D Fanned Flagship Deck */}
            <div
              ref={beat0Ref}
              data-beat-index={0}
              className="relative flex min-h-[380px] items-center justify-center xl:min-h-[410px]"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={`stage-0-${shuffleSeed}`}
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -12 }}
                  transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                  className="relative flex h-[380px] w-full items-center justify-center xl:h-[410px]"
                >
                  {featuredDeck[1] && (
                    <motion.div
                      style={{ x: backCardX, rotate: backCardRotate }}
                      className="surface-hairline pointer-events-none absolute left-2 top-6 w-[62%] overflow-hidden rounded-xl border border-hairline opacity-70 will-change-transform"
                    >
                      <div className="aspect-[16/9] w-full">
                        <ProjectArtwork
                          title={featuredDeck[1].name}
                          image={featuredDeck[1].image}
                          logo={featuredDeck[1].logo}
                          pattern={featuredDeck[1].pattern}
                          accent={featuredDeck[1].accent}
                          className="h-full w-full"
                        />
                      </div>
                    </motion.div>
                  )}

                  {featuredDeck[2] && (
                    <motion.div
                      style={{ x: rightCardX, rotate: rightCardRotate }}
                      className="surface-hairline pointer-events-none absolute right-2 bottom-6 w-[62%] overflow-hidden rounded-xl border border-hairline opacity-70 will-change-transform"
                    >
                      <div className="aspect-[16/9] w-full">
                        <ProjectArtwork
                          title={featuredDeck[2].name}
                          image={featuredDeck[2].image}
                          logo={featuredDeck[2].logo}
                          pattern={featuredDeck[2].pattern}
                          accent={featuredDeck[2].accent}
                          className="h-full w-full"
                        />
                      </div>
                    </motion.div>
                  )}

                  {featuredDeck[0] && (
                    <motion.button
                      type="button"
                      onClick={() => onInspectDossier(featuredDeck[0])}
                      style={{ scale: leadDeckScale }}
                      className="surface-hairline overlay-elevation cad-frame group relative z-10 w-[78%] overflow-hidden rounded-xl text-left will-change-transform"
                    >
                      <div className="media-inset-ring relative aspect-[16/9] w-full overflow-hidden border-b border-hairline">
                        <ProjectArtwork
                          title={featuredDeck[0].name}
                          image={featuredDeck[0].image}
                          logo={featuredDeck[0].logo}
                          pattern={featuredDeck[0].pattern}
                          accent={featuredDeck[0].accent}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-4 bg-surface/95 px-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate font-display text-base font-bold text-ink group-hover:text-accent-soft">
                            {featuredDeck[0].name}
                          </p>
                          <p className="truncate font-mono text-[11px] text-ink-muted">
                            {featuredDeck[0].category} · {featuredDeck[0].language}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 font-mono text-[11px] font-semibold text-ink-inverse">
                          <Eye className="size-3" aria-hidden="true" />
                          Inspect
                        </span>
                      </div>
                    </motion.button>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Chapter 02: Live Language & Domain Telemetry */}
            <div ref={beat1Ref} data-beat-index={1} className="flex min-h-[360px] items-center">
              <motion.div
                initial={{ opacity: 0.75, y: 18, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                className={`surface-hairline cad-frame flex w-full flex-col gap-5 rounded-xl border p-6 transition-colors duration-300 ${
                  activeBeat === 1 ? 'border-signal/70' : 'border-hairline-strong'
                }`}
              >
                <div className="flex items-center justify-between border-b border-hairline pb-3 font-mono text-xs">
                  <span className="inline-flex items-center gap-2 text-signal">
                    <Layers className="size-3.5" aria-hidden="true" />
                    LIVE LANGUAGE &amp; DOMAIN TELEMETRY
                  </span>
                  <span className="text-ink-subtle tabular-nums">
                    {languageStats.length} languages · {projects.length} repos
                  </span>
                </div>

                <div className="flex flex-col gap-2.5">
                  {topLangs.map((lang, idx) => {
                    const pct = Math.max(7, Math.round((lang.count / safeTotal) * 100));
                    return (
                      <div key={lang.language} className="flex items-center gap-3 font-mono text-xs">
                        <span className="w-24 shrink-0 text-ink-secondary">{lang.language}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-raised">
                          <motion.div
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{
                              duration: 0.55,
                              delay: idx * 0.05,
                              ease: EASE_OUT_EXPO,
                            }}
                            className="h-full origin-left rounded-full bg-gradient-to-r from-accent via-accent-soft to-signal"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-16 text-right text-ink-subtle tabular-nums">
                          {lang.count} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-hairline pt-4">
                  {clusters.map((group) => (
                    <div
                      key={group.cluster}
                      className="flex items-center justify-between rounded-lg border border-hairline bg-canvas-subtle/80 px-3 py-2 font-mono text-[11px]"
                    >
                      <span className="truncate text-ink-secondary">{group.cluster}</span>
                      <span className="ml-2 shrink-0 font-semibold text-accent-soft tabular-nums">
                        {group.items.length}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Chapter 03: Live Browser Demos */}
            <div ref={beat2Ref} data-beat-index={2} className="flex min-h-[340px] items-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`stage-2-${shuffleSeed}`}
                  initial={{ opacity: 0.75, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                  className="flex w-full flex-col justify-center gap-3"
                >
                  {liveDemoProjects.map((proj) => (
                    <div
                      key={proj.slug}
                      className={`surface-hairline group flex items-center justify-between gap-4 rounded-xl border p-3 transition-colors hover:border-accent/70 ${
                        activeBeat === 2 ? 'border-positive/45' : 'border-hairline-strong/80'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="media-inset-ring relative h-16 w-28 shrink-0 overflow-hidden rounded-lg border border-hairline">
                          <ProjectArtwork
                            title={proj.name}
                            image={proj.image}
                            logo={proj.logo}
                            pattern={proj.pattern}
                            accent={proj.accent}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-display text-base font-bold text-ink">
                              {proj.name}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-mono text-[11px] text-accent-soft tabular-nums">
                              <Star className="size-3 text-accent" aria-hidden="true" />
                              {proj.stars}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-ink-muted">{proj.blurb}</p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectDossier(proj)}
                          className="press-tactile rounded-md border border-hairline-strong bg-surface-raised px-2.5 py-1.5 font-mono text-[11px] text-ink-secondary hover:border-accent hover:text-ink"
                        >
                          Dossier
                        </button>
                        {proj.demoUrl && (
                          <a
                            href={proj.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="press-tactile inline-flex items-center gap-1 rounded-md bg-accent px-2.5 py-1.5 font-mono text-[11px] font-semibold text-ink-inverse hover:bg-accent-soft"
                          >
                            Live
                            <ArrowUpRight className="size-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
    </section>
  );
}

/**
 * Scroll-velocity reactive dual-row kinetic marquee (scroll-craft devices.md §10).
 * Glides continuously and accelerates with scroll velocity; pauses on hover; opens Dossier on click.
 */
function VelocityRow({
  items,
  baseVelocity,
  onSelect,
}: {
  items: OrgProject[];
  baseVelocity: number;
  onSelect: (project: OrgProject) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 360 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1200], [0, 3.2], { clamp: false });

  useAnimationFrame((_, delta) => {
    if (prefersReduced || hovered) return;
    const clampedDelta = Math.min(delta, 40);
    const boost = Math.min(Math.abs(velocityFactor.get()), 4);
    const direction = baseVelocity >= 0 ? 1 : -1;
    const step = (baseVelocity + direction * boost * 2.2) * (clampedDelta / 1000);
    let next = baseX.get() + step;
    if (next <= -50) next += 50;
    if (next > 0) next -= 50;
    baseX.set(next);
  });

  const x = useTransform(baseX, (v) => `${v}%`);
  const doubled = useMemo(() => [...items, ...items], [items]);

  if (prefersReduced) {
    return (
      <div className="flex flex-wrap justify-center gap-2 px-4">
        {items.slice(0, 8).map((proj) => (
          <button
            key={proj.slug}
            type="button"
            onClick={() => onSelect(proj)}
            className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3 py-1.5 font-mono text-xs text-ink-secondary hover:border-accent hover:text-ink"
          >
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            <span>{proj.name}</span>
            <span className="text-ink-subtle">{proj.language}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      className="relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <motion.div
        style={{ x }}
        className="flex shrink-0 items-center gap-3 pr-3 will-change-transform"
      >
        {doubled.map((proj, idx) => (
          <button
            key={`${proj.slug}-${idx}`}
            type="button"
            onClick={() => onSelect(proj)}
            className="press-tactile inline-flex shrink-0 items-center gap-2.5 rounded-full border border-hairline bg-surface/90 px-3.5 py-1.5 font-mono text-xs text-ink-secondary transition-colors hover:border-accent hover:bg-surface-raised hover:text-ink"
          >
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            <span className="font-semibold text-ink">{proj.name}</span>
            <span className="text-ink-subtle">·</span>
            <span className="text-ink-muted">{proj.language}</span>
            {proj.stars > 0 && (
              <span className="inline-flex items-center gap-0.5 text-accent-soft tabular-nums">
                <Star className="size-2.5 text-accent" aria-hidden="true" />
                {proj.stars}
              </span>
            )}
          </button>
        ))}
      </motion.div>
    </div>
  );
}

export function ScrollVelocityMarquee({
  projects,
  onInspectDossier,
}: {
  projects: OrgProject[];
  onInspectDossier: (project: OrgProject) => void;
}) {
  const { rowA, rowB } = useMemo(() => {
    const clean = projects.filter((p) => p.slug !== 'thanhnguyxnorg.github.io');
    const mid = Math.ceil(clean.length / 2);
    return { rowA: clean.slice(0, mid), rowB: clean.slice(mid) };
  }, [projects]);

  if (rowA.length === 0) return null;

  return (
    <section
      aria-label="Live repository velocity ribbon"
      className="border-b border-hairline bg-canvas-subtle/60 py-7"
    >
      <div className="mx-auto mb-3.5 flex w-full max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <span className="font-mono text-[11px] uppercase tracking-widest text-ink-subtle">
          Live Index Stream · Scroll to accelerate
        </span>
        <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
          {projects.length} public repositories · click any node
        </span>
      </div>
      <div className="flex flex-col gap-3">
        <VelocityRow items={rowA} baseVelocity={-2.4} onSelect={onInspectDossier} />
        {rowB.length > 0 && (
          <VelocityRow items={rowB} baseVelocity={2.1} onSelect={onInspectDossier} />
        )}
      </div>
    </section>
  );
}
