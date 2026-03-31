import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Search, Bell, ChevronDown, LogOut, Settings, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/browse?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
    toast({ title: "Signed out" });
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? "nav-blur" : "bg-gradient-to-b from-[#090d14]/90 to-transparent"
    }`}>
      <div className="max-w-screen-2xl mx-auto px-8 h-[66px] flex items-center justify-between gap-4">

        {/* Logo + Nav */}
        <div className="flex items-center gap-10">
          <Link href="/" data-testid="nav-logo">
            <div className="flex items-center gap-2 cursor-pointer group">
              {/* S-mark: two film strips forming an S */}
              <svg viewBox="0 0 32 32" width="32" height="32" fill="none" aria-hidden="true">
                <rect width="32" height="32" rx="6" fill="var(--sv-blue)" opacity="0.15" />
                <rect width="32" height="32" rx="6" stroke="var(--sv-blue)" strokeWidth="1" opacity="0.4" />
                {/* Bold S letterform */}
                <text x="6" y="23" fontFamily="'General Sans', sans-serif" fontSize="20" fontWeight="700" fill="var(--sv-blue)">S</text>
                {/* Small V mark */}
                <path d="M19 10l4 10 4-10" stroke="var(--sv-cyan)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="flex flex-col leading-none">
                <span style={{
                  fontFamily: "'General Sans', sans-serif",
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  letterSpacing: "0.04em",
                  color: "var(--sv-text)",
                }}>
                  STREAM<span style={{ color: "var(--sv-blue)" }}>VAULT</span>
                </span>
              </div>
            </div>
          </Link>

          {user && (
            <div className="hidden md:flex items-center gap-7 text-sm font-medium">
              {[
                { label: "Browse",    href: "/browse" },
                { label: "Films",     href: "/browse/movie" },
                { label: "Series",    href: "/browse/show" },
                { label: "Watchlist", href: "/my-list" },
              ].map(({ label, href }) => (
                <Link key={href} href={href}
                  className="transition-colors duration-200 hover:text-[var(--sv-blue)]"
                  style={{ color: "var(--sv-text-muted)" }}
                  data-testid={`nav-${label.toLowerCase()}`}
                >
                  {label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right */}
        <div className="flex items-center gap-4">
          {user ? (
            <>
              {searchOpen ? (
                <form onSubmit={handleSearch} className="flex items-center gap-2">
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onBlur={() => !searchQuery && setSearchOpen(false)}
                    placeholder="Search titles..."
                    className="w-52 h-8 px-3 text-sm rounded-md outline-none transition-colors"
                    style={{
                      background: "var(--sv-surface)",
                      border: "1px solid var(--sv-border)",
                      color: "var(--sv-text)",
                    }}
                    onFocus={e => (e.target.style.borderColor = "var(--sv-blue)")}
                    data-testid="search-input"
                  />
                  <button type="button" onClick={() => setSearchOpen(false)} style={{ color: "var(--sv-text-muted)" }}>
                    <X size={16} />
                  </button>
                </form>
              ) : (
                <button onClick={() => setSearchOpen(true)} className="transition-colors hover:text-[var(--sv-blue)]"
                  style={{ color: "var(--sv-text-muted)" }} aria-label="Search" data-testid="btn-search">
                  <Search size={18} />
                </button>
              )}

              <Bell size={18} className="cursor-pointer transition-colors hover:text-[var(--sv-blue)]"
                style={{ color: "var(--sv-text-muted)" }} />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-1.5" data-testid="nav-profile">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{ background: "var(--sv-blue)", color: "#090d14" }}>
                      {user.username[0].toUpperCase()}
                    </div>
                    <ChevronDown size={13} style={{ color: "var(--sv-text-muted)" }}
                      className="transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 shadow-xl"
                  style={{ background: "var(--sv-surface)", border: "1px solid var(--sv-border)", color: "var(--sv-text)" }}>
                  <div className="px-3 py-2.5" style={{ borderBottom: "1px solid var(--sv-border)" }}>
                    <p className="text-sm font-semibold truncate">{user.username}</p>
                    <p className="text-xs truncate" style={{ color: "var(--sv-text-muted)" }}>{user.email}</p>
                  </div>
                  {user.role === "admin" && (
                    <>
                      <DropdownMenuItem asChild className="cursor-pointer"
                        style={{ color: "var(--sv-text)" }}>
                        <Link href="/admin" data-testid="nav-admin">
                          <Settings size={13} className="mr-2" style={{ color: "var(--sv-blue)" }} />
                          Admin Panel
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator style={{ background: "var(--sv-border)" }} />
                    </>
                  )}
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer"
                    style={{ color: "var(--sv-text-muted)" }} data-testid="btn-logout">
                    <LogOut size={13} className="mr-2" /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login">
                <button className="text-sm font-medium transition-colors hover:text-[var(--sv-blue)]"
                  style={{ color: "var(--sv-text-muted)" }} data-testid="btn-signin">
                  Sign in
                </button>
              </Link>
              <Link href="/register">
                <button className="btn-primary px-4 py-1.5 text-sm rounded-lg" data-testid="btn-register">
                  Get Started
                </button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
