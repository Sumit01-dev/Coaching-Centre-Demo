import { useEffect, useState } from "react";
import { MessageSquarePlus, UserCheck } from "lucide-react";
import api from "../../api/client";
import { EmptyState, ErrorBanner, LoadingSpinner, StatusBadge } from "../../components/ui/StateViews";

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [batches, setBatches] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [convertingId, setConvertingId] = useState(null);
  const [selectedBatch, setSelectedBatch] = useState("");

  const loadLeads = async () => {
    setLoading(true);
    setError("");
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const [lRes, bRes] = await Promise.all([api.get("/leads/", { params }), api.get("/batches/")]);
      setLeads(lRes.data.results || lRes.data);
      setBatches(bRes.data.results || bRes.data);
    } catch {
      setError("Failed to load leads.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, [statusFilter]);

  const handleFollowUp = async (leadId) => {
    const note = window.prompt("Enter follow-up note:");
    if (!note) return;
    try {
      await api.post(`/leads/${leadId}/follow-ups/`, { note });
      loadLeads();
    } catch {
      alert("Could not save follow-up.");
    }
  };

  const handleConvert = async (leadId) => {
    try {
      const res = await api.post(`/leads/${leadId}/convert/`, {
        batch_id: selectedBatch ? Number(selectedBatch) : null,
      });
      alert(`Converted! Student username: ${res.data.username}`);
      setConvertingId(null);
      loadLeads();
    } catch (err) {
      alert(err.response?.data?.detail || "Conversion failed.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Admissions & Leads</h2>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium"
        >
          <option value="">All Statuses</option>
          <option value="NEW">New</option>
          <option value="CONTACTED">Contacted</option>
          <option value="FOLLOW_UP">Follow Up</option>
          <option value="CONVERTED">Converted</option>
          <option value="LOST">Lost</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadLeads} />
      ) : leads.length === 0 ? (
        <EmptyState title="No leads found" />
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => (
            <div key={lead.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-bold text-slate-900">{lead.name}</h3>
                    <StatusBadge status={lead.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {lead.email} • {lead.phone} • Course: {lead.course_name || "General"}
                  </p>
                </div>

                {lead.status !== "CONVERTED" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleFollowUp(lead.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" /> Add Follow-up
                    </button>
                    <button
                      onClick={() => setConvertingId(convertingId === lead.id ? null : lead.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> Convert to Student
                    </button>
                  </div>
                )}
              </div>

              {convertingId === lead.id && (
                <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
                  <select
                    value={selectedBatch}
                    onChange={(e) => setSelectedBatch(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                  >
                    <option value="">Enroll in batch (optional)</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleConvert(lead.id)}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    Confirm Admission
                  </button>
                </div>
              )}

              {lead.follow_ups?.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-1">
                  {lead.follow_ups.slice(0, 2).map((fu) => (
                    <p key={fu.id} className="text-xs text-slate-600">
                      <span className="font-semibold">{fu.counsellor_name || "Counsellor"}:</span> {fu.note}
                    </p>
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
