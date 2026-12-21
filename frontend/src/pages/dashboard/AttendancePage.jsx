import { useEffect, useState } from "react";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { EmptyState, ErrorBanner, LoadingSpinner, StatusBadge } from "../../components/ui/StateViews";

export default function AttendancePage() {
  const { user } = useAuth();
  const canMark = ["ADMIN", "TEACHER"].includes(user?.role);

  const [records, setRecords] = useState([]);
  const [batches, setBatches] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState("");
  const [marks, setMarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [rRes, bRes] = await Promise.all([api.get("/attendance/records/"), api.get("/batches/")]);
      setRecords(rRes.data.results || rRes.data);
      const bList = bRes.data.results || bRes.data;
      setBatches(bList);
      if (bList.length > 0 && !selectedBatch) {
        setSelectedBatch(String(bList[0].id));
      }
    } catch {
      setError("Failed to load attendance data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!canMark || !selectedBatch) return;
    api
      .get("/enrollments/", { params: { batch: selectedBatch } })
      .then((res) => {
        const list = res.data.results || res.data;
        setEnrollments(list);
        const init = {};
        list.forEach((e) => {
          init[e.student] = "PRESENT";
        });
        setMarks(init);
      })
      .catch(() => setEnrollments([]));
  }, [selectedBatch, canMark]);

  const handleSaveAttendance = async (e) => {
    e.preventDefault();
    try {
      await api.post("/attendance/sessions/", {
        batch: Number(selectedBatch),
        date,
        topic,
        records: enrollments.map((en) => ({
          student: en.student,
          status: marks[en.student] || "PRESENT",
        })),
      });
      alert("Attendance saved!");
      setTopic("");
      loadData();
    } catch {
      alert("Could not save attendance.");
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      {canMark && batches.length > 0 && (
        <form onSubmit={handleSaveAttendance} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">Mark Batch Attendance</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="Lecture topic (optional)"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {enrollments.length > 0 && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {enrollments.map((en) => (
                <div key={en.id} className="flex items-center justify-between px-4 py-2.5 bg-white">
                  <span className="text-sm font-medium text-slate-800">{en.student_name}</span>
                  <div className="flex gap-2">
                    {["PRESENT", "ABSENT", "LATE"].map((st) => (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setMarks({ ...marks, [en.student]: st })}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                          marks[en.student] === st
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
            Save Attendance
          </button>
        </form>
      )}

      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">Attendance History</h2>
        {records.length === 0 ? (
          <EmptyState title="No attendance records yet" />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Batch</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-3 text-slate-600">{r.date}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{r.student_name}</td>
                    <td className="px-5 py-3 text-slate-600">{r.batch_name}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
