import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { CustomButton } from '../../components/CustomButton';
import { ScreenShell } from '../../components/ui/ScreenShell';
import { useOS } from '../../context/OSContext';
import { cn } from '../../utils/cn';
import {
  createOnlineSpeechUrl,
  splitTextForSpeech,
  type SpeechChunk,
  type SpeechLanguageMode,
} from './textToSpeechModel';

type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'completed' | 'error';

const LANGUAGE_CHOICES: { id: SpeechLanguageMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'bn', label: 'Bengali' },
  { id: 'en', label: 'English' },
];

function getStatusLabel(
  status: PlaybackStatus,
  current: number,
  total: number,
  browserVoice: boolean,
  onlineVoice: boolean,
): string {
  if (status === 'loading') return browserVoice ? 'Starting…' : 'Connecting…';
  if (status === 'playing') return `${browserVoice ? 'Device voice' : onlineVoice ? 'Online voice' : 'Voice'} · ${current}/${total}`;
  if (status === 'paused') return 'Paused';
  if (status === 'completed') return 'Finished';
  if (status === 'error') return 'Playback failed';
  return 'Ready';
}

export function TextToSpeechApp() {
  const { notify } = useOS();
  const [text, setText] = useState('');
  const [languageMode, setLanguageMode] = useState<SpeechLanguageMode>('auto');
  const [screen, setScreen] = useState<'editor' | 'player'>('editor');
  const [playerText, setPlayerText] = useState('');
  const [segments, setSegments] = useState<SpeechChunk[]>([]);
  const [currentSegment, setCurrentSegment] = useState(0);
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [usingBrowserVoice, setUsingBrowserVoice] = useState(false);
  const [usingOnlineVoice, setUsingOnlineVoice] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const audioRef = useRef<HTMLAudioElement>(null);
  const segmentsRef = useRef<SpeechChunk[]>([]);
  const currentSegmentRef = useRef(0);
  const browserFallbackRef = useRef(false);
  const playbackSessionRef = useRef(0);

  const characterCount = Array.from(text).length;
  const preview = useMemo(() => playerText.replace(/\s+/gu, ' ').trim(), [playerText]);
  const progressPercent = segments.length > 0
    ? status === 'completed'
      ? 100
      : Math.round((currentSegment / segments.length) * 100)
    : 0;

  useEffect(() => {
    segmentsRef.current = segments;
  }, [segments]);

  const startBrowserPlayback = useCallback((fromSegment: number, onlineFailed = false) => {
    if (browserFallbackRef.current) return;
    const synthesis = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      setUsingBrowserVoice(false);
      setUsingOnlineVoice(false);
      setStatus('error');
      setErrorMessage('Device speech unavailable.');
      return;
    }

    const session = ++playbackSessionRef.current;
    browserFallbackRef.current = true;
    setUsingBrowserVoice(true);
    setUsingOnlineVoice(false);
    synthesis.cancel();
    if (audioRef.current) audioRef.current.pause();
    setErrorMessage('');
    if (onlineFailed) {
      notify({ title: 'Switched to device voice', tone: 'warning' });
    }

    const remaining = segmentsRef.current.slice(fromSegment);
    if (remaining.length === 0) {
      setStatus('completed');
      return;
    }

    remaining.forEach((segment, offset) => {
      const utterance = new SpeechSynthesisUtterance(segment.text);
      const languagePrefix = segment.language === 'bn' ? 'bn' : 'en';
      utterance.lang = segment.language === 'bn' ? 'bn-BD' : 'en-US';
      const matchingVoice = synthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith(languagePrefix));
      if (matchingVoice) utterance.voice = matchingVoice;
      utterance.onstart = () => {
        if (session !== playbackSessionRef.current || !browserFallbackRef.current) return;
        currentSegmentRef.current = fromSegment + offset;
        setCurrentSegment(fromSegment + offset);
        setStatus('playing');
      };
      utterance.onend = () => {
        if (session !== playbackSessionRef.current || !browserFallbackRef.current) return;
        const nextSegment = fromSegment + offset + 1;
        currentSegmentRef.current = nextSegment;
        if (offset === remaining.length - 1) setStatus('completed');
        else setCurrentSegment(nextSegment);
      };
      utterance.onerror = () => {
        if (session !== playbackSessionRef.current || !browserFallbackRef.current) return;
        setStatus('error');
        setErrorMessage('Device voice stopped.');
        synthesis.cancel();
      };
      synthesis.speak(utterance);
    });
    setStatus('playing');
  }, [notify]);

  const playOnlineSegment = useCallback((index: number) => {
    const segment = segmentsRef.current[index];
    const audio = audioRef.current;
    if (!segment || !audio) return;

    const session = ++playbackSessionRef.current;
    browserFallbackRef.current = false;
    setUsingBrowserVoice(false);
    setUsingOnlineVoice(true);
    window.speechSynthesis?.cancel();
    currentSegmentRef.current = index;
    setCurrentSegment(index);
    setStatus('loading');
    setErrorMessage('');
    audio.pause();
    audio.src = createOnlineSpeechUrl(segment);
    audio.load();
    void audio.play().then(() => {
      if (session === playbackSessionRef.current && !browserFallbackRef.current) setStatus('playing');
    }).catch(() => startBrowserPlayback(index, true));
  }, [startBrowserPlayback]);

  const handleAudioEnded = () => {
    if (browserFallbackRef.current) return;
    const nextSegment = currentSegmentRef.current + 1;
    if (nextSegment >= segmentsRef.current.length) {
      setStatus('completed');
      return;
    }
    currentSegmentRef.current = nextSegment;
    playOnlineSegment(nextSegment);
  };

  const handleAudioError = () => {
    if (!browserFallbackRef.current && status !== 'idle' && status !== 'paused') {
      startBrowserPlayback(currentSegmentRef.current, true);
    }
  };

  const startPlayback = () => {
    if (segmentsRef.current.length === 0) return;
    browserFallbackRef.current = false;
    setUsingOnlineVoice(false);
    window.speechSynthesis?.cancel();
    currentSegmentRef.current = 0;
    setCurrentSegment(0);
    if (window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') startBrowserPlayback(0);
    else playOnlineSegment(0);
  };

  const switchToOnlineVoice = () => {
    const fromSegment = status === 'playing' || status === 'paused' ? currentSegmentRef.current : 0;
    playOnlineSegment(fromSegment);
  };

  const switchToBrowserVoice = () => {
    const fromSegment = status === 'playing' || status === 'paused' ? currentSegmentRef.current : 0;
    startBrowserPlayback(fromSegment);
  };

  const pausePlayback = () => {
    if (browserFallbackRef.current) window.speechSynthesis?.pause();
    else audioRef.current?.pause();
    setStatus('paused');
  };

  const resumePlayback = () => {
    if (browserFallbackRef.current) {
      window.speechSynthesis?.resume();
      setStatus('playing');
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    void audio.play().then(() => setStatus('playing')).catch(() => startBrowserPlayback(currentSegmentRef.current, true));
  };

  const stopPlayback = () => {
    playbackSessionRef.current += 1;
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.currentTime = 0;
    window.speechSynthesis?.cancel();
    browserFallbackRef.current = false;
    currentSegmentRef.current = 0;
    setCurrentSegment(0);
    setUsingBrowserVoice(false);
    setUsingOnlineVoice(false);
    setStatus('idle');
    setErrorMessage('');
  };

  useEffect(() => () => {
    playbackSessionRef.current += 1;
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
  }, []);

  const openPlayer = () => {
    const cleanText = text.trim();
    const nextSegments = splitTextForSpeech(cleanText, languageMode);
    if (!cleanText || nextSegments.length === 0) {
      notify({ title: 'Enter text first', tone: 'warning' });
      return;
    }
    setPlayerText(cleanText);
    setSegments(nextSegments);
    segmentsRef.current = nextSegments;
    setCurrentSegment(0);
    currentSegmentRef.current = 0;
    setStatus('idle');
    setUsingBrowserVoice(false);
    setUsingOnlineVoice(false);
    setErrorMessage('');
    setScreen('player');
  };

  const editText = () => {
    stopPlayback();
    setText(playerText);
    setScreen('editor');
  };

  const isPlaying = status === 'playing' || status === 'loading';

  return (
    <ScreenShell title="Text to Speech" icon={<Volume2 className="size-[18px]" />}>
      {screen === 'editor' ? (
        <>
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-hairline px-3.5 py-2.5">
              <span className="text-[12.5px] font-semibold text-ink2 tabular-nums">
                {characterCount.toLocaleString('en-US')} chars
              </span>
              {text.trim() && (
                <button
                  type="button"
                  onClick={() => setText('')}
                  className="tap rounded-lg px-2 py-1 text-[11.5px] font-semibold text-ink3 hover:text-red-400"
                >
                  Clear
                </button>
              )}
            </div>
            <textarea
              name="text-to-speech-input"
              autoComplete="off"
              autoCorrect="off"
              spellCheck
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Type or paste text…"
              aria-label="Text to read aloud"
              className="min-h-[220px] w-full resize-y bg-transparent px-3.5 py-3 text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink3"
            />
            <div className="border-t border-hairline px-3.5 py-3">
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-surface3 p-1">
                {LANGUAGE_CHOICES.map((choice) => {
                  const active = languageMode === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setLanguageMode(choice.id)}
                      className={cn(
                        'tap min-h-[36px] rounded-xl text-[12px] font-semibold transition-colors',
                        active ? 'bg-surface2 text-ink shadow-sm' : 'text-ink3 hover:text-ink2',
                      )}
                    >
                      {choice.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <CustomButton
            fullWidth
            size="lg"
            onClick={openPlayer}
            disabled={!text.trim()}
            leadingIcon={<Check className="size-4" />}
          >
            Open player
          </CustomButton>
        </>
      ) : (
        <>
          <section className="card p-4">
            <p className="line-clamp-5 break-words text-[14.5px] leading-relaxed text-ink">
              {preview}
            </p>
          </section>

          <section className="card space-y-4 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-bold text-ink" aria-live="polite">
                  {getStatusLabel(status, Math.min(currentSegment + 1, segments.length), segments.length, usingBrowserVoice, usingOnlineVoice)}
                </p>
                <p className="mt-0.5 text-[11.5px] text-ink3 tabular-nums">
                  {segments.length ? `${Math.min(currentSegment + 1, segments.length)} / ${segments.length}` : '0 / 0'} · {progressPercent}%
                </p>
              </div>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accentsoft text-accent">
                <motion.span
                  animate={isPlaying ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                  transition={{ duration: 0.9, repeat: isPlaying ? Infinity : 0 }}
                >
                  <Volume2 className="size-5" />
                </motion.span>
              </span>
            </div>

            <div
              className="h-2 overflow-hidden rounded-full bg-surface3"
              role="progressbar"
              aria-label="Speech playback progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
            >
              <motion.div
                className="h-full rounded-full bg-accent"
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.2 }}
              />
            </div>

            {errorMessage && (
              <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[12px] text-ink" role="status">
                {errorMessage}
              </p>
            )}

            <div className="grid grid-cols-[1fr_auto_auto] gap-2">
              {status === 'playing' || status === 'loading' ? (
                <CustomButton fullWidth onClick={pausePlayback} disabled={status === 'loading'} leadingIcon={<Pause className="size-4" />}>
                  Pause
                </CustomButton>
              ) : status === 'paused' ? (
                <CustomButton fullWidth onClick={resumePlayback} leadingIcon={<Play className="size-4" />}>
                  Resume
                </CustomButton>
              ) : (
                <CustomButton
                  fullWidth
                  onClick={startPlayback}
                  disabled={segments.length === 0}
                  leadingIcon={status === 'completed' ? <RotateCcw className="size-4" /> : <Play className="size-4" />}
                >
                  {status === 'completed' ? 'Replay' : status === 'error' ? 'Retry' : 'Play'}
                </CustomButton>
              )}
              <button
                type="button"
                onClick={stopPlayback}
                aria-label="Stop"
                className="tap grid size-11 place-items-center rounded-2xl border border-hairline bg-surface3 text-ink2 hover:text-red-400"
              >
                <Square className="size-4" />
              </button>
              <button
                type="button"
                onClick={editText}
                aria-label="Edit text"
                className="tap grid size-11 place-items-center rounded-2xl border border-hairline bg-surface3 text-ink2 hover:text-ink"
              >
                <ArrowLeft className="size-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={usingOnlineVoice ? switchToBrowserVoice : switchToOnlineVoice}
              className="tap min-h-10 w-full rounded-xl border border-hairline bg-surface3/70 px-3 text-[12px] font-semibold text-ink2 hover:text-ink"
            >
              {usingOnlineVoice ? 'Use device voice' : 'Use online voice'}
            </button>
          </section>

          <audio ref={audioRef} preload="none" onEnded={handleAudioEnded} onError={handleAudioError} className="hidden" aria-hidden="true" />
        </>
      )}
    </ScreenShell>
  );
}
