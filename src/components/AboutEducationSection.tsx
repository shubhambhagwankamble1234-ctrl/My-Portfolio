import { GraduationCap } from 'lucide-react';
import { GOALS_AND_INTERESTS, PERSONAL_INFO } from '../data/portfolioData';

export function AboutEducationSection() {
  return (
    <section id="about" className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Column: About Me Narrative */}
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#F97316]">About Me</p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Building a solid foundation through consistent, hands-on projects
            </h2>

            <div className="mt-6 space-y-4 text-base leading-relaxed text-[var(--text-secondary)]">
              {PERSONAL_INFO.aboutParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            {/* Clean unboxed list of technical interests */}
            <div className="mt-8 border-t border-[var(--border-subtle)] pt-6">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Technical Interests
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {PERSONAL_INFO.interests.join(' · ')}
              </p>
            </div>
          </div>

          {/* Right Column: Clean Education Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[#F97316]">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">Education</p>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {PERSONAL_INFO.education.year}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {PERSONAL_INFO.education.degree}
                </h3>
                <p className="mt-2 text-sm font-medium text-[#F97316]">
                  {PERSONAL_INFO.education.college}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {PERSONAL_INFO.education.summary}
                </p>
              </div>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                <p className="text-xs font-medium text-[var(--text-secondary)]">Career Objective</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]/90">
                  {PERSONAL_INFO.careerGoal}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Goals & Interests Grid */}
        <div id="goals" className="mt-16 border-t border-[var(--border-subtle)] pt-14">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#F97316]">Goals &amp; Direction</p>
            <h2
              className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
              style={{ textWrap: 'balance' }}
            >
              Where I am focusing my learning next
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] sm:grid-cols-2 lg:grid-cols-3">
            {GOALS_AND_INTERESTS.map((goal, idx) => (
              <div key={goal.title} className="bg-[var(--bg-secondary)] p-6">
                <span className="font-mono-tabular text-xs font-medium text-[#F97316]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-2 font-display text-lg font-semibold text-[var(--text-primary)]">
                  {goal.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {goal.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
