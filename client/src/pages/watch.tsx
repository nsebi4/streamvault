import { useEffect, useRef, useState } from "react";
import { useRoute, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ArrowLeft, Play, Pause, Volume2, VolumeX, SkipForward } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import type { Content, Episode } from "@shared/schema";

export default function WatchPage() {
  const [, paramsMovie] = useRoute("/watch/:id");
  const [, paramsEpisode] = useRoute("/watch/:id/episode/:episodeId");
  const contentId = Number((paramsMovie || paramsEpisode)?.id);
  const episodeId = paramsEpisode?.episodeId ? Number(paramsEpisode.episodeId) : undefined;
  const { user } = useAuth();

  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying]     = useState(false);
  const [muted, setMuted]         = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [duration, setDuration]   = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const { data: item } = useQuery<Content>({
    queryKey: ["/api/content", contentId],
    queryFn: () => apiRequest("GET", `/api/content/${contentId}`).then(r => r.json()),
  });

  const { data: episodes = [] } = useQuery<Episode[]>({
    queryKey: ["/api/content", contentId, "episodes"],
    queryFn: () => apiRequest("GET", `/api/content/${contentId}/episodes`).then(r => r.json()),
    enabled: !!episodeId,
  });

  const currentEpisode = episodes.find(e => e.id === episodeId);
  const nextEpisode = episodes.find(e =>
    e.season === currentEpisode?.season && e.episode === (currentEpisode?.episode ?? 0) + 1
  );
  const videoUrl = episodeId ? currentEpisode?.videoUrl : item?.videoUrl;

  const trackMutation = useMutation({
    mutationFn: (progress: number) =>
      apiRequest("POST", "/api/history", {
        contentId, episodeId: episodeId ?? null,
        progress: Math.floor(progress),
        completed: duration > 0 && progress >= duration * 0.9,
      }),
  });

  const resetTimer = () => {
    setShowControls(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { if (playing) setShowControls(false); }, 3500);
  };

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);
  useEffect(() => {
    if (!user) return;
    const iv = setInterval(() => {
      if (videoRef.current && playing) trackMutation.mutate(videoRef.current.currentTime);
    }, 10000);
    return () => clearInterval(iv);
  }, [playing, user]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    playing ? videoRef.current.pause() : videoRef.current.play();
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;

  if (!videoUrl) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 bg-black">
      <p className="text-lg font-semibold" style={{ color: "var(--sv-text)" }}>No video available</p>
      <p className="text-sm" style={{ color: "var(--sv-text-muted)" }}>Upload a video via the admin panel.</p>
      <Link href={`/content/${contentId}`}>
        <button className="btn-primary px-5 py-2 text-sm rounded-lg">Go Back</button>
      </Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-black relative select-none"
      onMouseMove={resetTimer} onClick={resetTimer} data-testid="watch-page">

      {/* Top */}
      <div className={`absolute top-0 left-0 right-0 z-20 px-6 pt-5 pb-16 bg-gradient-to-b from-black/80 to-transparent transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"}`}>
        <Link href={`/content/${contentId}`}>
          <button className="flex items-center gap-2 text-sm font-medium transition-colors hover:text-[var(--sv-blue)]"
            style={{ color: "var(--sv-text-muted)" }} data-testid="btn-back">
            <ArrowLeft size={17} />
            {item?.title}{currentEpisode && ` · S${currentEpisode.season} E${currentEpisode.episode}: ${currentEpisode.title}`}
          </button>
        </Link>
      </div>

      <video ref={videoRef} src={videoUrl} className="w-full h-screen object-contain"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={() => setDuration(videoRef.current?.duration ?? 0)}
        onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime ?? 0)}
        onClick={togglePlay}
        data-testid="video-player"
      />

      {/* Controls */}
      <div className={`absolute bottom-0 left-0 right-0 z-20 px-6 pb-6 pt-20 bg-gradient-to-t from-black/90 to-transparent transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
        <input type="range" min={0} max={duration || 100} value={currentTime}
          onChange={e => {
            if (!videoRef.current) return;
            videoRef.current.currentTime = Number(e.target.value);
            setCurrentTime(Number(e.target.value));
          }}
          className="w-full mb-2 blue-range cursor-pointer"
          style={{ accentColor: "var(--sv-blue)" }}
          data-testid="video-progress"
        />
        <div className="flex justify-between text-xs mb-4" style={{ color: "var(--sv-text-muted)" }}>
          <span>{fmt(currentTime)}</span><span>{fmt(duration)}</span>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={togglePlay}
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ background: "var(--sv-blue)" }}
            aria-label={playing ? "Pause" : "Play"} data-testid="btn-play-pause">
            {playing
              ? <Pause size={17} fill="#090d14" style={{ color: "#090d14" }} />
              : <Play  size={17} fill="#090d14" className="ml-0.5" style={{ color: "#090d14" }} />}
          </button>

          {nextEpisode && (
            <Link href={`/watch/${contentId}/episode/${nextEpisode.id}`}>
              <button className="flex items-center gap-1.5 text-sm transition-colors hover:text-[var(--sv-blue)]"
                style={{ color: "var(--sv-text-muted)" }} data-testid="btn-next-episode">
                <SkipForward size={17} /> Next
              </button>
            </Link>
          )}

          <button onClick={() => {
              if (!videoRef.current) return;
              videoRef.current.muted = !muted;
              setMuted(!muted);
            }}
            className="ml-2 transition-colors hover:text-[var(--sv-blue)]"
            style={{ color: "var(--sv-text-muted)" }} data-testid="btn-mute">
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          <div className="flex-1" />
          <span className="text-sm hidden md:block" style={{ color: "var(--sv-text-muted)" }}>
            {item?.title}{currentEpisode && ` · E${currentEpisode.episode}`}
          </span>
        </div>
      </div>
    </div>
  );
}
