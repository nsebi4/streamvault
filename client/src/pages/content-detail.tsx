import { useRoute, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Play, Plus, Check, Star, Clock, ChevronDown } from "lucide-react";
import { useState } from "react";
import Navbar from "@/components/navbar";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Content, Episode } from "@shared/schema";

export default function ContentDetailPage() {
  const [, params] = useRoute("/content/:id");
  const contentId = Number(params?.id);
  const { user } = useAuth();
  const [selectedSeason, setSelectedSeason] = useState(1);

  const { data: item, isLoading } = useQuery<Content>({
    queryKey: ["/api/content", contentId],
    queryFn: () => apiRequest("GET", `/api/content/${contentId}`).then(r => r.json()),
  });

  const { data: episodes = [] } = useQuery<Episode[]>({
    queryKey: ["/api/content", contentId, "episodes"],
    queryFn: () => apiRequest("GET", `/api/content/${contentId}/episodes`).then(r => r.json()),
    enabled: item?.type === "show",
  });

  const { data: listCheck } = useQuery<{ inList: boolean }>({
    queryKey: ["/api/mylist", contentId, "check"],
    queryFn: () => apiRequest("GET", `/api/mylist/${contentId}/check`).then(r => r.json()),
    enabled: !!user,
  });

  const toggleListMutation = useMutation({
    mutationFn: () => listCheck?.inList
      ? apiRequest("DELETE", `/api/mylist/${contentId}`)
      : apiRequest("POST", "/api/mylist", { contentId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mylist"] });
      queryClient.invalidateQueries({ queryKey: ["/api/mylist", contentId, "check"] });
    },
  });

  const seasons = [...new Set(episodes.map(e => e.season))].sort();
  const seasonEps = episodes.filter(e => e.season === selectedSeason);

  if (isLoading) {
    return (
      <div className="min-h-screen" style={{ background: "var(--sv-bg)" }}>
        <Navbar />
        <div className="skeleton w-full h-[55vh]" />
        <div className="px-16 pt-8">
          <div className="skeleton h-12 w-80 rounded mb-4" />
          <div className="skeleton h-4 w-full rounded mb-2" />
          <div className="skeleton h-4 w-2/3 rounded" />
        </div>
      </div>
    );
  }

  if (!item) return null;

  const genres = item.genre.split(",");
  const playHref = item.type === "show" && episodes.length > 0
    ? `/watch/${item.id}/episode/${episodes[0].id}`
    : `/watch/${item.id}`;

  return (
    <div className="min-h-screen page-fade-in" style={{ background: "var(--sv-bg)" }}>
      <Navbar />

      {/* Backdrop */}
      <div className="relative h-[56vh] min-h-[360px] overflow-hidden">
        <img
          src={item.backdropUrl || item.thumbnailUrl}
          alt={item.title}
          className="w-full h-full object-cover"
          style={{ filter: "brightness(0.38) saturate(0.65)" }}
        />
        <div className="hero-gradient absolute inset-0" />
        <div className="absolute bottom-0 left-0 right-0 h-40"
          style={{ background: "linear-gradient(to top, var(--sv-bg), transparent)" }} />
      </div>

      {/* Details */}
      <div className="px-8 md:px-16 -mt-36 relative z-10 pb-20 max-w-5xl">

        <div className="flex items-center gap-2 mb-4">
          <div className="accent-line" />
          <span className="section-label">{item.type === "show" ? "Series" : "Film"}</span>
        </div>

        <h1 className="mb-4 leading-tight"
          style={{
            fontFamily: "'General Sans', sans-serif", fontWeight: 700,
            fontSize: "clamp(1.8rem, 4vw, 3rem)", color: "var(--sv-text)",
          }}
          data-testid="detail-title">
          {item.title}
        </h1>

        {/* Meta */}
        <div className="flex flex-wrap items-center gap-4 mb-5 text-sm">
          <span className="font-semibold" style={{ color: "var(--sv-blue)" }}>★ {item.rating.toFixed(1)}</span>
          <span style={{ color: "var(--sv-text-muted)" }}>{item.year}</span>
          <span className="px-2 py-0.5 rounded text-xs"
            style={{ border: "1px solid var(--sv-border)", color: "var(--sv-text-muted)" }}>
            {item.maturityRating}
          </span>
          {item.duration && (
            <span className="flex items-center gap-1" style={{ color: "var(--sv-text-muted)" }}>
              <Clock size={12} /> {item.duration} min
            </span>
          )}
        </div>

        {/* Genres */}
        <div className="flex flex-wrap gap-2 mb-6">
          {genres.map(g => (
            <Link key={g} href={`/browse?genre=${encodeURIComponent(g.trim())}`}>
              <span className="genre-pill">{g.trim()}</span>
            </Link>
          ))}
        </div>

        <p className="text-sm leading-relaxed mb-8 max-w-2xl" style={{ color: "var(--sv-text-muted)" }}
          data-testid="detail-description">
          {item.description}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-3 mb-12">
          <Link href={playHref}>
            <button className="btn-primary flex items-center gap-2.5 px-8 py-3 rounded-xl text-sm" data-testid="btn-play">
              <Play size={15} fill="#090d14" /> Play
            </button>
          </Link>
          {user && (
            <button
              onClick={() => toggleListMutation.mutate()}
              disabled={toggleListMutation.isPending}
              className="btn-ghost flex items-center gap-2.5 px-6 py-3 rounded-xl text-sm"
              data-testid="btn-my-list"
            >
              {listCheck?.inList
                ? <><Check size={15} style={{ color: "var(--sv-blue)" }} /> In Watchlist</>
                : <><Plus size={15} /> Watchlist</>}
            </button>
          )}
        </div>

        {/* Episodes */}
        {item.type === "show" && episodes.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="accent-line" />
                <h2 className="text-base font-semibold"
                  style={{ fontFamily: "'General Sans', sans-serif", color: "var(--sv-text)" }}>
                  Episodes
                </h2>
              </div>
              {seasons.length > 1 && (
                <div className="relative">
                  <select value={selectedSeason} onChange={e => setSelectedSeason(Number(e.target.value))}
                    className="appearance-none text-sm px-4 py-2 pr-8 rounded-lg cursor-pointer outline-none transition-colors"
                    style={{ background: "var(--sv-surface)", border: "1px solid var(--sv-border)", color: "var(--sv-text)" }}
                    data-testid="select-season">
                    {seasons.map(s => <option key={s} value={s}>Season {s}</option>)}
                  </select>
                  <ChevronDown size={13} className="absolute right-2 top-3 pointer-events-none" style={{ color: "var(--sv-text-muted)" }} />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {seasonEps.map(ep => (
                <Link key={ep.id} href={`/watch/${item.id}/episode/${ep.id}`}>
                  <div
                    className="flex items-center gap-4 p-4 rounded-xl cursor-pointer group transition-all duration-200"
                    style={{ background: "var(--sv-surface)", border: "1px solid var(--sv-border-soft)" }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(59,158,255,0.3)")}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--sv-border-soft)")}
                    data-testid={`episode-${ep.episode}`}
                  >
                    <div className="w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center text-sm font-bold"
                      style={{ background: "var(--sv-surface-2)", color: "var(--sv-text-muted)", border: "1px solid var(--sv-border)" }}>
                      {ep.episode}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: "var(--sv-text)" }}>{ep.title}</p>
                      {ep.description && (
                        <p className="text-xs mt-0.5 line-clamp-1" style={{ color: "var(--sv-text-muted)" }}>{ep.description}</p>
                      )}
                    </div>
                    {ep.duration && <span className="text-xs flex-shrink-0" style={{ color: "var(--sv-text-muted)" }}>{ep.duration} min</span>}
                    <Play size={14} className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: "var(--sv-blue)" }} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
