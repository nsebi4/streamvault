import { useEffect } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Play, Info, ArrowRight } from "lucide-react";
import Navbar from "@/components/navbar";
import ContentRow from "@/components/content-row";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Content } from "@shared/schema";

export default function HomePage() {
  const { user } = useAuth();

  const { mutate: seed } = useMutation({
    mutationFn: () => apiRequest("POST", "/api/seed").then(r => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/content"] }),
  });

  const { data: allContent = [], isLoading } = useQuery<Content[]>({
    queryKey: ["/api/content"],
  });

  const { data: featured = [] } = useQuery<Content[]>({
    queryKey: ["/api/content", { featured: true }],
    queryFn: () => apiRequest("GET", "/api/content?featured=true").then(r => r.json()),
  });

  useEffect(() => {
    if (!isLoading && allContent.length === 0) seed();
  }, [isLoading, allContent.length]);

  const hero = featured[0];
  const movies   = allContent.filter(c => c.type === "movie");
  const shows    = allContent.filter(c => c.type === "show");
  const trending = [...allContent].sort((a, b) => b.rating - a.rating).slice(0, 8);
  const action   = allContent.filter(c => c.genre.includes("Action") || c.genre.includes("Thriller"));
  const drama    = allContent.filter(c => c.genre.includes("Drama"));

  return (
    <div className="min-h-screen" style={{ background: "var(--sv-bg)" }}>
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      {hero ? (
        <section className="relative h-[88vh] min-h-[540px] overflow-hidden">
          <div className="absolute inset-0">
            <img
              src={hero.backdropUrl || hero.thumbnailUrl}
              alt={hero.title}
              className="w-full h-full object-cover"
              style={{ filter: "brightness(0.45) saturate(0.75)" }}
            />
            <div className="hero-gradient absolute inset-0" />
            {/* subtle blue ambient at bottom */}
            <div className="absolute bottom-0 left-0 right-0 h-48"
              style={{ background: "linear-gradient(to top, var(--sv-bg), transparent)" }} />
          </div>

          <div className="relative z-10 h-full flex flex-col justify-end pb-24 px-8 md:px-16 max-w-3xl">
            {/* Eyebrow */}
            <div className="flex items-center gap-3 mb-5">
              <div className="accent-line" />
              <span className="section-label">Featured</span>
            </div>

            {/* Title */}
            <h1
              className="mb-4 leading-[1.06]"
              style={{
                fontFamily: "'General Sans', sans-serif",
                fontWeight: 700,
                fontSize: "clamp(2.4rem, 5vw, 4rem)",
                color: "var(--sv-text)",
              }}
              data-testid="hero-title"
            >
              {hero.title}
            </h1>

            {/* Meta */}
            <div className="flex items-center gap-4 mb-4 text-sm">
              <span className="font-semibold" style={{ color: "var(--sv-blue)" }}>
                ★ {hero.rating.toFixed(1)}
              </span>
              <span style={{ color: "var(--sv-text-muted)" }}>{hero.year}</span>
              <span className="px-2 py-0.5 rounded text-xs"
                style={{ border: "1px solid var(--sv-border)", color: "var(--sv-text-muted)" }}>
                {hero.maturityRating}
              </span>
              {hero.duration && (
                <span style={{ color: "var(--sv-text-muted)" }}>{hero.duration} min</span>
              )}
            </div>

            {/* Description */}
            <p className="text-sm leading-relaxed mb-8 max-w-xl line-clamp-3"
              style={{ color: "var(--sv-text-muted)" }}>
              {hero.description}
            </p>

            {/* CTAs */}
            <div className="flex items-center gap-3">
              <Link href={`/watch/${hero.id}`}>
                <button className="btn-primary flex items-center gap-2.5 px-8 py-3 rounded-xl text-sm" data-testid="btn-hero-play">
                  <Play size={16} fill="#090d14" /> Play Now
                </button>
              </Link>
              <Link href={`/content/${hero.id}`}>
                <button className="btn-ghost flex items-center gap-2.5 px-7 py-3 rounded-xl text-sm" data-testid="btn-hero-info">
                  <Info size={16} /> More Info
                </button>
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="h-[88vh] skeleton" />
      )}

      {/* ── Content ──────────────────────────────────────────────────────────── */}
      <div className="relative z-10 -mt-20 pb-20">
        {!user && (
          <div className="mx-8 md:mx-12 mb-10">
            <div className="p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 featured-glow"
              style={{
                background: "linear-gradient(135deg, rgba(59,158,255,0.07) 0%, rgba(59,158,255,0.02) 100%)",
                border: "1px solid rgba(59,158,255,0.15)",
              }}>
              <div>
                <h3 className="text-base font-semibold mb-1"
                  style={{ fontFamily: "'General Sans', sans-serif", color: "var(--sv-text)" }}>
                  Start watching for free
                </h3>
                <p className="text-sm" style={{ color: "var(--sv-text-muted)" }}>
                  Create an account to save titles and track your history.
                </p>
              </div>
              <div className="flex gap-3 flex-shrink-0">
                <Link href="/register">
                  <button className="btn-primary px-5 py-2 text-sm rounded-lg" data-testid="btn-cta-register">
                    Get Started <ArrowRight size={14} className="inline ml-1" />
                  </button>
                </Link>
                <Link href="/login">
                  <button className="btn-ghost px-5 py-2 text-sm rounded-lg" data-testid="btn-cta-login">Sign In</button>
                </Link>
              </div>
            </div>
          </div>
        )}

        <ContentRow label="Highest Rated" title="Top Picks" items={trending} isLoading={isLoading} />
        <ContentRow label="Cinema" title="Films" items={movies} isLoading={isLoading} />
        <ContentRow label="Television" title="Series" items={shows} isLoading={isLoading} />
        {action.length > 0 && <ContentRow label="Genre" title="Action & Thriller" items={action} />}
        {drama.length > 0  && <ContentRow label="Genre" title="Drama" items={drama} />}
      </div>

      {/* Footer */}
      <footer className="px-12 py-10" style={{ borderTop: "1px solid var(--sv-border)" }}>
        <div className="flex items-start justify-between gap-8">
          <div>
            <span className="text-sm font-bold mb-1 block"
              style={{ fontFamily: "'General Sans', sans-serif", color: "var(--sv-text)" }}>
              STREAM<span style={{ color: "var(--sv-blue)" }}>VAULT</span>
            </span>
            <p className="text-xs" style={{ color: "var(--sv-text-muted)", maxWidth: "28ch" }}>
              A college project — streaming service built on AWS free tier.
            </p>
          </div>
          <p className="text-xs" style={{ color: "var(--sv-text-faint)" }}>
            React · Express · SQLite · AWS S3 + EC2
          </p>
        </div>
      </footer>
    </div>
  );
}
