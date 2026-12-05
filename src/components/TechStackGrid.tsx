import { TECH_STACK } from '../data/techStack';

export default function TechStackGrid() {
  return (
    <div className="flex flex-col gap-5">
      {TECH_STACK.map((group) => (
        <div key={group.category} className="flex flex-col gap-2.5">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#F59E0B]">
            {group.category}
          </p>
          <ul className="flex flex-wrap gap-2" aria-label={`${group.category} technologies`}>
            {group.items.map((item) => {
              const label = `${item.name} · ${item.repos.length} ${item.repos.length === 1 ? 'repo' : 'repos'}`;
              return (
                <li key={item.id}>
                  <a
                    href={item.docsUrl}
                    target="_blank"
                    rel="noreferrer"
                    title={label}
                    aria-label={label}
                    className="flex size-12 items-center justify-center rounded-xl border border-[#1E263B] bg-[#0E1320] transition-colors hover:border-[#F59E0B]"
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
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
