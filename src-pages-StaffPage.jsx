import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Edit3, X, ArrowLeft, User, Lock, Bell, Shield, Eye, UserPlus, LayoutGrid } from 'lucide-react';
import Layout from '../components/Layout';
import { api, parseJson } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { IndianFlag } from '../components/AntocSymbols';

const PAGE_PERMS = [
  ['dashboard', 'Dashboard'],
  ['leads', 'Leads'],
  ['deals', 'Deals'],
  ['lost_leads', 'Lost Leads'],
  ['properties', 'Properties'],
  ['projects', 'Projects'],
  ['whatsapp', 'Whatsapp'],
  ['contact_book', 'Contact Book'],
  ['reports', 'Reports'],
  ['attendance', 'Attendance'],
  ['call_reports', 'Call Reports'],
  ['visit_reports', 'Visit Reports'],
  ['integration', 'Integration'],
  ['staff', 'Staff'],
  ['brochure', 'Brochure'],
  ['website', 'Website'],
  ['building_management', 'Building Management'],
  ['post_sale', 'Post-Sale'],
  ['settings', 'Settings'],
  ['profile', 'Profile'],
  ['discovery_calls', 'Discovery Calls'],
  ['ai_agent', 'AI Agent'],
];

const NOTIF_PREFS = [
  ['follow_up', 'Follow-up reminders'], ['site_visit', 'Site visit reminders'], ['property', 'Property reminders'],
  ['lead_assigned', 'Lead assigned'], ['duplicate_lead', 'Duplicate lead'], ['lead_sale', 'Lead sale'], ['general', 'General notifications'],
];

const STAFF_ACTION_PERMS = [
  ['edit_remarks', 'Edit remarks'], ['delete_remarks', 'Delete remarks'], ['delete_leads', 'Delete leads'],
  ['bulk_broadcast', 'Bulk broadcast'], ['download_leads', 'Download leads'], ['bulk_actions', 'Bulk actions'],
  ['building_inventory', 'Building Inventory'],
];

const AVATAR_BG = ['bg-[#7C3AED]', 'bg-[#DC2626]', 'bg-[#059669]', 'bg-[#2563EB]', 'bg-[#9333EA]', 'bg-[#0D9488]', 'bg-[#E11D48]'];

export default function StaffPage() {
  const { notify } = useAuth();
  const [staff, setStaff] = useState([]);
  const [viewMode, setViewMode] = useState('chart'); // 'chart' | 'list'
  const [orgZoom, setOrgZoom] = useState(1);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);

  const [form, setForm] = useState({
    supervisor_id: '', name: '', email: '', phone: '', role: 'Sales', status: 'Active', password: '',
    pagePermissions: { dashboard: true, leads: true, properties: true, whatsapp: true, propertyTypes: ['Residential', 'Commercial'], customLeadAccess: false, sharedTeammates: [] },
    notificationPrefs: { follow_up: true, site_visit: true, property: true, lead_assigned: true, duplicate_lead: true, lead_sale: true, general: true },
    staffPermissions: { edit_remarks: false, delete_remarks: false, delete_leads: false, bulk_broadcast: true, download_leads: false, bulk_actions: false, building_inventory: false },
  });

  const load = async () => {
    const res = await api('/staff');
    setStaff(res.staff || []);
  };
  useEffect(() => { load(); }, []);

  const openAdd = (supId = '') => {
    setEditId(null);
    setForm({
      supervisor_id: supId, name: '', email: '', phone: '', role: 'Sales', status: 'Active', password: '',
      pagePermissions: { dashboard: true, leads: true, properties: true, whatsapp: true },
      notificationPrefs: { follow_up: true, site_visit: true, property: true, lead_assigned: true, duplicate_lead: true, lead_sale: true, general: true },
      staffPermissions: { edit_remarks: false, delete_remarks: false, delete_leads: false, bulk_broadcast: true, download_leads: false, bulk_actions: false, building_inventory: false },
    });
    setShowModal(true);
  };

  const openEdit = (s) => {
    setEditId(s.id);
    const parsedPage = parseJson(s.page_permissions_json, {});
    const isFull = Boolean(parsedPage.full_staff_access) || PAGE_PERMS.every(([k]) => Boolean(parsedPage[k]));
    const hydratedPage = isFull
      ? { ...parsedPage, ...Object.fromEntries(PAGE_PERMS.map(([k]) => [k, true])), full_staff_access: true }
      : parsedPage;
    setForm({
      supervisor_id: s.supervisor_id || '',
      name: s.name, email: s.email, phone: s.phone || '', role: s.role, status: s.status, password: '',
      pagePermissions: hydratedPage,
      notificationPrefs: parseJson(s.notification_prefs_json, {}),
      staffPermissions: parseJson(s.staff_permissions_json, {}),
    });
    setShowModal(true);
  };

  const allPagesChecked = PAGE_PERMS.every(([k]) => Boolean(form.pagePermissions[k]));
  const isFullAccess = Boolean(form.pagePermissions.full_staff_access) && allPagesChecked;
  const selectedPageCount = PAGE_PERMS.filter(([k]) => Boolean(form.pagePermissions[k])).length;

  const toggleFullAccess = () => {
    const next = !isFullAccess;
    const nextPages = { ...form.pagePermissions, full_staff_access: next };
    for (const [k] of PAGE_PERMS) nextPages[k] = next;
    const nextStaffPerms = { ...form.staffPermissions };
    for (const [k] of STAFF_ACTION_PERMS) nextStaffPerms[k] = next;
    setForm((f) => ({
      ...f,
      pagePermissions: nextPages,
      staffPermissions: nextStaffPerms,
    }));
  };

  const togglePagePerm = (key) => {
    setForm((f) => {
      const nextPages = { ...f.pagePermissions, [key]: !f.pagePermissions[key] };
      nextPages.full_staff_access = PAGE_PERMS.every(([k]) => Boolean(nextPages[k]));
      return { ...f, pagePermissions: nextPages };
    });
  };

  const saveStaff = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api(`/staff/${editId}`, { method: 'PUT', body: form });
        notify('Staff member updated!');
      } else {
        await api('/staff', { method: 'POST', body: form });
        notify('New staff member added!');
      }
      setShowModal(false);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleActive = async (s) => {
    const next = s.status === 'Active' ? 'Inactive' : 'Active';
    await api(`/staff/${s.id}`, { method: 'PUT', body: { status: next } });
    notify(`${s.name} status changed to ${next}`);
    load();
  };

  const filtered = staff.filter((s) => {
    if (statusFilter !== 'All' && s.status !== statusFilter) return false;
    if (search && !`${s.name} ${s.email} ${s.role}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const roots = filtered.filter((s) => !s.supervisor_id);
  const childrenOf = (id) => filtered.filter((s) => s.supervisor_id === id);

  const renderNode = (node, idx = 0) => {
    const kids = childrenOf(node.id);
    const supName = staff.find((s) => s.id === node.supervisor_id)?.name;
    const isActive = node.status === 'Active';
    return (
      <div key={node.id} className="flex flex-col items-center">
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-2.5 w-44 text-xs space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-7 h-7 rounded-full text-white font-bold text-[11px] flex items-center justify-center shrink-0 ${AVATAR_BG[idx % AVATAR_BG.length]}`}>
                {node.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-slate-900 truncate">{node.name}</div>
                <div className="text-[10px] text-slate-400 truncate">{node.email}</div>
              </div>
            </div>
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
              {isActive ? 'Active' : 'Off'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">{node.role}</span>
            {kids.length > 0 && <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#155DFC] text-[10px] font-semibold">{kids.length} reports</span>}
          </div>
          {supName && <div className="text-[10px] text-slate-400">Reports to {supName}</div>}
          <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
            <button onClick={() => toggleActive(node)} className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
              <span className={`w-6 h-3.5 rounded-full relative inline-block transition ${isActive ? 'bg-[#155DFC]' : 'bg-slate-300'}`}>
                <span className={`w-2.5 h-2.5 rounded-full bg-white absolute top-0.5 transition ${isActive ? 'right-0.5' : 'left-0.5'}`} />
              </span>
              Status
            </button>
            <div className="flex items-center gap-1 text-slate-400">
              <button onClick={() => openEdit(node)} className="p-0.5 hover:text-[#155DFC]" title="Edit"><Edit3 className="w-3 h-3" /></button>
              <button onClick={() => openEdit(node)} className="p-0.5 hover:text-[#155DFC]" title="Permissions"><Eye className="w-3 h-3" /></button>
              <button onClick={() => openAdd(node.id)} className="p-0.5 hover:text-[#155DFC]" title="Add Subordinate"><UserPlus className="w-3 h-3" /></button>
            </div>
          </div>
        </div>
        {kids.length > 0 && (
          <div className="flex flex-col items-center">
            <div className="w-[2px] h-5 bg-[#818CF8]" />
            <div className="flex items-start justify-center">
              {kids.map((k, kIdx) => (
                <div key={k.id} className="relative flex flex-col items-center px-1.5 pt-5">
                  {/* Horizontal connector bar across siblings */}
                  {kids.length > 1 && (
                    <div
                      className="absolute top-0 h-[2px] bg-[#818CF8]"
                      style={{
                        left: kIdx === 0 ? '50%' : '0%',
                        right: kIdx === kids.length - 1 ? '50%' : '0%',
                      }}
                    />
                  )}
                  {/* Vertical connector line down to child card + downward arrow */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="w-[2px] h-3.5 bg-[#818CF8]" />
                    <svg width="10" height="7" viewBox="0 0 10 7" className="-mt-[1px] shrink-0">
                      <polygon points="5,7 0,0 10,0" fill="#6366F1" />
                    </svg>
                  </div>
                  {renderNode(k, kIdx + 1)}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const roleCounts = staff.reduce((acc, s) => {
    const r = s.role || 'Staff';
    acc[r] = (acc[r] || 0) + 1;
    return acc;
  }, {});

  return (
    <Layout title="Staff">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900 text-base">Staff</h2>
            <p className="text-xs text-slate-500">
              👥 {staff.filter((s) => s.status === 'Active').length} active • {staff.filter((s) => s.status !== 'Active').length} inactive • {staff.length} total • No Limit
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, role" className="pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg" />
            </div>
            <div className="flex bg-white border border-slate-200 rounded-lg p-0.5">
              {['All', 'Active', 'Inactive'].map((f) => (
                <button key={f} onClick={() => setStatusFilter(f)} className={`px-2.5 py-1 rounded-md font-semibold ${statusFilter === f ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`}>{f}</button>
              ))}
            </div>
            <button onClick={() => setViewMode((v) => v === 'chart' ? 'list' : 'chart')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold">
              <LayoutGrid className="w-3.5 h-3.5" /> {viewMode === 'chart' ? 'List view' : 'Org chart'}
            </button>
            <button onClick={() => openAdd()} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold">
              <Plus className="w-3.5 h-3.5" /> Add staff
            </button>
          </div>
        </div>

        {viewMode === 'chart' ? (
          <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200 p-6 overflow-auto min-h-[500px] relative">
            <div className="bg-white rounded-xl border border-slate-200 p-3 text-xs w-44 shadow-xs mb-4">
              <div className="font-bold text-slate-700 text-[11px] mb-1.5">By role</div>
              {Object.entries(roleCounts).map(([r, cnt]) => (
                <div key={r} className="flex justify-between py-0.5 text-[11px]"><span className="text-slate-500">{r}</span><b className="text-slate-900">{cnt}</b></div>
              ))}
            </div>
            <div className="absolute top-4 right-4 flex flex-col bg-white border border-slate-200 rounded-lg p-1 text-xs shadow-xs">
              <button onClick={() => setOrgZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(1)))} className="px-2 py-1 hover:bg-slate-100 rounded font-bold">+</button>
              <button onClick={() => setOrgZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(1)))} className="px-2 py-1 hover:bg-slate-100 rounded font-bold">−</button>
              <button onClick={() => setOrgZoom(1)} className="px-2 py-1 hover:bg-slate-100 rounded text-[10px]">⛶</button>
            </div>
            <div className="flex justify-center transition-transform min-w-max pb-8" style={{ transform: `scale(${orgZoom})`, transformOrigin: 'top center' }}>
              <div className="flex gap-8">{(roots.length ? roots : filtered).map((r, i) => renderNode(r, i))}</div>
            </div>
            {/* Bottom-right Org Chart Minimap matching reference video */}
            <div className="sticky bottom-3 ml-auto mr-14 w-36 bg-white/95 border border-slate-200 rounded-lg p-2 shadow-xs pointer-events-none">
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-5 h-2 rounded-[2px] bg-[#6366F1]" />
                <div className="flex items-center justify-center gap-1">
                  {(roots[0] ? childrenOf(roots[0].id) : filtered.slice(1, 7)).map((c) => (
                    <div key={c.id} className="flex flex-col items-center gap-1">
                      <div className={`w-3.5 h-2 rounded-[2px] ${c.status === 'Active' ? 'bg-[#6366F1]' : 'bg-slate-300'}`} />
                      {childrenOf(c.id).length > 0 && <div className="w-3.5 h-2 rounded-[2px] bg-[#818CF8]" />}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b text-slate-500 uppercase text-[10px] font-bold">
                <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-bold">{s.name}</td>
                    <td className="px-4 py-3">{s.role}</td>
                    <td className="px-4 py-3">{s.email}</td>
                    <td className="px-4 py-3">{s.phone}</td>
                    <td className="px-4 py-3"><button onClick={() => toggleActive(s)} className={`px-2 py-0.5 rounded font-bold text-[10px] ${s.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{s.status}</button></td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => openEdit(s)} className="text-[#155DFC] font-semibold">Edit</button>
                      {s.role !== 'Owner' && <button onClick={async () => { await api(`/staff/${s.id}`, { method: 'DELETE' }); load(); }} className="text-red-500"><Trash2 className="w-3.5 h-3.5 inline" /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3-Column Add/Edit Staff Member Modal matching 1080p video */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <form onSubmit={saveStaff} className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-3.5 border-b border-slate-200 flex items-center gap-3 shrink-0">
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-500 hover:text-slate-900"><ArrowLeft className="w-4 h-4" /></button>
              <div className="w-8 h-8 rounded-full bg-[#16A34A] text-white font-bold flex items-center justify-center text-xs">
                {(form.name || 'ST').slice(0, 2).toUpperCase()}
              </div>
              <h3 className="font-bold text-sm text-slate-900">{editId ? 'Edit Staff Member' : 'Add New Staff Member'}</h3>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid md:grid-cols-3 gap-5">
                {/* Col 1: Staff Information */}
                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5"><User className="w-4 h-4 text-[#155DFC]" /> Staff Information</div>
                  <div>
                    <label className="block font-semibold mb-1">Reports To (Hierarchy)</label>
                    <select value={form.supervisor_id} onChange={(e) => setForm({ ...form, supervisor_id: e.target.value })} className="w-full p-2 border rounded-lg">
                      <option value="">Select supervisor (optional)</option>
                      {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
                    </select>
                  </div>
                  <div><label className="block font-semibold mb-1">Full Name *</label><input required placeholder="Enter full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                  <div><label className="block font-semibold mb-1">Email *</label><input required type="email" placeholder="Enter email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                  <div>
                    <label className="block font-semibold mb-1">Phone Number (optional)</label>
                    <div className="flex items-center border rounded-lg overflow-hidden">
                      <span className="px-2.5 py-2 bg-slate-50 border-r inline-flex items-center gap-1"><IndianFlag /> +91</span>
                      <input placeholder="10-digit mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="flex-1 p-2 outline-none" />
                    </div>
                  </div>
                  <div><label className="block font-semibold mb-1">Role *</label><input required placeholder="e.g. Manager, Sales" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                  <div>
                    <label className="block font-semibold mb-1">Status *</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full p-2 border rounded-lg"><option>Active</option><option>Inactive</option></select>
                  </div>
                  {!editId && <div><label className="block font-semibold mb-1">Password *</label><input required type="password" placeholder="Enter password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full p-2 border rounded-lg" /></div>}
                </div>

                {/* Col 2: Page Access Permissions */}
                <div className="p-4 rounded-xl border border-slate-200 space-y-2.5 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800"><Lock className="w-4 h-4 text-[#155DFC]" /> Page Access Permissions</div>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#155DFC] text-[10px] font-bold">
                      {selectedPageCount}/{PAGE_PERMS.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Select every page this staff can open</p>

                  {/* Full Staff Access master toggle */}
                  <button
                    type="button"
                    onClick={toggleFullAccess}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg border font-bold transition ${
                      isFullAccess
                        ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]'
                        : 'border-blue-200 bg-blue-50/40 text-[#155DFC] hover:bg-blue-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        readOnly
                        checked={isFullAccess}
                        className="accent-[#155DFC] pointer-events-none"
                      />
                      <span>Full Staff Access (All Features)</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${isFullAccess ? 'bg-[#155DFC] text-white' : 'bg-white border border-blue-200 text-[#155DFC]'}`}>
                      {isFullAccess ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                    {PAGE_PERMS.map(([k, lbl]) => {
                      const checked = Boolean(form.pagePermissions[k]);
                      return (
                        <label
                          key={k}
                          className={`flex items-center justify-between gap-2 p-2 rounded-lg border cursor-pointer transition ${
                            checked ? 'border-blue-200 bg-blue-50/30' : 'border-slate-100 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePagePerm(k)}
                              className="accent-[#155DFC]"
                            />
                            <span className="font-medium text-slate-800">{lbl}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <label className="flex items-center justify-between p-2 rounded-lg border border-slate-100 cursor-pointer font-semibold">
                      <span>Enable Custom Lead Access</span>
                      <input
                        type="checkbox"
                        checked={Boolean(form.pagePermissions.customLeadAccess)}
                        onChange={() => setForm({ ...form, pagePermissions: { ...form.pagePermissions, customLeadAccess: !form.pagePermissions.customLeadAccess } })}
                        className="accent-[#155DFC]"
                      />
                    </label>
                    {form.pagePermissions.customLeadAccess && (
                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Can View Leads Assigned To</div>
                        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                          {staff.filter((s) => s.id !== editId).map((s) => {
                            const list = form.pagePermissions.sharedTeammates || [];
                            const on = list.includes(s.id);
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => {
                                  const next = on ? list.filter((id) => id !== s.id) : [...list, s.id];
                                  setForm({ ...form, pagePermissions: { ...form.pagePermissions, sharedTeammates: next } });
                                }}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${on ? 'bg-[#155DFC] text-white border-[#155DFC]' : 'bg-white text-slate-600 border-slate-200'}`}
                              >
                                {s.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Col 3: Notification Preferences */}
                <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800"><Bell className="w-4 h-4 text-[#155DFC]" /> Notification Preferences</div>
                  <p className="text-[11px] text-slate-400">Turn notification types on or off</p>
                  <div className="space-y-2 pt-1">
                    {NOTIF_PREFS.map(([k, lbl]) => {
                      const on = Boolean(form.notificationPrefs[k]);
                      return (
                        <button type="button" key={k} onClick={() => setForm({ ...form, notificationPrefs: { ...form.notificationPrefs, [k]: !on } })} className="w-full flex items-center justify-between py-1.5 px-2 rounded hover:bg-slate-50">
                          <span className="font-medium text-slate-700">{lbl}</span>
                          <span className={`w-8 h-4 rounded-full relative transition ${on ? 'bg-[#155DFC]' : 'bg-slate-300'}`}>
                            <span className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition ${on ? 'right-0.5' : 'left-0.5'}`} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Staff Permissions Card matching 1080p video */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-1.5 font-bold text-slate-800"><Shield className="w-4 h-4 text-[#155DFC]" /> Staff Permissions</div>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {STAFF_ACTION_PERMS.map(([k, lbl]) => {
                    const on = Boolean(form.staffPermissions[k]);
                    return (
                      <button type="button" key={k} onClick={() => setForm({ ...form, staffPermissions: { ...form.staffPermissions, [k]: !on } })} className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50">
                        <span className="font-medium text-slate-700">{lbl}</span>
                        <span className={`w-8 h-4 rounded-full relative transition ${on ? 'bg-[#155DFC]' : 'bg-slate-300'}`}>
                          <span className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition ${on ? 'right-0.5' : 'left-0.5'}`} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 flex justify-end gap-2 bg-white shrink-0">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-[#155DFC] text-white rounded-lg font-semibold">{editId ? 'Save Changes' : 'Add Staff'}</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
