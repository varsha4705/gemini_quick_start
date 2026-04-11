"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Volume2, VolumeX, Maximize2, Bot, Send, Loader2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";

// ── SRT Parser ──────────────────────────────────────────────────────

interface SrtCue {
  index: number;
  startTime: number; // seconds
  endTime: number;
  text: string;
}

function parseSrtTime(timeStr: string): number {
  // Format: HH:MM:SS,mmm
  const [hms, ms] = timeStr.trim().split(",");
  const [h, m, s] = hms.split(":").map(Number);
  return h * 3600 + m * 60 + s + (parseInt(ms) || 0) / 1000;
}

function parseSrt(srt: string): SrtCue[] {
  const blocks = srt.trim().split(/\n\n+/);
  const cues: SrtCue[] = [];
  for (const block of blocks) {
    const lines = block.split("\n");
    if (lines.length < 3) continue;
    const index = parseInt(lines[0]);
    if (isNaN(index)) continue;
    const [startStr, endStr] = lines[1].split("-->").map((s) => s.trim());
    const text = lines.slice(2).join(" ").trim();
    cues.push({
      index,
      startTime: parseSrtTime(startStr),
      endTime: parseSrtTime(endStr),
      text,
    });
  }
  return cues;
}

// ── Chapter markers from SRT (group cues into ~3 min chapters) ──────

interface Chapter {
  time: number;
  label: string;
}

function buildChapters(cues: SrtCue[]): Chapter[] {
  if (cues.length === 0) return [];
  const chapters: Chapter[] = [];
  const INTERVAL = 180; // 3 minutes per chapter
  let nextChapterTime = 0;

  for (const cue of cues) {
    if (cue.startTime >= nextChapterTime) {
      // Use first few words of the cue as chapter label
      const label = cue.text.split(/[.!?]/)[0].trim().slice(0, 50);
      chapters.push({ time: cue.startTime, label: label || `Chapter ${chapters.length + 1}` });
      nextChapterTime = cue.startTime + INTERVAL;
    }
  }
  return chapters;
}

// ── Props ───────────────────────────────────────────────────────────

interface VideoPlayerProps {
  videoUrl?: string;
  srtUrl?: string;
}

// ── Component ───────────────────────────────────────────────────────

export default function VideoPlayer({
  videoUrl = "/Half_Adder_and_Full_Adder_Explained_The_Full_Adder_using_Half_Adder_2160P.mp4",
  srtUrl = "/Half_Adder_and_Full_Adder_Explained_The_Full_Adder_using_Half_Adder_2160P.mp4.srt",
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [cues, setCues] = useState<SrtCue[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [activeCue, setActiveCue] = useState<string>("");

  // Video AI Tutor state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [aiInput, setAiInput] = useState("");
  const [aiSending, setAiSending] = useState(false);
  const [aiConvId, setAiConvId] = useState<string | null>(null);
  const aiEndRef = useRef<HTMLDivElement>(null);

  // Load SRT
  useEffect(() => {
    fetch(srtUrl)
      .then((r) => r.text())
      .then((text) => {
        const parsed = parseSrt(text);
        setCues(parsed);
        setChapters(buildChapters(parsed));
      })
      .catch(console.error);
  }, [srtUrl]);

  // Sync current time
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      // Find active subtitle cue
      const active = cues.find(
        (c) => video.currentTime >= c.startTime && video.currentTime <= c.endTime
      );
      setActiveCue(active?.text ?? "");
    };

    const handleLoaded = () => setDuration(video.duration);
    const handleEnded = () => setPlaying(false);

    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("loadedmetadata", handleLoaded);
    video.addEventListener("ended", handleEnded);
    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("loadedmetadata", handleLoaded);
      video.removeEventListener("ended", handleEnded);
    };
  }, [cues]);

  // Auto-scroll AI
  useEffect(() => {
    aiEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [aiMessages]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  }, []);

  const seekTo = useCallback((time: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = time;
    setCurrentTime(time);
  }, []);

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const pct = (e.clientX - rect.left) / rect.width;
      seekTo(pct * duration);
    },
    [duration, seekTo]
  );

  const changeSpeed = useCallback(() => {
    const next = speed >= 2 ? 0.5 : speed + 0.25;
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  }, [speed]);

  const toggleMute = useCallback(() => {
    if (videoRef.current) videoRef.current.muted = !muted;
    setMuted(!muted);
  }, [muted]);

  const toggleFullscreen = useCallback(() => {
    videoRef.current?.requestFullscreen?.();
  }, []);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Get transcript up to current video position
  const getTranscriptUpToNow = useCallback(() => {
    const relevantCues = cues.filter((c) => c.startTime <= currentTime);
    return relevantCues.map((c) => c.text).join(" ");
  }, [cues, currentTime]);

  // AI send with transcript context
  const handleAiSend = useCallback(async () => {
    if (!aiInput.trim() || aiSending) return;
    const userMsg = aiInput.trim();
    setAiInput("");
    setAiSending(true);
    setAiMessages((prev) => [...prev, { role: "user", content: userMsg }]);

    // Pause video when asking a question
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setPlaying(false);
    }

    const transcriptContext = getTranscriptUpToNow();

    try {
      const result = await apiFetch<{ conversationId: string; response: string }>(
        "/api/chat",
        {
          method: "POST",
          body: JSON.stringify({
            conversationId: aiConvId,
            message: userMsg,
            context: `VIDEO TUTOR MODE: The student is watching a video about Half Adder and Full Adder circuits. They paused at ${formatTime(currentTime)}. Answer ONLY based on the transcript content provided below. If the answer is not in the transcript, say so.\n\nTranscript (from start to ${formatTime(currentTime)}):\n${transcriptContext}`,
          }),
        }
      );
      setAiConvId(result.conversationId);
      setAiMessages((prev) => [...prev, { role: "assistant", content: result.response }]);
    } catch {
      setAiMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I couldn't process that. Please try again." },
      ]);
    } finally {
      setAiSending(false);
    }
  }, [aiInput, aiSending, aiConvId, currentTime, getTranscriptUpToNow]);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const activeChapterIdx = [...chapters].reverse().findIndex((ch) => currentTime >= ch.time);
  const activeChapterRealIdx = activeChapterIdx >= 0 ? chapters.length - 1 - activeChapterIdx : 0;

  return (
    <div className="space-y-4">
      <div className="flex gap-4">
        {/* Video + Controls */}
        <div className="flex-1 space-y-4">
          {/* Video Frame */}
          <div className="relative aspect-video rounded-2xl overflow-hidden bg-gray-900 border border-gray-200 shadow-sm">
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full h-full object-contain"
              onClick={togglePlay}
              playsInline
            />

            {/* Subtitle overlay */}
            {activeCue && (
              <div className="absolute bottom-16 left-1/2 -translate-x-1/2 max-w-[80%] px-3 py-1.5 bg-black/70 rounded-lg">
                <p className="text-xs text-white text-center leading-relaxed">{activeCue}</p>
              </div>
            )}

            {/* Play overlay when paused */}
            {!playing && currentTime === 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={togglePlay}
                  className="w-16 h-16 rounded-full bg-white/20 border border-white/30 flex items-center justify-center cursor-pointer hover:bg-white/30 transition-colors"
                >
                  <Play className="w-6 h-6 text-white ml-1" />
                </motion.div>
              </div>
            )}

            {/* Controls overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
              {/* Progress bar */}
              <div
                className="w-full h-1 rounded-full bg-white/20 mb-3 cursor-pointer group"
                onClick={handleProgressClick}
              >
                <div
                  className="h-full rounded-full bg-blue-500 relative group-hover:h-1.5 transition-all"
                  style={{ width: `${progress}%` }}
                >
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>

              {/* Control buttons */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button onClick={togglePlay} className="text-white hover:text-blue-300 transition-colors cursor-pointer">
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button onClick={toggleMute} className="text-white/60 hover:text-white transition-colors cursor-pointer">
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <span className="text-[11px] text-gray-400 font-mono">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={changeSpeed}
                    className="text-[10px] font-bold text-blue-300 bg-blue-500/20 px-2 py-0.5 rounded cursor-pointer hover:bg-blue-500/30 transition-colors"
                  >
                    {speed}x
                  </button>
                  <button
                    onClick={() => { setAiOpen(!aiOpen); }}
                    className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer transition-colors ${aiOpen ? "text-amber-300 bg-amber-500/20" : "text-white/60 hover:text-white bg-white/10"}`}
                  >
                    <img src="/bot_nobg.png" alt="" className="w-3.5 h-3.5 object-contain" /> Ask AI
                  </button>
                  <button onClick={toggleFullscreen} className="text-white/60 hover:text-white transition-colors cursor-pointer">
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Chapter List */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Chapters</h3>
            <div className="space-y-1">
              {chapters.map((ch, i) => (
                <motion.button
                  key={i}
                  whileHover={{ x: 4 }}
                  onClick={() => seekTo(ch.time)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    i === activeChapterRealIdx
                      ? "bg-primary/5 border border-blue-200"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <span className={`text-[11px] font-mono w-10 ${i === activeChapterRealIdx ? "text-primary" : "text-gray-500"}`}>
                    {formatTime(ch.time)}
                  </span>
                  <span className={`text-xs ${i === activeChapterRealIdx ? "text-primary font-medium" : "text-gray-600"}`}>
                    {ch.label}
                  </span>
                  {i === activeChapterRealIdx && playing && (
                    <motion.div
                      animate={{ scale: [1, 1.3, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className="ml-auto w-1.5 h-1.5 rounded-full bg-primary"
                    />
                  )}
                </motion.button>
              ))}
            </div>
          </div>
        </div>

        {/* Video AI Tutor Panel */}
        <AnimatePresence>
          {aiOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 300, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="flex-shrink-0 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
            >
              <div className="p-4 h-full flex flex-col" style={{ minHeight: 400 }}>
                <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center">
                      <img src="/bot_nobg.png" alt="Bot" className="w-4 h-4 object-contain drop-shadow-sm" />
                    </div>
                    <div>
                      <h3 className="text-[11px] font-bold text-gray-900">Video Tutor</h3>
                      <p className="text-[9px] text-gray-400">Ask about the video</p>
                    </div>
                  </div>
                  <button onClick={() => setAiOpen(false)} className="p-1 rounded-lg hover:bg-gray-100 cursor-pointer">
                    <X className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto mb-3">
                  {aiMessages.length === 0 && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                      <p className="text-[11px] text-gray-700">
                        Pause the video anytime and ask me about what you&apos;ve watched so far. I&apos;ll answer based only on the video content up to your current position.
                      </p>
                    </div>
                  )}
                  {aiMessages.map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`max-w-[90%] px-3 py-2 rounded-xl text-[11px] leading-relaxed whitespace-pre-wrap ${
                        msg.role === "user"
                          ? "bg-amber-500 text-white rounded-br-sm"
                          : "bg-gray-100 text-gray-700 rounded-bl-sm"
                      }`}>
                        {msg.content}
                      </div>
                    </motion.div>
                  ))}
                  {aiSending && (
                    <div className="flex justify-start">
                      <div className="px-3 py-2 rounded-xl rounded-bl-sm bg-gray-100 text-gray-400 text-[11px] flex items-center gap-2">
                        <Loader2 className="w-3 h-3 animate-spin" /> Thinking...
                      </div>
                    </div>
                  )}
                  <div ref={aiEndRef} />
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleAiSend()}
                    placeholder="Ask about the video..."
                    disabled={aiSending}
                    className="flex-1 px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/10 transition-colors disabled:opacity-50"
                  />
                  <button
                    onClick={handleAiSend}
                    disabled={aiSending || !aiInput.trim()}
                    className="p-2 rounded-xl bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
