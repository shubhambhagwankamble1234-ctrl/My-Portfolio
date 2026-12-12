import { useEffect } from 'react';
import { ExternalLink, Github, X } from 'lucide-react';
import { CONTACT_INFO, type ProjectItem } from '../data/portfolioData';
import { CustomReticlePreview } from './CustomReticlePreview';

interface ProjectModalProps {
  project: ProjectItem;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#F97316]">
              {project.category} · {project.subtitle}
            </p>
            <h3
              id="project-modal-title"
              className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
            >
              {project.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] transition-colors duration-150 hover:border-[#F97316] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Visual Showcase */}
        <div className="mt-6">
          {project.interactiveReticle ? (
            <CustomReticlePreview />
          ) : (
            project.imageUrl && (
              <div className="aspect-[16/9] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[#121215]">
                <img
                  src={project.imageUrl}
                  alt={project.imageAlt || `${project.title} screenshot`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )
          )}
        </div>

        {/* Overview & Highlights */}
        <p className="mt-6 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          {project.description}
        </p>

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
          <h4 className="text-sm font-semibold text-[var(--text-primary)]">Key Aspects</h4>
          <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
            {project.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span aria-hidden="true" className="text-[#F97316]">
                  —
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Technologies: {project.technologies.join(' · ')}
          </p>
        </div>

        {/* Configurable Links */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-5">
          <div className="flex flex-wrap items-center gap-3">
            {project.githubUrl ? (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#EA580C]"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>View Repository</span>
              </a>
            ) : (
              <a
                href={CONTACT_INFO.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[#F97316]"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>Browse GitHub Profile</span>
              </a>
            )}

            {project.liveDemoUrl && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[#F97316]"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Open Live Demo</span>
              </a>
            )}
          </div>

          {!project.githubUrl && (
            <p className="text-xs text-[var(--text-secondary)]">
              Direct repo URL can be configured in portfolioData.ts.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
