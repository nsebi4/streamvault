import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const { login } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err: any) {
      toast({ title: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: "var(--sv-bg)" }}>
      {/* Left: cinematic still */}
      <div
        className="hidden lg:block flex-1 relative overflow-hidden"
        style={{
          backgroundImage: "url(https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=1200&q=70)",
          backgroundSize: "cover",
          backgroundPosition: "center 30%",
        }}
      >
        <div className="absolute inset-0" style={{
          background: "linear-gradient(to right, rgba(9,13,20,0) 50%, rgba(9,13,20,1) 100%), linear-gradient(to bottom, rgba(9,13,20,0.25), rgba(9,13,20,0.55))"
        }} />
        {/* Blue ambient bottom glow */}
        <div className="absolute bottom-0 left-0 right-0 h-48"
          style={{ background: "linear-gradient(to top, rgba(59,158,255,0.06), transparent)" }} />
        <div className="absolute bottom-10 left-10 right-20">
          <p className="italic text-sm leading-relaxed" style={{ color: "rgba(220,232,245,0.65)", maxWidth: "26ch" }}>
            "Every great film should seem new every time you see it."
          </p>
          <p className="text-xs mt-2 font-semibold" style={{ color: "var(--sv-blue)" }}>— Roger Ebert</p>
        </div>
      </div>

      {/* Right: form */}
      <div className="w-full lg:w-[420px] flex flex-col justify-center px-10 lg:px-12 py-12">
        <Link href="/">
          <div className="flex items-center gap-2 mb-12 cursor-pointer w-fit">
            <svg viewBox="0 0 28 28" width="26" height="26" fill="none">
              <rect width="28" height="28" rx="5" fill="var(--sv-blue)" opacity="0.15" />
              <rect width="28" height="28" rx="5" stroke="var(--sv-blue)" strokeWidth="1" opacity="0.4" />
              <text x="5" y="21" fontFamily="'General Sans',sans-serif" fontSize="18" fontWeight="700" fill="var(--sv-blue)">S</text>
            </svg>
            <span style={{ fontFamily: "'General Sans', sans-serif", fontWeight: 700, fontSize: "0.95rem", letterSpacing: "0.04em" }}>
              <span style={{ color: "var(--sv-text)" }}>STREAM</span>
              <span style={{ color: "var(--sv-blue)" }}>VAULT</span>
            </span>
          </div>
        </Link>

        <p className="section-label mb-2">Welcome back</p>
        <h1 className="mb-8" style={{
          fontFamily: "'General Sans', sans-serif", fontWeight: 700,
          fontSize: "1.75rem", color: "var(--sv-text)"
        }}>Sign in to continue</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" data-testid="login-form">
          {[
            { label: "Email address", type: "email", value: email, setter: setEmail, placeholder: "you@example.com", testid: "input-email" },
            { label: "Password", type: "password", value: password, setter: setPassword, placeholder: "••••••••", testid: "input-password" },
          ].map(field => (
            <div key={field.testid}>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--sv-text-muted)" }}>{field.label}</label>
              <input
                type={field.type}
                value={field.value}
                onChange={e => field.setter(e.target.value)}
                placeholder={field.placeholder}
                required
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-colors"
                style={{ background: "var(--sv-surface)", border: "1px solid var(--sv-border)", color: "var(--sv-text)" }}
                onFocus={e => (e.target.style.borderColor = "var(--sv-blue)")}
                onBlur={e => (e.target.style.borderColor = "var(--sv-border)")}
                data-testid={field.testid}
              />
            </div>
          ))}
          <button type="submit" disabled={loading}
            className="btn-primary w-full py-3 text-sm rounded-xl mt-2 disabled:opacity-50"
            data-testid="btn-submit-login">
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-5 p-3 rounded-xl" style={{ background: "var(--sv-surface)", border: "1px solid var(--sv-border)" }}>
          <p className="text-xs font-semibold mb-0.5" style={{ color: "var(--sv-text-muted)" }}>Demo admin</p>
          <p className="text-xs" style={{ color: "var(--sv-text-faint)" }}>admin@streamvault.com · admin123</p>
        </div>

        <p className="text-sm mt-6" style={{ color: "var(--sv-text-muted)" }}>
          New here?{" "}
          <Link href="/register" className="font-semibold hover:underline" style={{ color: "var(--sv-blue)" }} data-testid="link-register">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
