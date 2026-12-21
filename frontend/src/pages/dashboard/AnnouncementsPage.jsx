import { useEffect, useState } from "react";
import { Megaphone, Pin } from "lucide-react";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { EmptyState, ErrorBanner, LoadingSpinner } from "../../components/ui/StateViews";

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const canPost = ["ADMIN", "TEACHER", "COUNSELLOR"].includes(user?.role);
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnnouncements = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/announcements/");
      setItems(res.data.results || res.data);
    } catch {
      setError("Failed to load announcements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post("/announcements/", { title, content, target_role: "ALL" });
      setTitle("");
      setContent("");
      loadAnnouncements();
    } catch {
      alert("Could not post announcement.");
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} onRetry={loadAnnouncements} />;

  return (
    <div className="space-y-6">
      {canPost && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Post Announcement</h3>
          <input
            required
            placeholder="Announcement title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="Write your message..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
            Publish
          </button>
        </form>
      )}

      {items.length === 0 ? (
        <EmptyState title="No announcements yet" />
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-indigo-600" />
                  <h3 className="font-bold text-slate-900">{a.title}</h3>
                </div>
                {a.is_pinned && <Pin className="h-4 w-4 text-amber-500" />}
              </div>
              <p className="text-sm text-slate-600 mt-2">{a.content}</p>
              <p className="text-xs text-slate-400 mt-3">Posted by {a.created_by_name || "Admin"}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
