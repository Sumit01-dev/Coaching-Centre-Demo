import { useEffect, useState } from "react";
import { CreditCard, Plus, Receipt, X } from "lucide-react";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { EmptyState, ErrorBanner, LoadingSpinner, StatusBadge } from "../../components/ui/StateViews";

export default function FeesPage() {
  const { user } = useAuth();
  const canManage = ["ADMIN", "COUNSELLOR"].includes(user?.role);
  const [invoices, setInvoices] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [payInvoice, setPayInvoice] = useState(null);
  const [payForm, setPayForm] = useState({ amount: "", payment_method: "UPI", transaction_ref: "" });
  const [showCreateInvoice, setShowCreateInvoice] = useState(false);
  const [invForm, setInvForm] = useState({ student: "", title: "", amount: "", due_date: "" });
  const [saving, setSaving] = useState(false);

  const loadInvoices = async () => {
    setLoading(true);
    setError("");
    try {
      const reqs = [api.get("/fees/invoices/")];
      if (canManage) reqs.push(api.get("/users/", { params: { role: "STUDENT" } }));
      const [iRes, sRes] = await Promise.all(reqs);
      setInvoices(iRes.data.results || iRes.data);
      if (sRes) setStudents(sRes.data.results || sRes.data);
    } catch {
      setError("Failed to load fee invoices.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const openPayModal = (inv) => {
    setPayInvoice(inv);
    setPayForm({ amount: String(inv.balance_amount), payment_method: "UPI", transaction_ref: `TXN-${Date.now().toString().slice(-6)}` });
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post(`/fees/invoices/${payInvoice.id}/record-payment/`, payForm);
      setBanner(`Payment recorded! Receipt ${res.data.receipt_number} generated.`);
      setPayInvoice(null);
      loadInvoices();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not record payment.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/fees/invoices/", { ...invForm, student: Number(invForm.student) });
      setBanner("Fee invoice created.");
      setShowCreateInvoice(false);
      setInvForm({ student: "", title: "", amount: "", due_date: "" });
      loadInvoices();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not create invoice.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5">
      {banner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 flex justify-between items-center">
          <span>{banner}</span>
          <button onClick={() => setBanner("")}><X className="h-4 w-4" /></button>
        </div>
      )}
      {error && <ErrorBanner message={error} onRetry={loadInvoices} />}

      {canManage && (
        <div className="flex justify-end">
          <button
            onClick={() => setShowCreateInvoice(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Create Fee Invoice
          </button>
        </div>
      )}

      {showCreateInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Create Fee Invoice</h3>
              <button onClick={() => setShowCreateInvoice(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleCreateInvoice} className="space-y-3">
              <select required value={invForm.student} onChange={(e) => setInvForm({ ...invForm, student: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">Select Student</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name} ({s.username})</option>
                ))}
              </select>
              <input required placeholder="Invoice Title (e.g. Term 2 Fee)" value={invForm.title} onChange={(e) => setInvForm({ ...invForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <input required type="number" placeholder="Amount (₹)" value={invForm.amount} onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <input required type="date" value={invForm.due_date} onChange={(e) => setInvForm({ ...invForm, due_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreateInvoice(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {payInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Record Fee Payment</h3>
              <button onClick={() => setPayInvoice(null)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <p className="text-xs text-slate-500">{payInvoice.title} • {payInvoice.student_name}</p>
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <input required type="number" step="0.01" placeholder="Amount (₹)" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <select value={payForm.payment_method} onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>
              <input placeholder="Transaction Reference" value={payForm.transaction_ref} onChange={(e) => setPayForm({ ...payForm, transaction_ref: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPayInvoice(null)} className="px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
                  {saving ? "Recording..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {invoices.length === 0 ? (
        <EmptyState title="No fee invoices found" />
      ) : (
        <div className="space-y-4">
          {invoices.map((inv) => (
            <div key={inv.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-bold text-slate-900">{inv.title}</h3>
                    <StatusBadge status={inv.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Student: {inv.student_name} • Due: {inv.due_date}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">₹{Number(inv.amount).toLocaleString()}</p>
                    <p className="text-xs text-slate-500">Balance: ₹{Number(inv.balance_amount).toLocaleString()}</p>
                  </div>
                  {canManage && inv.status !== "PAID" && (
                    <button
                      onClick={() => openPayModal(inv)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      <CreditCard className="h-3.5 w-3.5" /> Record Payment
                    </button>
                  )}
                </div>
              </div>

              {inv.payments?.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5">
                  {inv.payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                        <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                        {p.receipt_number}
                      </span>
                      <span>
                        ₹{Number(p.amount).toLocaleString()} via {p.payment_method}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
