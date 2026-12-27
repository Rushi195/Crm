import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Download, CheckCircle2, History, ArrowRightLeft, X } from 'lucide-react';
import Layout from '../components/Layout';
import { api, downloadTextFile } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const LEAD_MAP_FIELDS = [
  ['name', 'Name *'], ['phone', 'Phone *'], ['email', 'Email'], ['alt_phone', 'Alternate Mobile'],
  ['priority', 'Priority'], ['stage', 'Status / Stage'], ['source', 'Source'], ['project_name', 'Project'],
  ['listing_type', 'Listing Type'], ['construction_type', 'Construction Status'], ['property_type', 'Property Type'],
  ['specific_property_type', 'Specific Property Type'], ['bhk', 'BHK'], ['furnishing', 'Furnished Status'],
  ['city', 'City'], ['areas', 'Location / Areas'], ['min_area', 'Area Min'], ['max_area', 'Area Max'],
  ['min_price', 'Price Min'], ['max_price', 'Price Max'], ['additional_requirements', 'Additional Requirements'],
];

export default function BulkUploadPage() {
  const { notify } = useAuth();
  const navigate = useNavigate();
  const [filename, setFilename] = useState('leads_import.csv');
  const [rows, setRows] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [mapping, setMapping] = useState({});
  const [importing, setImporting] = useState(false);
  const [modalTab, setModalTab] = useState(null); // null | 'uploads' | 'transfers'
  const [history, setHistory] = useState({ uploads: [], statusTransfers: [] });

  const loadHistory = async () => {
    try {
      const res = await api('/leads/import-history');
      setHistory(res);
    } catch {}
  };

  useEffect(() => { loadHistory(); }, []);

  const downloadSample = () => {
    const sample = 'name,phone,email,bhk,city,areas,source,min_price,max_price,additional_requirements\nAarav Mehta,9898012345,aarav@gmail.com,3 BHK,Ahmedabad,Bopal,99Acres,8000000,9500000,Near metro station\nPriya Shah,9898054321,priya@gmail.com,2 BHK,Gandhinagar,Infocity,Meta,5500000,6500000,Ready to move preferred';
    downloadTextFile('antoc_sample_leads.csv', sample);
  };

  const handleFile = (file) => {
    if (!file) return;
    setFilename(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const lines = String(e.target.result || '').split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return notify('CSV must include header row and at least 1 lead', 'error');
      const hdr = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
      setHeaders(hdr);
      const parsed = lines.slice(1).map((line) => {
        const vals = line.split(',');
        const obj = {};
        hdr.forEach((h, i) => { obj[h] = (vals[i] || '').trim().replace(/^"|"$/g, ''); });
        return obj;
      });
      setRows(parsed);
      const autoMap = {};
      LEAD_MAP_FIELDS.forEach(([key]) => {
        autoMap[key] = hdr.find((h) => h.toLowerCase().replace(/[^a-z]/g, '') === key.replace(/[^a-z]/g, '')) ||
          hdr.find((h) => h.toLowerCase().includes(key.split('_')[0])) || '';
      });
      setMapping(autoMap);
    };
    reader.readAsText(file);
  };

  const runImport = async () => {
    setImporting(true);
    try {
      const mapped = rows.map((r) => {
        const out = {};
        LEAD_MAP_FIELDS.forEach(([key]) => {
          if (mapping[key]) out[key] = r[mapping[key]] || '';
        });
        return out;
      });
      const res = await api('/leads/bulk', { method: 'POST', body: { rows: mapped, filename } });
      notify(`Successfully imported ${res.imported} leads!`);
      navigate('/dashboard/realestate-leads');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Layout title="Leads / Bulk Lead Upload">
      <div className="max-w-4xl space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">Bulk Lead Upload</h2>
            <p className="text-xs text-slate-500">Upload your file and map fields to import leads (including created date, status, and follow-up)</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button onClick={downloadSample} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50">
              <Download className="w-3.5 h-3.5" /> Download Sample CSV
            </button>
            <button onClick={() => { loadHistory(); setModalTab('uploads'); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50">
              <History className="w-3.5 h-3.5" /> Upload History ({history.uploads.length})
            </button>
            <button onClick={() => { loadHistory(); setModalTab('transfers'); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50">
              <ArrowRightLeft className="w-3.5 h-3.5" /> Status Transfer History
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border-2 border-dashed border-slate-300 p-10 text-center space-y-3">
          <Upload className="w-8 h-8 text-blue-600 mx-auto" />
          <div className="text-sm font-semibold text-slate-700">Drop your CSV file here or click to browse</div>
          <p className="text-xs text-slate-400">Supports CSV, XLS, and XLSX exports</p>
          <input type="file" accept=".csv" onChange={(e) => handleFile(e.target.files?.[0])} className="mx-auto block text-xs" />
        </div>

        {headers.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Map Data Fields ({rows.length} rows detected from {filename})</h3>
              <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Ready to import</span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              {LEAD_MAP_FIELDS.map(([field, label]) => (
                <div key={field}>
                  <label className="block font-semibold mb-1">{label}</label>
                  <select value={mapping[field] || ''} onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg">
                    <option value="">-- Skip --</option>
                    {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button disabled={importing} onClick={runImport} className="px-5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700">
                {importing ? 'Importing...' : `Import ${rows.length} Leads`}
              </button>
            </div>
          </div>
        )}
      </div>

      {modalTab && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setModalTab(null)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b">
              <h3 className="font-bold text-base">{modalTab === 'uploads' ? 'Upload History' : 'Status Transfer History'}</h3>
              <button onClick={() => setModalTab(null)}><X className="w-4 h-4" /></button>
            </div>
            {modalTab === 'uploads' ? (
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                  <tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">File</th><th className="px-3 py-2">Imported</th><th className="px-3 py-2">By</th><th className="px-3 py-2">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.uploads.length === 0 ? <tr><td colSpan={5} className="py-8 text-center text-slate-400">No bulk imports logged yet.</td></tr> : history.uploads.map((u) => (
                    <tr key={u.id}><td className="px-3 py-2">{u.created_at}</td><td className="px-3 py-2 font-semibold">{u.filename}</td><td className="px-3 py-2 font-bold text-blue-600">{u.rows_count}</td><td className="px-3 py-2">{u.uploaded_by}</td><td className="px-3 py-2"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold">{u.status}</span></td></tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                  <tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Lead</th><th className="px-3 py-2">Transition</th><th className="px-3 py-2">By</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.statusTransfers.length === 0 ? <tr><td colSpan={4} className="py-8 text-center text-slate-400">No stage transitions logged yet.</td></tr> : history.statusTransfers.map((t) => (
                    <tr key={t.id}><td className="px-3 py-2">{t.created_at}</td><td className="px-3 py-2 font-semibold">{t.lead_name || '—'}</td><td className="px-3 py-2">{t.description}</td><td className="px-3 py-2">{t.actor_name}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
