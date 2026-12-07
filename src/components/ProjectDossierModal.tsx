import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Code2,
  Compass,
  Copy,
  ExternalLink,
  GitBranch,
  GitFork,
  Scale,
  Star,
  Terminal,
  X,
} from 'lucide-react';
import type { OrgProject } from '../data/orgData';
import { assessProjectScientifically } from '../utils/projectLogic';
import { ProjectArtwork } from './InteractiveCard3D';

interface ProjectDossierModalProps {
  project: OrgProject | null;
  projects: OrgProject[];
  onSelectProject: (project: OrgProject) => void;
  onClose: () => void;
  onFocusIn3D: (project: OrgProject) => void;
}

export default function ProjectDossierModal({
  project,
  projects,
  onSelectProject,
  onClose,
  onFocusIn3D,
}: ProjectDossierModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [copiedClone, setCopiedClone] = useState(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const currentIndex = project
    ? projects.findIndex((p) => p.slug === project.slug)
    : -1;
  const prevProject =
    currentIndex >= 0 && projects.length > 1
      ? projects[(currentIndex - 1 + projects.length) % projects.length]
      : null;
  const nextProject =
    currentIndex >= 0 && projects.length > 1
      ? projects[(currentIndex + 1) % projects.length]
      : null;

  useEffect(() => {
    setCopiedClone(false);
  }, [project?.slug]);

  useEffect(() => {
    if (!project) {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }
    if (!previousFocusRef.current) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && prevProject) {
        onSelectProject(prevProject);
      } else if (e.key === 'ArrowRight' && nextProject) {
        onSelectProject(nextProject);
      }
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [project, prevProject, nextProject, onClose, onSelectProject]);

  const sci = project ? assessProjectScientifically(project) : null;
  const cloneCommand = project ? `git clone ${project.repoUrl}.git` : '';

  const handleCopyClone = async () => {
    if (!cloneCommand) return;
    try {
      await navigator.clipboard.writeText(cloneCommand);
    } catch {
      // Fallback
    }
    setCopiedClone(true);
    window.setTimeout(() => setCopiedClone(false), 2000);
  };

  return (
    <AnimatePresence>
      {project && sci && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dossier-modal-title"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/82 p-4 backdrop-blur-sm sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98, y: 6 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="surface-hairline overlay-elevation obsidian-scroll relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-y-auto rounded-2xl"
          >
            {/* 2px Amber-to-Cyan Top Architectural Accent Strip */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full shrink-0 bg-gradient-to-r from-accent via-accent-soft to-signal"
            />
            {/* Top Sticky Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-hairline bg-surface/95 px-6 py-4 backdrop-blur-sm">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
                <span className="text-accent-soft">{project.category}</span>
                <span aria-hidden="true">·</span>
                <span>{project.language}</span>
                <span aria-hidden="true">·</span>
                <span>{sci.cluster}</span>
                {project.license && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{project.license}</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close project dossier"
                className="press-tactile inline-flex size-9 items-center justify-center rounded-lg border border-hairline-strong bg-surface-raised text-ink-secondary hover:border-accent hover:text-ink"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* Visual Banner + Dossier Content with Smooth Prev/Next Keyed Transition */}
            <motion.div
              key={project.slug}
              initial={prefersReducedMotion ? false : { opacity: 0.25, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
            <div className="cad-frame relative aspect-[2/1] w-full border-b border-hairline">
              <ProjectArtwork
                title={project.name}
                image={project.image}
                logo={project.logo}
                logoBare={project.logoBare}
                pattern={project.pattern}
                accent={project.accent}
                showLogoOverlay={false}
                className="h-full w-full"
              />
            </div>

            {/* Dossier Content (Hairline Primer Monograph Layout, zero nested cards) */}
            <div className="flex flex-col gap-6 p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2
                    id="dossier-modal-title"
                    className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
                  >
                    {project.name}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-ink-subtle">
                    ThanhNguyxnOrg/{project.name} · Branch: {project.defaultBranch}
                  </p>
                </div>

                <div className="flex items-center gap-5 border-l border-hairline pl-5">
                  <div className="flex flex-col">
                    <span className="font-mono text-[11px] text-ink-subtle">Stars</span>
                    <span className="inline-flex items-center gap-1 font-display text-lg font-bold text-ink tabular-nums">
                      <Star className="size-4 text-accent" aria-hidden="true" />
                      {project.stars}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-mono text-[11px] text-ink-subtle">Forks</span>
                    <span className="inline-flex items-center gap-1 font-display text-lg font-bold text-ink tabular-nums">
                      <GitFork className="size-4 text-accent-soft" aria-hidden="true" />
                      {project.forks}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description & Origin Story */}
              <div className="flex flex-col gap-4">
                <p className="text-base leading-relaxed text-ink">{project.description}</p>
                {project.story && (
                  <div className="border-t border-hairline pt-4">
                    <p className="mb-1.5 font-mono text-xs text-accent-soft">
                      Origin &amp; Evolution Note
                    </p>
                    <p className="text-sm leading-relaxed text-ink-secondary">{project.story}</p>
                  </div>
                )}
              </div>

              {/* Engineering Evaluation Readout (computed from live telemetry) */}
              <div className="border-t border-hairline pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-accent-soft">Engineering Evaluation · {sci.tier}</span>
                  <span className="text-ink tabular-nums">
                    Composite Impact: <strong className="text-accent-soft">{sci.score}</strong>/100
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Traction', value: sci.dimensions.traction },
                    { label: 'Readiness', value: sci.dimensions.readiness },
                    { label: 'Architecture', value: sci.dimensions.architecture },
                    { label: 'Velocity', value: sci.dimensions.velocity },
                  ].map((metric) => (
                    <div key={metric.label} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-ink-subtle">{metric.label}</span>
                        <span className="text-ink tabular-nums">{metric.value}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-raised">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-accent via-accent-soft to-signal"
                          style={{ width: `${metric.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Git Clone Command */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline bg-canvas px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2 font-mono text-xs text-ink-secondary">
                  <Terminal className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <code className="truncate">{cloneCommand}</code>
                </div>
                <button
                  type="button"
                  onClick={handleCopyClone}
                  className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-surface-raised px-2.5 py-1 font-mono text-xs text-ink transition-colors hover:border-accent whitespace-nowrap shrink-0"
                >
                  {copiedClone ? (
                    <>
                      <Check className="size-3 text-positive" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-3 text-accent" aria-hidden="true" />
                      Copy clone
                    </>
                  )}
                </button>
              </div>

              {/* Verified Metadata Grid */}
              <div className="grid grid-cols-2 gap-4 border-y border-hairline py-4 sm:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-subtle">
                    <Code2 className="size-3.5 text-accent" aria-hidden="true" />
                    Primary Stack
                  </span>
                  <span className="font-mono text-sm font-medium text-ink">
                    {project.language}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-subtle">
                    <Scale className="size-3.5 text-accent" aria-hidden="true" />
                    License
                  </span>
                  <span className="font-mono text-sm font-medium text-ink">
                    {project.license ?? 'Source Available'}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-subtle">
                    <Calendar className="size-3.5 text-accent" aria-hidden="true" />
                    Created
                  </span>
                  <span className="font-mono text-sm font-medium text-ink tabular-nums">
                    {project.createdAt.slice(0, 10)}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-subtle">
                    <GitBranch className="size-3.5 text-accent" aria-hidden="true" />
                    Last Pushed
                  </span>
                  <span className="font-mono text-sm font-medium text-ink tabular-nums">
                    {project.pushedAt.slice(0, 10)}
                  </span>
                </div>
              </div>

              {/* Topics */}
              {project.topics.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="font-mono text-xs text-ink-subtle">
                    Repository Topics ({project.topics.length})
                  </span>
                  <p className="font-mono text-xs leading-relaxed text-ink-muted">
                    {project.topics.join(' · ')}
                  </p>
                </div>
              )}

              {/* Primary Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-ink-inverse transition-colors hover:bg-accent-soft whitespace-nowrap shrink-0"
                  >
                    Open GitHub Repository
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                  {project.demoUrl && (
                    <a
                      href={project.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-hairline-strong bg-surface-raised px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent whitespace-nowrap shrink-0"
                    >
                      Launch Live Demo
                      <ArrowUpRight className="size-3.5 text-accent-soft" aria-hidden="true" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onFocusIn3D(project);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-canvas px-3.5 py-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-accent hover:text-accent-soft whitespace-nowrap shrink-0"
                >
                  <Compass className="size-3.5 text-accent" aria-hidden="true" />
                  Focus in 3D Astrolabe
                </button>
              </div>
            </div>
            </motion.div>

            {/* Seamless Previous / Next Project Navigation Footer */}
            {prevProject && nextProject && (
              <div className="flex items-center justify-between gap-4 border-t border-hairline bg-canvas-subtle px-6 py-3.5">
                <button
                  type="button"
                  onClick={() => onSelectProject(prevProject)}
                  className="inline-flex min-w-0 items-center gap-2 font-mono text-xs text-ink-muted transition-colors hover:text-accent-soft"
                >
                  <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Prev: {prevProject.name}</span>
                </button>
                <span className="hidden font-mono text-[11px] text-ink-subtle tabular-nums sm:inline">
                  {currentIndex + 1} / {projects.length}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectProject(nextProject)}
                  className="inline-flex min-w-0 items-center gap-2 font-mono text-xs text-ink-muted transition-colors hover:text-accent-soft"
                >
                  <span className="truncate">Next: {nextProject.name}</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
