import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Trash2, Copy, Sparkles, Send, CheckCircle2, CreditCard, GripVertical, Camera, Edit3 } from 'lucide-react';
import Layout from '../components/Layout';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { PlatformLogo } from '../components/AntocSymbols';

export function SettingsPage() {
  const { notify } = useAuth();
  const [tab, setTab] = useState('lead'); // 'lead' | 'remark' | 'assign' | 'messages' | 'forms'
  const [settings, setSettings] = useState(null);
  const [forms, setForms] = useState([]);
  const [newStatus, setNewStatus] = useState('');
  const [newRemarkStatus, setNewRemarkStatus] = useState('');
  const [newMsgCat, setNewMsgCat] = useState('Follow Up');
  const [newMsgText, setNewMsgText] = useState('');
  const [newFormTitle, setNewFormTitle] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('Meta');

  const load = async () => {
    const res = await api('/settings');
    setSettings(res.settings);
    setForms(res.publicForms || []);
  };
  useEffect(() => { load(); }, []);

  const save = async (next) => {
    await api('/settings', { method: 'PUT', body: next });
    notify('CRM Settings updated!');
    load();
  };

  if (!settings) return <Layout title="Settings"><div className="py-20 text-center text-sm text-slate-400">Loading settings...</div></Layout>;

  return (
    <Layout title="Settings">
      <div className="max-w-5xl mx-auto space-y-4">
        <div>
          <h2 className="font-bold text-slate-900 text-lg">Settings</h2>
          <p className="text-xs text-slate-500">Manage your CRM configuration</p>
          <div className="flex flex-wrap gap-6 border-b border-slate-200 mt-4 text-xs font-semibold">
            {[
              ['lead', 'Lead Status'],
              ['remark', 'Remark Status'],
              ['assign', 'Auto Assign Rules'],
              ['messages', 'Remark Messages'],
              ['forms', 'Public Forms'],
            ].map(([k, lbl]) => (
              <button key={k} onClick={() => setTab(k)} className={`pb-2.5 border-b-2 transition ${tab === k ? 'border-[#155DFC] text-[#155DFC]' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {tab === 'lead' && (
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <div className="font-bold text-slate-900">Order Wise Status</div>
                <div className="text-slate-500">When enabled, leads must progress through statuses in sequential order.</div>
              </div>
              <button
                onClick={() => save({ order_wise_status: !settings.order_wise_status })}
                className={`w-11 h-6 rounded-full relative transition ${settings.order_wise_status ? 'bg-[#155DFC]' : 'bg-slate-300'}`}
              >
                <span className={`w-4 h-4 rounded-full bg-white absolute top-1 transition ${settings.order_wise_status ? 'right-1' : 'left-1'}`} />
              </button>
            </div>

            <div className="flex gap-2">
              <input value={newStatus} onChange={(e) => setNewStatus(e.target.value)} placeholder="Enter custom lead status (e.g., Token Paid)" className="flex-1 p-2.5 border border-slate-200 rounded-lg" />
              <button
                onClick={() => {
                  if (!newStatus.trim()) return;
                  const list = [...settings.lead_statuses];
                  list.splice(list.length - 2, 0, { key: newStatus.trim(), slug: newStatus.trim().toLowerCase().replace(/\s+/g, '_'), fixed: false, color: '#4F46E5' });
                  save({ lead_statuses: list });
                  setNewStatus('');
                }}
                className="px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold"
              >
                + Add Lead Status
              </button>
            </div>

            <div className="space-y-1.5">
              {settings.lead_statuses.map((st) => (
                <div key={st.key} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <GripVertical className="w-3.5 h-3.5 text-slate-300" />
                    <span className="font-semibold text-slate-900">{st.key}</span>
                    <span className="text-slate-400">({st.slug})</span>
                    {st.fixed && <span className="px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] text-[10px] font-bold">Fixed</span>}
                  </div>
                  {!st.fixed && (
                    <button onClick={() => save({ lead_statuses: settings.lead_statuses.filter((x) => x.key !== st.key) })} className="text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'remark' && (
          <div className="space-y-4 text-xs">
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-3">
              <div className="font-bold text-slate-900">Add Custom Remark Status</div>
              <div className="flex gap-2">
                <input value={newRemarkStatus} onChange={(e) => setNewRemarkStatus(e.target.value)} placeholder="Enter status name (e.g., Negotiating)" className="flex-1 p-2.5 border border-slate-200 rounded-lg" />
                <button
                  onClick={() => {
                    if (!newRemarkStatus.trim()) return;
                    save({ remark_statuses: [...settings.remark_statuses, newRemarkStatus.trim()] });
                    setNewRemarkStatus('');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold"
                >
                  + Add Remark Status
                </button>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-2">
              <div className="font-bold text-slate-900 mb-2">Current Remark Statuses</div>
              {settings.remark_statuses.map((r, i) => (
                <div key={r} className="flex items-center justify-between p-3 rounded-lg border border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <GripVertical className="w-3.5 h-3.5 text-slate-300" />
                    <span className="font-semibold text-slate-900">{r}</span>
                    <span className="text-slate-400">({r.toLowerCase().replace(/\s+/g, '_')})</span>
                    {i < 2 && <span className="px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] text-[10px] font-bold">Default</span>}
                  </div>
                  <button onClick={() => save({ remark_statuses: settings.remark_statuses.filter((x) => x !== r) })} className="text-slate-400 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'assign' && (
          <div className="space-y-4 text-xs">
            <div className="bg-white rounded-xl border border-slate-200/90 p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-sm text-slate-900">Auto Assign Rules</div>
                <div className="text-slate-500">Create keyword-based rules to auto-assign leads per platform.</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Auto-Assign Enabled</span>
                <button onClick={() => save({ auto_assign_enabled: !settings.auto_assign_enabled })} className={`w-11 h-6 rounded-full relative transition ${settings.auto_assign_enabled ? 'bg-[#155DFC]' : 'bg-slate-300'}`}>
                  <span className={`w-4 h-4 rounded-full bg-white absolute top-1 transition ${settings.auto_assign_enabled ? 'right-1' : 'left-1'}`} />
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-12 gap-4">
              <div className="md:col-span-4 bg-white rounded-xl border border-slate-200/90 p-3 space-y-2">
                <div className="font-bold text-slate-800 px-1">Platforms</div>
                {Object.entries(settings.auto_assign_rules || {}).map(([plat, cfg]) => (
                  <div
                    key={plat}
                    onClick={() => setSelectedPlatform(plat)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                      selectedPlatform === plat ? 'border-[#155DFC] bg-blue-50/40' : 'border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PlatformLogo platformKey={plat} name={plat} size={28} />
                      <span className="font-semibold text-slate-800 truncate">{plat}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const next = { ...settings.auto_assign_rules, [plat]: { ...cfg, enabled: !cfg.enabled } };
                        save({ auto_assign_rules: next });
                      }}
                      className={`w-9 h-5 rounded-full relative transition shrink-0 ${cfg.enabled ? 'bg-[#155DFC]' : 'bg-slate-200'}`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition ${cfg.enabled ? 'right-0.5' : 'left-0.5'}`} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="md:col-span-8 bg-white rounded-xl border border-slate-200/90 p-5 flex flex-col justify-between min-h-[260px]">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-slate-900">{selectedPlatform} Auto-Assign</div>
                    <div className="text-slate-500">Match keywords in lead messages to assign staff automatically.</div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${settings.auto_assign_rules?.[selectedPlatform]?.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {settings.auto_assign_rules?.[selectedPlatform]?.enabled ? 'Active' : 'Disabled'}
                  </span>
                </div>
                <div className="text-center text-slate-400 py-10">Round-robin &amp; keyword auto-assignment active for {selectedPlatform} leads.</div>
              </div>
            </div>
          </div>
        )}

        {tab === 'messages' && (
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4 text-xs">
            <div className="font-bold text-sm">Add Quick Remark Message</div>
            <div className="flex flex-wrap gap-2">
              <select value={newMsgCat} onChange={(e) => setNewMsgCat(e.target.value)} className="p-2 border rounded-lg">
                {(settings.remark_statuses || ['Follow Up', 'Site Visit', 'Other']).map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <input value={newMsgText} onChange={(e) => setNewMsgText(e.target.value)} placeholder="Enter quick message (e.g., Call not received)..." className="flex-1 p-2 border rounded-lg" />
              <button
                onClick={() => {
                  if (!newMsgText.trim()) return;
                  const map = { ...(settings.remark_messages || {}) };
                  map[newMsgCat] = [...(map[newMsgCat] || []), newMsgText.trim()];
                  save({ remark_messages: map });
                  setNewMsgText('');
                }}
                className="px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold"
              >
                + Add Message
              </button>
            </div>
            <div className="font-bold text-sm pt-2">Saved Messages</div>
            {Object.entries(settings.remark_messages || {}).map(([k, msgs]) => (
              <div key={k} className="p-3 rounded-xl border border-slate-100 space-y-1.5">
                <div className="font-bold text-[#155DFC]">{k}</div>
                {msgs.map((m, i) => (
                  <div key={i} className="flex justify-between items-center text-slate-600">
                    <span>• {m}</span>
                    <button onClick={() => { const map = { ...settings.remark_messages, [k]: msgs.filter((_, idx) => idx !== i) }; save({ remark_messages: map }); }} className="text-red-500"><Trash2 className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {tab === 'forms' && (
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-4 text-xs">
            <div className="flex gap-2">
              <input value={newFormTitle} onChange={(e) => setNewFormTitle(e.target.value)} placeholder="New public form title..." className="flex-1 p-2 border rounded-lg" />
              <button
                onClick={async () => {
                  if (!newFormTitle.trim()) return;
                  await api('/public-forms', { method: 'POST', body: { title: newFormTitle, fields: ['Full Name', 'Phone Number', 'City', 'BHK', 'Budget'] } });
                  setNewFormTitle('');
                  notify('Public form created!');
                  load();
                }}
                className="px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold"
              >
                + Create Public Form
              </button>
            </div>
            <div className="space-y-2">
              {forms.map((f) => (
                <div key={f.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm flex items-center gap-2">
                      {f.title}
                      <span className={`px-2 py-0.5 rounded-full text-[10px] ${f.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{f.is_active ? 'Active' : 'Paused'}</span>
                    </div>
                    <div className="text-slate-500">{f.submissions_count} submissions • /form/{f.slug}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={async () => { await api(`/public-forms/${f.id}`, { method: 'PUT', body: { is_active: !f.is_active } }); load(); }} className="px-3 py-1.5 border rounded-lg font-semibold">{f.is_active ? 'Pause' : 'Activate'}</button>
                    <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/form/${f.slug}`); notify('Form link copied!'); }} className="px-3 py-1.5 border rounded-lg font-semibold inline-flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> Copy Link</button>
                    <a href={`/form/${f.slug}`} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-[#155DFC] text-white rounded-lg font-semibold">Open Form</a>
                    <button onClick={async () => { await api(`/public-forms/${f.id}`, { method: 'DELETE' }); load(); }} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export function ProfilePage() {
  const { notify } = useAuth();
  const [settings, setSettings] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ business_name: '', owner_phone: '', city: '' });

  useEffect(() => {
    api('/settings').then((res) => {
      setSettings(res.settings);
      setForm({ business_name: res.settings.business_name, owner_phone: res.settings.owner_phone, city: res.settings.city });
    });
  }, []);

  if (!settings) return <Layout title="Profile"><div className="py-20 text-center text-sm text-slate-400">Loading profile...</div></Layout>;

  return (
    <Layout title="Profile">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Profile and Billing Management</h2>
            <p className="text-xs text-slate-500">Manage your business details, subscription and account security.</p>
          </div>
          <button onClick={() => setEditing((v) => !v)} className="px-4 py-2 rounded-xl bg-[#5B4DF7] text-white text-xs font-semibold hover:bg-[#4F46E5] inline-flex items-center gap-1.5">
            <Edit3 className="w-3.5 h-3.5" /> {editing ? 'Cancel Edit' : 'Edit Profile'}
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative w-14 h-14 rounded-full bg-slate-200 text-slate-700 font-bold text-lg flex items-center justify-center">
            {form.business_name.slice(0, 2).toUpperCase()}
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#155DFC] text-white flex items-center justify-center border-2 border-white">
              <Camera className="w-2.5 h-2.5" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-slate-900">{form.business_name}</span>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] text-[10px] font-bold">OWNER</span>
            </div>
            <div className="text-xs text-slate-500">realestate</div>
          </div>
        </div>

        <div className="grid md:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api('/settings', { method: 'PUT', body: form });
              notify('Business profile saved!');
              setEditing(false);
            }}
            className="md:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 text-xs"
          >
            <h3 className="font-bold text-sm text-slate-900">Basic Profile</h3>
            <div>
              <div className="text-slate-400 mb-1">Business Name</div>
              {editing ? <input value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} className="w-full p-2 border rounded-lg" /> : <div className="font-semibold text-slate-900">{form.business_name}</div>}
            </div>
            <div>
              <div className="text-slate-400 mb-1">Phone Number</div>
              {editing ? <input value={form.owner_phone} onChange={(e) => setForm({ ...form, owner_phone: e.target.value })} className="w-full p-2 border rounded-lg" /> : <div className="font-semibold text-slate-900">{form.owner_phone}</div>}
            </div>
            <div>
              <div className="text-slate-400 mb-1">City</div>
              {editing ? <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full p-2 border rounded-lg" /> : <div className="font-semibold text-slate-900">{form.city}</div>}
            </div>
            {editing && <button type="submit" className="px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold">Save Profile</button>}
          </form>

          <div className="md:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 inline-flex items-center gap-1.5"><CreditCard className="w-4 h-4 text-[#155DFC]" /> Billing &amp; Plan</span>
              <span className="px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">ACTIVE</span>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Current Plan</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">{settings.plan_name}</div>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div><div className="text-[11px] text-slate-400">Billing Cycle</div><div className="font-semibold text-slate-800">{settings.billing_cycle}</div></div>
              <div><div className="text-[11px] text-slate-400">Next Payment</div><div className="font-semibold text-slate-800">{settings.next_payment}</div></div>
              <div><div className="text-[11px] text-slate-400">Amount</div><div className="font-semibold text-slate-800">₹{settings.plan_amount} <span className="text-slate-400 font-normal">/ {settings.billing_cycle}</span></div></div>
            </div>
            <div className="space-y-2 pt-2">
              <button onClick={() => notify('Subscription is active on Pro Monthly')} className="w-full py-2.5 rounded-xl bg-[#5B4DF7] text-white font-semibold hover:bg-[#4F46E5]">Manage Subscription</button>
              <button onClick={() => window.print()} className="w-full py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50">View Invoices</button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export function PublicFormPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', city: 'Ahmedabad', bhk: '2 BHK', max_price: '', additional_requirements: '' });
  const [done, setDone] = useState(false);

  useEffect(() => {
    api(`/public/forms/${slug}`).then(setData).catch(() => {});
  }, [slug]);

  if (!data) return <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">Loading form...</div>;

  const submit = async (e) => {
    e.preventDefault();
    await api(`/public/forms/${slug}/submit`, { method: 'POST', body: form });
    setDone(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-lg w-full max-w-lg p-6 space-y-4">
        <div className="text-xs font-bold text-indigo-600 uppercase">{data.business?.business_name}</div>
        <h1 className="text-xl font-bold text-slate-900">{data.form.title}</h1>
        <p className="text-xs text-slate-500">{data.form.description}</p>
        {done ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" /> Submitted! Our team will reach out shortly.
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3 text-xs">
            <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full p-2.5 border rounded-lg" />
            <input required placeholder="Phone Number *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full p-2.5 border rounded-lg" />
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full p-2.5 border rounded-lg" />
            <input placeholder="BHK Requirement (e.g., 3 BHK)" value={form.bhk} onChange={(e) => setForm({ ...form, bhk: e.target.value })} className="w-full p-2.5 border rounded-lg" />
            <input type="number" placeholder="Budget (₹)" value={form.max_price} onChange={(e) => setForm({ ...form, max_price: e.target.value })} className="w-full p-2.5 border rounded-lg" />
            <textarea rows={2} placeholder="Additional requirements..." value={form.additional_requirements} onChange={(e) => setForm({ ...form, additional_requirements: e.target.value })} className="w-full p-2.5 border rounded-lg" />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-[#155DFC] text-white font-semibold">Submit Inquiry</button>
          </form>
        )}
      </div>
    </div>
  );
}

export function AiAgentPage() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Welcome to Antoc AI Agent! Try asking:\n• "Show high priority leads"\n• "Summarize recent site visits"\n• "Extract property: 3 BHK flat in Satellite, 1800 sqft, 1.2 Cr, owner Rajesh 9876543210"' },
  ]);

  const send = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    const q = query;
    setQuery('');
    setMessages((m) => [...m, { role: 'user', text: q }]);
    const res = await api('/ai/copilot', { method: 'POST', body: { query: q } });
    setMessages((m) => [...m, { role: 'ai', text: res.reply + (res.data ? '\n' + JSON.stringify(res.data, null, 2) : '') }]);
  };

  return (
    <Layout title="AI Agent">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-140px)]">
        <div className="p-4 bg-gradient-to-r from-[#5B4DF7] to-[#4338CA] text-white flex items-center gap-2.5">
          <Sparkles className="w-5 h-5" />
          <div>
            <div className="font-bold text-sm">Antoc AI Real Estate Copilot</div>
            <div className="text-[11px] opacity-85">Live CRM Intelligence • Lead &amp; Property Extraction • Follow-Up Insights</div>
          </div>
        </div>
        <div className="flex-1 p-5 overflow-y-auto space-y-3 bg-slate-50 text-xs">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-3.5 rounded-2xl whitespace-pre-wrap ${m.role === 'user' ? 'bg-[#155DFC] text-white' : 'bg-white border border-slate-200 text-slate-800 shadow-xs'}`}>
                {m.text}
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={send} className="p-3 border-t border-slate-200 flex gap-2 bg-white">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ask Antoc AI anything about your leads, properties, visits, or paste text to extract..." className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#155DFC]" />
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#5B4DF7] text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5" /> Ask AI
          </button>
        </form>
      </div>
    </Layout>
  );
}
