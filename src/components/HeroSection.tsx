import { ArrowDownRight, Github, Linkedin, Mail, Moon, Sun } from 'lucide-react';
import { CONTACT_INFO, PERSONAL_INFO } from '../data/portfolioData';
import { JarvisAvatarViewport } from './JarvisAvatarViewport';

interface HeroSectionProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const OVERVIEW_STRIP = [
  { label: 'Program', value: 'B.Tech CSE (AI & ML)' },
  { label: 'Academic Year', value: 'First Year Undergraduate' },
  { label: 'Institution', value: 'MIT Academy of Engineering, Pune' },
  { label: 'Core Focus', value: 'AI/ML, Cybersecurity & Systems' },
];

export function HeroSection({ theme, onToggleTheme }: HeroSectionProps) {
  return (
    <section
      id="hero"
      className="relative border-b border-[var(--border-subtle)] bg-technical-grid"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Typographic Hierarchy & CTAs */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-sm font-medium text-[#F97316]">
                {PERSONAL_INFO.education.year} B.Tech CSE (AI &amp; ML) · {PERSONAL_INFO.location}
              </p>

              <h1
                className="mt-4 font-display text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]"
                style={{ textWrap: 'balance' }}
              >
                {PERSONAL_INFO.name}
              </h1>

              <p
                className="mt-3 font-display text-xl font-medium text-[var(--text-primary)]/90 sm:text-2xl"
                style={{ textWrap: 'balance' }}
              >
                {PERSONAL_INFO.headline}
              </p>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-[1.0625rem]">
                {PERSONAL_INFO.intro}
              </p>

              {/* Primary and Secondary CTAs */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#projects"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#F97316] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)]"
                >
                  <span>Explore My Projects</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href="#contact"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#F97316] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)]"
                >
                  Contact Me
                </a>
              </div>
            </div>

            {/* Social Links & Subtle Theme Toggle Utility Row */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6">
              <div className="flex items-center gap-3">
                <a
                  href={CONTACT_INFO.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Shubham Kamble on GitHub"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#F97316] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>GitHub</span>
                </a>

                <a
                  href={CONTACT_INFO.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Shubham Kamble on LinkedIn"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#F97316] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
                >
                  <Linkedin className="h-4 w-4" aria-hidden="true" />
                  <span>LinkedIn</span>
                </a>

                <a
                  href={`mailto:${CONTACT_INFO.email}`}
                  aria-label="Email Shubham Kamble"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#F97316] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Email</span>
                </a>
              </div>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#F97316] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
                    <span>Light Theme</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
                    <span>Dark Theme</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Interactive 3D JARVIS Holographic Avatar */}
          <div className="lg:col-span-6">
            <JarvisAvatarViewport />
          </div>
        </div>

        {/* Full-width 4-column Foundation Strip below Hero Split */}
        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] sm:grid-cols-2 lg:grid-cols-4">
          {OVERVIEW_STRIP.map((item) => (
            <div key={item.label} className="bg-[var(--bg-secondary)] px-5 py-4">
              <p className="text-xs font-medium text-[var(--text-secondary)]">{item.label}</p>
              <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
