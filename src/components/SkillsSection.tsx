import { SKILL_CATEGORIES } from '../data/portfolioData';

export function SkillsSection() {
  return (
    <section
      id="skills"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#F97316]">Skills &amp; Technologies</p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Tools and languages in active use
            </h2>
          </div>
          <p className="max-w-md text-sm text-[var(--text-secondary)]">
            Technologies practiced across coursework, personal experiments, and student software
            projects.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SKILL_CATEGORIES.map((category) => (
            <div
              key={category.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
            >
              <div>
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {category.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {category.summary}
                </p>
              </div>

              <ul className="mt-6 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                {category.items.map((skill) => (
                  <li
                    key={skill}
                    className="flex items-center justify-between py-2.5 text-sm font-medium text-[var(--text-primary)]"
                  >
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
