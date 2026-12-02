import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../../utils/cn';

export interface CalcDisplayProps {
  expression: string;
  grouped: string;
  preview: string;
  memory: number;
}

/** Right-aligned expression readout with live result preview. */
export function CalcDisplay({ grouped, preview, memory }: CalcDisplayProps) {
  const len = grouped.length;
  const size =
    len > 22 ? 'text-[26px]' :
    len > 16 ? 'text-[34px]' :
    len > 11 ? 'text-[44px]' : 'text-[56px]';

  return (
    <div className="relative flex min-h-[164px] w-full flex-col items-end justify-end gap-2 px-5 pb-4 pt-6">
      {memory !== 0 && (
        <span className="absolute left-5 top-6 rounded-lg bg-surface3 px-2 py-0.5 text-[10px] font-bold tracking-wider text-ink2">
          M
        </span>
      )}

      <div className="no-scrollbar w-full overflow-x-auto text-right">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p
            key={grouped}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.12 }}
            className={cn(
              'whitespace-nowrap font-light leading-none tracking-tight text-ink tabular-nums',
              size,
            )}
          >
            {grouped}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="h-6">
        <AnimatePresence>
          {preview && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-[17px] font-semibold tabular-nums text-accent"
            >
              = {preview}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
