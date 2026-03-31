import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import Navbar from "@/components/navbar";
import ContentCard from "@/components/content-card";
import { Search } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Content } from "@shared/schema";

export default function BrowsePage() {
  const [, paramsType] = useRoute("/browse/:type");
  const type = paramsType?.type as "movie" | "show" | undefined;

  const searchParams = typeof window !== "undefined"
    ? new URLSearchParams(window.location.hash.split("?")[1] || "")
    : new URLSearchParams();
  const searchQuery = searchParams.get("search") || "";

  const { data: allContent = [], isLoading } = useQuery<Content[]>({
    queryKey: ["/api/content", { type, search: searchQuery }],
    queryFn: () => {
      if (searchQuery) return apiRequest("GET", `/api/content?search=${encodeURIComponent(searchQuery)}`).then(r => r.json());
      if (type) return apiRequest("GET", `/api/content?type=${type}`).then(r => r.json());
      return apiRequest("GET", "/api/content").then(r => r.json());
    },
  });

  const pageTitle = searchQuery
    ? `"${searchQuery}"`
    : type === "movie" ? "Films"
    : type === "show"  ? "Series"
    : "All Titles";

  const tabs = [
    { label: "All",    href: "/browse",       active: !type && !searchQuery },
    { label: "Films",  href: "/browse/movie", active: type === "movie" },
    { label: "Series", href: "/browse/show",  active: type === "show" },
  ];

  return (
    <div className="min-h-screen page-fade-in" style={{ background: "var(--sv-bg)" }}>
      <Navbar />
      <div className="pt-24 pb-20 px-8 md:px-12">

        <div className="mb-8">
          <p className="section-label mb-2">{searchQuery ? "Search results" : "Browse"}</p>
          <div className="flex items-end gap-4 mb-6">
            <h1 className="leading-tight"
              style={{ fontFamily: "'General Sans', sans-serif", fontWeight: 700, fontSize: "2rem", color: "var(--sv-text)" }}
              data-testid="browse-title">
              {pageTitle}
            </h1>
            {allContent.length > 0 && (
              <span className="mb-1 text-sm" style={{ color: "var(--sv-text-muted)" }}>{allContent.length} titles</span>
            )}
          </div>

          <div className="flex gap-2">
            {tabs.map(tab => (
              <Link key={tab.href} href={tab.href}>
                <button
                  className="px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200"
                  style={tab.active
                    ? { background: "var(--sv-blue)", color: "#090d14", fontWeight: 700 }
                    : { background: "var(--sv-surface)", color: "var(--sv-text-muted)", border: "1px solid var(--sv-border)" }}
                  data-testid={`tab-${tab.label.toLowerCase()}`}
                >
                  {tab.label}
                </button>
              </Link>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3">
            {Array.from({ length: 14 }).map((_, i) => (
              <div key={i}>
                <div className="skeleton aspect-video rounded-xl" />
                <div className="mt-2 skeleton h-3 rounded w-3/4" />
              </div>
            ))}
          </div>
        ) : allContent.length === 0 ? (
          <div className="flex flex-col items-center py-32 text-center">
            <Search size={40} className="mb-4" style={{ color: "var(--sv-text-faint)" }} />
            <h3 className="text-lg font-semibold mb-2"
              style={{ fontFamily: "'General Sans', sans-serif", color: "var(--sv-text)" }}>No results</h3>
            <p className="text-sm mb-6" style={{ color: "var(--sv-text-muted)" }}>Try a different term or browse all titles.</p>
            <Link href="/browse">
              <button className="btn-primary px-5 py-2 text-sm rounded-lg">Browse All</button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3">
            {allContent.map(item => <ContentCard key={item.id} item={item} />)}
          </div>
        )}
      </div>
    </div>
  );
}
