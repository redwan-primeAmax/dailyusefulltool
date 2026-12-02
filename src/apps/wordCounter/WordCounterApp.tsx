import { useMemo, useState } from 'react';
import { Copy, FileText, Sparkles, Trash2 } from 'lucide-react';
import { ScreenShell } from '../../components/ui/ScreenShell';
import { useOS } from '../../context/OSContext';
import { analyzeText, createStatsReport, formatDuration } from './wordCounterModel';

const SAMPLE_TEXT = 'Type or paste text to inspect words, characters, sentences, reading time, and vocabulary stats instantly.';

function StatTile({ label, value, prominent = false }: { label: string; value: string | number; prominent?: boolean }) {
  return (
    <div className="rounded-2xl border border-hairline bg-surface2 px-3.5 py-3">
      <p className="truncate text-[11px] font-semibold text-ink3">{label}</p>
      <p
        className={`${prominent ? 'mt-1 text-[24px]' : 'mt-1 text-[18px]'} truncate font-bold tabular-nums tracking-tight text-ink`}
        title={String(value)}
      >
        {value}
      </p>
    </div>
  );
}

function formatPages(pages: number): string {
  return pages === 0 ? '0' : `~${pages.toFixed(1)}`;
}

export function WordCounterApp() {
  const { notify } = useOS();
  const [text, setText] = useState('');
  const [isPasting, setIsPasting] = useState(false);
  const stats = useMemo(() => analyzeText(text), [text]);
  const hasText = text.trim().length > 0;

  const pasteFromClipboard = async () => {
    if (!navigator.clipboard?.readText) {
      notify({ title: 'Paste unavailable', description: 'Paste directly into the text box.', tone: 'warning' });
      return;
    }
    setIsPasting(true);
    try {
      const pastedText = await navigator.clipboard.readText();
      if (!pastedText) {
        notify({ title: 'Clipboard is empty', tone: 'info' });
      } else {
        setText(pastedText);
      }
    } catch {
      notify({ title: 'Clipboard blocked', description: 'Paste directly into the text box.', tone: 'warning' });
    } finally {
      setIsPasting(false);
    }
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(createStatsReport(stats));
      notify({ title: 'Report copied', tone: 'success' });
    } catch {
      notify({ title: 'Could not copy report', tone: 'warning' });
    }
  };

  const detailStats: Array<{ label: string; value: string | number }> = [
    { label: 'Paragraphs', value: stats.paragraphs },
    { label: 'Lines', value: stats.lines },
    { label: 'Unique words', value: stats.uniqueWords },
    { label: 'Diversity', value: `${stats.vocabularyDiversity}%` },
    { label: 'Avg. word', value: `${stats.averageWordLength} ch` },
    { label: 'Avg. sentence', value: `${stats.averageSentenceLength} w` },
    { label: 'Reading time', value: formatDuration(stats.readingSeconds) },
    { label: 'Speaking time', value: formatDuration(stats.speakingSeconds) },
    { label: 'Pages', value: formatPages(stats.estimatedPages) },
    { label: 'Punctuation', value: stats.punctuationMarks },
    { label: 'Numbers', value: stats.numbers },
    { label: 'Letters', value: stats.letters },
    { label: 'Uppercase', value: stats.uppercaseLetters },
    { label: 'Lowercase', value: stats.lowercaseLetters },
    { label: 'Whitespace', value: stats.whitespaceCharacters },
    { label: 'URLs', value: stats.urls },
  ];

  return (
    <ScreenShell
      title="Word Counter"
      icon={<FileText className="size-[18px]" />}
      headerActions={
        <button
          type="button"
          disabled={!hasText}
          onClick={() => void copyReport()}
          className="tap inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-accentsoft px-3 text-[12px] font-semibold text-accent disabled:opacity-40"
        >
          <Copy className="size-3.5" /> Copy
        </button>
      }
    >
      {/* Primary live counts */}
      <div className="grid grid-cols-2 gap-2.5">
        <StatTile label="Words" value={stats.words.toLocaleString('en-US')} prominent />
        <StatTile label="Characters" value={stats.characters.toLocaleString('en-US')} prominent />
        <StatTile label="No spaces" value={stats.charactersWithoutSpaces.toLocaleString('en-US')} />
        <StatTile label="Sentences" value={stats.sentences.toLocaleString('en-US')} />
      </div>

      {/* Text input */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-hairline px-3.5 py-2.5">
          <span className="text-[12.5px] font-semibold text-ink2">Text</span>
          <div className="flex items-center gap-1.5">
            {!hasText && (
              <button
                type="button"
                onClick={() => setText(SAMPLE_TEXT)}
                className="tap inline-flex min-h-8 items-center gap-1 rounded-lg bg-surface3 px-2.5 text-[11.5px] font-semibold text-ink2 hover:text-ink"
              >
                <Sparkles className="size-3" /> Sample
              </button>
            )}
            <button
              type="button"
              onClick={() => void pasteFromClipboard()}
              disabled={isPasting}
              className="tap inline-flex min-h-8 items-center rounded-lg bg-accentsoft px-2.5 text-[11.5px] font-semibold text-accent disabled:opacity-50"
            >
              {isPasting ? 'Pasting…' : 'Paste'}
            </button>
            {hasText && (
              <button
                type="button"
                onClick={() => setText('')}
                aria-label="Clear text"
                className="tap inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-[11.5px] font-semibold text-ink3 hover:text-red-400"
              >
                <Trash2 className="size-3.5" /> Clear
              </button>
            )}
          </div>
        </div>
        <textarea
          name="word-counter-text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type or paste text…"
          aria-label="Text to analyze"
          className="min-h-[190px] w-full resize-y bg-transparent px-3.5 py-3 text-[14.5px] leading-relaxed text-ink outline-none placeholder:text-ink3"
        />
      </section>

      {/* Details */}
      <section className="space-y-2">
        <h2 className="px-0.5 text-[12px] font-bold uppercase tracking-wider text-ink3">Details</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {detailStats.map((item) => (
            <StatTile key={item.label} label={item.label} value={item.value} />
          ))}
        </div>
      </section>

      {/* Extremes */}
      <section className="card grid grid-cols-2 gap-3 p-3.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-ink3">Longest word</p>
          <p className="mt-1 truncate text-[14px] font-bold text-ink" title={stats.longestWord || undefined}>
            {stats.longestWord || '—'}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-ink3">Shortest word</p>
          <p className="mt-1 truncate text-[14px] font-bold text-ink" title={stats.shortestWord || undefined}>
            {stats.shortestWord || '—'}
          </p>
        </div>
      </section>

      {/* Top repeated words */}
      {stats.topWords.length > 0 && (
        <section className="card p-3.5">
          <h2 className="text-[12px] font-bold uppercase tracking-wider text-ink3">Top words</h2>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {stats.topWords.map((item) => (
              <li
                key={item.word}
                className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface3 px-2.5 py-1 text-[12px] text-ink"
              >
                <span className="max-w-36 truncate font-medium">{item.word}</span>
                <span className="font-bold tabular-nums text-accent">{item.count}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ScreenShell>
  );
}
