"use client";

import { useEffect, useRef, useState } from "react";
import { Headphones, Lock, Loader2, CheckCircle } from "lucide-react";

interface MediaPlayerProps {
  type: "video" | "audio";
  src: string;
  title: string;
  initialSecond?: number;
  durationSeconds?: number;
  isCompleted?: boolean;
  isUpdatingProgress?: boolean;
  onProgressUpdate: (highestSecond: number, completed: boolean) => void;
}

function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function MediaPlayer({
  type,
  src,
  title,
  initialSecond = 0,
  durationSeconds = 0,
  isCompleted = false,
  isUpdatingProgress = false,
  onProgressUpdate,
}: MediaPlayerProps) {
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const maxAllowedRef = useRef<number>(initialSecond);
  const lastSyncedRef = useRef<number>(initialSecond);

  const [currentTime, setCurrentTime] = useState<number>(initialSecond);
  const [duration, setDuration] = useState<number>(durationSeconds);
  const [maxAllowed, setMaxAllowed] = useState<number>(initialSecond);
  const [scrubWarning, setScrubWarning] = useState<boolean>(false);

  useEffect(() => {
    maxAllowedRef.current = initialSecond;
    lastSyncedRef.current = initialSecond;
    setCurrentTime(initialSecond);
    setMaxAllowed(initialSecond);
    setDuration(durationSeconds);
    setScrubWarning(false);
  }, [src, initialSecond, durationSeconds]);

  const handleLoadedMetadata = () => {
    const el = mediaRef.current;
    if (!el) return;
    const realDuration = Number.isFinite(el.duration) ? el.duration : durationSeconds;
    if (realDuration > 0) setDuration(realDuration);
    if (initialSecond > 0 && realDuration > 0 && initialSecond < realDuration - 2) {
      el.currentTime = initialSecond;
    }
  };

  const enforceComplianceLock = (el: HTMLMediaElement) => {
    if (isCompleted) return false;
    if (el.currentTime > maxAllowedRef.current + 2.5) {
      el.currentTime = maxAllowedRef.current;
      setScrubWarning(true);
      setTimeout(() => setScrubWarning(false), 3000);
      return true;
    }
    return false;
  };

  const handleSeeking = () => {
    const el = mediaRef.current;
    if (!el) return;
    enforceComplianceLock(el);
  };

  const handleTimeUpdate = () => {
    const el = mediaRef.current;
    if (!el) return;

    if (enforceComplianceLock(el)) return;

    const current = Math.floor(el.currentTime);
    setCurrentTime(current);

    if (current > maxAllowedRef.current) {
      maxAllowedRef.current = current;
      setMaxAllowed(current);
    }

    if (maxAllowedRef.current - lastSyncedRef.current >= 10) {
      lastSyncedRef.current = maxAllowedRef.current;
      onProgressUpdate(maxAllowedRef.current, false);
    }
  };

  const handlePause = () => {
    if (maxAllowedRef.current > lastSyncedRef.current) {
      lastSyncedRef.current = maxAllowedRef.current;
      onProgressUpdate(maxAllowedRef.current, false);
    }
  };

  const handleEnded = () => {
    const el = mediaRef.current;
    const finalSecond = Math.ceil(
      (el && Number.isFinite(el.duration) ? el.duration : duration) ||
        maxAllowedRef.current
    );
    maxAllowedRef.current = finalSecond;
    lastSyncedRef.current = finalSecond;
    setCurrentTime(finalSecond);
    setMaxAllowed(finalSecond);
    onProgressUpdate(finalSecond, true);
  };

  return (
    <div className="flex-1 bg-stone-50 rounded-b border-t border-stone-100 flex flex-col justify-between p-4 md:p-4 gap-4 overflow-y-auto">
      <div className="flex-1 flex flex-col items-center justify-center">
        {type === "video" ? (
          <div className="w-full max-w-4xl bg-black rounded-lg overflow-hidden shadow-sm border border-stone-800">
            <video
              ref={mediaRef as React.RefObject<HTMLVideoElement>}
              src={src}
              controls
              controlsList="nodownload"
              playsInline
              onLoadedMetadata={handleLoadedMetadata}
              onSeeking={handleSeeking}
              onTimeUpdate={handleTimeUpdate}
              onPause={handlePause}
              onEnded={handleEnded}
              className="w-full max-h-[60vh] bg-black"
            />
          </div>
        ) : (
          <div className="w-full max-w-2xl bg-white rounded-lg border border-stone-200 shadow-sm p-5 flex flex-col items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-700 shadow-inner">
              <Headphones className="w-10 h-10" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">
                Audio SOP
              </p>
              <h3 className="text-base font-semibold text-stone-900">{title}</h3>
            </div>
            <audio
              ref={mediaRef as React.RefObject<HTMLAudioElement>}
              src={src}
              controls
              controlsList="nodownload"
              onLoadedMetadata={handleLoadedMetadata}
              onSeeking={handleSeeking}
              onTimeUpdate={handleTimeUpdate}
              onPause={handlePause}
              onEnded={handleEnded}
              className="w-full"
            />
          </div>
        )}
      </div>

      {/* Compliance Footer */}
      <div className="max-w-4xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 bg-white border border-stone-200 rounded-lg px-4 py-2.5 text-xs text-stone-600">
        <div className="flex items-center gap-2">
          {isCompleted ? (
            <>
              <CheckCircle className="w-4 h-4 text-brand-600 shrink-0" />
              <span className="font-medium text-brand-700">
                Completed — free seeking unlocked for review
              </span>
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                {scrubWarning ? (
                  <span className="text-amber-700 font-semibold">
                    Forward skipping is locked until you watch/listen up to this point.
                  </span>
                ) : (
                  <>
                    Compliance playback: rewind freely or seek up to{" "}
                    <span className="font-semibold text-stone-900">
                      {formatTime(maxAllowed)}
                    </span>
                  </>
                )}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] font-semibold text-stone-500 shrink-0">
          {isUpdatingProgress && (
            <span className="flex items-center gap-1 text-brand-700">
              <Loader2 className="w-3 h-3 animate-spin" /> Saving
            </span>
          )}
          <span className="tabular-nums">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
      </div>
    </div>
  );
}
