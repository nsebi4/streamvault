import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6" style={{ background: "var(--sv-bg)" }}>
      <div className="accent-line mb-6 mx-auto" style={{ width: 40 }} />
      <h1 className="mb-3" style={{
        fontFamily: "'General Sans', sans-serif", fontWeight: 700,
        fontSize: "5rem", color: "var(--sv-blue)", lineHeight: 1,
      }}>404</h1>
      <h2 className="text-xl font-semibold mb-3"
        style={{ fontFamily: "'General Sans', sans-serif", color: "var(--sv-text)" }}>
        Page not found
      </h2>
      <p className="text-sm mb-8" style={{ color: "var(--sv-text-muted)" }}>
        This page doesn't exist or has been removed.
      </p>
      <Link href="/">
        <button className="btn-primary px-6 py-2.5 text-sm rounded-xl">Go Home</button>
      </Link>
    </div>
  );
}
