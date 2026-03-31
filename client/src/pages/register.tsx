import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

export default function RegisterPage() {
  const { register } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast({ title: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      await register(username, email, password);
      navigate("/");
    } catch (err: any) {
      toast({ title: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: "var(--sv-bg)" }}>
      {/* Left */}
      <div
        className="hidden lg:block flex-1 relative overflow-hidden"
        style={{
          backgroundImage: "url(https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200&q=70)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0" style={{
          background: "linear-gradient(to right, rgba(9,13,20,0) 50%, rgba(9,13,20,1) 100%), rgba(9,13,20,0.3)"
        }} />
        <div className="absolute bottom-0 left-0 right-0 h-40"
          style={{ background: "linear-gradient(to top, rgba(59,158,255,0.05), transparent)" }} />
        <div className="absolute bottom-10 left-10 right-20">
          <p className="italic text-sm leading-relaxed" style={{ color: "rgba(220,232,245,0.65)", maxWidth: "26ch" }}>
            "Film is not about what it is about, it is about how it is about it."
          </p>
          <p className="text-xs mt-2 font-semibold" style={{ color: "var(--sv-blue)" }}>— Roger Ebert</p>
        </div>
      </div>

      {/* Right */}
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

        <p className="section-label mb-2">Join free</p>
        <h1 className="mb-8" style={{
          fontFamily: "'General Sans', sans-serif", fontWeight: 700,
          fontSize: "1.75rem", color: "var(--sv-text)"
        }}>Create your account</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" data-testid="register-form">
          {[
            { label: "Username", type: "text",     value: username, setter: setUsername, placeholder: "yourname",         testid: "input-username",  min: 3 },
            { label: "Email",    type: "email",    value: email,    setter: setEmail,    placeholder: "you@example.com",   testid: "input-email",     min: undefined },
            { label: "Password", type: "password", value: password, setter: setPassword, placeholder: "At least 6 chars", testid: "input-password",  min: undefined },
          ].map(field => (
            <div key={field.testid}>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--sv-text-muted)" }}>{field.label}</label>
              <input
                type={field.type}
                value={field.value}
                onChange={e => field.setter(e.target.value)}
                placeholder={field.placeholder}
                required
                minLength={field.min}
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
            data-testid="btn-submit-register">
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>

        <p className="text-sm mt-6" style={{ color: "var(--sv-text-muted)" }}>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold hover:underline" style={{ color: "var(--sv-blue)" }} data-testid="link-login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
