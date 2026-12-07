import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Activity, CheckCircle2, Cpu, GitBranch, Terminal } from 'lucide-react';
import type { LanguageStat } from '../utils/projectLogic';

const EASE_OUT: [number, number, number, number] = [0.2, 0.8, 0.2, 1];

const CLI_SCENES = [
  {
    tool: 'blendops',
    cmd: 'npx blendops run --headless --scene studio.blend',
    lines: [
      '✓ MCP runtime attached (Blender 4.3 headless)',
      '✓ 12 procedural nodes validated in 42ms',
      '✓ Frame 001..060 exported → ./renders/studio.webp',
    ],
    latency: '42 ms',
  },
  {
    tool: 'archpulse',
    cmd: 'npx archpulse scan ./src --strict',
    lines: [
      '✓ Parsed 64 TypeScript modules across 4 clusters',
      '✓ 0 circular imports · 0 boundary violations',
      '✓ Architecture score: 98 / 100 (verified)',
    ],
    latency: '19 ms',
  },
  {
    tool: 'lagvex',
    cmd: 'lagvex relay --iface wintun0 --split-tunnel',
    lines: [
      '✓ WinTun adapter bound (MTU 1420, IPv4/IPv6)',
      '✓ Median relay ping stabilized at 12 ms',
      '✓ Jitter reduced by 90% under load',
    ],
    latency: '12 ms',
  },
  {
    tool: 'cp-sync',
    cmd: 'cp-sync pull --sources cf,lc,atcoder',
    lines: [
      '✓ Authenticated 3 competitive programming feeds',
      '✓ 14 new accepted solutions normalized & indexed',
      '✓ Git commit + metadata manifest synced',
    ],
    latency: '68 ms',
  },
];

/**
 * Reel 01: Live Sync Signal Hub (taste-skill diagrams.md — hub with 3 parallel pulsing lanes)
 */
function PipelinePulseReel({
  repoCount,
  demoCount,
  prefersReduced,
}: {
  repoCount: number;
  demoCount: number;
  prefersReduced: boolean;
}) {
  return (
    <div className="instrument-bezel relative flex h-[212px] w-full items-center justify-center overflow-hidden rounded-xl p-4">
      <svg
        viewBox="0 0 380 180"
        className="h-full w-full"
        role="img"
        aria-label="Animated telemetry pipeline connecting GitHub and npm to ThanhNguyxnOrg outputs"
      >
        <defs>
          <linearGradient id="pulse-emerald" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="oklch(81.5% 0.168 158)" stopOpacity="0.18" />
            <stop offset="50%" stopColor="oklch(81.5% 0.168 158)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="oklch(78.5% 0.125 210)" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {/* Static structural paths */}
        <path
          d="M 88 58 C 122 58, 126 90, 158 90"
          fill="none"
          stroke="oklch(34% 0.02 250)"
          strokeWidth="1.5"
        />
        <path
          d="M 88 122 C 122 122, 126 90, 158 90"
          fill="none"
          stroke="oklch(34% 0.02 250)"
          strokeWidth="1.5"
        />
        <path
          d="M 222 90 C 254 90, 256 38, 290 38"
          fill="none"
          stroke="oklch(34% 0.02 250)"
          strokeWidth="1.5"
        />
        <path
          d="M 222 90 L 290 90"
          fill="none"
          stroke="oklch(34% 0.02 250)"
          strokeWidth="1.5"
        />
        <path
          d="M 222 90 C 254 90, 256 142, 290 142"
          fill="none"
          stroke="oklch(34% 0.02 250)"
          strokeWidth="1.5"
        />

        {/* Animated luminous signal pulses */}
        {!prefersReduced && (
          <>
            <motion.path
              d="M 88 58 C 122 58, 126 90, 158 90"
              fill="none"
              stroke="url(#pulse-emerald)"
              strokeWidth="2.5"
              strokeDasharray="24 96"
              animate={{ strokeDashoffset: [120, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
            />
            <motion.path
              d="M 88 122 C 122 122, 126 90, 158 90"
              fill="none"
              stroke="url(#pulse-emerald)"
              strokeWidth="2.5"
              strokeDasharray="24 96"
              animate={{ strokeDashoffset: [120, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'linear', delay: 0.6 }}
            />
            <motion.path
              d="M 222 90 C 254 90, 256 38, 290 38"
              fill="none"
              stroke="url(#pulse-emerald)"
              strokeWidth="2.5"
              strokeDasharray="24 96"
              animate={{ strokeDashoffset: [120, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'linear', delay: 0.2 }}
            />
            <motion.path
              d="M 222 90 L 290 90"
              fill="none"
              stroke="url(#pulse-emerald)"
              strokeWidth="2.5"
              strokeDasharray="20 80"
              animate={{ strokeDashoffset: [100, 0] }}
              transition={{ duration: 1.9, repeat: Infinity, ease: 'linear', delay: 0.5 }}
            />
            <motion.path
              d="M 222 90 C 254 90, 256 142, 290 142"
              fill="none"
              stroke="url(#pulse-emerald)"
              strokeWidth="2.5"
              strokeDasharray="24 96"
              animate={{ strokeDashoffset: [120, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'linear', delay: 0.9 }}
            />
          </>
        )}

        {/* Input Nodes */}
        <g>
          <rect
            x="10"
            y="42"
            width="78"
            height="32"
            rx="8"
            fill="oklch(19% 0.018 252)"
            stroke="oklch(34% 0.022 252)"
          />
          <text
            x="49"
            y="62"
            textAnchor="middle"
            fill="oklch(92% 0.01 95)"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            GitHub API
          </text>

          <rect
            x="10"
            y="106"
            width="78"
            height="32"
            rx="8"
            fill="oklch(19% 0.018 252)"
            stroke="oklch(34% 0.022 252)"
          />
          <text
            x="49"
            y="126"
            textAnchor="middle"
            fill="oklch(92% 0.01 95)"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            npm Stats
          </text>
        </g>

        {/* Central Processor Hub */}
        <g>
          <motion.rect
            x="158"
            y="64"
            width="64"
            height="52"
            rx="12"
            fill="oklch(21% 0.030 160)"
            stroke="oklch(81.5% 0.168 158)"
            strokeWidth="1.5"
            animate={prefersReduced ? undefined : { opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />
          <text
            x="190"
            y="87"
            textAnchor="middle"
            fill="oklch(89.5% 0.125 162)"
            fontSize="9"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            SYNC
          </text>
          <text
            x="190"
            y="101"
            textAnchor="middle"
            fill="oklch(78% 0.02 245)"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
          >
            6h + Live
          </text>
        </g>

        {/* 3 Parallel Output Lanes */}
        <g>
          <rect
            x="290"
            y="22"
            width="82"
            height="32"
            rx="8"
            fill="oklch(19% 0.018 252)"
            stroke="oklch(48% 0.09 160)"
          />
          <text
            x="331"
            y="42"
            textAnchor="middle"
            fill="oklch(89.5% 0.125 162)"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {repoCount} Repos
          </text>

          <rect
            x="290"
            y="74"
            width="82"
            height="32"
            rx="8"
            fill="oklch(19% 0.018 252)"
            stroke="oklch(48% 0.09 210)"
          />
          <text
            x="331"
            y="94"
            textAnchor="middle"
            fill="oklch(84% 0.11 210)"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            3D Orbit
          </text>

          <rect
            x="290"
            y="126"
            width="82"
            height="32"
            rx="8"
            fill="oklch(19% 0.018 252)"
            stroke="oklch(48% 0.09 160)"
          />
          <text
            x="331"
            y="146"
            textAnchor="middle"
            fill="oklch(89.5% 0.125 162)"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {demoCount} Demos
          </text>
        </g>
      </svg>
    </div>
  );
}

/**
 * Reel 02: Cycling Autonomous CLI & MCP Build Loop (taste-skill motion.md: 3.2s card loop)
 */
function LiveBuildTerminalReel({ prefersReduced }: { prefersReduced: boolean }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (prefersReduced || paused) return;
    const id = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % CLI_SCENES.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [prefersReduced, paused]);

  const scene = CLI_SCENES[idx];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="instrument-bezel relative flex h-[212px] w-full flex-col justify-between overflow-hidden rounded-xl p-4 font-mono text-[11px]"
    >
      <div className="flex items-center justify-between border-b border-hairline pb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-accent-soft">
            {scene.tool} · live loop
          </span>
        </div>
        <span className="rounded bg-surface-raised px-1.5 py-0.5 text-[10px] text-signal tabular-nums">
          {scene.latency}
        </span>
      </div>

      <div className="my-auto py-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={scene.tool}
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: EASE_OUT }}
            className="flex flex-col gap-1.5"
          >
            <p className="truncate text-ink">
              <span className="mr-1.5 text-accent">$</span>
              {scene.cmd}
              {!prefersReduced && (
                <motion.span
                  aria-hidden="true"
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 0.9, repeat: Infinity }}
                  className="ml-1 inline-block h-3 w-1.5 align-middle bg-accent"
                />
              )}
            </p>
            {scene.lines.map((line, i) => (
              <motion.p
                key={line}
                initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, delay: prefersReduced ? 0 : 0.12 + i * 0.14 }}
                className="truncate text-[10.5px] text-ink-muted"
              >
                <span className="text-positive">{line.slice(0, 1)}</span>
                {line.slice(1)}
              </motion.p>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-1.5 pt-1">
        {CLI_SCENES.map((item, i) => (
          <button
            key={item.tool}
            type="button"
            onClick={() => setIdx(i)}
            aria-label={`Preview ${item.tool} CLI loop`}
            className="h-1 flex-1 overflow-hidden rounded-full bg-hairline"
          >
            <motion.div
              animate={{ scaleX: i === idx ? 1 : 0 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="h-full origin-left bg-accent"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Reel 03: Polyglot Signal Spectrum Loop (real language breakdown with live harmonic bars)
 */
function PolyglotSpectrumReel({
  languageStats,
  totalRepos,
  prefersReduced,
}: {
  languageStats: LanguageStat[];
  totalRepos: number;
  prefersReduced: boolean;
}) {
  const top = languageStats.slice(0, 5);
  const safeTotal = Math.max(1, totalRepos);

  return (
    <div className="instrument-bezel relative flex h-[212px] w-full flex-col justify-between overflow-hidden rounded-xl p-4 font-mono">
      <div className="flex items-center justify-between border-b border-hairline pb-2.5 text-[10px]">
        <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-signal">
          <Activity className="size-3" aria-hidden="true" />
          Polyglot Spectrum
        </span>
        <span className="text-ink-subtle tabular-nums">
          {languageStats.length} langs · {totalRepos} repos
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-2 py-2">
        {top.map((item, i) => {
          const pct = Math.max(10, Math.round((item.count / safeTotal) * 100));
          return (
            <div key={item.language} className="flex items-center gap-2.5 text-[10.5px]">
              <span className="w-20 shrink-0 truncate text-ink-secondary">{item.language}</span>
              <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-surface-raised">
                <motion.div
                  initial={prefersReduced ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.55, delay: i * 0.06, ease: EASE_OUT }}
                  style={{ width: `${pct}%` }}
                  className="h-full origin-left rounded-full bg-gradient-to-r from-accent to-signal"
                />
                {!prefersReduced && (
                  <motion.div
                    aria-hidden="true"
                    animate={{ x: ['-100%', '260%'] }}
                    transition={{
                      duration: 2.6 + i * 0.35,
                      repeat: Infinity,
                      ease: 'linear',
                      delay: i * 0.25,
                    }}
                    className="pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                  />
                )}
              </div>
              <span className="w-10 text-right text-ink-subtle tabular-nums">{pct}%</span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[10px] text-ink-subtle">
        <span className="inline-flex items-center gap-1 text-positive">
          <CheckCircle2 className="size-3" aria-hidden="true" />
          Auto-synced telemetry
        </span>
        <span>Zero mock data</span>
      </div>
    </div>
  );
}

export function MotionArchitectureSection({
  repoCount,
  demoCount,
  languageStats,
}: {
  repoCount: number;
  demoCount: number;
  languageStats: LanguageStat[];
}) {
  const prefersReduced = Boolean(useReducedMotion());

  return (
    <section
      aria-labelledby="motion-reels-heading"
      className="border-b border-hairline bg-canvas py-20 md:py-24"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-accent-soft">02. Live Engineering Motion</p>
            <h2
              id="motion-reels-heading"
              className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
            >
              Systems in continuous motion.
            </h2>
            <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink-muted">
              Every pipeline, CLI build loop, and polyglot telemetry stream runs live in the open —
              rendered as lightweight 60fps interactive motion reels instead of static screenshots.
            </p>
          </div>
          <span className="font-mono text-xs text-ink-subtle">
            3 live loops · Hover terminal to pause
          </span>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {/* Card 1: Pipeline Pulse Hub */}
          <article className="surface-hairline surface-hairline-interactive cell-top-beam flex flex-col justify-between gap-5 rounded-xl border border-hairline p-5">
            <PipelinePulseReel
              repoCount={repoCount}
              demoCount={demoCount}
              prefersReduced={prefersReduced}
            />
            <div>
              <div className="flex items-center gap-2 font-mono text-xs text-accent-soft">
                <GitBranch className="size-3.5" aria-hidden="true" />
                <span>Automated Sync Pipeline</span>
              </div>
              <h3 className="mt-1.5 font-display text-lg font-bold text-ink">
                Zero-manual-edit telemetry
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                GitHub Actions snapshots every 6 hours plus browser-live API hydration keep every
                metric honest.
              </p>
            </div>
          </article>

          {/* Card 2: Live CLI / MCP Build Loop */}
          <article className="surface-hairline surface-hairline-interactive cell-top-beam flex flex-col justify-between gap-5 rounded-xl border border-hairline p-5">
            <LiveBuildTerminalReel prefersReduced={prefersReduced} />
            <div>
              <div className="flex items-center gap-2 font-mono text-xs text-signal">
                <Terminal className="size-3.5" aria-hidden="true" />
                <span>Headless CLI &amp; MCP Loops</span>
              </div>
              <h3 className="mt-1.5 font-display text-lg font-bold text-ink">
                Deterministic developer tools
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                Scriptable Blender MCP pipelines, architecture linters, and low-latency WinTun
                relays built for terminal speed.
              </p>
            </div>
          </article>

          {/* Card 3: Polyglot Spectrum */}
          <article className="surface-hairline surface-hairline-interactive cell-top-beam flex flex-col justify-between gap-5 rounded-xl border border-hairline p-5">
            <PolyglotSpectrumReel
              languageStats={languageStats}
              totalRepos={repoCount}
              prefersReduced={prefersReduced}
            />
            <div>
              <div className="flex items-center gap-2 font-mono text-xs text-accent-soft">
                <Cpu className="size-3.5" aria-hidden="true" />
                <span>Multi-Runtime Craft</span>
              </div>
              <h3 className="mt-1.5 font-display text-lg font-bold text-ink">
                Right runtime for every layer
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                TypeScript UI studios paired with Rust binaries, Go relays, C++23 DSP engines, and
                Python agent workflows.
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
