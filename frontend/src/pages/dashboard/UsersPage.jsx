import { useEffect, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { EmptyState, ErrorBanner, LoadingSpinner, StatusBadge } from "../../components/ui/StateViews";

export default function UsersPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [users, setUsers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [banner, setBanner] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    phone: "",
    role: "STUDENT",
    password: "",
    batch_id: "",
  });

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (roleFilter) params.role = roleFilter;
      if (search) params.search = search;
      const [uRes, bRes] = await Promise.all([api.get("/users/", { params }), api.get("/batches/")]);
      setUsers(uRes.data.results || uRes.data);
      setBatches(bRes.data.results || bRes.data);
    } catch {
      setError("Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload = {
        username: form.username,
        email: form.email,
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone,
        role: form.role,
        password: form.password || "EduManage@123",
      };
      const res = await api.post("/users/", payload);
      if (form.role === "STUDENT" && form.batch_id) {
        await api.post("/enrollments/", {
          student: res.data.id,
          batch: Number(form.batch_id),
        });
      }
      setShowModal(false);
      setForm({ username: "", email: "", first_name: "", last_name: "", phone: "", role: "STUDENT", password: "", batch_id: "" });
      setBanner(`Created ${res.data.role} account for ${res.data.full_name || res.data.username}.`);
      loadUsers();
    } catch (err) {
      const data = err.response?.data;
      setFormError(data?.detail || data?.username?.[0] || "Could not create user. Check fields and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {banner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 flex justify-between items-center">
          <span>{banner}</span>
          <button onClick={() => setBanner("")} className="text-emerald-600 hover:text-emerald-800"><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadUsers()}
            placeholder="Search by name, email, username..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          />
        </div>
        <div className="flex items-center gap-3">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium"
          >
            <option value="">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="TEACHER">Teacher</option>
            <option value="STUDENT">Student</option>
            <option value="PARENT">Parent</option>
            <option value="COUNSELLOR">Counsellor</option>
          </select>
          {isAdmin && (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add User
            </button>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add New User</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>
            {formError && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-medium">{formError}</div>}
            <form onSubmit={handleCreateUser} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="First Name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <input placeholder="Last Name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-medium">
                  <option value="STUDENT">Student</option>
                  <option value="TEACHER">Teacher</option>
                  <option value="PARENT">Parent</option>
                  <option value="COUNSELLOR">Counsellor</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <input type="password" placeholder="Password (default: EduManage@123)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              {form.role === "STUDENT" && (
                <select value={form.batch_id} onChange={(e) => setForm({ ...form, batch_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">Enroll in batch (optional)</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} ({b.course_name})</option>
                  ))}
                </select>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60">
                  {saving ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadUsers} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Username</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{u.full_name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{u.username}</td>
                    <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3.5 font-medium text-indigo-600">{u.role}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={u.is_active ? "ACTIVE" : "INACTIVE"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
