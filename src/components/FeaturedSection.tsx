import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight, Compass, ExternalLink, Eye, GitFork, Star } from 'lucide-react';
import type { OrgProject } from '../data/orgData';
import { assessProjectScientifically } from '../utils/projectLogic';
import { InteractiveCard3D, ProjectArtwork } from './InteractiveCard3D';
import {
  DomainDistributionRibbon,
  DotMatrixBackdrop,
  SpotlightSurface,
} from './ArchitecturalDecor';

interface FeaturedSectionProps {
  projects: OrgProject[];
  onInspectDossier: (project: OrgProject) => void;
  onFocusIn3D: (project: OrgProject) => void;
  onOpenArchive: () => void;
}

export default function FeaturedSection({
  projects,
  onInspectDossier,
  onFocusIn3D,
  onOpenArchive,
}: FeaturedSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const leadCardRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: leadProgress } = useScroll({
    target: leadCardRef,
    offset: ['start end', 'center center'],
  });
  const leadArtScale = useTransform(leadProgress, [0, 1], [1.06, 1]);

  const rankedFeatured = [...projects]
    .map((project) => ({ project, sci: assessProjectScientifically(project) }))
    .sort((a, b) => {
      const scoreDiff = b.sci.score - a.sci.score;
      if (scoreDiff !== 0) return scoreDiff;
      return b.project.stars - a.project.stars;
    });

  const leadItem = rankedFeatured[0];
  const restItems = rankedFeatured.slice(1, 5);

  if (!leadItem) return null;
  const { project: lead, sci: leadSci } = leadItem;

  return (
    <section
      id="projects"
      aria-labelledby="featured-heading"
      className="relative scroll-mt-20 overflow-hidden py-20 md:py-28"
    >
      <DotMatrixBackdrop align="right" tint="amber" />

      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-10">
        {/* Clean Editorial Header */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-accent-soft">01. Featured Engineering Releases</p>
            <h2
              id="featured-heading"
              className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
            >
              Things leaving the lab.
            </h2>
            <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink-muted">
              Flagship tools ranked by verified GitHub traction, active production releases, and
              architectural maturity. Inspect any dossier or focus its node in the 3D Astrolabe.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 md:flex-col md:items-end md:gap-2">
            <button
              type="button"
              onClick={onOpenArchive}
              className="press-tactile inline-flex items-center gap-2 rounded-lg border border-hairline-strong bg-surface/90 px-4 py-2 font-mono text-xs font-medium text-accent-soft hover:border-accent hover:text-accent whitespace-nowrap shrink-0"
            >
              Open Full Archive
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </button>
            <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
              {projects.length} synced repos · Top {restItems.length + 1} highlighted
            </span>
          </div>
        </div>

        {/* Auto-Synced Engineering Domain Distribution Ribbon */}
        <DomainDistributionRibbon projects={projects} />

        {/* Lead Flagship Showcase Specimen */}
        <motion.div
          ref={leadCardRef}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.23, 1, 0.32, 1] }}
          className="mt-6"
        >
          <InteractiveCard3D maxTilt={3.5}>
            <SpotlightSurface className="rounded-xl">
            <article className="surface-hairline cell-top-beam grid overflow-hidden rounded-xl border border-hairline-strong/85 lg:grid-cols-12 lg:items-stretch">
              <div className="media-inset-ring relative aspect-[2/1] overflow-hidden border-b border-hairline lg:col-span-7 lg:aspect-auto lg:min-h-[360px] lg:border-b-0 lg:border-r">
                <motion.div
                  style={prefersReducedMotion ? undefined : { scale: leadArtScale }}
                  className="h-full w-full will-change-transform"
                >
                  <ProjectArtwork
                    title={lead.name}
                    image={lead.image}
                    logo={lead.logo}
                    logoBare={lead.logoBare}
                    pattern={lead.pattern}
                    accent={lead.accent}
                    className="h-full w-full"
                  />
                </motion.div>
              </div>

              <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-5">
                <div className="flex flex-col gap-4">
                  {/* Unboxed Verified Metadata Line */}
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
                    <span className="text-accent-soft">{lead.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lead.language}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-accent-soft">Impact {leadSci.score}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Updated {lead.pushedAt.slice(0, 10)}</span>
                    {lead.demoUrl && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-signal">Live Demo</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      {lead.logo && (
                        <img
                          src={lead.logo}
                          alt=""
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="size-8 shrink-0 rounded-lg border border-hairline-strong bg-canvas p-1 object-contain"
                        />
                      )}
                      <h3 className="truncate font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                        {lead.name}
                      </h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 font-mono text-xs text-ink tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Star className="size-3.5 text-accent" aria-hidden="true" />
                        {lead.stars}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-ink-muted">
                        <GitFork className="size-3.5" aria-hidden="true" />
                        {lead.forks}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {lead.story ?? lead.blurb}
                  </p>

                  {lead.topics.length > 0 && (
                    <p className="font-mono text-xs leading-relaxed text-ink-subtle">
                      {lead.topics.slice(0, 5).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 border-t border-hairline pt-5">
                  <button
                    type="button"
                    onClick={() => onInspectDossier(lead)}
                    className="press-tactile inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-ink-inverse hover:bg-accent-soft whitespace-nowrap shrink-0"
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    Inspect Dossier
                  </button>
                  <button
                    type="button"
                    onClick={() => onFocusIn3D(lead)}
                    className="press-tactile inline-flex items-center gap-1.5 rounded-lg border border-hairline-strong bg-surface-raised px-3.5 py-2 text-xs font-medium text-ink hover:border-accent whitespace-nowrap shrink-0"
                  >
                    <Compass className="size-3.5 text-accent-soft" aria-hidden="true" />
                    View in 3D
                  </button>
                  <a
                    href={lead.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 font-mono text-xs text-ink-secondary transition-colors hover:text-accent-soft whitespace-nowrap shrink-0"
                  >
                    Repository
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
            </SpotlightSurface>
          </InteractiveCard3D>
        </motion.div>

        {/* Asymmetric Editorial Index Grid */}
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-12">
          {restItems.map(({ project, sci }, index) => {
            const spanClass =
              index === 0
                ? 'lg:col-span-7'
                : index === 1
                  ? 'lg:col-span-5'
                  : index === 2
                    ? 'lg:col-span-5'
                    : index === 3
                      ? 'lg:col-span-7'
                      : 'lg:col-span-6';

            return (
              <motion.div
                key={project.slug}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.42,
                  delay: prefersReducedMotion ? 0 : Math.min(index * 0.05, 0.2),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`min-w-0 ${spanClass}`}
              >
                <InteractiveCard3D className="h-full" maxTilt={3.5}>
                  <SpotlightSurface className="h-full rounded-xl">
                  <article className="surface-hairline cell-top-beam flex h-full flex-col justify-between overflow-hidden rounded-xl border border-hairline transition-colors hover:border-hairline-strong">
                    <div>
                      <div className="media-inset-ring relative aspect-[2/1] w-full border-b border-hairline/80">
                        <ProjectArtwork
                          title={project.name}
                          image={project.image}
                          logo={project.logo}
                          logoBare={project.logoBare}
                          pattern={project.pattern}
                          accent={project.accent}
                          className="h-full w-full"
                        />
                      </div>

                      <div className="flex flex-col gap-3 p-6">
                        {/* Unboxed Metadata */}
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-ink-subtle">
                          <div>
                            <span className="text-accent-soft">{project.category}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{project.language}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums text-accent-soft">Impact {sci.score}</span>
                            {project.demoUrl && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="text-signal">Live Demo</span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-2.5 text-ink tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Star className="size-3 text-accent" aria-hidden="true" />
                              {project.stars}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-ink-muted">
                              <GitFork className="size-3" aria-hidden="true" />
                              {project.forks}
                            </span>
                          </div>
                        </div>

                        <div className="flex min-w-0 items-center gap-2.5">
                          {project.logo && (
                            <img
                              src={project.logo}
                              alt=""
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="size-6 shrink-0 rounded-md border border-hairline-strong bg-canvas p-0.5 object-contain"
                            />
                          )}
                          <h3 className="truncate font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
                            {project.name}
                          </h3>
                        </div>

                        <p className="text-sm leading-relaxed text-ink-muted">
                          {project.story ?? project.blurb}
                        </p>

                        {project.topics.length > 0 && (
                          <p className="font-mono text-xs text-ink-subtle">
                            {project.topics.slice(0, 4).join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/80 px-5 py-3.5 sm:px-6">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectDossier(project)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-surface-raised px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-hairline hover:text-accent-soft whitespace-nowrap shrink-0"
                        >
                          <Eye className="size-3.5 text-accent" aria-hidden="true" />
                          Dossier
                        </button>
                        <button
                          type="button"
                          onClick={() => onFocusIn3D(project)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline-strong px-2.5 py-1.5 font-mono text-xs text-ink-secondary transition-colors hover:border-accent hover:text-accent-soft whitespace-nowrap shrink-0"
                        >
                          <Compass className="size-3.5 text-accent" aria-hidden="true" />
                          3D Node
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        {project.demoUrl && (
                          <a
                            href={project.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-xs text-accent-soft transition-colors hover:underline whitespace-nowrap shrink-0"
                          >
                            Demo
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.name} GitHub repository`}
                          className="inline-flex items-center gap-1 font-mono text-xs text-ink-subtle transition-colors hover:text-ink whitespace-nowrap shrink-0"
                        >
                          GitHub
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </article>
                  </SpotlightSurface>
                </InteractiveCard3D>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
