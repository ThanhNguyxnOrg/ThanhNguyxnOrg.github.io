/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { LayoutGroup, MotionConfig, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Database,
  ExternalLink,
  Eye,
  Layers,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { computeLanguageBreakdown } from './utils/projectLogic';
import { ORG_METADATA, type OrgProject } from './data/orgData';
import {
  getInitialSyncState,
  performLiveOrgSync,
  type SyncTelemetryState,
} from './utils/liveSync';
import FeaturedSection from './components/FeaturedSection';
import JourneyAndStackSection from './components/JourneyAndStackSection';
import ExplorerAndEcosystemSection from './components/ExplorerAndEcosystemSection';
import ProjectDossierModal from './components/ProjectDossierModal';
import CommandPaletteModal from './components/CommandPaletteModal';
import EcosystemBentoPage from './components/EcosystemBentoPage';
import { InteractiveCard3D } from './components/InteractiveCard3D';
import {
  ArchiveMatrixPreview,
  ClosingOrbitalBackdrop,
  DotMatrixBackdrop,
  HeroAmbientBackdrop,
  LanguageSpectrumPreview,
  SectionSeam,
  SpotlightSurface,
} from './components/ArchitecturalDecor';
import {
  CountUpNumber,
  KineticHeadline,
  MagneticButton,
  MagneticLink,
  ScrollCraftPeakChapter,
  ScrollProgressBar,
  ScrollScrubbedClosingWordmark,
  ScrollVelocityMarquee,
  WordHighlightManifesto,
} from './components/ScrollCraftMotion';
import { MotionArchitectureSection } from './components/MotionShowcaseReels';

const LANG_SHORT_MAP: Record<string, string> = {
  TypeScript: 'TS',
  JavaScript: 'JS',
  Python: 'Py',
  PowerShell: 'PS',
  'C++': 'C++',
  Rust: 'Rust',
  Go: 'Go',
  Vue: 'Vue',
  Svelte: 'Svelte',
  Shell: 'Sh',
};

function formatTopLanguageCodes(
  stats: ReturnType<typeof computeLanguageBreakdown>,
  limit = 6,
): string {
  return stats
    .slice(0, limit)
    .map((item) => LANG_SHORT_MAP[item.language] ?? item.language)
    .join(' · ');
}

const OrbitalScene3D = lazy(() => import('./components/OrbitalScene3D'));

function OrbitalViewportFallback() {
  return (
    <div className="flex h-[410px] w-full flex-col items-center justify-center rounded-2xl border border-hairline bg-canvas sm:h-[480px] lg:h-[552px]">
      <Compass className="size-8 text-accent motion-safe:animate-spin" aria-hidden="true" />
      <p className="mt-3 font-mono text-xs text-ink-muted">Initializing 3D Astrolabe…</p>
    </div>
  );
}

type ActivePage = 'overview' | 'archive' | 'ecosystem';

function parseHashToPage(hash: string): ActivePage {
  if (hash.startsWith('#/archive')) return 'archive';
  if (hash.startsWith('#/ecosystem')) return 'ecosystem';
  return 'overview';
}

export default function App() {
  const prefersReducedMotion = useReducedMotion();
  const [syncState, setSyncState] = useState<SyncTelemetryState>(() => getInitialSyncState());
  const [activePage, setActivePage] = useState<ActivePage>(() =>
    typeof window !== 'undefined' ? parseHashToPage(window.location.hash) : 'overview',
  );
  const [activeOverviewSection, setActiveOverviewSection] = useState<'overview' | 'projects' | 'journey'>(() => {
    if (typeof window === 'undefined') return 'overview';
    const h = window.location.hash.toLowerCase();
    if (h === '#projects' || h === '#/projects') return 'projects';
    if (h === '#journey' || h === '#/journey') return 'journey';
    return 'overview';
  });
  const scrollSpyLockUntilRef = useRef<number>(0);
  const [selected3DSlug, setSelected3DSlug] = useState<string>(() => {
    const initial = getInitialSyncState().projects;
    const flagship =
      initial.find((p) => p.slug === 'blendops') ??
      [...initial].sort((a, b) => b.stars - a.stars)[0];
    return flagship?.slug ?? 'blendops';
  });
  const [dossierProject, setDossierProject] = useState<OrgProject | null>(null);
  const [archiveSearchQuery, setArchiveSearchQuery] = useState<string>('');
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [copiedOrgUrl, setCopiedOrgUrl] = useState<boolean>(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [logoFailed, setLogoFailed] = useState<boolean>(false);
  const heroSectionRef = useRef<HTMLElement>(null);

  // Hero multi-plane depth (scroll-craft hero-depth.md: copy stays 1x, 3D stage & backdrop drift subtly)
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const heroStageY = useTransform(heroScroll, [0, 1], [0, 32]);
  const heroStageScale = useTransform(heroScroll, [0, 1], [1, 0.975]);
  const heroBackdropY = useTransform(heroScroll, [0, 1], [0, -44]);

  // Cmd+K / Ctrl+K Command Palette Shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sync Browser Back / Forward with hash-backed pages
  useEffect(() => {
    const onHashChange = () => {
      setActivePage(parseHashToPage(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Automatic Live Sync on initial mount + 5-minute interval + tab visibility focus
  useEffect(() => {
    let mounted = true;
    const runSync = async (force = false) => {
      if (!mounted) return;
      if (force) {
        setSyncState((prev) => ({ ...prev, status: 'syncing' }));
      }
      const next = await performLiveOrgSync(force);
      if (mounted) {
        setSyncState(next);
      }
    };

    runSync(false);
    const interval = window.setInterval(() => {
      runSync(true);
    }, 5 * 60 * 1000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runSync(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const handleManualSync = async () => {
    setSyncState((prev) => ({ ...prev, status: 'syncing' }));
    const next = await performLiveOrgSync(true);
    setSyncState(next);
  };

  const activeProjects = syncState.projects;
  const selectedIndex = Math.max(
    0,
    activeProjects.findIndex((p) => p.slug === selected3DSlug),
  );
  const selected3DProject = activeProjects[selectedIndex] ?? activeProjects[0];
  const liveLanguageStats = computeLanguageBreakdown(activeProjects);
  const topLanguageSummary = formatTopLanguageCodes(liveLanguageStats, 6);
  // Gently warm the HTTP cache in small idle batches after initial hero + 3D paint settles.
  useEffect(() => {
    const urls = Array.from(
      new Set(
        activeProjects
          .flatMap((proj) => [proj.image, proj.logo])
          .filter((u): u is string => Boolean(u)),
      ),
    );
    let cancelled = false;
    const held: HTMLImageElement[] = [];
    let cursor = 0;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;

    const loadBatch = () => {
      if (cancelled) return;
      const end = Math.min(cursor + 4, urls.length);
      for (; cursor < end; cursor += 1) {
        const img = new Image();
        img.decoding = 'async';
        img.src = urls[cursor];
        held.push(img);
      }
      if (cursor < urls.length) {
        if (w.requestIdleCallback) {
          idleId = w.requestIdleCallback(loadBatch, { timeout: 1200 });
        } else {
          idleId = window.setTimeout(loadBatch, 180);
        }
      }
    };

    const startTimer = window.setTimeout(() => {
      if (w.requestIdleCallback) {
        idleId = w.requestIdleCallback(loadBatch, { timeout: 1200 });
      } else {
        loadBatch();
      }
    }, 900);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      if (idleId !== null) {
        if (w.cancelIdleCallback) w.cancelIdleCallback(idleId);
        else window.clearTimeout(idleId);
      }
      held.length = 0;
    };
  }, [activeProjects]);

  // Passive scroll-spy for Overview / Featured / Journey nav highlight
  useEffect(() => {
    if (activePage !== 'overview') return;
    let rafId = 0;
    const updateSection = () => {
      rafId = 0;
      if (performance.now() < scrollSpyLockUntilRef.current) return;
      const journeyEl = document.getElementById('journey');
      const projectsEl = document.getElementById('projects');
      const threshold = window.innerHeight * 0.36;
      if (journeyEl && journeyEl.getBoundingClientRect().top <= threshold) {
        setActiveOverviewSection((prev) => (prev === 'journey' ? prev : 'journey'));
      } else if (projectsEl && projectsEl.getBoundingClientRect().top <= threshold) {
        setActiveOverviewSection((prev) => (prev === 'projects' ? prev : 'projects'));
      } else {
        setActiveOverviewSection((prev) => (prev === 'overview' ? prev : 'overview'));
      }
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateSection);
    };
    updateSection();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activePage]);

  const topFooterFlagships = [...activeProjects]
    .sort((a, b) => b.stars - a.stars || b.forks - a.forks || b.pushedAt.localeCompare(a.pushedAt))
    .slice(0, 4);

  const scrollToElement = (id: string, immediate = false) => {
    const performScroll = () => {
      const el = document.getElementById(id);
      if (!el) return;
      const navOffset = id === 'orbital-lab' ? 120 : 84;
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - navOffset);
      window.scrollTo({ top, behavior: 'smooth' });
    };
    if (immediate) {
      performScroll();
    } else {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(performScroll);
      });
    }
  };

  const navigateToPage = (page: ActivePage, scrollTargetId?: string) => {
    setMobileNavOpen(false);
    const alreadyOnPage = activePage === page;
    setActivePage(page);

    if (page === 'overview') {
      scrollSpyLockUntilRef.current = performance.now() + 750;
      if (scrollTargetId === 'projects') {
        setActiveOverviewSection('projects');
      } else if (scrollTargetId === 'journey') {
        setActiveOverviewSection('journey');
      } else {
        setActiveOverviewSection('overview');
      }
    }

    const nextHash =
      page === 'archive'
        ? '#/archive'
        : page === 'ecosystem'
          ? '#/ecosystem'
          : scrollTargetId
            ? `#${scrollTargetId}`
            : '#/';
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }

    if (scrollTargetId) {
      scrollToElement(scrollTargetId, alreadyOnPage);
    } else if (alreadyOnPage) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo(0, 0);
    }
  };

  const activeNavKey = activePage === 'overview' ? activeOverviewSection : activePage;

  const handleFocusIn3D = (project: OrgProject) => {
    setSelected3DSlug(project.slug);
    if (activePage !== 'overview') {
      navigateToPage('overview', 'orbital-lab');
    } else {
      scrollToElement('orbital-lab');
    }
  };

  const handleSelectLanguageFilter = (language: string) => {
    setArchiveSearchQuery(language);
    navigateToPage('archive');
  };

  const handleCopyOrgUrl = async () => {
    try {
      await navigator.clipboard.writeText(ORG_METADATA.githubUrl);
    } catch {
      // Fallback
    }
    setCopiedOrgUrl(true);
    window.setTimeout(() => setCopiedOrgUrl(false), 2000);
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen w-full overflow-x-clip bg-canvas text-ink">
      <a href="#main-content" className="skip-to-main">
        Skip to main content
      </a>

      {/* Floating Centered Obsidian Pill Navbar (Taste-Skill signature bar) */}
      <header className="pointer-events-none fixed inset-x-0 top-3 z-40 px-3 sm:px-6">
        <div className="pointer-events-auto mx-auto flex h-13 w-full max-w-[960px] items-center justify-between gap-2 rounded-full border border-white/15 bg-[oklch(15%_0.018_38/0.92)] px-4 text-white shadow-[0_14px_34px_-10px_rgba(20,10,4,0.45)] sm:px-5">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateToPage('overview')}
            className="font-display text-sm font-semibold tracking-tight text-white transition-colors hover:text-[oklch(82%_0.15_46)] sm:text-base whitespace-nowrap shrink-0"
          >
            ThanhNguyxnOrg
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <LayoutGroup id="primary-nav">
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-3 text-xs font-medium text-white/75 md:flex lg:gap-6 lg:text-[13px]"
          >
            <button
              type="button"
              onClick={() => navigateToPage('overview')}
              aria-current={activeNavKey === 'overview' ? 'page' : undefined}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeNavKey === 'overview' ? 'text-white' : 'hover:text-white'
              }`}
            >
              Overview
              {activeNavKey === 'overview' && (
                <motion.span
                  layoutId="nav-active-rail"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                  className="absolute right-0 -bottom-1 left-0 h-[2px] rounded-full bg-[oklch(72%_0.20_38)]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('overview', 'projects')}
              aria-current={activeNavKey === 'projects' ? 'location' : undefined}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeNavKey === 'projects' ? 'text-white' : 'hover:text-white'
              }`}
            >
              Featured
              {activeNavKey === 'projects' && (
                <motion.span
                  layoutId="nav-active-rail"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                  className="absolute right-0 -bottom-1 left-0 h-[2px] rounded-full bg-[oklch(72%_0.20_38)]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('overview', 'journey')}
              aria-current={activeNavKey === 'journey' ? 'location' : undefined}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeNavKey === 'journey' ? 'text-white' : 'hover:text-white'
              }`}
            >
              Journey
              {activeNavKey === 'journey' && (
                <motion.span
                  layoutId="nav-active-rail"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                  className="absolute right-0 -bottom-1 left-0 h-[2px] rounded-full bg-[oklch(72%_0.20_38)]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('ecosystem')}
              aria-current={activePage === 'ecosystem' ? 'page' : undefined}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'ecosystem' ? 'text-white' : 'hover:text-white'
              }`}
            >
              Stack &amp; Sync
              {activePage === 'ecosystem' && (
                <motion.span
                  layoutId="nav-active-rail"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                  className="absolute right-0 -bottom-1 left-0 h-[2px] rounded-full bg-[oklch(72%_0.20_38)]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('archive')}
              aria-current={activePage === 'archive' ? 'page' : undefined}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'archive' ? 'text-white' : 'hover:text-white'
              }`}
            >
              Archive
              {activePage === 'archive' && (
                <motion.span
                  layoutId="nav-active-rail"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                  className="absolute right-0 -bottom-1 left-0 h-[2px] rounded-full bg-[oklch(72%_0.20_38)]"
                />
              )}
            </button>
          </nav>
          </LayoutGroup>

          {/* Zone 3: Quick Jump + Crisp White Pill CTA + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open quick jump and repository search (Command K)"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-2.5 py-1.5 font-mono text-[11px] text-white/80 transition-colors hover:border-white/35 hover:text-white whitespace-nowrap shrink-0"
            >
              <Search className="size-3.5 text-[oklch(76%_0.18_42)]" aria-hidden="true" />
              <kbd className="hidden text-[10px] text-white/65 lg:inline">⌘K</kbd>
            </button>
            <a
              href={ORG_METADATA.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="press-tactile hidden items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[oklch(16%_0.018_38)] transition-colors hover:bg-[oklch(95%_0.02_65)] sm:inline-flex whitespace-nowrap shrink-0"
            >
              GitHub Org
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white md:hidden"
            >
              {mobileNavOpen ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Menu className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileNavOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="pointer-events-auto mx-auto mt-2 max-w-[960px] rounded-2xl border border-white/15 bg-[oklch(15%_0.018_38/0.96)] px-4 py-4 text-white md:hidden"
          >
            <ul className="flex flex-col gap-2 text-sm font-medium text-white/85">
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPage('overview')}
                  className={`block w-full rounded-lg px-2 py-2 text-left hover:bg-white/10 ${
                    activeNavKey === 'overview' ? 'text-[oklch(78%_0.18_42)]' : ''
                  }`}
                >
                  Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPage('overview', 'projects')}
                  className={`block w-full rounded-lg px-2 py-2 text-left hover:bg-white/10 ${
                    activeNavKey === 'projects' ? 'text-[oklch(78%_0.18_42)]' : ''
                  }`}
                >
                  Featured Releases
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPage('overview', 'journey')}
                  className={`block w-full rounded-lg px-2 py-2 text-left hover:bg-white/10 ${
                    activeNavKey === 'journey' ? 'text-[oklch(78%_0.18_42)]' : ''
                  }`}
                >
                  Second Lives Journey
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPage('ecosystem')}
                  className={`block w-full rounded-lg px-2 py-2 text-left hover:bg-white/10 ${
                    activePage === 'ecosystem' ? 'text-[oklch(78%_0.18_42)]' : ''
                  }`}
                >
                  Stack &amp; Live Sync
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPage('archive')}
                  className={`block w-full rounded-lg px-2 py-2 text-left hover:bg-white/10 ${
                    activePage === 'archive' ? 'text-[oklch(78%_0.18_42)]' : ''
                  }`}
                >
                  Repository Archive
                </button>
              </li>
              <li>
                <a
                  href={ORG_METADATA.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileNavOpen(false)}
                  className="block rounded-lg px-2 py-2 hover:bg-white/10"
                >
                  GitHub Org ↗
                </a>
              </li>
            </ul>
          </nav>
        )}
      </header>
      <div className="fixed inset-x-0 top-0 z-50 pointer-events-none">
        <ScrollProgressBar />
      </div>

      <main id="main-content" className={activePage === 'overview' ? '' : 'pt-24'}>
        <motion.div
          key={activePage}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
        {activePage === 'overview' && (
          <>
        {/* HERO SECTION: Taste-Skill Solar Horizon + Asymmetric 3D Astrolabe */}
        <section
          ref={heroSectionRef}
          className="solar-horizon-hero relative overflow-hidden pt-24 pb-12 sm:pt-28 md:pt-28 md:pb-16"
        >
          <motion.div
            aria-hidden="true"
            style={prefersReducedMotion ? undefined : { y: heroBackdropY }}
            className="pointer-events-none absolute inset-0 opacity-30"
          >
            <HeroAmbientBackdrop />
          </motion.div>

          <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
              {/* Left Column: 1x Copy Plane with Kinetic Line Reveal */}
              <div className="flex min-w-0 flex-col justify-center gap-6 lg:col-span-5">
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.34, ease: [0.23, 1, 0.32, 1] }}
                  className="inline-flex w-fit items-center gap-2.5 rounded-full border border-white/15 bg-black/25 px-3 py-1.5"
                >
                  {logoFailed ? (
                    <span
                      aria-hidden="true"
                      className="inline-flex h-5 w-7 shrink-0 items-center justify-center rounded bg-white/15 font-mono text-[10px] font-bold text-white"
                    >
                      TN
                    </span>
                  ) : (
                    <img
                      src="/logo.webp"
                      alt="ThanhNguyxnOrg emblem"
                      width={28}
                      height={21}
                      loading="eager"
                      decoding="async"
                      onError={() => setLogoFailed(true)}
                      className="h-5 w-auto shrink-0 rounded"
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-white/85">
                    <span>Independent Practice</span>
                    <span aria-hidden="true" className="text-white/40">·</span>
                    <button
                      type="button"
                      onClick={() => navigateToPage('ecosystem')}
                      className="inline-flex items-center gap-1.5 text-[oklch(86%_0.15_152)] transition-colors hover:text-white"
                    >
                      <span
                        aria-hidden="true"
                        className="inline-block size-1.5 rounded-full bg-[oklch(80%_0.17_152)]"
                      />
                      <span>
                        {syncState.status === 'syncing' ? 'Syncing' : 'Live telemetry'}
                      </span>
                    </button>
                  </div>
                </motion.div>

                <KineticHeadline
                  className="font-display text-[clamp(2.85rem,4.8vw,4.5rem)] font-bold leading-[0.95] tracking-[-0.036em] text-white"
                  lines={[
                    { text: 'Build.' },
                    { text: 'Explore.', className: 'text-white/85' },
                    { text: 'Evolve.', className: 'text-[oklch(92%_0.09_70)]' },
                  ]}
                />

                <motion.p
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.42,
                    delay: prefersReducedMotion ? 0 : 0.14,
                    ease: [0.23, 1, 0.32, 1],
                  }}
                  className="max-w-[50ch] text-base leading-relaxed text-white/85 sm:text-lg"
                >
                  {ORG_METADATA.subtitle}
                </motion.p>

                {/* Primary White Pill CTA + Dark Obsidian 3D Node Stepper */}
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.42,
                    delay: prefersReducedMotion ? 0 : 0.2,
                    ease: [0.23, 1, 0.32, 1],
                  }}
                  className="flex w-full flex-col items-stretch gap-3 pt-1 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center"
                >
                  <MagneticButton
                    onClick={() => navigateToPage('archive')}
                    className="press-tactile inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[oklch(16%_0.018_38)] shadow-lg hover:bg-[oklch(95%_0.02_70)] sm:w-auto whitespace-nowrap shrink-0"
                  >
                    Browse Repositories
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </MagneticButton>

                </motion.div>
              </div>

              {/* Right Column: Interactive Three.js Astrolabe Stage with Scroll Depth Plane */}
              <motion.div
                id="orbital-lab"
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.48, ease: [0.23, 1, 0.32, 1] }}
                style={
                  prefersReducedMotion
                    ? undefined
                    : { y: heroStageY, scale: heroStageScale }
                }
                className="min-w-0 lg:col-span-7 will-change-transform"
              >
                <Suspense fallback={<OrbitalViewportFallback />}>
                  <OrbitalScene3D
                    projects={activeProjects}
                    selectedSlug={selected3DProject.slug}
                    onSelectProject={(proj) => setSelected3DSlug(proj.slug)}
                    onOpenDossier={(proj) => setDossierProject(proj)}
                  />
                </Suspense>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Mode 2 Full-Bleed Unboxed Typographic Hairline Metrics Rail (Warm Porcelain Transition) */}
        <section aria-label="Organization telemetry metrics" className="border-b border-hairline bg-canvas">
          <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-10">
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
              <div className="cell-top-beam flex flex-col gap-1 border-r border-b border-hairline py-5 pr-5 transition-colors hover:bg-surface sm:py-6 sm:pr-6 lg:border-b-0">
                <dt className="font-mono text-xs text-ink-subtle">Public Repositories</dt>
                <dd className="font-display text-3xl font-bold text-ink tabular-nums">
                  <CountUpNumber value={syncState.totals.repos} />
                </dd>
                <dd className="font-mono text-[11px] text-accent-soft">100% open source</dd>
              </div>

              <div className="cell-top-beam flex flex-col gap-1 border-b border-hairline py-5 pl-5 transition-colors hover:bg-surface sm:border-r sm:px-6 sm:py-6 lg:border-b-0">
                <dt className="font-mono text-xs text-ink-subtle">Verified GitHub Stars</dt>
                <dd className="font-display text-3xl font-bold text-ink tabular-nums">
                  <CountUpNumber value={syncState.totals.stars} />
                </dd>
                <dd className="font-mono text-[11px] text-ink-muted tabular-nums">
                  {syncState.totals.forks} forks across org
                </dd>
              </div>

              <div className="cell-top-beam flex flex-col gap-1 border-r border-b border-hairline py-5 pr-5 transition-colors hover:bg-surface sm:border-r-0 sm:px-6 sm:py-6 lg:border-r lg:border-b-0">
                <dt className="font-mono text-xs text-ink-subtle">npm Downloads (30d)</dt>
                <dd className="font-display text-3xl font-bold text-ink tabular-nums">
                  <CountUpNumber value={syncState.totals.downloads30d} />
                </dd>
                <dd className="font-mono text-[11px] text-accent-soft tabular-nums">
                  {syncState.totals.packages} published packages
                </dd>
              </div>

              <div className="cell-top-beam flex flex-col gap-1 border-b border-hairline py-5 pl-5 transition-colors hover:bg-surface sm:border-r sm:border-b-0 sm:px-6 sm:py-6">
                <dt className="font-mono text-xs text-ink-subtle">Live Pages Demos</dt>
                <dd className="font-display text-3xl font-bold text-ink tabular-nums">
                  <CountUpNumber value={syncState.totals.demos} />
                </dd>
                <dd className="font-mono text-[11px] text-ink-muted">Zero-config browser apps</dd>
              </div>

              <div className="cell-top-beam col-span-2 flex flex-col gap-1 py-5 transition-colors hover:bg-surface sm:col-span-2 sm:px-6 sm:py-6 lg:col-span-1 lg:pr-0">
                <dt className="font-mono text-xs text-ink-subtle">Core Languages</dt>
                <dd className="font-display text-3xl font-bold text-ink tabular-nums">
                  <CountUpNumber value={syncState.totals.languages.length} />
                </dd>
                <dd className="truncate font-mono text-[11px] tracking-tight text-ink-muted">
                  {topLanguageSummary}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Velocity-Reactive Dual-Row Repository Stream (Mist Band) */}
        <ScrollVelocityMarquee
          projects={activeProjects}
          onInspectDossier={(proj) => setDossierProject(proj)}
        />

        {/* THE ONE ENGINEERED PEAK: Scroll-Driven 3D Repo Deck (Alabaster Band) */}
        <ScrollCraftPeakChapter
          projects={activeProjects}
          languageStats={liveLanguageStats}
          totalStars={syncState.totals.stars}
          totalDownloads={syncState.totals.downloads30d}
          onOpenArchive={() => navigateToPage('archive')}
          onInspectDossier={(proj) => setDossierProject(proj)}
        />

        {/* Scroll-Scrubbed Word Highlight Manifesto (Mist Band) */}
        <WordHighlightManifesto
          repoCount={activeProjects.length}
          languageCount={liveLanguageStats.length}
        />

        {/* 3 Live 60fps Auto-Synced Motion Architecture Reels */}
        <MotionArchitectureSection
          projects={activeProjects}
          repoCount={activeProjects.length}
          demoCount={syncState.totals.demos}
          languageStats={liveLanguageStats}
        />

        <SectionSeam label="03 · FEATURED" />

        {/* Featured Releases Bento Grid (Lead + Top 4 Highlights) */}
        <FeaturedSection
          projects={activeProjects}
          onInspectDossier={(proj) => setDossierProject(proj)}
          onFocusIn3D={handleFocusIn3D}
          onOpenArchive={() => navigateToPage('archive')}
        />

        {/* Principles & Second Lives Timeline */}
        <JourneyAndStackSection
          mode="journey"
          projects={activeProjects}
          onInspectDossier={(proj) => setDossierProject(proj)}
          onFocusIn3D={handleFocusIn3D}
          onSelectLanguageFilter={handleSelectLanguageFilter}
        />

        <SectionSeam glow label="04 · DEEP DIVE" />

        {/* Compact Dedicated-Pages Gateway (with bespoke data-driven architectural previews) */}
        <section
          aria-labelledby="explore-more-heading"
          className="relative overflow-hidden bg-canvas-subtle py-20 md:py-24"
        >
          <DotMatrixBackdrop align="center" tint="cyan" />

          <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-10">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-accent-soft">04. Deep Dive Pages</p>
              <h2
                id="explore-more-heading"
                className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
              >
                Explore the full index &amp; stack.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                Overview stays focused on flagship work. Dive into dedicated paginated views for
                full-catalog search, cluster filtering, language breakdown, and live CI/npm
                telemetry.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <InteractiveCard3D className="h-full" maxTilt={3}>
                <SpotlightSurface className="h-full rounded-xl">
                <article className="surface-hairline surface-hairline-interactive cell-top-beam flex h-full flex-col justify-between gap-6 rounded-xl border border-hairline-strong/90 p-6 sm:p-7 hover:border-accent/70">
                  <div className="flex flex-col gap-5">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-accent-soft">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="size-3.5 text-accent" aria-hidden="true" />
                        Dedicated Archive Page
                      </span>
                      <span className="text-ink-muted tabular-nums">
                        {activeProjects.length} repos · {syncState.totals.demos} live demos
                      </span>
                    </div>

                    <ArchiveMatrixPreview projects={activeProjects} />

                    <div>
                      <h3 className="font-display text-2xl font-bold text-ink">
                        Paginated Repository Archive
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        Browse all {activeProjects.length} repositories in paginated Grid, Domain
                        Clusters, or Compact Table views with instant search, topic filters, and
                        impact sorting.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-hairline pt-4">
                    <span className="font-mono text-[11px] text-ink-subtle">
                      Search · Topics · Clusters
                    </span>
                    <button
                      type="button"
                      onClick={() => navigateToPage('archive')}
                      className="press-tactile inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-ink-inverse hover:bg-accent-soft whitespace-nowrap shrink-0"
                    >
                      Open Paginated Archive
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
                </SpotlightSurface>
              </InteractiveCard3D>

              <InteractiveCard3D className="h-full" maxTilt={3}>
                <SpotlightSurface className="h-full rounded-xl">
                <article className="surface-hairline surface-hairline-interactive cell-top-beam flex h-full flex-col justify-between gap-6 rounded-xl border border-hairline-strong/90 p-6 sm:p-7 hover:border-signal/70">
                  <div className="flex flex-col gap-5">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-signal">
                      <span className="inline-flex items-center gap-1.5">
                        <Database className="size-3.5" aria-hidden="true" />
                        Dedicated Stack &amp; Telemetry Page
                      </span>
                      <span className="text-positive tabular-nums">
                        {syncState.status === 'live' ? 'Live API Synced' : 'CI Snapshot Active'}
                      </span>
                    </div>

                    <LanguageSpectrumPreview
                      stats={liveLanguageStats}
                      totalRepos={activeProjects.length}
                      downloads30d={syncState.totals.downloads30d}
                    />

                    <div>
                      <h3 className="font-display text-2xl font-bold text-ink">
                        Live Stack, npm Registry &amp; Auto-Sync
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        Inspect real-time GitHub language distribution across{' '}
                        {syncState.totals.languages.length} languages, published npm packages (
                        {syncState.totals.downloads30d} downloads/30d), and the 6-hour CI sync
                        pipeline.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-hairline pt-4">
                    <span className="font-mono text-[11px] text-ink-subtle">
                      3D Telemetry Core · npm · .yml
                    </span>
                    <button
                      type="button"
                      onClick={() => navigateToPage('ecosystem')}
                      className="press-tactile inline-flex items-center gap-2 rounded-lg border border-hairline-strong bg-surface-raised px-4 py-2 text-xs font-semibold text-ink hover:border-signal hover:text-signal whitespace-nowrap shrink-0"
                    >
                      Explore Stack &amp; Telemetry
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
                </SpotlightSurface>
              </InteractiveCard3D>
            </div>
          </div>
        </section>

        <SectionSeam label="05 · OPEN SOURCE" />

        {/* Closing Conversion / Open Source Spotlight Canvas */}
        <section className="relative overflow-hidden py-20 md:py-28">
          <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-10">
            <div className="ambient-cta-glow cad-frame relative overflow-hidden rounded-xl border border-hairline-strong/90 p-8 sm:p-12 lg:p-14">
              {/* Subtle architectural diagonal-hatch & orbital wireframe */}
              <div
                aria-hidden="true"
                className="bg-diagonal-hatch pointer-events-none absolute inset-0 opacity-60"
                style={{
                  maskImage: 'radial-gradient(ellipse 65% 80% at 85% 20%, black 0%, transparent 75%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 65% 80% at 85% 20%, black 0%, transparent 75%)',
                }}
              />
              <ClosingOrbitalBackdrop />
              {/* Crisp top spotlight hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-accent/70 to-transparent"
              />

              <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="font-mono text-xs text-accent-soft">Open Source Workspace</p>
                  <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                    Use it. Fork it. Make it better.
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-ink-muted">
                    Personal engineering practice, best effort. Active repositories get priority
                    review; older experiments are preserved for transparency. Start with an issue
                    on GitHub.
                  </p>
                  <p className="mt-4 font-mono text-[11px] text-ink-subtle tabular-nums">
                    {syncState.totals.repos} public repos · {syncState.totals.stars} stars ·{' '}
                    {syncState.totals.downloads30d} npm downloads/30d · Auto-synced via{' '}
                    <span className="text-positive">sync-org-data.yml</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <MagneticLink
                    href={ORG_METADATA.issuesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-tactile inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-ink-inverse hover:bg-accent-soft whitespace-nowrap shrink-0"
                  >
                    Open an Issue
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </MagneticLink>
                  <a
                    href={ORG_METADATA.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-tactile inline-flex items-center gap-2 rounded-lg border border-hairline-strong bg-surface/90 px-5 py-3 text-sm font-medium text-ink hover:border-accent whitespace-nowrap shrink-0"
                  >
                    Follow on GitHub
                    <ExternalLink className="size-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
          </>
        )}

        {activePage === 'archive' && (
          <ExplorerAndEcosystemSection
            mode="archive"
            projects={activeProjects}
            resources={syncState.resources}
            syncState={syncState}
            onTriggerSync={handleManualSync}
            externalQuery={archiveSearchQuery}
            onExternalQueryChange={setArchiveSearchQuery}
            onInspectDossier={(proj) => setDossierProject(proj)}
            onFocusIn3D={handleFocusIn3D}
            onBackToOverview={() => navigateToPage('overview')}
          />
        )}

        {activePage === 'ecosystem' && (
          <EcosystemBentoPage
            projects={activeProjects}
            resources={syncState.resources}
            syncState={syncState}
            onTriggerSync={handleManualSync}
            onSelectLanguageFilter={handleSelectLanguageFilter}
            onBackToOverview={() => navigateToPage('overview')}
            onOpenArchive={() => navigateToPage('archive')}
          />
        )}
        </motion.div>
      </main>

      <ScrollScrubbedClosingWordmark />

      {/* Quiet Editorial Footer */}
      <footer className="bg-canvas py-14">
        <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-10">
          <div className="grid gap-10 border-b border-hairline pb-12 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.webp"
                  alt=""
                  width={36}
                  height={27}
                  className="h-7 w-auto rounded-md"
                />
                <span className="font-display text-lg font-bold text-ink">
                  ThanhNguyxnOrg
                </span>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
                Independent technology practice building developer tools, AI workflows, and open
                source utilities in the open.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyOrgUrl}
                  className="press-tactile inline-flex items-center gap-2 rounded-lg border border-hairline-strong bg-surface px-4 py-2 font-mono text-xs text-ink-secondary hover:border-accent whitespace-nowrap shrink-0"
                >
                  {copiedOrgUrl ? (
                    <>
                      <Check className="size-3.5 text-positive" aria-hidden="true" />
                      Copied github.com/ThanhNguyxnOrg
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5 text-accent" aria-hidden="true" />
                      Copy Organization URL
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
              <div className="flex flex-col gap-3">
                <p className="font-mono text-xs text-accent-soft">Portal Sections</p>
                <ul className="flex flex-col gap-2 text-sm text-ink-muted">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('overview', 'orbital-lab')}
                      className="hover:text-ink"
                    >
                      3D Astrolabe Lab
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('overview', 'projects')}
                      className="hover:text-ink"
                    >
                      Featured Releases
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('ecosystem')}
                      className="hover:text-ink"
                    >
                      Live Stack &amp; Sync
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('archive')}
                      className="hover:text-ink"
                    >
                      Engineering Archive
                    </button>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <p className="font-mono text-xs text-accent-soft">Flagship Projects</p>
                <ul className="flex flex-col gap-2 text-sm text-ink-muted">
                  {topFooterFlagships.map((proj) => (
                    <li key={proj.slug}>
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-ink"
                      >
                        {proj.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <p className="font-mono text-xs text-accent-soft">Crew &amp; Registry</p>
                <ul className="flex flex-col gap-2 text-sm text-ink-muted">
                  <li>
                    <a
                      href="https://github.com/RealThanhNguyxn"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-ink"
                    >
                      RealThanhNguyxn
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://github.com/ThanhNguyxn07"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-ink"
                    >
                      ThanhNguyxn07
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.npmjs.com/package/archpulse"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-ink"
                    >
                      npm: archpulse
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.npmjs.com/package/production-backend-kit"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-ink"
                    >
                      npm: production-backend-kit
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-2 font-mono text-xs text-ink-subtle sm:flex-row">
            <span>Copyright {new Date().getFullYear()} ThanhNguyxnOrg · Open source under MIT License</span>
            <span>Crew: RealThanhNguyxn · ThanhNguyxn07 · ThanhNguyxnAgent</span>
          </div>
        </div>
      </footer>

      {/* Project Dossier Modal with Prev/Next Navigation */}
      <ProjectDossierModal
        project={dossierProject}
        projects={activeProjects}
        onSelectProject={(proj) => setDossierProject(proj)}
        onClose={() => setDossierProject(null)}
        onFocusIn3D={handleFocusIn3D}
      />

      {/* Global Command Palette (⌘K) */}
      <CommandPaletteModal
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        projects={activeProjects}
        onNavigatePage={navigateToPage}
        onInspectDossier={(proj) => setDossierProject(proj)}
        onFocusIn3D={handleFocusIn3D}
      />
    </div>
    </MotionConfig>
  );
}
