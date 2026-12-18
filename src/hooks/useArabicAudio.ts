import { useCallback, useEffect, useRef, useState } from "react";
import { getAudioCacheKey, type TtsMode } from "../data/audioManifest";

export type { TtsMode };

interface StaticManifestInfo {
  version: number;
  keys: Set<string>;
}

let staticManifestPromise: Promise<StaticManifestInfo> | null = null;
let staticManifestCache: StaticManifestInfo | null = null;

function loadStaticManifest(): Promise<StaticManifestInfo> {
  if (staticManifestCache) return Promise.resolve(staticManifestCache);
  if (!staticManifestPromise) {
    staticManifestPromise = fetch("/assets/audio/manifest.json", { cache: "no-cache" })
      .then((res) => (res.ok ? res.json() : { version: 1, keys: [] }))
      .then((data: { version?: number; keys?: string[] }) => {
        staticManifestCache = {
          version: typeof data.version === "number" ? data.version : 1,
          keys: new Set(Array.isArray(data.keys) ? data.keys : []),
        };
        return staticManifestCache;
      })
      .catch(() => {
        staticManifestCache = { version: 1, keys: new Set() };
        return staticManifestCache;
      });
  }
  return staticManifestPromise;
}

// Kick off manifest fetch eagerly at module load so first click is instant
if (typeof window !== "undefined") {
  void loadStaticManifest();
}

export interface SequenceAudioItem {
  id: string;
  text: string;
  mode: TtsMode;
}

export interface PlaySequenceOptions {
  pauseBetweenMs?: number;
}

export function useArabicAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sequenceCancelRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastReportedTimeRef = useRef<number>(-1);

  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [sequenceActiveId, setSequenceActiveId] = useState<string | null>(null);
  const [sequenceItemId, setSequenceItemId] = useState<string | null>(null);
  const [sequencePauseSeconds, setSequencePauseSeconds] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [isLooping, setIsLooping] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const playbackRateRef = useRef<number>(1.0);
  const isLoopingRef = useRef<boolean>(false);

  const stopTimeTracker = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastReportedTimeRef.current = -1;
    setCurrentTime(0);
    setDuration(0);
  }, []);

  const startTimeTracker = useCallback((audio: HTMLAudioElement) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastReportedTimeRef.current = -1;

    const tick = () => {
      if (audioRef.current !== audio) return;
      const t = audio.currentTime || 0;
      const d = Number.isFinite(audio.duration) ? audio.duration : 0;
      if (d > 0) setDuration(d);
      if (Math.abs(t - lastReportedTimeRef.current) >= 0.015) {
        lastReportedTimeRef.current = t;
        setCurrentTime(t);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    isLoopingRef.current = isLooping;
    if (audioRef.current) {
      audioRef.current.loop = isLooping;
    }
  }, [isLooping]);

  const stop = useCallback(() => {
    sequenceCancelRef.current += 1;
    stopTimeTracker();
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors
      }
    }
    setPlayingId(null);
    setLoadingId(null);
    setSequenceActiveId(null);
    setSequenceItemId(null);
    setSequencePauseSeconds(0);
  }, [stopTimeTracker]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const resolveAudioSource = useCallback(
    async (text: string, mode: TtsMode): Promise<string | null> => {
      const trimmed = text.trim();
      const staticKey = getAudioCacheKey(mode, trimmed);
      const { version, keys: staticKeys } = await loadStaticManifest();

      // Only play pre-created static MP3 files from manifest
      if (staticKeys.has(staticKey)) {
        return `/assets/audio/${staticKey}.mp3?v=${version}`;
      }
      const fallbackModes: TtsMode[] = ["word", "passage", "poem", "proverb"];
      for (const altMode of fallbackModes) {
        if (altMode === mode) continue;
        const altKey = getAudioCacheKey(altMode, trimmed);
        if (staticKeys.has(altKey)) {
          return `/assets/audio/${altKey}.mp3?v=${version}`;
        }
      }

      return null;
    },
    []
  );

  const playArabic = useCallback(
    async (id: string, text: string, mode: TtsMode = "passage") => {
      setError(null);

      // Toggle off if already playing this exact item
      if (playingId === id && !sequenceActiveId) {
        stop();
        return;
      }

      stop();
      const myRun = sequenceCancelRef.current;

      const trimmed = text.trim();
      if (!trimmed) return;

      const staticKey = getAudioCacheKey(mode, trimmed);
      const isKnownInstant = Boolean(staticManifestCache?.keys.has(staticKey));

      if (!isKnownInstant) {
        setLoadingId(id);
      }

      const audioSrc = await resolveAudioSource(trimmed, mode);
      if (sequenceCancelRef.current !== myRun) return;
      setLoadingId(null);

      if (!audioSrc) {
        setPlayingId(null);
        return;
      }

      if (sequenceCancelRef.current !== myRun) return;

      setLoadingId(null);
      const audio = new Audio(audioSrc);
      audio.playbackRate = playbackRateRef.current;
      audio.loop = isLoopingRef.current;
      audioRef.current = audio;
      setPlayingId(id);
      setCurrentTime(0);

      audio.onended = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          stopTimeTracker();
          setPlayingId(null);
        }
      };

      audio.onerror = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          stopTimeTracker();
          setPlayingId(null);
          setError("Ralat memainkan fail audio. Sila cuba semula.");
        }
      };

      try {
        await audio.play();
        if (audioRef.current === audio) {
          startTimeTracker(audio);
        }
      } catch {
        stopTimeTracker();
        setPlayingId(null);
        setError("Pelayar menyekat main balik audio. Sila klik sekali lagi.");
      }
    },
    [playingId, sequenceActiveId, stop, resolveAudioSource, startTimeTracker, stopTimeTracker]
  );

  /**
   * Plays a list of sentences/proverbs/lines sequentially while updating `playingId`,
   * `sequenceItemId`, and live `currentTime`. After each item finishes reading,
   * keeps `sequenceItemId` active so its popup stays visible for `pauseBetweenMs`
   * (default 4000ms) before opening the next item (or closing after the last item).
   */
  const playSequence = useCallback(
    async (
      sequenceGroupId: string,
      items: SequenceAudioItem[],
      options?: PlaySequenceOptions
    ) => {
      setError(null);
      if (sequenceActiveId === sequenceGroupId) {
        stop();
        return;
      }

      stop();
      const myRun = sequenceCancelRef.current;
      const pauseMs = options?.pauseBetweenMs ?? 4000;
      setSequenceActiveId(sequenceGroupId);
      setSequenceItemId(null);
      setSequencePauseSeconds(0);

      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        if (sequenceCancelRef.current !== myRun) return;

        setSequenceItemId(item.id);
        setSequencePauseSeconds(0);
        const src = await resolveAudioSource(item.text, item.mode);
        if (!src) {
          if (sequenceCancelRef.current !== myRun) return;
          setError("Fail audio bacaan yang tersedia tidak ditemui.");
          stop();
          return;
        }

        if (sequenceCancelRef.current !== myRun) return;

        await new Promise<void>((resolve) => {
          const audio = new Audio(src);
          audio.playbackRate = playbackRateRef.current;
          audioRef.current = audio;
          setPlayingId(item.id);
          setCurrentTime(0);

          audio.onended = () => {
            if (audioRef.current === audio) {
              audioRef.current = null;
              stopTimeTracker();
            }
            resolve();
          };
          audio.onerror = () => {
            if (audioRef.current === audio) {
              audioRef.current = null;
              stopTimeTracker();
            }
            resolve();
          };

          audio
            .play()
            .then(() => {
              if (audioRef.current === audio) {
                startTimeTracker(audio);
              }
            })
            .catch(() => {
              stopTimeTracker();
              resolve();
            });
        });

        if (sequenceCancelRef.current !== myRun) return;

        // Reading finished: stop active audio state, but keep sequenceItemId visible in the popup for 4 seconds
        setPlayingId(null);

        if (pauseMs > 0) {
          const endAt = Date.now() + pauseMs;
          while (Date.now() < endAt) {
            if (sequenceCancelRef.current !== myRun) return;
            const remainingSec = Math.max(
              1,
              Math.ceil((endAt - Date.now()) / 1000)
            );
            setSequencePauseSeconds(remainingSec);
            const slice = Math.min(200, Math.max(20, endAt - Date.now()));
            await new Promise((r) => setTimeout(r, slice));
          }
          if (sequenceCancelRef.current !== myRun) return;
          setSequencePauseSeconds(0);
        }
      }

      if (sequenceCancelRef.current === myRun) {
        stopTimeTracker();
        setPlayingId(null);
        setSequenceActiveId(null);
        setSequenceItemId(null);
        setSequencePauseSeconds(0);
      }
    },
    [sequenceActiveId, stop, resolveAudioSource, startTimeTracker, stopTimeTracker]
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    playingId,
    loadingId,
    sequenceActiveId,
    sequenceItemId,
    sequencePauseSeconds,
    error,
    playbackRate,
    setPlaybackRate,
    isLooping,
    setIsLooping,
    currentTime,
    duration,
    playArabic,
    playSequence,
    stop,
    clearError,
  };
}
