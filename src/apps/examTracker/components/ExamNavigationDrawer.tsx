import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpenCheck, CalendarDays, GraduationCap, House, Settings2, X } from 'lucide-react';
import type { ExamPage } from '../examModel';

interface Props {
  open: boolean;
  currentPage: ExamPage;
  onNavigate: (page: ExamPage) => void;
  onClose: () => void;
}

const ITEMS: Array<{ page: ExamPage; label: string; icon: typeof House }> = [
  { page: 'home', label: 'Home', icon: House },
  { page: 'today', label: "Today's Plan", icon: CalendarDays },
  { page: 'addSubject', label: 'Add Subject', icon: BookOpenCheck },
  { page: 'settings', label: 'Settings', icon: Settings2 },
];

export function ExamNavigationDrawer({ open, currentPage, onNavigate, onClose }: Props) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex justify-end" role="presentation">
          <motion.button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
          />
          <motion.aside
            id="exam-tracker-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Exam Tracker navigation"
            className="relative flex h-full w-[min(82vw,300px)] flex-col border-l border-hairline bg-surface px-4 pb-6 pt-[max(1.25rem,env(safe-area-inset-top))] text-ink shadow-2xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 29, stiffness: 280 }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-hairline pb-4">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-xl bg-accentsoft text-accent">
                  <GraduationCap className="size-5" />
                </div>
                <p className="text-[15px] font-bold text-ink">Exam Tracker</p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="tap grid size-9 place-items-center rounded-xl bg-surface2 text-ink2 hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>

            <nav className="mt-4 space-y-1.5" aria-label="Main navigation">
              {ITEMS.map(({ page, label, icon: Icon }) => {
                const selected = currentPage === page;
                return (
                  <button
                    key={page}
                    type="button"
                    aria-current={selected ? 'page' : undefined}
                    onClick={() => onNavigate(page)}
                    className={`tap flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-[14px] font-semibold transition-colors ${
                      selected
                        ? 'bg-accentsoft text-accent'
                        : 'text-ink2 hover:bg-surface2 hover:text-ink'
                    }`}
                  >
                    <Icon className="size-[18px] shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
