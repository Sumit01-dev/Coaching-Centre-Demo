import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const ROLE_NAV = {
  ADMIN: [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/dashboard/courses", label: "Courses & Batches", icon: BookOpen },
    { to: "/dashboard/users", label: "Users & Roles", icon: Users },
    { to: "/dashboard/leads", label: "Admissions & Leads", icon: UserPlus },
    { to: "/dashboard/fees", label: "Fees & Receipts", icon: CreditCard },
    { to: "/dashboard/attendance", label: "Attendance", icon: CalendarCheck },
    { to: "/dashboard/assessments", label: "Tests & Materials", icon: FileText },
    { to: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
  ],
  TEACHER: [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/dashboard/courses", label: "My Batches", icon: BookOpen },
    { to: "/dashboard/attendance", label: "Mark Attendance", icon: CalendarCheck },
    { to: "/dashboard/assessments", label: "Tests & Materials", icon: FileText },
    { to: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
  ],
  STUDENT: [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/dashboard/courses", label: "My Courses", icon: BookOpen },
    { to: "/dashboard/attendance", label: "My Attendance", icon: CalendarCheck },
    { to: "/dashboard/assessments", label: "Tests & Materials", icon: FileText },
    { to: "/dashboard/fees", label: "Fee & Receipts", icon: CreditCard },
    { to: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
  ],
  PARENT: [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/dashboard/attendance", label: "Child Attendance", icon: CalendarCheck },
    { to: "/dashboard/assessments", label: "Results & Tests", icon: BarChart3 },
    { to: "/dashboard/fees", label: "Fee Status", icon: CreditCard },
    { to: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
  ],
  COUNSELLOR: [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/dashboard/leads", label: "Leads & Follow-ups", icon: UserPlus },
    { to: "/dashboard/courses", label: "Courses & Batches", icon: BookOpen },
    { to: "/dashboard/fees", label: "Fee Invoices", icon: CreditCard },
    { to: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
  ],
};

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = ROLE_NAV[user?.role] || ROLE_NAV.STUDENT;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-navy-900 text-slate-200">
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-bold text-white tracking-tight block leading-none">EduManage</span>
            <span className="text-[11px] text-indigo-300 font-medium">{user?.institute_name || "Institute"}</span>
          </div>
        </Link>
        <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setMobileOpen(false)}>
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="mb-3 px-2">
          <p className="text-sm font-semibold text-white truncate">{user?.full_name || user?.username}</p>
          <p className="text-xs text-indigo-300 font-medium">{user?.role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 lg:px-8 py-3.5 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-semibold text-slate-800">
              {navItems.find((i) => i.to === location.pathname)?.label || "Dashboard"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {user?.is_demo_user && (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Demo Mode
              </span>
            )}
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">{user?.email}</span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
        <footer className="px-4 lg:px-8 py-4 border-t border-slate-200 bg-white text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>EduManage Coaching Institute Platform</span>
          <span>
            Built and designed by <strong className="text-indigo-600">Sumit Shrivastav</strong>
          </span>
        </footer>
      </div>
    </div>
  );
}
