import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Download } from 'lucide-react';
import Layout from '../components/Layout';
import { api, downloadTextFile, formatINR } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function DealsAndLostPage({ mode = 'deals' }) {
  const { notify } = useAuth();
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');

  const load = async () => {
    if (mode === 'deals') {
      const res = await api('/deals');
      setRows(res.deals || []);
    } else {
      const res = await api('/lost-leads');
      setRows(res.lostLeads || []);
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const recover = async (id) => {
    await api(`/leads/${id}/recover`, { method: 'POST', body: { targetStage: 'Under Negotiation' } });
    notify('Lead brought back to active pipeline!');
    load();
  };

  const exportCsv = () => {
    const hdr = 'name,phone,source,staff,deal_value,rejection_reason,closed_at';
    const body = rows.map((r) => `${r.name},${r.phone},${r.source},${r.staff_name || ''},${r.deal_value},${r.rejection_reason || ''},${r.closed_at || ''}`).join('\n');
    downloadTextFile(`antoc_${mode}.csv`, `${hdr}\n${body}`);
  };

  const filtered = rows.filter((r) => `${r.name} ${r.phone} ${r.source}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <Layout title={mode === 'deals' ? 'Deals' : 'Lost Leads'}>
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${mode === 'deals' ? 'deals' : 'lost leads'}...`}
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg w-64 outline-none"
          />
          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-500">Total: <b>{filtered.length}</b></span>
            <button onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-semibold">
              <Download className="w-3.5 h-3.5" /> Export ({filtered.length})
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Arrive Date</th>
                <th className="px-4 py-3">Final Date</th>
                <th className="px-4 py-3">Lead Info</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Currently Assigned</th>
                <th className="px-4 py-3">{mode === 'deals' ? 'Deal Value' : 'Rejection Reason'}</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="py-12 text-center text-slate-400">No records found.</td></tr>
              ) : filtered.map((r, i) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                  <td className="px-4 py-3 text-slate-600">{(r.created_at || '').slice(0, 10)}</td>
                  <td className="px-4 py-3 text-slate-600">{r.closed_at || '—'}</td>
                  <td className="px-4 py-3">
                    <Link to={`/dashboard/realestate-leads/${r.id}`} className="font-semibold text-slate-900 hover:text-blue-600">{r.name}</Link>
                    <div className="text-slate-500">+91-{r.phone}</div>
                  </td>
                  <td className="px-4 py-3 font-medium">{r.source}</td>
                  <td className="px-4 py-3">{r.staff_name || 'Unassigned'}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    {mode === 'deals' ? formatINR(r.deal_value) : (r.rejection_reason || 'Not Interested')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => recover(r.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-blue-50 hover:text-blue-700 font-medium">
                      <RotateCcw className="w-3 h-3" /> {mode === 'deals' ? 'Bring Back from Deals' : 'Recover Lead'}
                    </button>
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
