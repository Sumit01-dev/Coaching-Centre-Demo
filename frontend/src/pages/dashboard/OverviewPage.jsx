import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, BookOpen, CreditCard, GraduationCap, Users } from "lucide-react";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { ErrorBanner, LoadingSpinner, StatCard } from "../../components/ui/StateViews";

const PIE_COLORS = ["#10B981", "#EF4444", "#F59E0B"];

export default function OverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState(
    user?.linked_students?.[0]?.id || ""
  );

  const fetchOverview = async () => {
    setLoading(true);
    setError("");
    try {
      const reqs = [api.get("/reports/overview/")];
      if (["STUDENT", "PARENT"].includes(user?.role)) {
        reqs.push(api.get("/assessments/submissions/"));
      }
      const [res, subRes] = await Promise.all(reqs);
      setData(res.data);
      if (subRes) setSubmissions(subRes.data.results || subRes.data);
    } catch {
      setError("Failed to load dashboard overview.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} onRetry={fetchOverview} />;

  const kpis = data?.kpis || {};
  const leadsData = (data?.leads_by_status || []).map((item) => ({
    name: item.status,
    count: item.count,
  }));
  const attendanceData = (data?.attendance_summary || []).map((item) => ({
    name: item.status,
    value: item.count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.full_name || user?.username}
          </h2>
          <p className="text-sm text-slate-500">
            {user?.institute_name} • {user?.role} Portal
          </p>
        </div>

        {user?.role === "PARENT" && user?.linked_students?.length > 0 && (
          <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200">
            <span className="text-xs font-semibold text-slate-500">Student:</span>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="text-sm font-semibold text-slate-900 bg-transparent outline-none"
            >
              {user.linked_students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.full_name} ({st.relationship})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Students" value={kpis.total_students ?? 0} icon={GraduationCap} accent="indigo" />
        <StatCard title="Courses & Batches" value={`${kpis.total_courses ?? 0} / ${kpis.total_batches ?? 0}`} icon={BookOpen} accent="navy" />
        <StatCard
          title="Fees Collected"
          value={`₹${Number(kpis.total_fees_collected || 0).toLocaleString()}`}
          subtitle={`of ₹${Number(kpis.total_fees_billed || 0).toLocaleString()} billed`}
          icon={CreditCard}
          accent="emerald"
        />
        <StatCard title="Faculty Members" value={kpis.total_teachers ?? 0} icon={Users} accent="amber" />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Admissions Pipeline by Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Attendance Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={attendanceData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                  {attendanceData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {["STUDENT", "PARENT"].includes(user?.role) && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">Recent Test Results</h3>
          </div>
          {submissions.length === 0 ? (
            <p className="text-sm text-slate-500">No test submissions yet. Take a test from Tests & Materials to see your score here.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {submissions.map((s) => {
                const pct = s.total_marks ? Math.round((Number(s.score) / Number(s.total_marks)) * 100) : 0;
                return (
                  <div key={s.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{s.test_title}</p>
                      <p className="text-xs text-slate-500">{s.batch_name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-indigo-600">{s.score} / {s.total_marks}</p>
                      <p className="text-xs text-slate-500">{pct}%</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
