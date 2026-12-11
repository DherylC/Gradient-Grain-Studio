import { BackupModal } from './components/modals/BackupModal.tsx';
import { ErrorBoundary } from './components/ui/ErrorBoundary.tsx';
import { Toast } from './components/ui/Toast.tsx';
import { useStudioShortcuts } from './hooks/useStudioShortcuts.ts';
import { HeroView } from './sections/HeroView.tsx';
import { LibraryView } from './sections/LibraryView.tsx';
import { StudioView } from './sections/StudioView.tsx';
import { useStudioStore } from './store/useStudioStore.ts';

export function App() {
  useStudioShortcuts();
  const view = useStudioStore((s) => s.view);

  return (
    <ErrorBoundary fallbackTitle="ChromaGrain Studio hit an unexpected error">
      {view === 'hero' && <HeroView />}
      {view === 'studio' && <StudioView />}
      {view === 'library' && <LibraryView />}
      <BackupModal />
      <Toast />
    </ErrorBoundary>
  );
}
