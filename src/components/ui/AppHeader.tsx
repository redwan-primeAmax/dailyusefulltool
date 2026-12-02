import type { ReactNode } from 'react';
import { Settings } from 'lucide-react';
import { useResponsive } from '../../hooks/useResponsive';
import { cn } from '../../utils/cn';
import { IconButton } from '../CustomButton';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  /** Opens the app's own settings screen (top-trigger requirement). */
  onOpenSettings?: () => void;
  actions?: ReactNode;
  settingsLabel?: string;
  className?: string;
}

/** Compact Material top app bar with notch clearance and standard settings trigger. */
export function AppHeader({
  title,
  subtitle,
  icon,
  onOpenSettings,
  actions,
  settingsLabel = 'Settings',
  className,
}: AppHeaderProps) {
  const { frame } = useResponsive();

  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex shrink-0 items-center gap-2.5 border-b border-hairline bg-surface/94 px-4 pb-3 backdrop-blur-xl',
        frame ? 'pt-11' : 'pt-3.5',
        className,
      )}
    >
      {icon && (
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-accentsoft text-accent">
          {icon}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[17px] font-bold leading-tight tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="truncate text-[11.5px] font-medium text-ink3">{subtitle}</p>}
      </div>
      {actions}
      {onOpenSettings && (
        <IconButton label={settingsLabel} onClick={onOpenSettings} tone="tonal">
          <Settings className="size-[18px]" />
        </IconButton>
      )}
    </header>
  );
}
