import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Plus, ExternalLink, BarChart2, Link2, Phone, FileText, X, Trash2, Upload,
  Palette, Edit3, MoreVertical, Lock, Search, Eye, Clock, Users, Calendar, Copy, ArrowDownUp, Download
} from 'lucide-react';
import Layout from '../components/Layout';
import { api, formatDuration, uploadFile } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AntocLogo, WhatsAppIcon } from '../components/AntocSymbols';

export default function BrochurePage() {
  const { notify } = useAuth();
  const [brochures, setBrochures] = useState([]);
  const [links, setLinks] = useState([]);
  const [ownerPhone, setOwnerPhone] = useState('7048136875');
  const [search, setSearch] = useState('');
  const [menuId, setMenuId] = useState(null);
  const [analyticsBr, setAnalyticsBr] = useState(null);
  const [sortBy, setSortBy] = useState('time'); // 'time' | 'views' | 'stay'
  const [sortDesc, setSortDesc] = useState(true);
  const [linkModalBr, setLinkModalBr] = useState(null);
  const [recForm, setRecForm] = useState({ recipient_name: '', recipient_phone: '' });
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState(null);
  const [showBranding, setShowBranding] = useState(false);
  const [branding, setBranding] = useState({
    logoText: 'Antoc Properties',
    accentColor: '#155DFC',
    footerCta: 'Schedule VIP Tour',
    showAdvisorPhone: true,
  });
  const [pdfFileName, setPdfFileName] = useState('');
  const [form, setForm] = useState({
    name: '', description: '', file_url: '', file_size_mb: '', thumbnail_url: '', lock_name: false,
    action_call: true, action_whatsapp: false, action_custom_url: false,
    call_phone: '', whatsapp_phone: '', custom_url: '', custom_url_text: 'Book Site Tour',
  });

  const load = async () => {
    const res = await api('/brochures');
    setBrochures(res.brochures || []);
    setLinks(res.links || []);
    if (res.ownerPhone) setOwnerPhone(res.ownerPhone);
    if (res.branding && Object.keys(res.branding).length) setBranding((b) => ({ ...b, ...res.branding }));
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditId(null);
    setPdfFileName('');
    setForm({
      name: '', description: '', file_url: '', file_size_mb: '', thumbnail_url: '', lock_name: false,
      action_call: true, action_whatsapp: false, action_custom_url: false,
      call_phone: '', whatsapp_phone: '', custom_url: '', custom_url_text: 'Book Site Tour',
    });
    setShowAdd(true);
  };

  const openEdit = (b) => {
    setEditId(b.id);
    setMenuId(null);
    setPdfFileName(b.file_url ? `${b.name}.pdf` : '');
    setForm({
      name: b.name,
      description: b.description || '',
      file_url: b.file_url || '',
      file_size_mb: b.file_size_mb || '',
      thumbnail_url: b.thumbnail_url || '',
      lock_name: Boolean(b.lock_name),
      action_call: Boolean(b.action_call),
      action_whatsapp: Boolean(b.action_whatsapp),
      action_custom_url: Boolean(b.action_custom_url),
      call_phone: b.call_phone || '',
      whatsapp_phone: b.whatsapp_phone || '',
      custom_url: b.custom_url || '',
      custom_url_text: b.custom_url_text || 'Learn More',
    });
    setShowAdd(true);
  };

  const saveBrochure = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api(`/brochures/${editId}`, { method: 'PUT', body: form });
        notify('Brochure updated!');
      } else {
        await api('/brochures', { method: 'POST', body: form });
        notify('Brochure created successfully!');
      }
      setShowAdd(false);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const generateLink = async (e) => {
    e.preventDefault();
    try {
      const res = await api(`/brochures/${linkModalBr.id}/links`, { method: 'POST', body: recForm });
      const full = `${window.location.origin}${res.url}`;
      await navigator.clipboard?.writeText(full).catch(() => {});
      notify('Tracked link generated & copied!');
      setLinkModalBr(null);
      setRecForm({ recipient_name: '', recipient_phone: '' });
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const saveBranding = async (e) => {
    e.preventDefault();
    await api('/settings/brochure-branding', { method: 'PUT', body: branding });
    notify('Brochure branding saved!');
    setShowBranding(false);
  };

  const brLinks = analyticsBr
    ? links
        .filter((l) => l.brochure_id === analyticsBr.id)
        .sort((a, b) => {
          const cmp = sortBy === 'views'
            ? b.views_count - a.views_count
            : sortBy === 'stay'
            ? b.stay_seconds - a.stay_seconds
            : b.id - a.id;
          return sortDesc ? cmp : -cmp;
        })
    : [];
  const activeLinksCount = brLinks.filter((l) => l.views_count > 0).length;
  const avgViews = brLinks.length ? (brLinks.reduce((s, l) => s + l.views_count, 0) / brLinks.length).toFixed(1) : '0.0';
  const avgStay = brLinks.length ? Math.round(brLinks.reduce((s, l) => s + l.stay_seconds, 0) / brLinks.length) : 0;

  return (
    <Layout title="Brochure">
      <div className="space-y-4">
        {/* Header matching Video Frame 0 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900 text-lg">Brochure Tracker</h2>
            <p className="text-xs text-slate-500">Manage and track your brochure analytics</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button onClick={() => setShowBranding(true)} className="px-3.5 py-2 rounded-lg bg-[#155DFC] text-white font-semibold inline-flex items-center gap-1.5 hover:bg-blue-700">
              <Palette className="w-3.5 h-3.5" /> Branding
            </button>
            <button onClick={openAdd} className="px-3.5 py-2 rounded-lg bg-[#155DFC] text-white font-semibold inline-flex items-center gap-1.5 hover:bg-blue-700">
              <Plus className="w-3.5 h-3.5" /> Add Brochure
            </button>
          </div>
        </div>

        <div className="relative max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search brochures by name..." className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-[#155DFC]" />
        </div>

        {/* Clean 4-column Brochure Grid matching Video Frame 0 & 5 */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {brochures.filter((b) => b.name.toLowerCase().includes(search.toLowerCase())).map((b, idx) => (
            <div key={b.id} className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col relative shadow-2xs hover:shadow-sm transition">
              <div className="h-44 bg-[#F3F4F6] flex items-center justify-center overflow-hidden relative p-3">
                {b.thumbnail_url ? (
                  <img src={b.thumbnail_url} onError={(e) => { e.currentTarget.style.display = 'none'; }} alt="" className="w-full h-full object-cover rounded-xl" />
                ) : idx === 0 || /antoc/i.test(b.name) ? (
                  <AntocLogo size={104} rounded="rounded-xl" />
                ) : (
                  <FileText className="w-10 h-10 text-slate-300" />
                )}
                <div className="absolute top-2.5 right-2.5">
                  <button
                    onClick={() => setMenuId(menuId === b.id ? null : b.id)}
                    className="w-7 h-7 rounded-full bg-white/95 border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-white shadow-xs"
                  >
                    <MoreVertical className="w-3.5 h-3.5" />
                  </button>
                  {menuId === b.id && (
                    <div className="absolute right-0 mt-1 w-44 bg-white rounded-xl border border-slate-200 shadow-xl py-1 z-20 text-xs">
                      <button
                        onClick={() => { setMenuId(null); setLinkModalBr(b); }}
                        className="w-full text-left px-3 py-1.5 hover:bg-emerald-50 text-emerald-700 flex items-center gap-2 font-semibold"
                      >
                        <Link2 className="w-3.5 h-3.5" /> Generate Link by Phone
                      </button>
                      <button
                        onClick={() => {
                          setMenuId(null);
                          navigator.clipboard?.writeText(`${window.location.origin}/brochure/${b.slug}`).catch(() => {});
                          notify('Brochure link copied!');
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 font-medium"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy Public Link
                      </button>
                      <button onClick={() => openEdit(b)} className="w-full text-left px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 font-medium">
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={async () => { setMenuId(null); await api(`/brochures/${b.id}`, { method: 'DELETE' }); notify('Brochure deleted'); load(); }}
                        className="w-full text-left px-3 py-1.5 hover:bg-rose-50 text-rose-600 flex items-center gap-2 font-medium"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-xs">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-slate-900 leading-snug line-clamp-2">{b.name}</h3>
                    {Boolean(b.lock_name) && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" title="Name locked on shared links" />}
                  </div>
                  <div className="text-slate-500 mt-1 text-[11px]">{b.total_views} views • {b.total_shares} shares</div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a href={`/brochure/${b.slug}`} target="_blank" rel="noreferrer" className="py-1.5 rounded-lg border border-slate-200 font-semibold text-center inline-flex items-center justify-center gap-1 hover:bg-slate-50 text-slate-800">
                    <ExternalLink className="w-3.5 h-3.5" /> Preview
                  </a>
                  <button onClick={() => setAnalyticsBr(b)} className="py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold inline-flex items-center justify-center gap-1 hover:bg-blue-700">
                    <BarChart2 className="w-3.5 h-3.5" /> Analytics
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Analytics Drawer matching Video Frames 6-8 */}
      {analyticsBr && (
        <div className="fixed inset-0 z-50 bg-black/30 flex justify-end" onClick={() => setAnalyticsBr(null)}>
          <div className="w-full max-w-md bg-white h-full shadow-2xl overflow-y-auto text-xs flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-base text-slate-900">Analytics</h3>
                <p className="text-slate-500">{analyticsBr.name}</p>
              </div>
              <button onClick={() => setAnalyticsBr(null)} className="text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>

            <div className="p-5 bg-gradient-to-b from-blue-50/70 via-indigo-50/30 to-white space-y-3 border-b border-slate-100">
              <div className="font-bold text-slate-700 text-[11px]">Overview</div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                  <div className="text-slate-500 flex items-center gap-1.5 text-[11px]"><Eye className="w-3.5 h-3.5 text-[#155DFC]" /> Total Views</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1">{analyticsBr.total_views}</div>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                  <div className="text-slate-500 flex items-center gap-1.5 text-[11px]"><Clock className="w-3.5 h-3.5 text-purple-600" /> Total Time</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1">{formatDuration(analyticsBr.total_stay_seconds)}</div>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs col-span-1">
                  <div className="text-slate-500 flex items-center gap-1.5 text-[11px]"><Users className="w-3.5 h-3.5 text-rose-500" /> Recipients</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1">{brLinks.length}</div>
                </div>
              </div>
              <div className="pt-1 space-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Total Links</span><b className="text-slate-900">{brLinks.length}</b></div>
                <div className="flex justify-between"><span className="text-slate-500">Active Links</span><b className="text-slate-900">{activeLinksCount}</b></div>
                <div className="flex justify-between"><span className="text-slate-500">Avg Views per Link</span><b className="text-slate-900">{avgViews}</b></div>
                <div className="flex justify-between"><span className="text-slate-500">Avg Time per Link</span><b className="text-slate-900">{formatDuration(avgStay)}</b></div>
              </div>
            </div>

            <div className="p-5 space-y-3 flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-sm">Individual Links</span>
                <button
                  onClick={() => setLinkModalBr(analyticsBr)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold inline-flex items-center gap-1 hover:bg-emerald-100"
                >
                  <Link2 className="w-3 h-3" /> Generate Link
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400 mr-1">Sort by:</span>
                  {[
                    ['time', 'Time', Calendar],
                    ['views', 'Views', Eye],
                    ['stay', 'Stay', Clock],
                  ].map(([k, lbl, Icon]) => (
                    <button
                      key={k}
                      onClick={() => setSortBy(k)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                        sortBy === k ? 'bg-[#155DFC] text-white border-[#155DFC]' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3 h-3" /> {lbl}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSortDesc((d) => !d)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-[#155DFC]"
                >
                  <ArrowDownUp className="w-3 h-3" /> {sortDesc ? 'High → Low' : 'Low → High'}
                </button>
              </div>

              <div className="space-y-2.5 pt-1">
                {brLinks.length === 0 ? (
                  <p className="text-center text-slate-400 py-6">No tracked links generated yet. Generate a tracked link by phone to see recipient engagement.</p>
                ) : (
                  brLinks.map((l) => (
                    <div key={l.id} className="p-3 rounded-xl border border-slate-200 space-y-1.5 hover:border-slate-300 transition">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="relative w-8 h-8 rounded-full bg-blue-50 text-[#155DFC] flex items-center justify-center font-bold shrink-0">
                            {l.recipient_name.slice(0, 1).toUpperCase()}
                            <span className={`w-2.5 h-2.5 rounded-full border-2 border-white absolute -top-0.5 -right-0.5 ${l.views_count > 0 ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{l.recipient_name}</div>
                            <div className="text-[11px] text-slate-500">+91-{l.recipient_phone}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}/brochure/${analyticsBr.slug}?t=${l.token}`); notify('Tracked link copied!'); }}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-[#155DFC]"
                            title="Copy Tracked Link"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <a
                            href={`https://wa.me/91${l.recipient_phone}?text=${encodeURIComponent(`Hi ${l.recipient_name}, here is the brochure for ${analyticsBr.name}: ${window.location.origin}/brochure/${analyticsBr.slug}?t=${l.token}`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                            title="Share via WhatsApp"
                          >
                            <WhatsAppIcon className="w-3 h-3" filled />
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-700 font-semibold pt-0.5">
                        <span className="inline-flex items-center gap-1"><Eye className="w-3 h-3 text-slate-400" /> {l.views_count} views</span>
                        <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3 text-slate-400" /> {formatDuration(l.stay_seconds)}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 space-y-0.5">
                        <div>Sent by: {l.sent_by}</div>
                        <div>Last open: {l.last_open_at || 'Not opened yet'}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Branding Modal */}
      {showBranding && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowBranding(false)}>
          <form onSubmit={saveBranding} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b"><h3 className="font-bold text-sm">Brochure Branding</h3><button type="button" onClick={() => setShowBranding(false)}><X className="w-4 h-4" /></button></div>
            <div><label className="block font-semibold mb-1">Header Brand Title</label><input value={branding.logoText} onChange={(e) => setBranding({ ...branding, logoText: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
            <div><label className="block font-semibold mb-1">Accent Color</label><input type="color" value={branding.accentColor} onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })} className="w-full h-9 p-1 border rounded-lg" /></div>
            <div><label className="block font-semibold mb-1">Footer CTA Text</label><input value={branding.footerCta} onChange={(e) => setBranding({ ...branding, footerCta: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={branding.showAdvisorPhone} onChange={(e) => setBranding({ ...branding, showAdvisorPhone: e.target.checked })} /> Show advisor direct contact on viewer</label>
            <div className="flex justify-end gap-2 pt-2"><button type="submit" className="px-4 py-2 bg-[#155DFC] text-white rounded-lg font-semibold">Save Branding</button></div>
          </form>
        </div>
      )}

      {/* Generate Tracked Link by Phone Modal */}
      {linkModalBr && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setLinkModalBr(null)}>
          <form onSubmit={generateLink} className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-3 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b">
              <h3 className="font-bold text-sm">Generate Link by Phone</h3>
              <button type="button" onClick={() => setLinkModalBr(null)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <p className="text-[11px] text-slate-500">Create a tracked link for <b>{linkModalBr.name}</b> to track recipient views and time spent.</p>
            <input required placeholder="Recipient Name" value={recForm.recipient_name} onChange={(e) => setRecForm({ ...recForm, recipient_name: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" />
            <input required placeholder="10-Digit Phone Number" value={recForm.recipient_phone} onChange={(e) => setRecForm({ ...recForm, recipient_phone: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setLinkModalBr(null)} className="px-3 py-2 border border-slate-200 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-[#155DFC] text-white rounded-lg font-semibold">Generate &amp; Copy Link</button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Brochure Modal matching Video Frames 1-4 dot-to-dot */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <form onSubmit={saveBrochure} className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 space-y-3.5 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">{editId ? 'Edit Brochure' : 'Add Brochure'}</h3>
              <button type="button" onClick={() => setShowAdd(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>

            <div>
              <label className="block font-semibold mb-1">Upload PDF Brochure <span className="text-rose-500">*</span></label>
              {form.file_url ? (
                <div className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-emerald-400 bg-emerald-50/70 rounded-xl text-center">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold mb-1">
                    <Upload className="w-4 h-4" />
                    <button type="button" onClick={() => { setForm({ ...form, file_url: '', file_size_mb: '' }); setPdfFileName(''); }} className="text-slate-500 hover:text-rose-600" title="Remove PDF">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="font-semibold text-slate-900 truncate max-w-full">{pdfFileName || `${form.name || 'Brochure'}.pdf`}</div>
                  {form.file_size_mb && <div className="text-[11px] text-slate-500 mt-0.5">{form.file_size_mb} MB</div>}
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-[#155DFC] bg-slate-50">
                  <Upload className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="font-semibold text-slate-700">Drop PDF here or click to browse</span>
                  <span className="text-[11px] text-slate-400 mt-0.5">PDF files only</span>
                  <input
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const u = await uploadFile(f);
                        const mb = (f.size / (1024 * 1024)).toFixed(2);
                        setPdfFileName(f.name);
                        setForm({ ...form, file_url: u.url, file_size_mb: mb, name: form.name || f.name.replace(/\.pdf$/i, '') });
                        notify('PDF uploaded!');
                      }
                    }}
                  />
                </label>
              )}
            </div>

            <div>
              <label className="block font-semibold mb-1">Brochure Name <span className="text-rose-500">*</span></label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Enter brochure name" className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:border-[#155DFC]" />
            </div>

            <div>
              <label className="block font-semibold mb-1">Description (optional)</label>
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description shown in the WhatsApp share message" className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:border-[#155DFC]" />
              <div className="text-[10px] text-slate-400 mt-0.5">Included under the title when sharing on WhatsApp.</div>
            </div>

            <label className="flex items-start gap-2 p-2.5 rounded-lg border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={form.lock_name} onChange={(e) => setForm({ ...form, lock_name: e.target.checked })} className="mt-0.5 accent-[#155DFC]" />
              <div>
                <div className="font-semibold text-slate-800">Lock brochure name</div>
                <div className="text-[10px] text-slate-400">Hide name from shared links (internal users will still see it)</div>
              </div>
            </label>

            <div className="space-y-2 pt-1">
              <div>
                <div className="font-semibold text-slate-900">Action Type</div>
                <p className="text-[10px] text-slate-400">Call and WhatsApp use your business phone by default. Optionally set a different number for this brochure only.</p>
              </div>

              <div className="p-2.5 rounded-lg border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input type="checkbox" checked={form.action_call} onChange={(e) => setForm({ ...form, action_call: e.target.checked })} className="accent-[#155DFC]" />
                  <span>Call</span>
                </label>
                {form.action_call && (
                  <div className="space-y-1 pl-5">
                    <input value={form.call_phone} onChange={(e) => setForm({ ...form, call_phone: e.target.value })} placeholder={`Default: ${ownerPhone}`} className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white outline-none" />
                    <div className="text-[10px] text-slate-400">Leave empty to use business phone ({ownerPhone}).</div>
                  </div>
                )}
              </div>

              <div className="p-2.5 rounded-lg border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input type="checkbox" checked={form.action_whatsapp} onChange={(e) => setForm({ ...form, action_whatsapp: e.target.checked })} className="accent-[#155DFC]" />
                  <span>WhatsApp</span>
                </label>
                {form.action_whatsapp && (
                  <div className="space-y-1 pl-5">
                    <input value={form.whatsapp_phone} onChange={(e) => setForm({ ...form, whatsapp_phone: e.target.value })} placeholder={`Default: ${ownerPhone}`} className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white outline-none" />
                    <div className="text-[10px] text-slate-400">Leave empty to use business phone ({ownerPhone}).</div>
                  </div>
                )}
              </div>

              <div className="p-2.5 rounded-lg border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input type="checkbox" checked={form.action_custom_url} onChange={(e) => setForm({ ...form, action_custom_url: e.target.checked })} className="accent-[#155DFC]" />
                  <span>Custom URL</span>
                </label>
                {form.action_custom_url && (
                  <div className="grid grid-cols-2 gap-2 pl-5">
                    <input value={form.custom_url} onChange={(e) => setForm({ ...form, custom_url: e.target.value })} placeholder="https://..." className="p-2 border border-slate-200 rounded-lg" />
                    <input value={form.custom_url_text} onChange={(e) => setForm({ ...form, custom_url_text: e.target.value })} placeholder="Display Text" className="p-2 border border-slate-200 rounded-lg" />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Thumbnail (optional)</label>
              {form.thumbnail_url ? (
                <div className="relative rounded-xl border border-slate-200 overflow-hidden">
                  <img src={form.thumbnail_url} alt="" className="w-full h-32 object-cover" />
                  <button type="button" onClick={() => setForm({ ...form, thumbnail_url: '' })} className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/90 text-rose-600 flex items-center justify-center shadow">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 text-center">
                  <Upload className="w-4 h-4 text-slate-400 mb-1" />
                  <span className="font-semibold text-slate-700">Drop image here or click to browse</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">Max 1MB. Recommended 1200×630 (≈1.91:1) for WhatsApp / Facebook link previews.</span>
                  <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const u = await uploadFile(f); setForm({ ...form, thumbnail_url: u.url }); notify('Thumbnail uploaded!'); } }} />
                </label>
              )}
            </div>

            <div className="pt-2">
              <button type="submit" className="w-full py-2.5 bg-[#155DFC] text-white rounded-lg font-semibold hover:bg-blue-700">
                {editId ? 'Save Changes' : 'Add Brochure'}
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}

export function PublicBrochurePage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const token = params.get('t') || '';
  const [data, setData] = useState(null);

  useEffect(() => {
    api(`/public/brochures/${slug}?t=${encodeURIComponent(token)}`).then(setData).catch(() => {});
    const iv = setInterval(() => {
      api(`/public/brochures/${slug}/heartbeat`, { method: 'POST', body: { token, seconds: 5 } }).catch(() => {});
    }, 5000);
    return () => clearInterval(iv);
  }, [slug, token]);

  if (!data) return <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">Loading brochure...</div>;
  const { brochure: b, business, branding = {} } = data;
  const callNum = b.call_phone || business?.owner_phone || '7048136875';
  const waNum = b.whatsapp_phone || business?.owner_phone || '7048136875';
  const accent = branding.accentColor || '#155DFC';
  const pdfSrc = b.file_url || '/sample-brochure.pdf';

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      <header className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase" style={{ color: accent }}>{branding.logoText || business?.business_name || 'Antoc Realty'}</div>
          <h1 className="text-lg font-bold">{b.lock_name ? 'Property Brochure' : b.name}</h1>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {Boolean(b.action_call) && (
            <a href={`tel:+91${callNum}`} className="px-4 py-2 rounded-lg font-semibold inline-flex items-center gap-1 text-white" style={{ backgroundColor: accent }}>
              <Phone className="w-3.5 h-3.5" /> Call Now
            </a>
          )}
          {Boolean(b.action_whatsapp) && (
            <a href={`https://wa.me/91${waNum}`} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-lg bg-[#16A34A] font-semibold inline-flex items-center gap-1 text-white">
              <WhatsAppIcon className="w-3.5 h-3.5" filled /> WhatsApp
            </a>
          )}
          {Boolean(b.action_custom_url) && b.custom_url && (
            <a href={b.custom_url} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-lg bg-indigo-600 font-semibold text-white">
              {b.custom_url_text || branding.footerCta || 'Learn More'}
            </a>
          )}
          <a href={pdfSrc} download className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 font-semibold inline-flex items-center gap-1 text-slate-200 hover:bg-slate-700">
            <Download className="w-3.5 h-3.5" /> Download PDF
          </a>
        </div>
      </header>
      <div className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 space-y-5">
        <div className="bg-white text-slate-900 rounded-2xl p-6 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">Digital Brochure • Live Engagement Tracked</span>
            {branding.showAdvisorPhone !== false && <span className="text-xs text-slate-500">Advisor: +91-{callNum}</span>}
          </div>
          <h2 className="text-2xl font-extrabold">{b.lock_name ? 'Confidential Project Presentation' : b.name}</h2>
          {b.description && <p className="text-slate-600 text-sm">{b.description}</p>}
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-[620px]">
            <iframe title={b.name} src={pdfSrc} className="w-full h-full border-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
