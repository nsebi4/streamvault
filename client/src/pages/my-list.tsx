import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import Navbar from "@/components/navbar";
import ContentCard from "@/components/content-card";
import { Bookmark } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface MyListItem { id: number; userId: number; contentId: number; addedAt: string; content: any; }

export default function MyListPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();

  if (!authLoading && !user) { navigate("/login"); return null; }

  const { data: myList = [], isLoading } = useQuery<MyListItem[]>({
    queryKey: ["/api/mylist"],
    enabled: !!user,
  });

  return (
    <div className="min-h-screen page-fade-in" style={{ background: "var(--sv-bg)" }}>
      <Navbar />
      <div className="pt-24 pb-20 px-8 md:px-12">
        <div className="flex items-end gap-3 mb-8">
          <div className="accent-line mb-1" />
          <div>
            <p className="section-label mb-1">My Collection</p>
            <h1 className="text-2xl font-bold"
              style={{ fontFamily: "'General Sans', sans-serif", color: "var(--sv-text)" }}
              data-testid="mylist-title">Watchlist</h1>
          </div>
          {myList.length > 0 && (
            <span className="mb-1 text-sm" style={{ color: "var(--sv-text-muted)" }}>{myList.length} titles</span>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i}><div className="skeleton aspect-video rounded-xl" /></div>
            ))}
          </div>
        ) : myList.length === 0 ? (
          <div className="flex flex-col items-center py-32 text-center">
            <Bookmark size={40} className="mb-4" style={{ color: "var(--sv-text-faint)" }} />
            <h3 className="text-lg font-semibold mb-2"
              style={{ fontFamily: "'General Sans', sans-serif", color: "var(--sv-text)" }}>
              Your watchlist is empty
            </h3>
            <p className="text-sm mb-6" style={{ color: "var(--sv-text-muted)" }}>
              Hover any title and tap + to save it here.
            </p>
            <Link href="/browse">
              <button className="btn-primary px-5 py-2 text-sm rounded-lg">Browse Titles</button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3">
            {myList.map(item => <ContentCard key={item.id} item={item.content} />)}
          </div>
        )}
      </div>
    </div>
  );
}
