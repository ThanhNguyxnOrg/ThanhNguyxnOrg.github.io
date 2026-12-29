import { TECH_STACK } from '../data/techStack';

export default function TechStackGrid() {
  return (
    <div className="flex flex-col gap-5">
      {TECH_STACK.map((group) => (
        <div key={group.category} className="flex flex-col gap-2.5">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-accent">
            {group.category}
          </p>
          <ul className="flex flex-wrap gap-2" aria-label={`${group.category} technologies`}>
            {group.items.map((item) => {
              const label = `${item.name} · ${item.repos.length} ${item.repos.length === 1 ? 'repo' : 'repos'}`;
              return (
                <li key={item.id} className="group relative">
                  <a
                    href={item.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={label}
                    aria-label={label}
                    className="flex size-12 items-center justify-center rounded-xl border border-hairline bg-surface transition-colors hover:border-accent"
                  >
                    <img
                      src={item.svg}
                      alt=""
                      width={30}
                      height={30}
                      loading="lazy"
                      decoding="async"
                      style={item.filter ? { filter: item.filter } : undefined}
                    />
                  </a>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md border border-hairline bg-canvas px-2 py-1 font-mono text-[11px] text-ink opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
