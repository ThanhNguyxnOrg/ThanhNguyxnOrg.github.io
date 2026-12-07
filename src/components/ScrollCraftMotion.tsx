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
  useMotionValueEvent,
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
  Star,
} from 'lucide-react';
import type { OrgProject } from '../data/orgData';
import type { LanguageStat } from '../utils/projectLogic';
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
 * THE ONE ENGINEERED PEAK: Zero-Sticky, Zero-Void Scroll-Driven 3D Repo Deck.
 * Draws 6 randomized repositories from the full live catalog on every visit (plus Shuffle).
 * Scrolling through the section smoothly cycles the active repo in sync with the 3D fanned
 * deck and left editorial specimen — zero `position: sticky` traps and zero blank voids.
 */
export function ScrollCraftPeakChapter({
  projects,
  languageStats: _languageStats,
  totalStars: _totalStars,
  totalDownloads: _totalDownloads,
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
  const stageRef = useRef<HTMLElement>(null);

  const [shuffleSeed] = useState<number>(() =>
    Math.floor(Math.random() * 1_000_000) + 1,
  );
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [manualOverride, setManualOverride] = useState<boolean>(false);

  const deck = useMemo(() => {
    const clean = projects.filter((p) => p.slug !== 'thanhnguyxnorg.github.io');
    const withVisuals = clean.filter((p) => Boolean(p.image));
    const pool = withVisuals.length >= 6 ? withVisuals : clean.length > 0 ? clean : projects;
    return shuffleWithSeed(pool, shuffleSeed).slice(0, Math.min(6, pool.length));
  }, [projects, shuffleSeed]);

  const deckLen = Math.max(1, deck.length);

  // Preload all 6 randomized deck images so scroll-driven flips are 0ms instant
  useEffect(() => {
    if (typeof window === 'undefined') return;
    deck.forEach((repo) => {
      if (repo.image) {
        const img = new window.Image();
        img.src = repo.image;
      }
    });
  }, [deck]);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start 85%', 'end 15%'],
  });

  // Scroll drives repo switching automatically as you glide through the section
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (prefersReduced || manualOverride || deckLen <= 1) return;
    const clamped = Math.max(0, Math.min(0.999, (v - 0.1) / 0.8));
    const nextIdx = Math.min(deckLen - 1, Math.floor(clamped * deckLen));
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  // Reset manual override once user scrolls outside the section so scroll-driving resumes naturally
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (manualOverride && (v <= 0.02 || v >= 0.98)) {
      setManualOverride(false);
    }
  });

  // Continuous GPU scroll-linked 3D fan spread
  const leftCardX = useTransform(scrollYProgress, [0, 1], [-18, -42]);
  const leftCardRotate = useTransform(scrollYProgress, [0, 1], [-3, -6]);
  const rightCardX = useTransform(scrollYProgress, [0, 1], [18, 42]);
  const rightCardRotate = useTransform(scrollYProgress, [0, 1], [3, 6]);
  const leadScale = useTransform(scrollYProgress, [0.1, 0.5, 0.9], [0.97, 1.02, 0.98]);

  const selectIndex = (idx: number) => {
    setActiveIndex(((idx % deckLen) + deckLen) % deckLen);
    setManualOverride(true);
  };

  const currentRepo = deck[activeIndex] ?? deck[0];
  const prevRepo = deck[(activeIndex - 1 + deckLen) % deckLen];
  const nextRepo = deck[(activeIndex + 1) % deckLen];

  if (!currentRepo) return null;

  const handlePointerMoveStage = (e: MouseEvent<HTMLElement>) => {
    if (prefersReduced || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    stageRef.current.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    stageRef.current.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  return (
    <section
      ref={stageRef}
      onMouseMove={handlePointerMoveStage}
      aria-label="Scroll-driven repository showcase"
      className="relative overflow-x-clip border-b border-hairline bg-canvas py-16 lg:py-20"
    >
      {/* Interactive Cursor Spotlight + Atmospheric Radial Light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(560px circle at var(--spot-x, 72%) var(--spot-y, 50%), color-mix(in oklch, var(--color-accent) 11%, transparent), transparent 68%), radial-gradient(ellipse 46% 52% at 22% 58%, color-mix(in oklch, var(--color-signal) 6%, transparent), transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto grid w-full max-w-[1280px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-10">
        {/* Left 5 Columns: Live Synced Active Repo Specimen */}
        <div className="flex flex-col justify-between gap-7 lg:col-span-5">
          <div className="min-h-[250px] flex flex-col justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentRepo.slug}-${shuffleSeed}`}
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              >
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-accent-soft">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <span className="size-1.5 rounded-full bg-accent motion-safe:animate-pulse" aria-hidden="true" />
                    {String(activeIndex + 1).padStart(2, '0')} / {String(deckLen).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true" className="text-ink-subtle">
                    ·
                  </span>
                  <span>{currentRepo.category}</span>
                  <span aria-hidden="true" className="text-ink-subtle">
                    ·
                  </span>
                  <span className="text-signal">{currentRepo.language}</span>
                  {currentRepo.stars > 0 && (
                    <span className="inline-flex items-center gap-1 text-accent-soft tabular-nums">
                      <Star className="size-3 text-accent" aria-hidden="true" />
                      {currentRepo.stars}
                    </span>
                  )}
                </div>

                <h2 className="mt-2.5 font-display text-3xl font-bold leading-[1.06] text-ink sm:text-4xl xl:text-5xl">
                  {currentRepo.name}
                </h2>

                <p className="mt-3.5 max-w-[46ch] text-sm leading-relaxed text-ink-muted sm:text-base">
                  {currentRepo.blurb}
                </p>

                {currentRepo.topics.length > 0 && (
                  <p className="mt-3 font-mono text-[11px] text-ink-subtle">
                    {currentRepo.topics.slice(0, 4).join(' · ')}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onInspectDossier(currentRepo)}
                    className="press-tactile inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-ink-inverse hover:bg-accent-soft"
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    View Dossier
                  </button>
                  {currentRepo.demoUrl ? (
                    <a
                      href={currentRepo.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press-tactile inline-flex items-center gap-1.5 rounded-lg border border-hairline-strong bg-surface px-3.5 py-2 font-mono text-xs font-medium text-ink-secondary hover:border-accent hover:text-ink"
                    >
                      Live Demo
                      <ArrowUpRight className="size-3.5 text-accent" aria-hidden="true" />
                    </a>
                  ) : (
                    <a
                      href={currentRepo.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press-tactile inline-flex items-center gap-1.5 rounded-lg border border-hairline-strong bg-surface px-3.5 py-2 font-mono text-xs font-medium text-ink-secondary hover:border-accent hover:text-ink"
                    >
                      GitHub Repo
                      <ArrowUpRight className="size-3.5 text-accent" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* 6-Repo Scroll Progress Rail + Step Controls */}
          <div className="flex flex-col gap-3 border-t border-hairline pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="grid flex-1 grid-cols-6 gap-1.5">
                {deck.map((repo, idx) => {
                  const isCurrent = idx === activeIndex;
                  const isDone = idx <= activeIndex;
                  return (
                    <button
                      key={repo.slug}
                      type="button"
                      onClick={() => selectIndex(idx)}
                      aria-label={`Show ${repo.name} (${idx + 1} of ${deckLen})`}
                      aria-current={isCurrent ? 'step' : undefined}
                      className="group py-1.5 text-left"
                    >
                      <div className="h-[3px] w-full overflow-hidden rounded-full bg-hairline">
                        <motion.div
                          animate={{ scaleX: isDone ? 1 : 0 }}
                          transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                          className={`h-full origin-left rounded-full ${
                            isCurrent ? 'bg-accent' : 'bg-signal/75'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => selectIndex(activeIndex - 1)}
                  aria-label="Previous repository"
                  className="press-tactile inline-flex size-8 items-center justify-center rounded-lg border border-hairline-strong bg-surface text-ink-muted hover:border-accent hover:text-ink"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => selectIndex(activeIndex + 1)}
                  aria-label="Next repository"
                  className="press-tactile inline-flex size-8 items-center justify-center rounded-lg border border-hairline-strong bg-surface text-ink-muted hover:border-accent hover:text-ink"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between font-mono text-[11px] text-ink-subtle">
              <span>Scroll page or click cards to cycle · randomized per visit</span>
              <button
                type="button"
                onClick={onOpenArchive}
                className="inline-flex items-center gap-1 text-accent-soft transition-colors hover:text-ink"
              >
                All {projects.length}
                <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Right 7 Columns: 3D Fanned Interactive Repo Deck */}
        <div className="relative flex h-[320px] items-center justify-center sm:h-[370px] lg:col-span-7 xl:h-[410px]">
          {prevRepo && prevRepo.slug !== currentRepo.slug && (
            <motion.button
              type="button"
              onClick={() => selectIndex(activeIndex - 1)}
              aria-label={`Switch to previous repository ${prevRepo.name}`}
              style={prefersReduced ? undefined : { x: leftCardX, rotate: leftCardRotate }}
              className="surface-hairline hidden sm:block absolute left-2 top-6 w-[60%] overflow-hidden rounded-xl border border-hairline opacity-65 transition-opacity hover:opacity-90 will-change-transform"
            >
              <div className="aspect-[2/1] w-full">
                <ProjectArtwork
                  title={prevRepo.name}
                  image={prevRepo.image}
                  logo={prevRepo.logo}
                  pattern={prevRepo.pattern}
                  accent={prevRepo.accent}
                  className="h-full w-full"
                />
              </div>
            </motion.button>
          )}

          {nextRepo && nextRepo.slug !== currentRepo.slug && (
            <motion.button
              type="button"
              onClick={() => selectIndex(activeIndex + 1)}
              aria-label={`Switch to next repository ${nextRepo.name}`}
              style={prefersReduced ? undefined : { x: rightCardX, rotate: rightCardRotate }}
              className="surface-hairline hidden sm:block absolute right-2 bottom-6 w-[60%] overflow-hidden rounded-xl border border-hairline opacity-65 transition-opacity hover:opacity-90 will-change-transform"
            >
              <div className="aspect-[2/1] w-full">
                <ProjectArtwork
                  title={nextRepo.name}
                  image={nextRepo.image}
                  logo={nextRepo.logo}
                  pattern={nextRepo.pattern}
                  accent={nextRepo.accent}
                  className="h-full w-full"
                />
              </div>
            </motion.button>
          )}

          <AnimatePresence mode="wait">
            <motion.button
              key={`${currentRepo.slug}-${shuffleSeed}`}
              type="button"
              onClick={() => onInspectDossier(currentRepo)}
              initial={prefersReduced ? false : { opacity: 0, scale: 0.94, y: 12, rotate: -1.5 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, scale: 0.94, y: -12, rotate: 1.5 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              style={prefersReduced ? undefined : { scale: leadScale }}
              className="surface-hairline overlay-elevation cad-frame group relative z-10 w-full max-w-[540px] overflow-hidden rounded-xl text-left will-change-transform sm:w-[78%]"
            >
              <div className="media-inset-ring relative aspect-[2/1] w-full overflow-hidden border-b border-hairline">
                <ProjectArtwork
                  title={currentRepo.name}
                  image={currentRepo.image}
                  logo={currentRepo.logo}
                  pattern={currentRepo.pattern}
                  accent={currentRepo.accent}
                  className="h-full w-full"
                />
              </div>
              <div className="flex items-center justify-between gap-4 bg-surface/95 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-bold text-ink group-hover:text-accent-soft">
                    {currentRepo.name}
                  </p>
                  <p className="truncate font-mono text-[11px] text-ink-muted">
                    {currentRepo.category} · {currentRepo.language}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-hairline-strong bg-surface-raised text-ink-muted transition-colors group-hover:border-accent group-hover:text-accent-soft"
                >
                  <ArrowUpRight className="size-3.5" />
                </span>
              </div>
            </motion.button>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

/**
 * Scroll-velocity reactive dual-row kinetic marquee (scroll-craft devices.md §10).
 * Glides continuously while in view and accelerates with scroll velocity; pauses on hover.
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
  const rowRef = useRef<HTMLDivElement>(null);
  const isRowInView = useInView(rowRef, { amount: 0.05 });
  const [hovered, setHovered] = useState(false);
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 360 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1200], [0, 3.2], { clamp: false });

  useAnimationFrame((_, delta) => {
    if (prefersReduced || hovered || !isRowInView) return;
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
      ref={rowRef}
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

/**
 * Scroll-scrubbed Word Highlight Statement (taste-skill moments.md: word-highlight).
 * Each word illuminates from muted graphite to crisp bone/emerald ink directly tied to scroll.
 */
function HighlightWord({
  word,
  accent,
  progress,
  start,
  end,
  prefersReduced,
}: {
  word: string;
  accent?: boolean;
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
  start: number;
  end: number;
  prefersReduced: boolean;
}) {
  const opacity = useTransform(progress, [start, end], [0.22, 1]);
  return (
    <motion.span
      style={prefersReduced ? undefined : { opacity }}
      className={`inline-block mr-[0.28em] will-change-transform ${
        accent ? 'text-accent' : 'text-ink'
      }`}
    >
      {word}
    </motion.span>
  );
}

export function WordHighlightManifesto({
  repoCount,
  languageCount,
}: {
  repoCount: number;
  languageCount: number;
}) {
  const prefersReduced = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 86%', 'end 44%'],
  });

  const words = useMemo(
    () => [
      { text: `${repoCount}` , accent: true },
      { text: 'repositories' },
      { text: 'across' },
      { text: `${languageCount}` , accent: true },
      { text: 'languages' },
      { text: '—' },
      { text: 'built' },
      { text: 'in' },
      { text: 'the' },
      { text: 'open,', accent: true },
      { text: 'documented' },
      { text: 'without' },
      { text: 'shortcuts,' },
      { text: 'and' },
      { text: 'rebuilt' },
      { text: 'until' },
      { text: 'they' },
      { text: 'hold.', accent: true },
    ],
    [repoCount, languageCount],
  );

  return (
    <section
      ref={containerRef}
      aria-label="Engineering craft manifesto"
      className="border-b border-hairline bg-canvas-subtle py-20 md:py-28"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-10">
        <p className="font-mono text-xs text-accent-soft">Engineering Thesis</p>
        <p className="mt-5 max-w-[26ch] font-display text-3xl font-bold leading-[1.14] tracking-tight sm:text-4xl md:text-5xl lg:text-[3.25rem]">
          {words.map((w, idx) => {
            const start = (idx / words.length) * 0.78;
            const end = Math.min(1, start + 0.18);
            return (
              <HighlightWord
                key={`${w.text}-${idx}`}
                word={w.text}
                accent={w.accent}
                progress={scrollYProgress}
                start={start}
                end={end}
                prefersReduced={prefersReduced}
              />
            );
          })}
        </p>
      </div>
    </section>
  );
}

/**
 * Scroll-assembled Closing Architectural Wordmark (taste-skill moments.md: letters-assemble).
 * Letters glide from subtle staggered offsets into crisp lockstep as you reach the footer.
 */
function AssembledLetter({
  char,
  index,
  total,
  progress,
  prefersReduced,
}: {
  char: string;
  index: number;
  total: number;
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
  prefersReduced: boolean;
}) {
  const direction = index % 2 === 0 ? 1 : -1;
  const centerDist = Math.abs(index - (total - 1) / 2) / Math.max(1, total / 2);
  const startY = direction * (16 + centerDist * 22);
  const y = useTransform(progress, [0, 0.85], [startY, 0]);
  const opacity = useTransform(progress, [0, 0.75], [0.18, 1]);

  return (
    <motion.span
      style={prefersReduced ? undefined : { y, opacity }}
      className="inline-block will-change-transform"
    >
      {char}
    </motion.span>
  );
}

export function ScrollScrubbedClosingWordmark() {
  const prefersReduced = Boolean(useReducedMotion());
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 95%', 'end 75%'],
  });
  const letters = 'THANHNGUYXNORG'.split('');

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="overflow-hidden border-t border-hairline bg-canvas-subtle/60 py-10 sm:py-14"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center justify-center px-4 sm:px-6 lg:px-10">
        <div className="flex select-none items-center justify-center font-display text-[clamp(2.25rem,8.4vw,7.25rem)] font-bold leading-none tracking-[-0.04em] text-ink/90">
          {letters.map((char, idx) => (
            <AssembledLetter
              key={`${char}-${idx}`}
              char={char}
              index={idx}
              total={letters.length}
              progress={scrollYProgress}
              prefersReduced={prefersReduced}
            />
          ))}
        </div>
        <motion.div
          style={prefersReduced ? undefined : { scaleX: scrollYProgress }}
          className="mt-5 h-[2px] w-full max-w-md origin-center rounded-full bg-gradient-to-r from-transparent via-accent to-transparent will-change-transform"
        />
      </div>
    </div>
  );
}
