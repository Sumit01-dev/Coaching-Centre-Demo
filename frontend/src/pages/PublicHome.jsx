import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  FileText,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import api from "../api/client";

const enquirySchema = z.object({
  name: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(8, "Valid phone number is required"),
  course_interest: z.string().optional(),
  notes: z.string().optional(),
});

const FEATURES = [
  {
    icon: Users,
    title: "5 Role-Based Portals",
    desc: "Dedicated dashboards for Admin, Teacher, Student, Parent, and Counsellor with strict permissions.",
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: CalendarCheck,
    title: "Real-Time Attendance",
    desc: "Teachers mark batch attendance in seconds; students and parents view live attendance history.",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Award,
    title: "Auto-Graded Online Tests",
    desc: "Create MCQ assessments, auto-evaluate submissions instantly, and publish results with one click.",
    color: "bg-amber-50 text-amber-600",
  },
  {
    icon: CreditCard,
    title: "Fees & Digital Receipts",
    desc: "Generate invoices, record partial or full payments, and issue instant RCP-numbered receipts.",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: FileText,
    title: "Study Materials & Notes",
    desc: "Teachers upload lecture notes and reference links per batch for students to download anytime.",
    color: "bg-purple-50 text-purple-600",
  },
  {
    icon: BarChart3,
    title: "Admissions & Analytics",
    desc: "Capture website enquiries, track counsellor follow-ups, and convert leads into enrolled students.",
    color: "bg-rose-50 text-rose-600",
  },
];

export default function PublicHome() {
  const [courses, setCourses] = useState([]);
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [submitError, setSubmitError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(enquirySchema) });

  useEffect(() => {
    api
      .get("/public/courses/")
      .then((res) => setCourses(res.data || []))
      .catch(() => setCourses([]));
  }, []);

  const onSubmit = async (data) => {
    setSubmitError("");
    setSubmittedMsg("");
    try {
      const payload = {
        ...data,
        course_interest: data.course_interest ? Number(data.course_interest) : null,
      };
      const res = await api.post("/public/enquiries/", payload);
      setSubmittedMsg(res.data.message || "Enquiry submitted successfully!");
      reset();
    } catch (err) {
      setSubmitError(err.response?.data?.detail || "Could not submit enquiry. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-indigo-600/25">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xl font-bold text-navy-900 tracking-tight block leading-none">EduManage</span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-indigo-600">Coaching OS</span>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-indigo-600 transition-colors">Platform</a>
            <a href="#courses" className="hover:text-indigo-600 transition-colors">Courses</a>
            <a href="#enquiry" className="hover:text-indigo-600 transition-colors">Admissions</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-navy-900 to-indigo-700 text-white text-sm font-semibold hover:from-indigo-600 hover:to-indigo-700 shadow-sm transition-all"
            >
              Portal Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-navy-950 via-navy-900 to-indigo-950 text-white py-20 lg:py-28 overflow-hidden">
        <div className="absolute -top-24 right-0 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 -left-24 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center relative z-10">
          <div>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold mb-6">
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
              Next-Gen Coaching Institute Management
            </span>
            <h1 className="text-4xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Run Your Coaching Institute with{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-blue-300">
                Precision & Clarity
              </span>
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed max-w-xl">
              Admissions, batches, attendance, fee receipts, online tests, and parent visibility—unified in one
              modern SaaS platform built for ambitious coaching academies.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-600/30 transition-all"
              >
                Try Interactive Demo
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#enquiry"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/20 backdrop-blur-sm transition-all"
              >
                Enquire Now
              </a>
            </div>

            <div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-3 gap-6 max-w-md">
              <div>
                <p className="text-2xl font-bold text-white">5+</p>
                <p className="text-xs text-slate-400">Role Portals</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">100%</p>
                <p className="text-xs text-slate-400">Real-Time Sync</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">24/7</p>
                <p className="text-xs text-slate-400">Parent Access</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Users, label: "5 Role Portals", desc: "Admin, Teacher, Student, Parent & Counsellor" },
              { icon: BookOpen, label: "Batches & LMS", desc: "Study materials, schedules & enrollments" },
              { icon: Award, label: "Auto-Graded Tests", desc: "Instant MCQ evaluation & result publishing" },
              { icon: CheckCircle2, label: "Fee & Receipts", desc: "Invoices, partial payments & digital receipts" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl bg-white/5 border border-white/10 p-6 backdrop-blur-md hover:bg-white/10 transition-colors"
                >
                  <div className="h-10 w-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-300 mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-white text-sm">{item.label}</h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section id="features" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Everything You Need</span>
            <h2 className="text-3xl lg:text-4xl font-bold text-navy-900 mt-2">Built for Modern Coaching Institutes</h2>
            <p className="text-slate-600 mt-3">
              Every workflow connects seamlessly—from first enquiry to final exam results.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 p-6 bg-white hover:shadow-lg hover:-translate-y-0.5 transition-all"
                >
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center mb-4 ${f.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Courses */}
      <section id="courses" className="py-16 lg:py-24 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Academic Programs</span>
            <h2 className="text-3xl lg:text-4xl font-bold text-navy-900 mt-2">Featured Coaching Programs</h2>
            <p className="text-slate-600 mt-2">Structured batches led by experienced faculty with regular assessments.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {courses.map((course) => (
              <div
                key={course.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                    {course.code}
                  </span>
                  <span className="text-xs font-medium text-slate-500">{course.duration_months} Months</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{course.name}</h3>
                <p className="text-sm text-slate-600 mt-2 flex-1 leading-relaxed">{course.description}</p>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-lg font-bold text-navy-900">₹{Number(course.fee_amount).toLocaleString()}</span>
                  <a href="#enquiry" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                    Enquire →
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Enquiry Form */}
      <section id="enquiry" className="py-16 lg:py-24 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-slate-50 to-indigo-50/40 rounded-3xl border border-slate-200 p-8 lg:p-12 shadow-sm">
            <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-2">
              <ShieldCheck className="h-4 w-4" />
              Admissions Open
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold text-navy-900">Admission Enquiry</h2>
            <p className="text-sm text-slate-600 mt-1">
              Submit your details and our academic counsellor will reach out with batch schedules & scholarship info.
            </p>

            {submittedMsg && (
              <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
                {submittedMsg}
              </div>
            )}
            {submitError && (
              <div className="mt-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    {...register("name")}
                    placeholder="e.g. Aarav Patel"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    {...register("phone")}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    {...register("email")}
                    type="email"
                    placeholder="student@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Course of Interest</label>
                  <select
                    {...register("course_interest")}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">Select a course</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Message / Questions</label>
                <textarea
                  {...register("notes")}
                  rows={3}
                  placeholder="Preferred batch timing or scholarship query..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-sm font-semibold shadow-md shadow-indigo-600/20 transition-all disabled:opacity-60"
              >
                {isSubmitting ? "Submitting..." : "Submit Enquiry"}
              </button>
            </form>
          </div>
        </div>
      </section>

      <footer className="bg-navy-950 text-slate-400 py-10 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <p>© {new Date().getFullYear()} EduManage Coaching Institute Platform. All rights reserved.</p>
          <p className="text-slate-300 font-medium">
            Built and designed by <span className="text-indigo-400 font-semibold">Sumit Shrivastav</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
