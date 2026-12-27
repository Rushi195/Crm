import React, { useEffect, useState } from 'react';
import { Plus, Upload, Download, Search, Trash2, X, Copy } from 'lucide-react';
import Layout from '../components/Layout';
import { api, downloadTextFile } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { WhatsAppIcon, IndianFlag } from '../components/AntocSymbols';

export default function ContactBookPage() {
  const { notify } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [counts, setCounts] = useState({ total: 0, owners: 0, buyers: 0, brokers: 0 });
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', contact_type: 'Buyer' });

  const load = async () => {
    const res = await api(`/contacts?type=${type}&search=${encodeURIComponent(search)}`);
    setContacts(res.contacts || []);
    setCounts(res.counts || { total: 0, owners: 0, buyers: 0, brokers: 0 });
  };

  useEffect(() => {
    load();
  }, [type, search]);

  const addContact = async (e) => {
    e.preventDefault();
    try {
      await api('/contacts', { method: 'POST', body: form });
      notify('Contact added!');
      setShowAdd(false);
      setForm({ name: '', phone: '', email: '', contact_type: 'Buyer' });
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleBulkCsv = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const lines = String(ev.target.result || '').split(/\r?\n/).filter((l) => l.trim());
      const rows = lines.slice(1).map((l) => {
        const [name, phone, email, contact_type] = l.split(',');
        return { name: name?.trim(), phone: phone?.trim(), email: email?.trim(), contact_type: contact_type?.trim() || 'Buyer' };
      });
      const res = await api('/contacts/bulk', { method: 'POST', body: { rows } });
      notify(`Imported ${res.imported} contacts!`);
      load();
    };
    reader.readAsText(file);
  };

  return (
    <Layout title="Contact Book">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search contacts..." className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg" />
            </div>
            <div className="flex gap-1.5">
              {[
                ['All', `Total: ${counts.total}`],
                ['Owner', `Owners: ${counts.owners}`],
                ['Buyer', `Buyers: ${counts.buyers}`],
                ['Broker', `Brokers: ${counts.brokers}`],
              ].map(([k, lbl]) => (
                <button key={k} onClick={() => setType(k)} className={`px-3 py-1 rounded-full font-semibold ${type === k ? 'bg-[#155DFC] text-white' : 'bg-slate-100 text-slate-700'}`}>
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold cursor-pointer hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" /> Bulk Upload
              <input type="file" accept=".csv" className="hidden" onChange={(e) => handleBulkCsv(e.target.files?.[0])} />
            </label>
            <button
              onClick={() => downloadTextFile('antoc_contacts.csv', 'name,phone,email,type\n' + contacts.map((c) => `${c.name},${c.phone},${c.email},${c.contact_type}`).join('\n'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" /> Export All
            </button>
            <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold">
              <Plus className="w-3.5 h-3.5" /> Add Contact
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="px-4 py-3">#</th><th className="px-4 py-3">Phone Number</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Type</th><th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contacts.map((c, i) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                  <td className="px-4 py-3 font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <span>+91-{c.phone}</span>
                      <button onClick={() => { navigator.clipboard.writeText(c.phone); notify('Copied!'); }} className="text-slate-400 hover:text-slate-700"><Copy className="w-3 h-3" /></button>
                      <a href={`https://wa.me/91${c.phone}`} target="_blank" rel="noreferrer" className="text-[#22C55E]"><WhatsAppIcon className="w-3.5 h-3.5" filled /></a>
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{c.name}</td>
                  <td className="px-4 py-3 text-slate-500">{c.email || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                      c.contact_type === 'Buyer' ? 'bg-emerald-100 text-emerald-700' : c.contact_type === 'Owner' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {c.contact_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={async () => { await api(`/contacts/${c.id}`, { method: 'DELETE' }); load(); }} className="text-red-500 hover:bg-red-50 p-1 rounded">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <form onSubmit={addContact} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b"><h3 className="font-bold text-sm">Add New Contact</h3><button type="button" onClick={() => setShowAdd(false)}><X className="w-4 h-4" /></button></div>
            <div><label className="block font-semibold mb-1">Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Enter contact name" className="w-full p-2 border rounded-lg" /></div>
            <div>
              <label className="block font-semibold mb-1">10-Digit Phone *</label>
              <div className="flex items-center border rounded-lg overflow-hidden">
                <span className="px-2.5 py-2 bg-slate-50 border-r inline-flex items-center gap-1"><IndianFlag /> +91</span>
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="e.g., 9876543210" className="flex-1 p-2 outline-none" />
              </div>
            </div>
            <div><label className="block font-semibold mb-1">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
            <div>
              <label className="block font-semibold mb-1">Type *</label>
              <select value={form.contact_type} onChange={(e) => setForm({ ...form, contact_type: e.target.value })} className="w-full p-2 border rounded-lg">
                <option>Buyer</option><option>Owner</option><option>Broker</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-1.5 border rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-1.5 bg-[#155DFC] text-white rounded-lg font-semibold">Add Contact</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
