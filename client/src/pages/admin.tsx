import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Plus, Trash2, Film, Tv, Edit, X, Check } from "lucide-react";
import Navbar from "@/components/navbar";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Content, Episode } from "@shared/schema";

interface ContentFormData {
  title: string;
  description: string;
  type: "movie" | "show";
  genre: string;
  year: number;
  rating: number;
  maturityRating: string;
  thumbnailUrl: string;
  backdropUrl: string;
  videoUrl: string;
  duration: number | "";
  featured: boolean;
}

const defaultForm: ContentFormData = {
  title: "",
  description: "",
  type: "movie",
  genre: "",
  year: new Date().getFullYear(),
  rating: 7.5,
  maturityRating: "PG",
  thumbnailUrl: "",
  backdropUrl: "",
  videoUrl: "",
  duration: "",
  featured: false,
};

export default function AdminPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [tab, setTab] = useState<"content" | "episodes">("content");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ContentFormData>(defaultForm);
  const [selectedShow, setSelectedShow] = useState<number | null>(null);
  const [epForm, setEpForm] = useState({ season: 1, episode: 1, title: "", description: "", videoUrl: "", duration: "" });

  if (!authLoading && (!user || user.role !== "admin")) {
    navigate("/");
    return null;
  }

  const { data: allContent = [], isLoading } = useQuery<Content[]>({
    queryKey: ["/api/content"],
  });

  const shows = allContent.filter(c => c.type === "show");

  const { data: episodes = [] } = useQuery<Episode[]>({
    queryKey: ["/api/content", selectedShow, "episodes"],
    queryFn: () => apiRequest("GET", `/api/content/${selectedShow}/episodes`).then(r => r.json()),
    enabled: !!selectedShow,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/content", data).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content"] });
      setShowForm(false);
      setForm(defaultForm);
      toast({ title: "Content added" });
    },
    onError: (e: any) => toast({ title: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      apiRequest("PATCH", `/api/content/${id}`, data).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content"] });
      setEditingId(null);
      setShowForm(false);
      setForm(defaultForm);
      toast({ title: "Content updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/content/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content"] });
      toast({ title: "Deleted" });
    },
  });

  const addEpMutation = useMutation({
    mutationFn: (data: any) =>
      apiRequest("POST", `/api/content/${selectedShow}/episodes`, data).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content", selectedShow, "episodes"] });
      setEpForm({ season: 1, episode: 1, title: "", description: "", videoUrl: "", duration: "" });
      toast({ title: "Episode added" });
    },
  });

  const deleteEpMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/episodes/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/content", selectedShow, "episodes"] }),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      duration: form.duration === "" ? null : Number(form.duration),
      videoUrl: form.videoUrl || null,
      backdropUrl: form.backdropUrl || null,
    };
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const startEdit = (item: Content) => {
    setForm({
      title: item.title,
      description: item.description,
      type: item.type as "movie" | "show",
      genre: item.genre,
      year: item.year,
      rating: item.rating,
      maturityRating: item.maturityRating,
      thumbnailUrl: item.thumbnailUrl,
      backdropUrl: item.backdropUrl || "",
      videoUrl: item.videoUrl || "",
      duration: item.duration || "",
      featured: item.featured,
    });
    setEditingId(item.id);
    setShowForm(true);
  };

  const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div>
      <label className="block text-[var(--sv-text-muted)] text-xs font-medium mb-1">{label}</label>
      {children}
    </div>
  );

  const inputClass = "w-full px-3 py-2 bg-[var(--sv-surface-2)] border border-[var(--sv-border)] text-[var(--sv-text)] text-sm rounded outline-none focus:border-[var(--sv-blue)] transition-colors";

  return (
    <div className="min-h-screen bg-[var(--sv-bg)]">
      <Navbar />
      <div className="pt-24 pb-16 px-6 md:px-10 page-fade-in">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-[var(--sv-text)] text-2xl font-bold mb-1">Admin Panel</h1>
            <p className="text-[var(--sv-text-muted)] text-sm">Manage content — paste AWS S3 URLs for thumbnails and videos</p>
          </div>
          <div className="flex gap-2">
            {tab === "content" && (
              <button
                onClick={() => { setShowForm(true); setEditingId(null); setForm(defaultForm); }}
                className="flex items-center gap-2 px-4 py-2 btn-amber  text-[var(--sv-text)] text-sm font-semibold rounded transition-colors"
                data-testid="btn-add-content"
              >
                <Plus size={16} /> Add Title
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: "content" as const, label: "Content Library", icon: <Film size={16} /> },
            { id: "episodes" as const, label: "Episodes", icon: <Tv size={16} /> },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-medium transition-colors ${
                tab === t.id ? "bg-white text-black" : "bg-[var(--sv-surface-2)] text-[var(--sv-text-muted)] hover:bg-[var(--sv-surface-3)] hover:text-[var(--sv-text)]"
              }`}
              data-testid={`tab-${t.id}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Add/Edit Form */}
        {showForm && tab === "content" && (
          <div className="bg-[var(--sv-surface)] border border-[var(--sv-border)] rounded-lg p-6 mb-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[var(--sv-text)] font-bold">{editingId ? "Edit Title" : "Add New Title"}</h2>
              <button onClick={() => setShowForm(false)} className="text-[var(--sv-text-muted)] hover:text-[var(--sv-text)]">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Title *">
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required className={inputClass} data-testid="input-title" />
              </Field>
              <Field label="Type *">
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as any }))} className={inputClass} data-testid="select-type">
                  <option value="movie">Movie</option>
                  <option value="show">TV Show</option>
                </select>
              </Field>
              <Field label="Genre (comma-separated) *">
                <input value={form.genre} onChange={e => setForm(f => ({ ...f, genre: e.target.value }))} placeholder="Action,Drama,Sci-Fi" required className={inputClass} data-testid="input-genre" />
              </Field>
              <Field label="Year *">
                <input type="number" value={form.year} onChange={e => setForm(f => ({ ...f, year: Number(e.target.value) }))} required className={inputClass} />
              </Field>
              <Field label="Rating (0-10)">
                <input type="number" step="0.1" min="0" max="10" value={form.rating} onChange={e => setForm(f => ({ ...f, rating: Number(e.target.value) }))} className={inputClass} />
              </Field>
              <Field label="Maturity Rating">
                <select value={form.maturityRating} onChange={e => setForm(f => ({ ...f, maturityRating: e.target.value }))} className={inputClass}>
                  {["G", "PG", "12", "15", "18"].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </Field>
              <Field label="Duration (minutes, movies only)">
                <input type="number" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value === "" ? "" : Number(e.target.value) }))} className={inputClass} />
              </Field>
              <Field label="Thumbnail URL (S3) *">
                <input value={form.thumbnailUrl} onChange={e => setForm(f => ({ ...f, thumbnailUrl: e.target.value }))} placeholder="https://your-bucket.s3.amazonaws.com/thumb.jpg" required className={inputClass} data-testid="input-thumbnail" />
              </Field>
              <Field label="Backdrop URL (S3) — optional">
                <input value={form.backdropUrl} onChange={e => setForm(f => ({ ...f, backdropUrl: e.target.value }))} placeholder="https://your-bucket.s3.amazonaws.com/backdrop.jpg" className={inputClass} />
              </Field>
              <Field label="Video URL (S3) — movies only">
                <input value={form.videoUrl} onChange={e => setForm(f => ({ ...f, videoUrl: e.target.value }))} placeholder="https://your-bucket.s3.amazonaws.com/movie.mp4" className={inputClass} data-testid="input-video-url" />
              </Field>
              <div className="md:col-span-2">
                <Field label="Description *">
                  <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} required rows={3} className={`${inputClass} resize-none`} data-testid="input-description" />
                </Field>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="featured" checked={form.featured} onChange={e => setForm(f => ({ ...f, featured: e.target.checked }))} className="accent-[var(--sv-blue)]" />
                <label htmlFor="featured" className="text-[var(--sv-text)] text-sm">Feature on homepage</label>
              </div>
              <div className="md:col-span-2 flex gap-3 pt-2">
                <button type="submit" disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-6 py-2 btn-amber  disabled:opacity-60 text-[var(--sv-text)] text-sm font-semibold rounded transition-colors"
                  data-testid="btn-save-content">
                  {createMutation.isPending || updateMutation.isPending ? "Saving..." : editingId ? "Update" : "Add Title"}
                </button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-6 py-2 bg-[var(--sv-surface-2)] hover:bg-[var(--sv-surface-3)] text-[var(--sv-text)] text-sm font-semibold rounded transition-colors">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Content Table */}
        {tab === "content" && (
          <div className="bg-[var(--sv-surface)] border border-[var(--sv-border)] rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--sv-border)]">
                  <th className="text-left px-4 py-3 text-[var(--sv-text-muted)] font-medium">Title</th>
                  <th className="text-left px-4 py-3 text-[var(--sv-text-muted)] font-medium hidden md:table-cell">Type</th>
                  <th className="text-left px-4 py-3 text-[var(--sv-text-muted)] font-medium hidden lg:table-cell">Genre</th>
                  <th className="text-left px-4 py-3 text-[var(--sv-text-muted)] font-medium hidden md:table-cell">Year</th>
                  <th className="text-left px-4 py-3 text-[var(--sv-text-muted)] font-medium hidden md:table-cell">Rating</th>
                  <th className="text-right px-4 py-3 text-[var(--sv-text-muted)] font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-[#222]">
                      <td className="px-4 py-3"><div className="skeleton h-4 w-48 rounded" /></td>
                      <td className="px-4 py-3 hidden md:table-cell"><div className="skeleton h-4 w-16 rounded" /></td>
                      <td className="px-4 py-3 hidden lg:table-cell"><div className="skeleton h-4 w-24 rounded" /></td>
                      <td className="px-4 py-3 hidden md:table-cell"><div className="skeleton h-4 w-12 rounded" /></td>
                      <td className="px-4 py-3 hidden md:table-cell"><div className="skeleton h-4 w-8 rounded" /></td>
                      <td className="px-4 py-3" />
                    </tr>
                  ))
                ) : allContent.map(item => (
                  <tr key={item.id} className="border-b border-[#222] hover:bg-[var(--sv-surface-2)] transition-colors" data-testid={`row-content-${item.id}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={item.thumbnailUrl} alt="" className="w-12 h-7 object-cover rounded" />
                        <div>
                          <p className="text-[var(--sv-text)] font-medium truncate max-w-[200px]">{item.title}</p>
                          {item.featured && <span className="text-[10px] text-[var(--sv-blue)] font-semibold uppercase">Featured</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded ${item.type === "show" ? "badge-show" : "btn-amber/20 text-[var(--sv-blue)]"}`}>
                        {item.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--sv-text-muted)] hidden lg:table-cell truncate max-w-[160px]">{item.genre}</td>
                    <td className="px-4 py-3 text-[var(--sv-text-muted)] hidden md:table-cell">{item.year}</td>
                    <td className="px-4 py-3 text-yellow-400 hidden md:table-cell">{item.rating.toFixed(1)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => startEdit(item)} className="text-[var(--sv-text-muted)] hover:text-[var(--sv-text)] transition-colors" aria-label="Edit" data-testid={`btn-edit-${item.id}`}>
                          <Edit size={15} />
                        </button>
                        <button onClick={() => deleteMutation.mutate(item.id)} className="text-[var(--sv-text-muted)] hover:text-[var(--sv-blue)] transition-colors" aria-label="Delete" data-testid={`btn-delete-${item.id}`}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!isLoading && allContent.length === 0 && (
              <div className="text-center py-12 text-[var(--sv-text-muted)]">
                <Film size={36} className="mx-auto mb-3 text-[var(--sv-text-faint)]" />
                <p>No content yet. Add your first title above.</p>
              </div>
            )}
          </div>
        )}

        {/* Episodes Tab */}
        {tab === "episodes" && (
          <div>
            <div className="flex items-center gap-4 mb-6">
              <label className="text-[var(--sv-text-muted)] text-sm">Select Show:</label>
              <select
                value={selectedShow ?? ""}
                onChange={e => setSelectedShow(Number(e.target.value))}
                className="bg-[var(--sv-surface-2)] border border-[var(--sv-border)] text-[var(--sv-text)] text-sm px-3 py-2 rounded outline-none focus:border-[var(--sv-blue)]"
                data-testid="select-show"
              >
                <option value="">-- Choose a show --</option>
                {shows.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>

            {selectedShow && (
              <>
                {/* Add episode form */}
                <div className="bg-[var(--sv-surface)] border border-[var(--sv-border)] rounded-lg p-5 mb-5">
                  <h3 className="text-[var(--sv-text)] font-semibold mb-4">Add Episode</h3>
                  <form
                    onSubmit={e => {
                      e.preventDefault();
                      addEpMutation.mutate({
                        ...epForm,
                        duration: epForm.duration === "" ? null : Number(epForm.duration),
                      });
                    }}
                    className="grid grid-cols-2 md:grid-cols-4 gap-3"
                  >
                    <div>
                      <label className="block text-[var(--sv-text-muted)] text-xs mb-1">Season</label>
                      <input type="number" min="1" value={epForm.season} onChange={e => setEpForm(f => ({ ...f, season: Number(e.target.value) }))} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-[var(--sv-text-muted)] text-xs mb-1">Episode</label>
                      <input type="number" min="1" value={epForm.episode} onChange={e => setEpForm(f => ({ ...f, episode: Number(e.target.value) }))} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-[var(--sv-text-muted)] text-xs mb-1">Duration (min)</label>
                      <input type="number" value={epForm.duration} onChange={e => setEpForm(f => ({ ...f, duration: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-[var(--sv-text-muted)] text-xs mb-1">Title *</label>
                      <input required value={epForm.title} onChange={e => setEpForm(f => ({ ...f, title: e.target.value }))} className={inputClass} data-testid="input-ep-title" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[var(--sv-text-muted)] text-xs mb-1">Video URL (S3) *</label>
                      <input required value={epForm.videoUrl} onChange={e => setEpForm(f => ({ ...f, videoUrl: e.target.value }))} placeholder="https://your-bucket.s3.amazonaws.com/ep1.mp4" className={inputClass} data-testid="input-ep-video" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[var(--sv-text-muted)] text-xs mb-1">Description</label>
                      <input value={epForm.description} onChange={e => setEpForm(f => ({ ...f, description: e.target.value }))} className={inputClass} />
                    </div>
                    <div className="col-span-full">
                      <button type="submit" disabled={addEpMutation.isPending}
                        className="px-5 py-2 btn-amber  disabled:opacity-60 text-[var(--sv-text)] text-sm font-semibold rounded transition-colors"
                        data-testid="btn-add-episode">
                        {addEpMutation.isPending ? "Adding..." : "Add Episode"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Episode list */}
                <div className="bg-[var(--sv-surface)] border border-[var(--sv-border)] rounded-lg overflow-hidden">
                  {episodes.length === 0 ? (
                    <div className="text-center py-10 text-[var(--sv-text-muted)] text-sm">No episodes yet</div>
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[var(--sv-border)]">
                          <th className="text-left px-4 py-3 text-[var(--sv-text-muted)] font-medium">S/E</th>
                          <th className="text-left px-4 py-3 text-[var(--sv-text-muted)] font-medium">Title</th>
                          <th className="text-left px-4 py-3 text-[var(--sv-text-muted)] font-medium hidden md:table-cell">Duration</th>
                          <th className="text-right px-4 py-3 text-[var(--sv-text-muted)] font-medium">Delete</th>
                        </tr>
                      </thead>
                      <tbody>
                        {episodes.map(ep => (
                          <tr key={ep.id} className="border-b border-[#222] hover:bg-[var(--sv-surface-2)]">
                            <td className="px-4 py-3 text-[var(--sv-text-muted)]">S{ep.season} E{ep.episode}</td>
                            <td className="px-4 py-3 text-[var(--sv-text)]">{ep.title}</td>
                            <td className="px-4 py-3 text-[var(--sv-text-muted)] hidden md:table-cell">{ep.duration ? `${ep.duration}m` : "—"}</td>
                            <td className="px-4 py-3 text-right">
                              <button onClick={() => deleteEpMutation.mutate(ep.id)} className="text-[var(--sv-text-muted)] hover:text-[var(--sv-blue)] transition-colors">
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* AWS S3 Instructions */}
        <div className="mt-10 bg-[var(--sv-surface)] border border-[var(--sv-border)] rounded-lg p-6">
          <h2 className="text-[var(--sv-text)] font-bold mb-3 flex items-center gap-2">
            <span className="text-yellow-400">☁</span> How to use AWS S3 for media files
          </h2>
          <ol className="text-[var(--sv-text-muted)] text-sm space-y-2 list-decimal list-inside">
            <li>Create an S3 bucket in AWS Console (e.g. <code className="text-[var(--sv-text)] bg-[#2a2a2a] px-1 rounded">streamvault-media</code>)</li>
            <li>Set bucket to <strong className="text-[var(--sv-text)]">public read</strong> or use pre-signed URLs</li>
            <li>Upload your <code className="text-[var(--sv-text)] bg-[#2a2a2a] px-1 rounded">.mp4</code> video files and JPEG thumbnails</li>
            <li>Copy the S3 object URL (e.g. <code className="text-[var(--sv-text)] bg-[#2a2a2a] px-1 rounded">https://streamvault-media.s3.eu-west-1.amazonaws.com/mymovie.mp4</code>)</li>
            <li>Paste that URL into the Video URL or Thumbnail URL fields above</li>
          </ol>
          <p className="text-[var(--sv-text-faint)] text-xs mt-3">Free tier: 5GB S3 storage + 15GB data transfer/month</p>
        </div>

      </div>
    </div>
  );
}
