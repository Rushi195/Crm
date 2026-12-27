import React, { useEffect, useState } from 'react';
import { Plus, Download, Search, Clock, PhoneCall, MapPin, Headphones, X } from 'lucide-react';
import Layout from '../components/Layout';
import { api, downloadTextFile, formatDuration, parseJson } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function AttendancePage() {
  const { notify } = useAuth();
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState('Present');

  const load = async () => {
    const res = await api('/attendance');
    setLogs(res.logs || []);
  };
  useEffect(() => { load(); }, []);

  const checkIn = async () => {
    await api('/attendance/checkin', { method: 'POST', body: { status } });
    notify('Checked in successfully!');
    load();
  };

  return (
    <Layout title="Attendance">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">Team Attendance & Field Check-ins</h2>
            <p className="text-xs text-slate-500">Track office & site-visit check-in/out logs</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-lg">
              <option>Present</option><option>On Site Visit</option><option>Half Day</option>
            </select>
            <button onClick={checkIn} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#2563EB] text-white font-semibold">
              <Clock className="w-3.5 h-3.5" /> Check In Now
            </button>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b text-slate-500 uppercase text-[11px]">
              <tr><th className="px-4 py-3">Staff</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Check In</th><th className="px-4 py-3">Check Out</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-semibold">{l.staff_name}</td>
                  <td className="px-4 py-3">{l.date_str}</td>
                  <td className="px-4 py-3 text-emerald-700 font-medium">{l.check_in}</td>
                  <td className="px-4 py-3">{l.check_out || '—'}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">{l.status}</span></td>
                  <td className="px-4 py-3 text-right">
                    {!l.check_out && (
                      <button onClick={async () => { await api(`/attendance/${l.id}/checkout`, { method: 'POST' }); notify('Checked out!'); load(); }} className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 font-semibold">
                        Check Out
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

export function CallReportsPage() {
  const { notify } = useAuth();
  const [data, setData] = useState({ logs: [], summary: {} });
  const [showAdd, setShowAdd] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [dirFilter, setDirFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQ, setSearchQ] = useState('');
  const [form, setForm] = useState({ lead_name: '', phone: '', direction: 'Outgoing', status: 'Answered', duration_seconds: 120, notes: '' });

  const load = async () => setData(await api('/calls'));
  useEffect(() => { load(); }, []);

  const addCall = async (e) => {
    e.preventDefault();
    await api('/calls', { method: 'POST', body: form });
    notify('Call logged!');
    setShowAdd(false);
    load();
  };

  const filteredLogs = (data.logs || []).filter((c) => {
    if (dirFilter !== 'All' && c.direction !== dirFilter) return false;
    if (statusFilter !== 'All' && c.status !== statusFilter) return false;
    if (searchQ && !`${c.lead_name} ${c.phone} ${c.staff_name}`.toLowerCase().includes(searchQ.toLowerCase())) return false;
    return true;
  });

  return (
    <Layout title="Call Reports">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">Total Conversation Calls</div><div className="text-2xl font-bold mt-1">{data.summary.conversationCalls || 0}</div><div className="text-[11px] text-slate-400">Answered + Dialed calls</div></div>
            <div className="p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">Total Call Duration</div><div className="text-2xl font-bold mt-1">{formatDuration(data.summary.totalDurationSeconds)}</div><div className="text-[11px] text-slate-400">All calls combined</div></div>
            <div className="p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">Avg Conversation Duration</div><div className="text-2xl font-bold mt-1">{formatDuration(data.summary.avgDurationSeconds)}</div><div className="text-[11px] text-slate-400">Per call average</div></div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2 border-t border-slate-100">
            <div className="flex gap-6">
              <div><div className="text-slate-400">First Call Time</div><div className="font-bold text-slate-900">09:30 AM</div></div>
              <div><div className="text-slate-400">Last Call Time</div><div className="font-bold text-slate-900">07:02 PM</div></div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowSummary(true)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50">View All Summary</button>
              <button onClick={() => setShowAdd(true)} className="px-3 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold">+ Log Call</button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <div className="p-3 border-b flex flex-wrap justify-between items-center gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">Call Logs ({filteredLogs.length})</span>
              <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Search name or phone..." className="px-2.5 py-1 border rounded-lg" />
              <select value={dirFilter} onChange={(e) => setDirFilter(e.target.value)} className="px-2 py-1 border rounded-lg"><option value="All">All Directions</option><option>Outgoing</option><option>Incoming</option></select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2 py-1 border rounded-lg"><option value="All">All Statuses</option><option>Answered</option><option>Missed</option><option>Dialed</option><option>Not Answered</option></select>
            </div>
            <button onClick={() => downloadTextFile('call_logs.csv', 'lead,phone,direction,status,duration_s,staff\n' + filteredLogs.map((c) => `${c.lead_name},${c.phone},${c.direction},${c.status},${c.duration_seconds},${c.staff_name}`).join('\n'))} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold">
              <Download className="w-3.5 h-3.5" /> Download Excel
            </button>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
              <tr><th className="px-4 py-3">S.No</th><th className="px-4 py-3">Lead Name</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Duration</th><th className="px-4 py-3">Direction</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created By</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((c, i) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                  <td className="px-4 py-3 font-semibold text-[#155DFC]">{c.lead_name}</td>
                  <td className="px-4 py-3">{c.phone}</td>
                  <td className="px-4 py-3">{formatDuration(c.duration_seconds)}</td>
                  <td className="px-4 py-3">{c.direction}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${c.status === 'Answered' ? 'bg-emerald-500' : c.status === 'Missed' ? 'bg-amber-500' : 'bg-blue-500'}`}>{c.status}</span>
                  </td>
                  <td className="px-4 py-3">{c.staff_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showSummary && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowSummary(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b"><h3 className="font-bold text-sm">Call Summary Breakdown</h3><button onClick={() => setShowSummary(false)}><X className="w-4 h-4" /></button></div>
            <div className="divide-y">
              <div className="py-2 flex justify-between"><span>All Call Logs</span><b>{data.summary.totalCalls || 0}</b></div>
              <div className="py-2 flex justify-between"><span>Incoming Calls</span><b>{data.summary.incoming || 0}</b></div>
              <div className="py-2 flex justify-between"><span>Outgoing Calls</span><b>{data.summary.outgoing || 0}</b></div>
              <div className="py-2 flex justify-between"><span>Conversation Calls</span><b className="text-emerald-600">{data.summary.conversationCalls || 0}</b></div>
              <div className="py-2 flex justify-between"><span>Total Talk Time</span><b className="text-blue-600">{formatDuration(data.summary.totalDurationSeconds)}</b></div>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <form onSubmit={addCall} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b"><h3 className="font-bold text-sm">Log Sales Call</h3><button type="button" onClick={() => setShowAdd(false)}><X className="w-4 h-4" /></button></div>
            <input required placeholder="Lead Name" value={form.lead_name} onChange={(e) => setForm({ ...form, lead_name: e.target.value })} className="w-full p-2 border rounded-lg" />
            <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full p-2 border rounded-lg" />
            <div className="grid grid-cols-2 gap-2">
              <select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })} className="p-2 border rounded-lg"><option>Outgoing</option><option>Incoming</option></select>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="p-2 border rounded-lg"><option>Answered</option><option>Missed</option><option>Dialed</option><option>Not Answered</option></select>
            </div>
            <input type="number" placeholder="Duration (seconds)" value={form.duration_seconds} onChange={(e) => setForm({ ...form, duration_seconds: e.target.value })} className="w-full p-2 border rounded-lg" />
            <div className="flex justify-end gap-2"><button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">Save Call</button></div>
          </form>
        </div>
      )}
    </Layout>
  );
}

export function VisitReportsPage() {
  const { notify } = useAuth();
  const [visits, setVisits] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [properties, setProperties] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [foundLead, setFoundLead] = useState(null);
  const [form, setForm] = useState({ phone: '', lead_name: '', visit_date: '', staff_id: '', message: '', property_titles: [], next_stage: 'Visit Completed' });

  const load = async () => {
    const [v, s, p] = await Promise.all([api('/visits'), api('/staff'), api('/properties')]);
    setVisits(v.visits || []);
    setStaffList(s.staff || []);
    setProperties(p.properties || []);
  };
  useEffect(() => { load(); }, []);

  const lookupPhone = async () => {
    const res = await api(`/visits/lookup?phone=${encodeURIComponent(form.phone)}`);
    setFoundLead(res.lead);
    if (res.lead) notify(`Lead Found: ${res.lead.name}`);
    else notify('No existing lead found — will log as walk-in visitor', 'error');
  };

  const submitVisit = async (e) => {
    e.preventDefault();
    await api('/visits', { method: 'POST', body: form });
    notify('Site visit done added successfully!');
    setShowAdd(false);
    setFoundLead(null);
    load();
  };

  return (
    <Layout title="Visit Reports">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Site Visit Reports ({visits.length})</h2>
            <p className="text-xs text-slate-500">Completed property & project visits</p>
          </div>
          <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold">
            <Plus className="w-3.5 h-3.5" /> Add Site Visit Done
          </button>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b text-slate-500 uppercase text-[11px]">
              <tr><th className="px-4 py-3">S.No</th><th className="px-4 py-3">Name & Number</th><th className="px-4 py-3">Visited By</th><th className="px-4 py-3">Visit Date</th><th className="px-4 py-3">Message</th><th className="px-4 py-3">Properties / Projects</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visits.map((v, i) => (
                <tr key={v.id}>
                  <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                  <td className="px-4 py-3 font-semibold">{v.lead_name}<div className="text-slate-500 font-normal">{v.phone}</div></td>
                  <td className="px-4 py-3">{v.visited_by_name}</td>
                  <td className="px-4 py-3">{v.visit_date}</td>
                  <td className="px-4 py-3">{v.message || '—'}</td>
                  <td className="px-4 py-3">{[...parseJson(v.property_titles_json, []), ...parseJson(v.project_names_json, [])].join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <form onSubmit={submitVisit} className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b"><h3 className="font-bold text-sm">Add Site Visit Done</h3><button type="button" onClick={() => setShowAdd(false)}><X className="w-4 h-4" /></button></div>
            <div className="flex gap-2">
              <input required placeholder="Phone Number *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="flex-1 p-2 border rounded-lg" />
              <button type="button" onClick={lookupPhone} className="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold">Search Lead</button>
            </div>
            {foundLead && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800">
                <b>Lead Found:</b> {foundLead.name} • Current Status: <b>{foundLead.stage}</b>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block font-semibold mb-1">Visit Date & Time</label><input type="datetime-local" value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
              <div><label className="block font-semibold mb-1">Staff</label><select value={form.staff_id} onChange={(e) => setForm({ ...form, staff_id: e.target.value })} className="w-full p-2 border rounded-lg"><option value="">Select staff...</option>{staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Select Properties</label>
              <div className="max-h-28 overflow-y-auto space-y-1 border p-2 rounded-lg">
                {properties.map((p) => (
                  <label key={p.id} className="flex items-center gap-2">
                    <input type="checkbox" checked={form.property_titles.includes(p.title)} onChange={() => setForm({ ...form, property_titles: form.property_titles.includes(p.title) ? form.property_titles.filter((x) => x !== p.title) : [...form.property_titles, p.title] })} />
                    <span>{p.title} ({p.area_name})</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block font-semibold mb-1">Update Lead Status To</label><select value={form.next_stage} onChange={(e) => setForm({ ...form, next_stage: e.target.value })} className="w-full p-2 border rounded-lg"><option>Visit Completed</option><option>Under Negotiation</option><option>Sales</option></select></div>
              <div><label className="block font-semibold mb-1">Notes</label><input value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Visit notes..." className="w-full p-2 border rounded-lg" /></div>
            </div>
            <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowAdd(false)} className="px-3 py-1.5 border rounded-lg">Cancel</button><button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">Add Site Visit Done</button></div>
          </form>
        </div>
      )}
    </Layout>
  );
}

export function DiscoveryCallsPage() {
  const { notify } = useAuth();
  const [calls, setCalls] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ lead_name: '', phone: '', transcript_summary: '' });

  const load = async () => {
    const res = await api('/discovery-calls');
    setCalls(res.calls || []);
  };
  useEffect(() => { load(); }, []);

  const schedule = async (e) => {
    e.preventDefault();
    await api('/discovery-calls', { method: 'POST', body: form });
    notify('AI Discovery Call scheduled!');
    setShowAdd(false);
    load();
  };

  return (
    <Layout title="Discovery Calls">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">AI & Discovery Calls</h2>
            <p className="text-xs text-slate-500">Automated voice qualification calls & AI summaries</p>
          </div>
          <button onClick={() => setShowAdd(true)} className="px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1">
            <Headphones className="w-3.5 h-3.5" /> Schedule Discovery Call
          </button>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {calls.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <div className="font-bold text-sm text-slate-900">{c.lead_name} (+91-{c.phone})</div>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold">{c.outcome}</span>
              </div>
              <div className="text-slate-500">{c.agent_type} • {c.scheduled_at} • {formatDuration(c.duration_seconds)}</div>
              <p className="p-3 rounded-lg bg-slate-50 text-slate-700">{c.transcript_summary}</p>
            </div>
          ))}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <form onSubmit={schedule} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-sm">Schedule Discovery Call</h3>
            <input required placeholder="Lead Name" value={form.lead_name} onChange={(e) => setForm({ ...form, lead_name: e.target.value })} className="w-full p-2 border rounded-lg" />
            <input required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full p-2 border rounded-lg" />
            <textarea rows={2} placeholder="Call Objective" value={form.transcript_summary} onChange={(e) => setForm({ ...form, transcript_summary: e.target.value })} className="w-full p-2 border rounded-lg" />
            <div className="flex justify-end gap-2"><button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">Queue Call</button></div>
          </form>
        </div>
      )}
    </Layout>
  );
}
