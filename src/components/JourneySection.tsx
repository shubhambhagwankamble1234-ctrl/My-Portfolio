import { LEARNING_JOURNEY } from '../data/portfolioData';

export function JourneySection() {
  return (
    <section
      id="journey"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Sticky Editorial Heading Column */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <p className="text-sm font-medium text-[#F97316]">Learning Journey</p>
              <h2
                className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Progression from core syntax to applied systems
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                Each milestone reflects hands-on experimentation—moving from foundational Python
                scripts toward computer vision, cybersecurity fundamentals, and multi-module web
                projects.
              </p>
            </div>
          </div>

          {/* Clean Editable Timeline Column */}
          <div className="lg:col-span-8">
            <ol className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
              {LEARNING_JOURNEY.map((item) => (
                <li
                  key={item.step}
                  className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-12 sm:items-start sm:gap-6"
                >
                  <div className="flex items-center justify-between sm:col-span-3 sm:block">
                    <span className="font-mono-tabular text-sm font-semibold text-[#F97316]">
                      Stage {item.step}
                    </span>
                    <p className="text-xs font-medium text-[var(--text-secondary)] sm:mt-1">
                      {item.focus}
                    </p>
                  </div>

                  <div className="sm:col-span-9">
                    <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
