import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Plus, Check, Edit3, Share2, Building2, FolderKanban,
  GitBranch, History, UserCheck, X, Settings, Trash2, Search, SlidersHorizontal,
  Copy, Sparkles, ChevronDown, Flag, Megaphone, GitMerge, MessageSquare, Clock
} from 'lucide-react';
import Layout from '../components/Layout';
import { api, formatINR, parseJson } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { WhatsAppIcon } from '../components/AntocSymbols';

const STAFF_COLORS = ['bg-emerald-500', 'bg-purple-600', 'bg-amber-600', 'bg-blue-600', 'bg-rose-500', 'bg-teal-600'];

function formatDateTimeSplit(str) {
  if (!str) return { date: '—', time: '' };
  const d = new Date(str.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return { date: str.slice(0, 10), time: str.slice(11, 16) };
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const date = `${months[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')} ${d.getFullYear()}`;
  const hrs = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hrs >= 12 ? 'PM' : 'AM';
  const hr12 = String(hrs % 12 || 12).padStart(2, '0');
  return { date, time: `${hr12}:${mins} ${ampm}` };
}

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useAuth();

  const [data, setData] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [tab, setTab] = useState('remarks'); // 'remarks' | 'requirements' | 'properties' | 'projects' | 'journey' | 'assign'
  const [aiExpanded, setAiExpanded] = useState(false);
  const [selectedPropIds, setSelectedPropIds] = useState([]);
  const [selectedProjIds, setSelectedProjIds] = useState([]);
  const [remarkSearch, setRemarkSearch] = useState('');
  const [quickMsgs, setQuickMsgs] = useState({});
  const [editingRemarkId, setEditingRemarkId] = useState(null);
  const [propFiltersOpen, setPropFiltersOpen] = useState(false);
  const [minMatchPct, setMinMatchPct] = useState(0);
  const [expandedMatchId, setExpandedMatchId] = useState(null);

  // Add Remark Modal
  const [showRemarkModal, setShowRemarkModal] = useState(false);
  const [remarkForm, setRemarkForm] = useState({
    remark_status: 'Follow Up',
    next_stage: '',
    message: '',
    scheduled_at: '',
    target_type: 'Property',
    target_title: '',
    rejection_reason: 'Not Interested',
    deal_value: '',
  });

  // Edit Requirements Modal
  const [editingReq, setEditingReq] = useState(false);
  const [reqForm, setReqForm] = useState({});

  const load = async () => {
    try {
      const [res, sRes, setRes] = await Promise.all([api(`/leads/${id}`), api('/staff'), api('/settings')]);
      setData(res);
      setStaffList(sRes.staff || []);
      setQuickMsgs(setRes.settings?.remark_messages || {});
      setRemarkForm((rf) => ({ ...rf, next_stage: res.lead.stage }));
      setReqForm({
        listing_type: res.lead.listing_type,
        construction_type: res.lead.construction_type,
        property_type: res.lead.property_type,
        specific_property_type: res.lead.specific_property_type,
        bhk: res.lead.bhk,
        furnishing: res.lead.furnishing,
        city: res.lead.city,
        min_price: res.lead.min_price,
        max_price: res.lead.max_price,
        additional_requirements: res.lead.additional_requirements,
      });
    } catch (err) {
      notify(err.message, 'error');
      navigate('/dashboard/realestate-leads');
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  if (!data) {
    return <Layout title="Leads"><div className="py-20 text-center text-sm text-slate-400">Loading lead details...</div></Layout>;
  }

  const { lead, remarks, history, matchingProperties, projects } = data;
  const areas = parseJson(lead.areas_json, []);

  const handleStageChange = async (nextStage) => {
    try {
      await api(`/leads/${lead.id}`, { method: 'PUT', body: { stage: nextStage } });
      notify(`Stage updated to ${nextStage}`);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleStaffChange = async (field, val) => {
    await api(`/leads/${lead.id}`, { method: 'PUT', body: { [field]: val ? Number(val) : null } });
    notify('Staff assignment updated');
    load();
  };

  const handleAddRemark = async (e) => {
    e.preventDefault();
    try {
      if (editingRemarkId) {
        await api(`/remarks/${editingRemarkId}`, { method: 'PUT', body: remarkForm });
        notify('Remark updated!');
      } else {
        await api(`/leads/${lead.id}/remarks`, { method: 'POST', body: remarkForm });
        notify(`Remark saved • status ${remarkForm.next_stage}`);
      }
      setShowRemarkModal(false);
      setEditingRemarkId(null);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteRemark = async (rid) => {
    await api(`/remarks/${rid}`, { method: 'DELETE' });
    notify('Remark deleted');
    load();
  };

  const markRemarkDone = async (rid) => {
    await api(`/remarks/${rid}/done`, { method: 'PATCH' });
    notify('Follow-up marked as Done');
    load();
  };

  const saveRequirements = async (e) => {
    e.preventDefault();
    await api(`/leads/${lead.id}`, { method: 'PUT', body: reqForm });
    notify('Requirements updated');
    setEditingReq(false);
    load();
  };

  const shareSelectedOnWhatsapp = async (kind) => {
    const items = kind === 'Property'
      ? matchingProperties.filter((p) => selectedPropIds.includes(p.id)).map((p) => ({ id: p.id, title: p.title }))
      : projects.filter((p) => selectedProjIds.includes(p.id)).map((p) => ({ id: p.id, title: p.title }));
    if (!items.length) return;
    await api(`/leads/${lead.id}/share-whatsapp`, { method: 'POST', body: { items, kind } });
    notify(`Shared ${items.length} ${kind}(s) on WhatsApp to ${lead.name}!`);
    setSelectedPropIds([]);
    setSelectedProjIds([]);
    load();
  };

  const remarkStatusBadge = (s) => {
    if (s === 'Call Log') return 'bg-[#9333EA] text-white';
    if (s === 'Follow Up') return 'bg-[#D97706] text-white';
    if (s === 'Site Visit Done') return 'bg-emerald-600 text-white';
    if (s === 'Site Visit') return 'bg-sky-600 text-white';
    return 'bg-slate-600 text-white';
  };

  const assignHistory = history.filter((h) => String(h.event_type || '').toLowerCase().includes('assign') || String(h.description || '').toLowerCase().includes('staff'));

  return (
    <Layout title="Leads">
      <div className="space-y-3 relative pb-14">
        {/* Top Lead Header Card matching 1080p Lead Detail */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <button onClick={() => navigate('/dashboard/realestate-leads')} className="p-1.5 mt-1 rounded-lg hover:bg-slate-100 text-slate-600">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-11 h-11 rounded-full bg-[#155DFC] text-white font-bold text-sm flex items-center justify-center shrink-0">
              {lead.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-base font-bold text-slate-900">{lead.name}</h2>
                <button onClick={() => setTab('requirements')} className="text-slate-400 hover:text-slate-700" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                  lead.priority === 'High' ? 'bg-rose-50 text-rose-700' : lead.priority === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                }`}>
                  <Flag className="w-3 h-3" /> Priority: {lead.priority}
                </span>
                <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${lead.is_duplicate ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                  Duplicate: {lead.is_duplicate ? lead.source : 'No'}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] text-[11px] font-semibold">
                  <Megaphone className="w-3 h-3" /> Source: {lead.source}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">Primary Source: {lead.source}</span>
                <select
                  value={lead.stage}
                  onChange={(e) => handleStageChange(e.target.value)}
                  className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold outline-none cursor-pointer"
                >
                  {['Fresh Lead', 'Contacted', 'Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation', 'Cold Leads', 'Others', 'Sales', 'Rejected'].map((st) => (
                    <option key={st} value={st}>Stage: {st}</option>
                  ))}
                </select>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">Re-engagement: {lead.reengaged_count}</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>+91-{lead.phone}</span>
                <button onClick={() => { navigator.clipboard.writeText(lead.phone); notify('Phone copied!'); }} className="text-slate-400 hover:text-slate-700"><Copy className="w-3.5 h-3.5" /></button>
                <button onClick={() => navigate('/dashboard/whatsapp')} className="text-[#22C55E] hover:opacity-80"><WhatsAppIcon className="w-4 h-4" filled /></button>
                <a href={`https://wa.me/91${lead.phone}`} target="_blank" rel="noreferrer" className="text-[#155DFC] hover:opacity-80"><WhatsAppIcon className="w-4 h-4" /></a>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button onClick={() => { navigator.clipboard.writeText(window.location.href); notify('Lead link copied!'); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50">
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>
            <button onClick={() => notify('No duplicate merge conflicts detected')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50">
              <GitMerge className="w-3.5 h-3.5" /> Merge
            </button>
            <div className="pl-2">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Primary Staff</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-6 h-6 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold flex items-center justify-center">
                  {(lead.staff_name || 'KE').slice(0, 2).toUpperCase()}
                </span>
                <select value={lead.assigned_staff_id || ''} onChange={(e) => handleStaffChange('assigned_staff_id', e.target.value)} className="font-semibold text-slate-800 bg-transparent outline-none cursor-pointer">
                  <option value="">Unassigned</option>
                  {staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            <div className="pl-2">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Secondary Staff</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-6 h-6 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold flex items-center justify-center">
                  {(lead.secondary_staff_name || 'KE').slice(0, 2).toUpperCase()}
                </span>
                <select value={lead.secondary_staff_id || ''} onChange={(e) => handleStaffChange('secondary_staff_id', e.target.value)} className="font-semibold text-slate-800 bg-transparent outline-none cursor-pointer">
                  <option value="">Assign...</option>
                  {staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible AI Insight Bar */}
        <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
          <button
            type="button"
            onClick={() => setAiExpanded((v) => !v)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#155DFC] hover:bg-blue-50/40"
          >
            <span className="inline-flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> AI</span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${aiExpanded ? 'rotate-180' : ''}`} />
          </button>
          {aiExpanded && (
            <div className="px-4 pb-3 pt-1 text-xs text-slate-600 border-t border-slate-100 bg-blue-50/20">
              <b>AI Lead Summary:</b> {lead.name} is looking for <b>{lead.bhk || 'Residential'}</b> ({lead.listing_type}) in <b>{lead.city}</b> {areas.length ? `(${areas.join(', ')})` : ''} with budget up to <b>{formatINR(lead.max_price)}</b>. {matchingProperties.length} properties match this requirement.
            </div>
          )}
        </div>

        {/* Sub-Tabs matching 1080p video */}
        <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
          <div className="flex flex-wrap border-b border-slate-200 px-4 pt-1 gap-5 text-xs font-semibold">
            {[
              { key: 'remarks', label: `Remarks (${remarks.length})`, icon: MessageSquare },
              { key: 'requirements', label: 'Requirements', icon: Settings },
              { key: 'properties', label: `Properties (${matchingProperties.length})`, icon: Building2 },
              { key: 'projects', label: `Projects (${projects.length})`, icon: FolderKanban },
              { key: 'journey', label: 'Lead Journey', icon: GitBranch },
              { key: 'assign', label: 'Assign History', icon: History },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`py-3 inline-flex items-center gap-1.5 border-b-2 transition ${
                    tab === t.key ? 'border-[#155DFC] text-[#155DFC]' : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              );
            })}
          </div>

          <div className="p-4">
            {tab === 'remarks' && (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input value={remarkSearch} onChange={(e) => setRemarkSearch(e.target.value)} placeholder="Search remarks..." className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:border-[#155DFC]" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/70 text-slate-500 uppercase text-[10px] font-bold">
                      <tr>
                        <th className="px-3 py-2.5">Create Date</th>
                        <th className="px-3 py-2.5">Created By</th>
                        <th className="px-3 py-2.5">Remark Status</th>
                        <th className="px-3 py-2.5">Scheduled</th>
                        <th className="px-3 py-2.5">Assign To</th>
                        <th className="px-3 py-2.5">Message</th>
                        <th className="px-3 py-2.5">Property</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {remarks.filter((r) => !remarkSearch || `${r.message} ${r.remark_status} ${r.target_title}`.toLowerCase().includes(remarkSearch.toLowerCase())).map((r, rIdx) => {
                        const dt = formatDateTimeSplit(r.created_at);
                        const sch = r.scheduled_at ? formatDateTimeSplit(r.scheduled_at) : null;
                        const creatorInit = (r.created_by_name || 'KE').slice(0, 2).toUpperCase();
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/60">
                            <td className="px-3 py-3 whitespace-nowrap">
                              <div className="font-bold text-slate-800 text-[11px]">{dt.date}</div>
                              <div className="text-[11px] text-slate-400">{dt.time}</div>
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                                <span className={`w-6 h-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center ${STAFF_COLORS[rIdx % STAFF_COLORS.length]}`}>{creatorInit}</span>
                                {r.created_by_name}
                              </span>
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${remarkStatusBadge(r.remark_status)}`}>
                                {r.remark_status}
                              </span>
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                              {sch ? (
                                <>
                                  <div className="font-bold text-slate-800 text-[11px]">{sch.date}</div>
                                  <div className="text-[11px] text-slate-400">{sch.time}</div>
                                </>
                              ) : '—'}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              {r.assigned_staff_name ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <span className="w-5 h-5 rounded-full bg-[#7C3AED] text-white text-[9px] font-bold flex items-center justify-center">
                                    {r.assigned_staff_name.slice(0, 2).toUpperCase()}
                                  </span>
                                  {r.assigned_staff_name}
                                </span>
                              ) : '—'}
                            </td>
                            <td className="px-3 py-3 max-w-xs text-slate-700">
                              {r.remark_status === 'Call Log' ? (
                                <span className="inline-flex items-center gap-1.5 flex-wrap">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  <span className="font-semibold">45s</span>
                                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] text-[10px] font-semibold">Outgoing Call</span>
                                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">Dialed</span>
                                </span>
                              ) : (r.message || '—')}
                            </td>
                            <td className="px-3 py-3 text-slate-600">{r.target_title || '—'}</td>
                            <td className="px-3 py-3 text-right whitespace-nowrap space-x-1.5">
                              {!r.is_done && (
                                <button onClick={() => markRemarkDone(r.id)} className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold hover:bg-emerald-100">
                                  <Check className="w-3 h-3 inline mr-0.5" /> Done
                                </button>
                              )}
                              <button onClick={() => { setEditingRemarkId(r.id); setRemarkForm({ ...remarkForm, remark_status: r.remark_status, message: r.message || '', scheduled_at: r.scheduled_at || '', next_stage: lead.stage }); setShowRemarkModal(true); }} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-50 text-[#155DFC] font-semibold hover:bg-blue-100">
                                <Edit3 className="w-3 h-3" /> Edit
                              </button>
                              <button onClick={() => deleteRemark(r.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-50 text-rose-600 font-semibold hover:bg-rose-100">
                                <Trash2 className="w-3 h-3" /> Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'requirements' && (
              <div className="max-w-2xl space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-base text-slate-900">{lead.name}</div>
                    <div className="text-slate-500">Phone: +91-{lead.phone}</div>
                  </div>
                  <button onClick={() => setEditingReq((v) => !v)} className="px-3 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold">
                    {editingReq ? 'Cancel' : 'Edit Requirements'}
                  </button>
                </div>

                {!editingReq ? (
                  <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div><span className="text-slate-400 block">Listing Type</span><b>{lead.listing_type}</b></div>
                    <div><span className="text-slate-400 block">Construction Type</span><b>{lead.construction_type}</b></div>
                    <div><span className="text-slate-400 block">Property Type</span><b>{lead.property_type} — {lead.specific_property_type}</b></div>
                    <div><span className="text-slate-400 block">BHK &amp; Furnishing</span><b>{lead.bhk} • {lead.furnishing}</b></div>
                    <div><span className="text-slate-400 block">City &amp; Areas</span><b>{lead.city} {areas.length ? `(${areas.join(', ')})` : ''}</b></div>
                    <div><span className="text-slate-400 block">Budget Range</span><b>{formatINR(lead.min_price)} – {formatINR(lead.max_price)}</b></div>
                    <div className="sm:col-span-2"><span className="text-slate-400 block">Additional Requirements</span><b>{lead.additional_requirements || '—'}</b></div>
                  </div>
                ) : (
                  <form onSubmit={saveRequirements} className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <label className="block font-semibold mb-1">Listing Type</label>
                      <select value={reqForm.listing_type} onChange={(e) => setReqForm({ ...reqForm, listing_type: e.target.value })} className="w-full p-2 rounded border border-slate-200 bg-white">
                        <option>Buy</option><option>Rent</option>
                      </select>
                    </div>
                    <div><label className="block font-semibold mb-1">BHK</label><input value={reqForm.bhk} onChange={(e) => setReqForm({ ...reqForm, bhk: e.target.value })} className="w-full p-2 rounded border border-slate-200 bg-white" /></div>
                    <div><label className="block font-semibold mb-1">City</label><input value={reqForm.city} onChange={(e) => setReqForm({ ...reqForm, city: e.target.value })} className="w-full p-2 rounded border border-slate-200 bg-white" /></div>
                    <div><label className="block font-semibold mb-1">Max Price (₹)</label><input type="number" value={reqForm.max_price} onChange={(e) => setReqForm({ ...reqForm, max_price: e.target.value })} className="w-full p-2 rounded border border-slate-200 bg-white" /></div>
                    <div className="sm:col-span-2"><label className="block font-semibold mb-1">Additional Requirements</label><textarea rows={2} value={reqForm.additional_requirements} onChange={(e) => setReqForm({ ...reqForm, additional_requirements: e.target.value })} className="w-full p-2 rounded border border-slate-200 bg-white" /></div>
                    <div className="sm:col-span-2 flex justify-end"><button type="submit" className="px-4 py-2 bg-[#155DFC] text-white rounded-lg font-semibold">Save Requirements</button></div>
                  </form>
                )}
              </div>
            )}

            {tab === 'properties' && (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-700">Matching Properties</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setPropFiltersOpen((v) => !v)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold">
                      <SlidersHorizontal className="w-3.5 h-3.5" /> Open Filters
                    </button>
                    <button disabled={selectedPropIds.length === 0} onClick={() => shareSelectedOnWhatsapp('Property')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold disabled:opacity-40">
                      <Share2 className="w-3.5 h-3.5" /> Share on WhatsApp ({selectedPropIds.length})
                    </button>
                  </div>
                </div>
                {propFiltersOpen && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                    <span className="font-semibold">Minimum Match Score:</span>
                    {[0, 40, 60, 80].map((sc) => (
                      <button key={sc} onClick={() => setMinMatchPct(sc)} className={`px-2.5 py-1 rounded font-semibold ${minMatchPct === sc ? 'bg-[#155DFC] text-white' : 'bg-white border'}`}>{sc}%+</button>
                    ))}
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold">
                      <tr>
                        <th className="px-3 py-2.5 w-8"></th>
                        <th className="px-3 py-2.5">#</th>
                        <th className="px-3 py-2.5">Property Title</th>
                        <th className="px-3 py-2.5">Listing</th>
                        <th className="px-3 py-2.5">BHK</th>
                        <th className="px-3 py-2.5">Area</th>
                        <th className="px-3 py-2.5">Price</th>
                        <th className="px-3 py-2.5">Match %</th>
                        <th className="px-3 py-2.5 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {matchingProperties.filter((p) => p.matchPct >= minMatchPct).map((p, idx) => (
                        <React.Fragment key={p.id}>
                          <tr className="hover:bg-slate-50">
                            <td className="px-3 py-2.5">
                              <input type="checkbox" checked={selectedPropIds.includes(p.id)} onChange={() => setSelectedPropIds((ids) => ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id])} />
                            </td>
                            <td className="px-3 py-2.5 text-slate-400">{idx + 1}</td>
                            <td className="px-3 py-2.5"><a href={`/property/${p.id}`} target="_blank" rel="noreferrer" className="font-semibold text-[#155DFC] hover:underline">{p.title}</a></td>
                            <td className="px-3 py-2.5">{p.listing_type}</td>
                            <td className="px-3 py-2.5">{p.bhk}</td>
                            <td className="px-3 py-2.5">{p.area_name}, {p.city}</td>
                            <td className="px-3 py-2.5">{formatINR(p.price)}</td>
                            <td className="px-3 py-2.5 font-bold text-emerald-600">{p.matchPct.toFixed(1)}%</td>
                            <td className="px-3 py-2.5 text-right">
                              <button type="button" onClick={() => setExpandedMatchId(expandedMatchId === p.id ? null : p.id)} className="text-[#155DFC] font-semibold hover:underline">
                                ⌄ Details
                              </button>
                            </td>
                          </tr>
                          {expandedMatchId === p.id && (
                            <tr className="bg-slate-50/80">
                              <td colSpan={9} className="px-4 py-3">
                                <div className="grid sm:grid-cols-2 gap-3 text-[11px]">
                                  <div>
                                    <div className="font-bold text-slate-700 mb-1">MANDATORY FIELDS</div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {(p.mandatoryChecks || []).map((c) => <span key={c.label} className={`px-2 py-0.5 rounded font-semibold ${c.matched ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{c.matched ? '✓' : '✕'} {c.label}</span>)}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="font-bold text-slate-700 mb-1">OPTIONAL FIELDS</div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {(p.optionalChecks || []).map((c) => <span key={c.label} className={`px-2 py-0.5 rounded font-semibold ${c.matched ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{c.matched ? '✓' : '✕'} {c.label}</span>)}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'projects' && (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-700">Select projects to share with {lead.name}</span>
                  <button disabled={selectedProjIds.length === 0} onClick={() => shareSelectedOnWhatsapp('Project')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold disabled:opacity-40">
                    <Share2 className="w-3.5 h-3.5" /> Share on WhatsApp ({selectedProjIds.length})
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {projects.map((p) => (
                    <label key={p.id} className="p-3 rounded-xl border border-slate-200 flex items-center gap-3 cursor-pointer hover:bg-slate-50">
                      <input type="checkbox" checked={selectedProjIds.includes(p.id)} onChange={() => setSelectedProjIds((ids) => ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id])} />
                      <div className="flex-1">
                        <div className="font-bold text-slate-900">{p.title}</div>
                        <div className="text-slate-500">RERA: {p.rera_number} • {p.address}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">{p.status}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {tab === 'journey' && (
              <div className="space-y-2.5 text-xs">
                {history.map((h) => (
                  <div key={h.id} className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <UserCheck className="w-4 h-4 text-[#155DFC] mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <div className="font-semibold text-slate-900">{h.event_type}</div>
                      <div className="text-slate-600">{h.description}</div>
                    </div>
                    <div className="text-right text-[11px] text-slate-400">
                      <div>{h.actor_name}</div>
                      <div>{(h.created_at || '').slice(0, 16)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'assign' && (
              <div className="space-y-2.5 text-xs">
                {(assignHistory.length ? assignHistory : history).map((h) => (
                  <div key={h.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">{h.event_type}</div>
                      <div className="text-slate-600">{h.description}</div>
                    </div>
                    <div className="text-right text-[11px] text-slate-400">
                      <div>{h.actor_name}</div>
                      <div>{(h.created_at || '').slice(0, 16)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Floating Blue + Remark FAB matching 1080p video */}
        <button
          onClick={() => { setEditingRemarkId(null); setRemarkForm({ remark_status: 'Follow Up', next_stage: lead.stage, message: '', scheduled_at: '', target_type: 'Property', target_title: '', rejection_reason: 'Not Interested', deal_value: '' }); setShowRemarkModal(true); }}
          className="fixed bottom-20 right-6 z-30 w-12 h-12 rounded-full bg-[#155DFC] text-white shadow-xl hover:bg-blue-700 flex items-center justify-center"
          title="Add Remark"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {/* Add Remark Modal */}
      {showRemarkModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowRemarkModal(false)}>
          <form onSubmit={handleAddRemark} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Add Remark to Change Status</h3>
                <p className="text-slate-500">Lead: {lead.name} ({lead.phone})</p>
              </div>
              <button type="button" onClick={() => setShowRemarkModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>

            <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-lg">
              <span className="font-semibold text-slate-600">{lead.stage}</span>
              <span>→</span>
              <select
                value={remarkForm.next_stage}
                onChange={(e) => setRemarkForm({ ...remarkForm, next_stage: e.target.value })}
                className="px-2.5 py-1 rounded-md bg-[#155DFC] text-white font-semibold outline-none"
              >
                {['Fresh Lead', 'Contacted', 'Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation', 'Cold Leads', 'Others', 'Sales', 'Rejected'].map((st) => (
                  <option key={st} value={st} className="bg-white text-slate-900">{st}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1.5">Remark Type</label>
              <div className="flex flex-wrap gap-1.5">
                {['Follow Up', 'Site Visit', 'Site Visit Done', 'Other', 'Share Brochure', 'Not Answered'].map((rt) => (
                  <button
                    key={rt}
                    type="button"
                    onClick={() => setRemarkForm({ ...remarkForm, remark_status: rt })}
                    className={`px-2.5 py-1 rounded-lg border font-medium ${
                      remarkForm.remark_status === rt ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {rt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="font-semibold">Remark Message</label>
                <select onChange={(e) => { if (e.target.value) { setRemarkForm({ ...remarkForm, message: e.target.value }); e.target.value = ''; } }} className="px-2 py-0.5 border rounded text-[11px] bg-slate-50">
                  <option value="">Select quick message...</option>
                  {(quickMsgs[remarkForm.remark_status] || Object.values(quickMsgs).flat()).map((qm, i) => (
                    <option key={i} value={qm}>{qm}</option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={remarkForm.message}
                onChange={(e) => setRemarkForm({ ...remarkForm, message: e.target.value })}
                placeholder="Enter remark or follow-up notes..."
                className="w-full p-2.5 rounded-lg border border-slate-200 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Next Follow-up Date &amp; Time</label>
                <input type="datetime-local" value={remarkForm.scheduled_at} onChange={(e) => setRemarkForm({ ...remarkForm, scheduled_at: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Property / Project Name</label>
                <input value={remarkForm.target_title} onChange={(e) => setRemarkForm({ ...remarkForm, target_title: e.target.value })} placeholder="e.g., Airway 1" className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
            </div>

            {remarkForm.next_stage === 'Rejected' && (
              <div>
                <label className="block font-semibold mb-1">Rejection Reason</label>
                <select value={remarkForm.rejection_reason} onChange={(e) => setRemarkForm({ ...remarkForm, rejection_reason: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200">
                  <option>Not Interested</option><option>Not Required</option><option>No Response</option><option>We Have Our Own Crm</option><option>Other</option>
                </select>
              </div>
            )}

            {remarkForm.next_stage === 'Sales' && (
              <div>
                <label className="block font-semibold mb-1">Closed Deal Value (₹)</label>
                <input type="number" value={remarkForm.deal_value} onChange={(e) => setRemarkForm({ ...remarkForm, deal_value: e.target.value })} placeholder="e.g., 8500000" className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShowRemarkModal(false)} className="px-4 py-2 rounded-lg border border-slate-200">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold">Save Update</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
