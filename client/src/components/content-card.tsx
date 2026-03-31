import { useState } from "react";
import { Link } from "wouter";
import { Play, Plus, Check, Star } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import type { Content } from "@shared/schema";

interface ContentCardProps {
  item: Content;
  progress?: number;
  compact?: boolean;
}

export default function ContentCard({ item, progress, compact }: ContentCardProps) {
  const { user } = useAuth();
  const [inList, setInList] = useState(false);
  const [hovered, setHovered] = useState(false);

  const toggleList = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    if (inList) {
      await apiRequest("DELETE", `/api/mylist/${item.id}`);
      setInList(false);
    } else {
      await apiRequest("POST", "/api/mylist", { contentId: item.id });
      setInList(true);
    }
    queryClient.invalidateQueries({ queryKey: ["/api/mylist"] });
  };

  return (
    <Link href={`/content/${item.id}`}>
      <div
        className={`content-card relative rounded-xl overflow-hidden flex-shrink-0 ${compact ? "w-32" : "w-44 md:w-52"}`}
        style={{ background: "var(--sv-surface)" }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        data-testid={`card-content-${item.id}`}
      >
        {/* Thumbnail */}
        <div className="aspect-video relative overflow-hidden">
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500"
            style={{ transform: hovered ? "scale(1.06)" : "scale(1)" }}
            loading="lazy"
          />

          {/* Hover overlay */}
          {hovered && (
            <div className="absolute inset-0 flex items-center justify-center gap-2"
              style={{ background: "rgba(9,13,20,0.55)" }}>
              <Link href={`/watch/${item.id}`} onClick={e => e.stopPropagation()}>
                <button
                  className="w-9 h-9 rounded-full flex items-center justify-center transition-all shadow-lg"
                  style={{ background: "var(--sv-blue)" }}
                  aria-label="Play"
                  data-testid={`btn-play-${item.id}`}
                >
                  <Play size={15} fill="#090d14" className="ml-0.5" style={{ color: "#090d14" }} />
                </button>
              </Link>
              {user && (
                <button
                  onClick={toggleList}
                  className="w-9 h-9 rounded-full flex items-center justify-center transition-all"
                  style={{
                    background: "rgba(14,21,32,0.85)",
                    border: `1px solid ${inList ? "var(--sv-blue)" : "rgba(255,255,255,0.18)"}`,
                    color: inList ? "var(--sv-blue)" : "var(--sv-text)",
                  }}
                  aria-label={inList ? "Remove" : "Add to watchlist"}
                  data-testid={`btn-mylist-${item.id}`}
                >
                  {inList ? <Check size={14} /> : <Plus size={14} />}
                </button>
              )}
            </div>
          )}

          {/* Type badge */}
          <div className="absolute top-1.5 left-1.5">
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide ${
              item.type === "show" ? "badge-show" : "badge-film"
            }`}>
              {item.type === "show" ? "Series" : "Film"}
            </span>
          </div>
        </div>

        {/* Progress */}
        {progress !== undefined && progress > 0 && (
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${Math.min(progress, 100)}%` }} />
          </div>
        )}

        {/* Info */}
        <div className="px-2.5 py-2">
          <p className="text-xs font-semibold truncate" style={{ color: "var(--sv-text)", fontFamily: "'Satoshi', sans-serif" }}>
            {item.title}
          </p>
          <div className="flex items-center gap-1.5 mt-1">
            <Star size={9} style={{ fill: "var(--sv-blue)", color: "var(--sv-blue)" }} />
            <span className="text-[10px] font-medium" style={{ color: "var(--sv-text-muted)" }}>{item.rating.toFixed(1)}</span>
            <span className="text-[10px]" style={{ color: "var(--sv-text-faint)" }}>·</span>
            <span className="text-[10px]" style={{ color: "var(--sv-text-muted)" }}>{item.year}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
