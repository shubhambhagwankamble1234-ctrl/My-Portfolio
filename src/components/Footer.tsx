import { CONTACT_INFO, PERSONAL_INFO } from '../data/portfolioData';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
            {PERSONAL_INFO.name}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {PERSONAL_INFO.education.year} {PERSONAL_INFO.education.degree} ·{' '}
            {PERSONAL_INFO.education.college}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[var(--text-secondary)]">
          <a
            href="#about"
            className="transition-colors duration-150 hover:text-[var(--text-primary)]"
          >
            About
          </a>
          <a
            href="#projects"
            className="transition-colors duration-150 hover:text-[var(--text-primary)]"
          >
            Projects
          </a>
          <a
            href={CONTACT_INFO.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-150 hover:text-[var(--text-primary)]"
          >
            GitHub
          </a>
          <a
            href={CONTACT_INFO.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-150 hover:text-[var(--text-primary)]"
          >
            LinkedIn
          </a>
          <span className="text-[var(--text-secondary)]/70">© {currentYear}</span>
        </div>
      </div>
    </footer>
  );
}
