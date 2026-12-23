import { useEffect, useState } from "react";
import { BookOpenCheck, ExternalLink, FileText, PlayCircle, Plus, X } from "lucide-react";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { EmptyState, ErrorBanner, LoadingSpinner } from "../../components/ui/StateViews";

export default function AssessmentsPage() {
  const { user } = useAuth();
  const isStudent = user?.role === "STUDENT";
  const canManage = ["ADMIN", "TEACHER"].includes(user?.role);

  const [tests, setTests] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [batches, setBatches] = useState([]);
  const [activeTest, setActiveTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [matForm, setMatForm] = useState({ title: "", description: "", batch: "", external_url: "" });
  const [matFile, setMatFile] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [tRes, sRes, mRes, bRes] = await Promise.all([
        api.get("/assessments/tests/"),
        api.get("/assessments/submissions/"),
        api.get("/assessments/materials/"),
        api.get("/batches/"),
      ]);
      setTests(tRes.data.results || tRes.data);
      setSubmissions(sRes.data.results || sRes.data);
      setMaterials(mRes.data.results || mRes.data);
      setBatches(bRes.data.results || bRes.data);
    } catch {
      setError("Failed to load tests and study materials.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const startTest = async (testId) => {
    try {
      const res = await api.get(`/assessments/tests/${testId}/take/`);
      setActiveTest(res.data);
      setAnswers({});
    } catch {
      setError("Could not load test.");
    }
  };

  const submitTest = async () => {
    try {
      const res = await api.post(`/assessments/tests/${activeTest.id}/submit/`, { answers });
      setBanner(`Test submitted! Your score: ${res.data.score} / ${res.data.total_marks}`);
      setActiveTest(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Submission failed.");
    }
  };

  const publishResults = async (testId) => {
    await api.post(`/assessments/tests/${testId}/publish-results/`);
    setBanner("Test results published to students & parents.");
    loadData();
  };

  const handleUploadMaterial = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append("title", matForm.title);
      fd.append("description", matForm.description);
      if (matForm.batch) fd.append("batch", matForm.batch);
      if (matForm.external_url) fd.append("external_url", matForm.external_url);
      if (matFile) fd.append("file", matFile);

      await api.post("/assessments/materials/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setShowMaterialModal(false);
      setMatForm({ title: "", description: "", batch: "", external_url: "" });
      setMatFile(null);
      setBanner("Study material uploaded for students.");
      loadData();
    } catch {
      setError("Could not upload study material.");
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8">
      {banner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 flex justify-between items-center">
          <span>{banner}</span>
          <button onClick={() => setBanner("")}><X className="h-4 w-4" /></button>
        </div>
      )}
      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {/* Active Test Taking Card */}
      {activeTest && (
        <div className="bg-white rounded-2xl border-2 border-indigo-500 p-6 shadow-lg space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{activeTest.title}</h3>
              <p className="text-xs text-slate-500">{activeTest.duration_minutes} mins • {activeTest.total_marks} marks</p>
            </div>
            <button onClick={() => setActiveTest(null)} className="text-xs font-semibold text-slate-500">Close</button>
          </div>
          <div className="space-y-4">
            {activeTest.questions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-sm font-semibold text-slate-900 mb-2">
                  Q{idx + 1}. {q.text} ({q.marks} marks)
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {["A", "B", "C", "D"].map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer p-2 rounded-lg bg-white border border-slate-200">
                      <input type="radio" name={`q_${q.id}`} checked={answers[q.id] === opt} onChange={() => setAnswers({ ...answers, [q.id]: opt })} />
                      <span>{q[`option_${opt.toLowerCase()}`]}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button onClick={submitTest} className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
            Submit Test
          </button>
        </div>
      )}

      {/* Tests */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-3">Tests & Assessments</h2>
        {tests.length === 0 ? (
          <EmptyState title="No tests available" />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {tests.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">{t.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {t.batch_name} • {t.duration_minutes} mins • {t.total_marks} marks
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  {isStudent && (
                    <button onClick={() => startTest(t.id)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
                      <PlayCircle className="h-4 w-4" /> Take Test
                    </button>
                  )}
                  {canManage && !t.results_published && (
                    <button onClick={() => publishResults(t.id)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
                      <BookOpenCheck className="h-4 w-4" /> Publish Results
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-3">Test Results</h2>
        {submissions.length === 0 ? (
          <EmptyState title="No test submissions yet" />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Test</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((s) => (
                  <tr key={s.id}>
                    <td className="px-5 py-3 font-semibold text-slate-900">{s.test_title}</td>
                    <td className="px-5 py-3 text-slate-600">{s.student_name}</td>
                    <td className="px-5 py-3 font-bold text-indigo-600">{s.score} / {s.total_marks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Study Materials / Notes */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-slate-900">Study Materials & Notes</h2>
          {canManage && (
            <button onClick={() => setShowMaterialModal(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> Add Notes / Material
            </button>
          )}
        </div>

        {showMaterialModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900">Upload Study Material</h3>
                <button onClick={() => setShowMaterialModal(false)}><X className="h-5 w-5 text-slate-400" /></button>
              </div>
              <form onSubmit={handleUploadMaterial} className="space-y-3">
                <input required placeholder="Title (e.g. Electrostatics Notes)" value={matForm.title} onChange={(e) => setMatForm({ ...matForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <textarea placeholder="Description / Topics covered" value={matForm.description} onChange={(e) => setMatForm({ ...matForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <select value={matForm.batch} onChange={(e) => setMatForm({ ...matForm, batch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">All Batches</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
                <input type="url" placeholder="External Link (optional)" value={matForm.external_url} onChange={(e) => setMatForm({ ...matForm, external_url: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <input type="file" onChange={(e) => setMatFile(e.target.files?.[0] || null)} className="w-full text-xs text-slate-600" />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowMaterialModal(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Upload</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {materials.length === 0 ? (
          <EmptyState title="No study materials uploaded" />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {materials.map((m) => (
              <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{m.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{m.description}</p>
                    {m.batch_name && <p className="text-[11px] text-indigo-600 font-medium mt-1">Batch: {m.batch_name}</p>}
                  </div>
                </div>
                {(m.external_url || m.file) && (() => {
                  const rawUrl = m.external_url || m.file;
                  const backendOrigin = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/api\/v1\/?$/, "");
                  const fullUrl = rawUrl.startsWith("http") ? rawUrl : `${backendOrigin}${rawUrl}`;
                  return (
                    <a
                      href={fullUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => {
                        e.preventDefault();
                        window.open(fullUrl, "_blank", "noopener,noreferrer");
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline shrink-0"
                    >
                      Download <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  );
                })()}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
