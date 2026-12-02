import { useCallback, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { BookOpenCheck, CalendarDays, GraduationCap, Menu } from 'lucide-react';
import { IconButton } from '../../components/CustomButton';
import { ScreenShell } from '../../components/ui/ScreenShell';
import { useOS } from '../../context/OSContext';
import { AddSubjectPage } from './pages/AddSubjectPage';
import { ExamHomePage } from './pages/ExamHomePage';
import { ExamSettingsPage } from './pages/ExamSettingsPage';
import { TodayPlanPage } from './pages/TodayPlanPage';
import { ExamNavigationDrawer } from './components/ExamNavigationDrawer';
import { LiquidTransition } from './components/LiquidTransition';
import type { ExamPage } from './examModel';
import { useExamTracker } from './useExamTracker';

const PAGE_CONTENT: Record<ExamPage, { title: string; icon: typeof GraduationCap }> = {
  home: { title: 'Exam Tracker', icon: GraduationCap },
  today: { title: "Today's Plan", icon: CalendarDays },
  addSubject: { title: 'Add Subject', icon: BookOpenCheck },
  settings: { title: 'Exam Settings', icon: GraduationCap },
};

export function ExamTrackerApp() {
  const tracker = useExamTracker();
  const { notify } = useOS();
  const [page, setPage] = useState<ExamPage>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const didNavigateAfterTransition = useRef(false);
  const pageContent = PAGE_CONTENT[page];

  const navigate = useCallback((nextPage: ExamPage) => {
    setPage(nextPage);
    setMenuOpen(false);
  }, []);

  const handleLiquidComplete = useCallback(() => {
    if (didNavigateAfterTransition.current) return;
    didNavigateAfterTransition.current = true;
    setPage('today');
    setTransitioning(false);
  }, []);

  const startStudy = () => {
    didNavigateAfterTransition.current = false;
    setTransitioning(true);
  };

  const completeCategory = (subjectId: string, categoryId: string) => {
    tracker.setCategoryCompleted(subjectId, categoryId, true);
    notify({ title: 'Section complete', tone: 'success' });
  };

  return (
    <ScreenShell
      title={pageContent.title}
      icon={<pageContent.icon className="size-[18px]" />}
      scrollKey={page}
      contentClassName="!space-y-0 !px-0 !pt-3.5"
      headerActions={
        <IconButton
          label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          aria-controls="exam-tracker-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          tone="tonal"
          className="rounded-xl"
        >
          <Menu className="size-[18px]" />
        </IconButton>
      }
    >
      {!tracker.loaded ? (
        <div className="flex min-h-48 items-center justify-center px-4" role="status" aria-live="polite">
          <span className="size-6 animate-spin rounded-full border-2 border-hairline border-t-accent" />
        </div>
      ) : (
        <>
          {page === 'home' && (
            <ExamHomePage
              subjects={tracker.settings.subjects}
              onStartStudy={startStudy}
              onAddSubject={() => navigate('addSubject')}
            />
          )}
          {page === 'today' && (
            <TodayPlanPage
              subjects={tracker.settings.subjects}
              onComplete={completeCategory}
              onAddSubject={() => navigate('addSubject')}
            />
          )}
          {page === 'addSubject' && (
            <AddSubjectPage
              subjects={tracker.settings.subjects}
              geminiApiKey={tracker.settings.geminiApiKey}
              onAddSubjects={tracker.addSubjects}
              onRemoveSubject={tracker.removeSubject}
              onOpenSettings={() => navigate('settings')}
            />
          )}
          {page === 'settings' && (
            <ExamSettingsPage
              settings={tracker.settings}
              onUpdateApiKey={tracker.updateApiKey}
              onReset={tracker.resetAll}
            />
          )}
        </>
      )}

      <ExamNavigationDrawer
        open={menuOpen}
        currentPage={page}
        onNavigate={navigate}
        onClose={() => setMenuOpen(false)}
      />
      <AnimatePresence>
        {transitioning && <LiquidTransition onComplete={handleLiquidComplete} />}
      </AnimatePresence>
    </ScreenShell>
  );
}
