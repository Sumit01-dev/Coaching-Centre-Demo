import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { EmptyState, ErrorBanner, LoadingSpinner, StatusBadge } from "../../components/ui/StateViews";

export default function CoursesBatchesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseForm, setCourseForm] = useState({ name: "", code: "", duration_months: 6, fee_amount: "25000", description: "" });

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [cRes, bRes] = await Promise.all([api.get("/courses/"), api.get("/batches/")]);
      setCourses(cRes.data.results || cRes.data);
      setBatches(bRes.data.results || bRes.data);
    } catch {
      setError("Failed to load courses and batches.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post("/courses/", courseForm);
      setShowCourseForm(false);
      setCourseForm({ name: "", code: "", duration_months: 6, fee_amount: "25000", description: "" });
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || "Could not create course.");
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} onRetry={loadData} />;

  return (
    <div className="space-y-8">
      {/* Courses */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Courses</h2>
          {isAdmin && (
            <button
              onClick={() => setShowCourseForm(!showCourseForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> New Course
            </button>
          )}
        </div>

        {showCourseForm && (
          <form onSubmit={handleCreateCourse} className="bg-white p-5 rounded-2xl border border-slate-200 mb-5 grid sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="Course Name"
              value={courseForm.name}
              onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Course Code (e.g. JEE-2027)"
              value={courseForm.code}
              onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              required
              placeholder="Duration (months)"
              value={courseForm.duration_months}
              onChange={(e) => setCourseForm({ ...courseForm, duration_months: Number(e.target.value) })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              required
              placeholder="Fee Amount"
              value={courseForm.fee_amount}
              onChange={(e) => setCourseForm({ ...courseForm, fee_amount: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              placeholder="Description"
              value={courseForm.description}
              onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setShowCourseForm(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                Save Course
              </button>
            </div>
          </form>
        )}

        {courses.length === 0 ? (
          <EmptyState title="No courses yet" />
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {courses.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold">{c.code}</span>
                  <StatusBadge status={c.is_active ? "ACTIVE" : "INACTIVE"} />
                </div>
                <h3 className="font-bold text-slate-900">{c.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{c.description}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between text-xs font-semibold text-slate-700">
                  <span>{c.duration_months} Months</span>
                  <span>₹{Number(c.fee_amount).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Batches */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4">Batches</h2>
        {batches.length === 0 ? (
          <EmptyState title="No batches assigned" />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3.5">Batch</th>
                    <th className="px-5 py-3.5">Course</th>
                    <th className="px-5 py-3.5">Schedule</th>
                    <th className="px-5 py-3.5">Teachers</th>
                    <th className="px-5 py-3.5">Enrolled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {batches.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{b.name}</td>
                      <td className="px-5 py-3.5 text-slate-600">{b.course_name}</td>
                      <td className="px-5 py-3.5 text-slate-600">{b.schedule}</td>
                      <td className="px-5 py-3.5 text-slate-600">{(b.teacher_names || []).join(", ") || "—"}</td>
                      <td className="px-5 py-3.5 font-medium text-indigo-600">
                        {b.enrolled_count} / {b.capacity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
