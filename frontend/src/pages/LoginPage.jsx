import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const DEMO_ROLES = [
  { role: "ADMIN", label: "Admin", desc: "Full institute control", icon: ShieldCheck, color: "text-indigo-600 bg-indigo-50" },
  { role: "TEACHER", label: "Teacher", desc: "Batches, attendance & tests", icon: BookOpen, color: "text-emerald-600 bg-emerald-50" },
  { role: "STUDENT", label: "Student", desc: "Courses, tests & fees", icon: GraduationCap, color: "text-blue-600 bg-blue-50" },
  { role: "PARENT", label: "Parent", desc: "Child progress & fees", icon: Users, color: "text-amber-600 bg-amber-50" },
  { role: "COUNSELLOR", label: "Counsellor", desc: "Leads & admissions", icon: UserCheck, color: "text-purple-600 bg-purple-50" },
];

export default function LoginPage() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loadingRole, setLoadingRole] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoadingRole("CREDENTIALS");
    try {
      await login(username, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid username or password.");
    } finally {
      setLoadingRole("");
    }
  };

  const handleDemo = async (role) => {
    setError("");
    setLoadingRole(role);
    try {
      await demoLogin(role);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Demo login failed.");
    } finally {
      setLoadingRole("");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-indigo-950 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-4xl relative z-10">
        <div className="mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-xs font-semibold border border-white/10 backdrop-blur-sm transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>

        <div className="grid md:grid-cols-2 bg-white rounded-3xl shadow-2xl border border-white/20 overflow-hidden">
          {/* Left: Credentials */}
          <div className="p-8 lg:p-10 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2.5 text-navy-900 mb-6">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight block leading-none">EduManage</span>
                <span className="text-[11px] text-slate-400 font-medium">Coaching Institute OS</span>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-slate-900">Sign in to your portal</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your username or email, or launch a demo account.
            </p>

            {error && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Username or Email</label>
                <div className="relative">
                  <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="e.g. demo_admin or admin@apexacademy.edu"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!!loadingRole}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-navy-900 to-indigo-700 hover:from-indigo-600 hover:to-indigo-700 text-white text-sm font-semibold shadow-md shadow-indigo-600/20 transition-all disabled:opacity-60"
              >
                {loadingRole === "CREDENTIALS" ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>

          {/* Right: One-Click Demo */}
          <div className="bg-slate-50/80 p-8 lg:p-10 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col justify-center">
            <div className="inline-flex items-center gap-1.5 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="h-4 w-4" />
              One-Click Demo Access
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Explore Any Role Instantly</h3>
            <p className="text-xs text-slate-500 mb-5">
              Isolated demo environment for Apex Academy with realistic courses, fees, attendance & tests.
            </p>

            <div className="space-y-2.5">
              {DEMO_ROLES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    onClick={() => handleDemo(item.role)}
                    disabled={!!loadingRole}
                    className="w-full flex items-center justify-between p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all text-left group disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${item.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.label} Portal</p>
                        <p className="text-xs text-slate-500">{item.desc}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                      {loadingRole === item.role ? "Loading..." : "Launch →"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
