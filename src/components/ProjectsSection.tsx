import { useState } from 'react';
import { ArrowUpRight, Code2, ExternalLink, Github } from 'lucide-react';
import {
  CONTACT_INFO,
  PROJECTS,
  type ProjectCategory,
  type ProjectItem,
} from '../data/portfolioData';
import { CustomReticlePreview } from './CustomReticlePreview';
import { ProjectModal } from './ProjectModal';

const FILTER_CATEGORIES: ProjectCategory[] = [
  'All',
  'Python & Data',
  'Vision & Voice',
  'Web & Campus',
];

function ProjectThumbnail({ project }: { project: ProjectItem }) {
  const [imgError, setImgError] = useState(false);

  if (project.interactiveReticle) {
    return <CustomReticlePreview compact />;
  }

  if (!project.imageUrl || imgError) {
    return (
      <div className="flex h-full min-h-[210px] w-full flex-col items-center justify-center bg-[#121215] p-6 text-center">
        <Code2 className="h-8 w-8 text-[#F97316]" aria-hidden="true" />
        <p className="mt-3 font-display text-base font-semibold text-white">{project.title}</p>
        <p className="mt-1 text-xs text-zinc-400">{project.subtitle}</p>
      </div>
    );
  }

  return (
    <img
      src={project.imageUrl}
      alt={project.imageAlt || `${project.title} preview`}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
    />
  );
}

export function ProjectsSection() {
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory>('All');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);

  const filteredProjects =
    selectedCategory === 'All'
      ? PROJECTS
      : PROJECTS.filter((project) => project.category === selectedCategory);

  return (
    <section
      id="projects"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        {/* Header & Category Filter Controls */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#F97316]">Featured Projects</p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Practical builds across Python, vision, automation, and the web
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1"
          >
            {FILTER_CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] ${
                    isSelected
                      ? 'bg-[var(--bg-card)] text-[#F97316] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Bento Showcase Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
          {filteredProjects.map((project, index) => {
            const isFeaturedSpan =
              project.featured && selectedCategory === 'All' && index === 0;

            return (
              <article
                key={project.id}
                className={`group flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] transition-colors duration-150 hover:border-[#F97316]/60 ${
                  isFeaturedSpan
                    ? 'md:col-span-2 lg:col-span-12 lg:grid lg:grid-cols-12'
                    : 'lg:col-span-6'
                }`}
              >
                {/* Media Frame */}
                <div
                  className={`relative overflow-hidden bg-[#121215] ${
                    isFeaturedSpan
                      ? 'aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:min-h-[340px]'
                      : 'aspect-[4/3]'
                  }`}
                >
                  <ProjectThumbnail project={project} />
                </div>

                {/* Card Body */}
                <div
                  className={`flex flex-1 flex-col justify-between p-6 ${
                    isFeaturedSpan ? 'lg:col-span-5 lg:p-8' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span>{project.category}</span>
                      <span className="font-medium text-[#F97316]">{project.subtitle}</span>
                    </div>

                    <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                      {project.title}
                    </h3>

                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {project.description}
                    </p>

                    {isFeaturedSpan && (
                      <ul className="mt-4 space-y-1.5 border-t border-[var(--border-subtle)] pt-4 text-sm text-[var(--text-secondary)]">
                        {project.highlights.map((highlight) => (
                          <li key={highlight} className="flex items-start gap-2">
                            <span aria-hidden="true" className="text-[#F97316]">
                              —
                            </span>
                            <span>{highlight}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
                    {/* Clean unboxed technology list */}
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      {project.technologies.join(' · ')}
                    </p>

                    {/* Action Row */}
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveProject(project)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
                      >
                        <span>Explore Project</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      {project.githubUrl ? (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#F97316] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
                        >
                          <Github className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>GitHub Repo</span>
                        </a>
                      ) : (
                        <a
                          href={CONTACT_INFO.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Repository URL configurable in portfolioData.ts — opens GitHub profile"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#F97316] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
                        >
                          <Github className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>GitHub Profile</span>
                        </a>
                      )}

                      {project.liveDemoUrl && (
                        <a
                          href={project.liveDemoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#F97316] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Live Demo</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Project Exploration Modal */}
      {activeProject && (
        <ProjectModal project={activeProject} onClose={() => setActiveProject(null)} />
      )}
    </section>
  );
}
