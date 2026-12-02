import webOsLogo from '../../assets/images/webos_logo_1796194501552.jpg';
import { cn } from '../../utils/cn';

export interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'size-7 rounded-lg',
  sm: 'size-10 rounded-xl',
  md: 'size-11 rounded-2xl',
  lg: 'size-20 rounded-[26px]',
};

/** Official Web OS brand mark rendered as a crisp squircle icon. */
export function BrandLogo({ size = 'md', className }: BrandLogoProps) {
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 overflow-hidden bg-[#070b14] ring-1 ring-white/15',
        SIZE_CLASSES[size],
        className,
      )}
    >
      <img
        src={webOsLogo}
        alt="Web OS logo"
        referrerPolicy="no-referrer"
        className="size-full scale-[1.24] object-cover select-none"
        draggable={false}
      />
    </span>
  );
}
