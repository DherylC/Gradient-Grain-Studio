import { useLiveQuery } from 'dexie-react-hooks';
import { GrainGradient } from '@paper-design/shaders-react';
import { ArrowRight, FolderSimple, GithubLogo } from '@phosphor-icons/react';
import { studioDb } from '../db/studioDb.ts';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../styles/Type.ts';
import { cn } from '../lib/cn.ts';

export function HeroView() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const setView = useStudioStore((s) => s.setView);
  const openStudioToLibrary = useStudioStore((s) => s.openStudioToLibrary);
  const savedCount = useLiveQuery(() => studioDb.projects.count(), [], 0);

  return (
    <main className="relative flex min-h-screen w-full items-center overflow-hidden bg-canvas">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <GrainGradient
          style={{ width: '100%', height: '100%' }}
          colorBack="#080B12"
          colors={['#1E3A8A', '#0EA5E9', '#F59E0B', '#E11D48']}
          shape="ripple"
          softness={0.62}
          intensity={0.48}
          noise={0.34}
          fit="cover"
          scale={1.15}
          speed={prefersReducedMotion ? 0 : 0.35}
          frame={1200}
        />
        <div className="absolute inset-0 bg-canvas/55" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-5xl px-6 py-16 sm:px-10">
        <div className="max-w-3xl space-y-6">
          <h1
            className={cn(
              TYPE_SCALE.heroTitle,
              'origin-left scale-x-[1.03] tracking-[-0.04em]',
            )}
          >
            {STUDIO_COPY.hero.title}
          </h1>

          <p className={TYPE_SCALE.heroSubtitle}>
            {STUDIO_COPY.hero.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setView('studio')}
              className="inline-flex h-11 items-center gap-2.5 rounded-md bg-ink px-5 text-sm font-medium text-canvas transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal cursor-pointer"
            >
              <span>{STUDIO_COPY.hero.primaryCta}</span>
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={openStudioToLibrary}
              className="inline-flex h-11 items-center gap-2 rounded-md border border-border-strong bg-panel/85 px-4 text-sm font-medium text-ink transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal cursor-pointer"
            >
              <FolderSimple size={16} weight="duotone" aria-hidden="true" />
              <span>
                {STUDIO_COPY.hero.secondaryCtaPrefix}
                {savedCount > 0 ? ` (${savedCount})` : ''}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-3 pt-6 text-xs text-ink-muted">
            <span>{STUDIO_COPY.credit.label}</span>
            <span className="text-border-strong">·</span>
            <a
              href={STUDIO_COPY.credit.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border-strong bg-panel/80 px-2.5 text-xs text-ink transition-colors hover:bg-surface"
            >
              <GithubLogo size={14} weight="duotone" aria-hidden="true" />
              <span>{STUDIO_COPY.credit.githubLabel}</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
