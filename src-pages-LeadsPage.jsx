import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search, Download, Upload, Plus, SlidersHorizontal, Settings,
  Sparkles, X, UserPlus, Star, Trash2, Copy, History, GitFork, Edit3,
  ArrowUpDown, Filter, CheckSquare, UserX, Share2, Globe, Flag, RotateCcw, Phone, Calendar, Check, Send, ExternalLink
} from 'lucide-react';
import Layout from '../components/Layout';
import { api, downloadTextFile, formatINR, parseJson } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { WhatsAppIcon, IndianFlag } from '../components/AntocSymbols';

const ALL_COLUMNS = [
  { key: 'name', label: 'Name & Contact' },
  { key: 'created_at', label: 'Date & Time' },
  { key: 'starred', label: 'Star' },
  { key: 'updated_at', label: 'Updated Date' },
  { key: 'priority', label: 'Priority' },
  { key: 'email', label: 'Email' },
  { key: 'source', label: 'Source' },
  { key: 'project_name', label: 'Project' },
  { key: 'listing_type', label: 'Listing Type' },
  { key: 'property_type', label: 'Property Type' },
  { key: 'bhk', label: 'BHK' },
  { key: 'price', label: 'Price' },
  { key: 'city', label: 'Location' },
  { key: 'furnishing', label: 'Furnished' },
  { key: 'additional_requirements', label: 'Additional Requirements' },
  { key: 'latest_remark', label: 'Latest Remark' },
  { key: 'staff_name', label: 'Staff' },
  { key: 'stage', label: 'Status' },
  { key: 'reengaged_count', label: 'Reengaged Count' },
  { key: 'is_duplicate', label: 'Duplicate' },
];

const DEFAULT_VISIBLE = ['name', 'created_at', 'starred', 'updated_at', 'priority', 'email', 'source', 'bhk', 'price', 'staff_name', 'stage'];

function formatAntocDate(str) {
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

function parseLeadDate(str) {
  if (!str) return null;
  const d = new Date(String(str).replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? null : d;
}

function matchesDateFilter(str, filter) {
  if (!filter || filter.preset === 'all') return true;
  const d = parseLeadDate(str);
  if (!d) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (filter.preset === 'today') {
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);
    return d >= startOfToday && d < endOfToday;
  }
  if (filter.preset === 'yesterday') {
    const startYest = new Date(startOfToday);
    startYest.setDate(startYest.getDate() - 1);
    return d >= startYest && d < startOfToday;
  }
  if (filter.preset === 'last7') {
    const start7 = new Date(startOfToday);
    start7.setDate(start7.getDate() - 6);
    return d >= start7;
  }
  if (filter.preset === 'last30') {
    const start30 = new Date(startOfToday);
    start30.setDate(start30.getDate() - 29);
    return d >= start30;
  }
  if (filter.preset === 'thisMonth') {
    const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return d >= startMonth;
  }
  if (filter.preset === 'custom') {
    if (filter.from) {
      const fromD = new Date(`${filter.from}T00:00:00`);
      if (d < fromD) return false;
    }
    if (filter.to) {
      const toD = new Date(`${filter.to}T23:59:59.999`);
      if (d > toD) return false;
    }
    return Boolean(filter.from || filter.to);
  }
  return true;
}

function matchesPriceFilter(lead, pf) {
  if (!pf || pf.preset === 'all') return true;
  const val = Number(lead.max_price || lead.min_price || 0);
  if (pf.preset === 'under50l') return val > 0 && val < 5000000;
  if (pf.preset === '50lto1cr') return val >= 5000000 && val <= 10000000;
  if (pf.preset === '1crto2cr') return val > 10000000 && val <= 20000000;
  if (pf.preset === 'above2cr') return val > 20000000;
  if (pf.preset === 'custom') {
    const minV = pf.min !== '' ? Number(pf.min) : null;
    const maxV = pf.max !== '' ? Number(pf.max) : null;
    if (minV !== null && val < minV) return false;
    if (maxV !== null && val > maxV) return false;
    return minV !== null || maxV !== null;
  }
  return true;
}
 
export default function LeadsPage() {
  const { notify } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [leads, setLeads] = useState([]);
  const [stageCounts, setStageCounts] = useState({});
  const [staffList, setStaffList] = useState([]);
  const [stage, setStage] = useState(searchParams.get('stage') || 'All');
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('All');
  const [source, setSource] = useState('All');
  const [staffId, setStaffId] = useState('All');
  const [starredOnly, setStarredOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showColDrawer, setShowColDrawer] = useState(false);
  const [visibleCols, setVisibleCols] = useState(DEFAULT_VISIBLE);
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(1);

  // Add Lead Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAiExtract, setShowAiExtract] = useState(false);
  const [aiText, setAiText] = useState('');
  const [areaUnit, setAreaUnit] = useState('sqft');
  const [form, setForm] = useState({
    name: '', phone: '', alt_phone: '', email: '', priority: 'Medium', source: 'Manual Entry',
    assigned_staff_id: '', channel_partner: '', project_name: '', listing_type: 'Buy', construction_type: 'Ready to Move',
    property_type: 'Residential', specific_property_type: 'Flat', bhk: '2 BHK', furnishing: 'Semi-furnished',
    city: 'Ahmedabad', areas: [], min_area: '', max_area: '', min_price: '', max_price: '',
    additional_requirements: '', shareWhatsapp: false,
  });

  // Walk-in Modal
  const [showWalkin, setShowWalkin] = useState(false);
  const [walkinForm, setWalkinForm] = useState({ name: '', phone: '', bhk: '2 BHK', additional_requirements: '' });

  // Quick Remark Modal
  const [quickLead, setQuickLead] = useState(null);
  const [quickRemark, setQuickRemark] = useState({ remark_status: 'Follow Up', next_stage: '', message: '', scheduled_at: '' });

  // Date & Time / Updated Date Header Filters & Sort
  const [dateFilters, setDateFilters] = useState({
    created_at: { preset: 'all', from: '', to: '' },
    updated_at: { preset: 'all', from: '', to: '' },
  });
  const [dateSort, setDateSort] = useState({ key: null, dir: 'desc' });
  const [dateMenu, setDateMenu] = useState(null); // { key, top, left }
  const [draftDate, setDraftDate] = useState({ preset: 'all', from: '', to: '', sortDir: 'desc' });

  // Column Header Filters: Priority, Source, BHK, Price, Staff, Status
  const [bhkFilter, setBhkFilter] = useState('All');
  const [statusColFilter, setStatusColFilter] = useState('All');
  const [priceFilter, setPriceFilter] = useState({ preset: 'all', min: '', max: '', sort: 'none' });
  const [colMenu, setColMenu] = useState(null); // { key, top, left }
  const [draftPrice, setDraftPrice] = useState({ preset: 'all', min: '', max: '', sort: 'none' });

  // Quick Call Feature Modal
  const [callLead, setCallLead] = useState(null);
  const [callForm, setCallForm] = useState({ status: 'Answered', duration_seconds: 60, after_stage: '', notes: '' });

  // Copy feedback + Antoc WhatsApp Quick Chat Modal
  const [copiedId, setCopiedId] = useState(null);
  const [waLead, setWaLead] = useState(null);
  const [waChatId, setWaChatId] = useState(null);
  const [waMsgs, setWaMsgs] = useState([]);
  const [waTemplates, setWaTemplates] = useState([]);
  const [waInput, setWaInput] = useState('');
  const [waSending, setWaSending] = useState(false);

  const load = async () => {
    const apiStaffId = staffId === 'UNASSIGNED' ? 'All' : staffId;
    const q = new URLSearchParams({ stage, search, priority, source, staffId: apiStaffId }).toString();
    const [lRes, sRes] = await Promise.all([api(`/leads?${q}`), api('/staff')]);
    setLeads(lRes.leads);
    setStageCounts(lRes.stageCounts || {});
    setStaffList(sRes.staff || []);
    setPage(1);
  };

  useEffect(() => {
    load();
  }, [stage, search, priority, source, staffId]);

  const handleAiExtract = async () => {
    if (!aiText.trim()) return;
    try {
      const parsed = await api('/leads/extract', { method: 'POST', body: { text: aiText } });
      setForm((f) => ({
        ...f,
        name: parsed.name || f.name,
        phone: parsed.phone || f.phone,
        email: parsed.email || f.email,
        listing_type: parsed.listing_type || f.listing_type,
        property_type: parsed.property_type || f.property_type,
        specific_property_type: parsed.specific_property_type || f.specific_property_type,
        bhk: parsed.bhk || f.bhk,
        city: parsed.city || f.city,
        areas: parsed.areas || [],
        min_area: parsed.min_area || '',
        max_area: parsed.max_area || '',
        min_price: parsed.min_price || '',
        max_price: parsed.max_price || '',
        additional_requirements: parsed.additional_requirements || f.additional_requirements,
      }));
      notify('AI extracted lead fields!');
      setShowAiExtract(false);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const resetAddForm = () => setForm({
    name: '', phone: '', alt_phone: '', email: '', priority: 'Medium', source: 'Manual Entry',
    assigned_staff_id: '', channel_partner: '', project_name: '', listing_type: 'Buy', construction_type: 'Ready to Move',
    property_type: 'Residential', specific_property_type: 'Flat', bhk: '2 BHK', furnishing: 'Semi-furnished',
    city: 'Ahmedabad', areas: [], min_area: '', max_area: '', min_price: '', max_price: '',
    additional_requirements: '', shareWhatsapp: false,
  });

  const handleAddLead = async (e) => {
    e.preventDefault();
    try {
      const mult = areaUnit === 'sqyd' ? 9 : 1;
      const payload = {
        ...form,
        min_area: form.min_area ? Math.round(Number(form.min_area) * mult) : '',
        max_area: form.max_area ? Math.round(Number(form.max_area) * mult) : '',
      };
      await api('/leads', { method: 'POST', body: payload });
      notify('Lead added successfully!');
      setShowAddModal(false);
      resetAddForm();
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleWalkin = async (e) => {
    e.preventDefault();
    try {
      await api('/leads', { method: 'POST', body: { ...walkinForm, source: 'Walk-in', priority: 'High', stage: 'Visit Completed' } });
      notify('Walk-in lead captured!');
      setShowWalkin(false);
      setWalkinForm({ name: '', phone: '', bhk: '2 BHK', additional_requirements: '' });
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const submitQuickRemark = async (e) => {
    e.preventDefault();
    if (!quickLead) return;
    await api(`/leads/${quickLead.id}/remarks`, { method: 'POST', body: quickRemark });
    notify('Remark saved!');
    setQuickLead(null);
    load();
  };

  const openDatePopover = (key, e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cur = dateFilters[key] || { preset: 'all', from: '', to: '' };
    setDraftDate({
      preset: cur.preset,
      from: cur.from,
      to: cur.to,
      sortDir: dateSort.key === key ? dateSort.dir : 'desc',
    });
    setDateMenu({
      key,
      top: Math.min(rect.bottom + 6, window.innerHeight - 380),
      left: Math.min(Math.max(12, rect.left), window.innerWidth - 280),
    });
  };

  const applyDatePopover = () => {
    if (!dateMenu) return;
    const { key } = dateMenu;
    setDateFilters((prev) => ({
      ...prev,
      [key]: { preset: draftDate.preset, from: draftDate.from, to: draftDate.to },
    }));
    setDateSort({ key, dir: draftDate.sortDir });
    setPage(1);
    setDateMenu(null);
  };

  const clearDatePopover = (key) => {
    setDateFilters((prev) => ({ ...prev, [key]: { preset: 'all', from: '', to: '' } }));
    if (dateSort.key === key) setDateSort({ key: null, dir: 'desc' });
    setPage(1);
    setDateMenu(null);
  };

  const openColPopover = (key, e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setDateMenu(null);
    if (key === 'price') setDraftPrice({ ...priceFilter });
    setColMenu({
      key,
      top: Math.min(rect.bottom + 6, window.innerHeight - 360),
      left: Math.min(Math.max(12, rect.left), window.innerWidth - 275),
    });
  };

  const submitCallLog = async (e) => {
    e.preventDefault();
    if (!callLead) return;
    try {
      await api('/calls', {
        method: 'POST',
        body: {
          lead_id: callLead.id,
          lead_name: callLead.name,
          phone: callLead.phone,
          direction: 'Outgoing',
          status: callForm.status,
          duration_seconds: callForm.status === 'Answered' ? Number(callForm.duration_seconds || 0) : 0,
          before_stage: callLead.stage,
          after_stage: callForm.after_stage || callLead.stage,
          notes: callForm.notes,
        },
      });
      notify(`Call logged for ${callLead.name}!`);
      setCallLead(null);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const copyPhoneNumber = async (lead) => {
    const num = String(lead.phone || '').replace(/\D/g, '');
    const formatted = num.length === 10 ? `+91-${num}` : String(lead.phone || '');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
      } else {
        const ta = document.createElement('textarea');
        ta.value = formatted;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedId(lead.id);
      setTimeout(() => setCopiedId((cur) => (cur === lead.id ? null : cur)), 1500);
      notify(`Number copied: ${formatted}`);
    } catch {
      notify('Could not copy number', 'error');
    }
  };

  const openAntocWhatsapp = async (lead) => {
    setWaLead(lead);
    setWaChatId(null);
    setWaMsgs([]);
    setWaInput(`Hi ${lead.name}, thank you for your inquiry${lead.bhk ? ` for ${lead.bhk}` : ''}. How can we assist you?`);
    try {
      const [chatsRes, tplRes] = await Promise.all([api('/whatsapp/chats'), api('/whatsapp/templates')]);
      setWaTemplates(tplRes.templates || []);
      const clean = String(lead.phone || '').replace(/\D/g, '').slice(-10);
      const match = (chatsRes.chats || []).find((c) => String(c.phone || '').replace(/\D/g, '').slice(-10) === clean);
      if (match) {
        setWaChatId(match.id);
        const mRes = await api(`/whatsapp/chats/${match.id}/messages`);
        setWaMsgs(mRes.messages || []);
      }
    } catch {}
  };

  const sendAntocWhatsapp = async (e) => {
    e.preventDefault();
    if (!waLead || !waInput.trim() || waSending) return;
    setWaSending(true);
    try {
      let cid = waChatId;
      if (!cid) {
        await api(`/leads/${waLead.id}/share-whatsapp`, {
          method: 'POST',
          body: { items: [{ title: waInput.trim() }], kind: 'Message' },
        });
        const chatsRes = await api('/whatsapp/chats');
        const clean = String(waLead.phone || '').replace(/\D/g, '').slice(-10);
        const match = (chatsRes.chats || []).find((c) => String(c.phone || '').replace(/\D/g, '').slice(-10) === clean);
        cid = match?.id || null;
        setWaChatId(cid);
      } else {
        await api(`/whatsapp/chats/${cid}/messages`, {
          method: 'POST',
          body: { body: waInput.trim(), message_type: 'text' },
        });
      }
      if (cid) {
        const mRes = await api(`/whatsapp/chats/${cid}/messages`);
        setWaMsgs(mRes.messages || []);
      }
      setWaInput('');
      notify(`Message sent to ${waLead.name} via Antoc WhatsApp!`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setWaSending(false);
    }
  };

  const handleExport = async () => {
    const csv = await api('/leads/export');
    downloadTextFile('antoc_leads.csv', csv);
    notify('Leads exported to CSV');
  };

  const toggleStar = async (lead) => {
    await api(`/leads/${lead.id}`, { method: 'PUT', body: { starred: !lead.starred } });
    load();
  };

  const runBulkAction = async (payload) => {
    await api('/leads/bulk-action', { method: 'POST', body: { ids: selectedIds, ...payload } });
    notify(`Updated ${selectedIds.length} lead(s)!`);
    setSelectedIds([]);
    load();
  };

  const filteredLeads = leads
    .filter((l) => (starredOnly ? Boolean(l.starred) : true))
    .filter((l) => (staffId === 'UNASSIGNED' ? !l.assigned_staff_id : true))
    .filter((l) => (bhkFilter === 'All' ? true : String(l.bhk || '') === bhkFilter))
    .filter((l) => (statusColFilter === 'All' ? true : String(l.stage || '') === statusColFilter))
    .filter((l) => matchesPriceFilter(l, priceFilter))
    .filter((l) => matchesDateFilter(l.created_at, dateFilters.created_at))
    .filter((l) => matchesDateFilter(l.updated_at, dateFilters.updated_at));
  const visibleLeads = priceFilter.sort !== 'none'
    ? [...filteredLeads].sort((a, b) => {
        const pa = Number(a.max_price || a.min_price || 0);
        const pb = Number(b.max_price || b.min_price || 0);
        return priceFilter.sort === 'asc' ? pa - pb : pb - pa;
      })
    : dateSort.key
    ? [...filteredLeads].sort((a, b) => {
        const ta = parseLeadDate(a[dateSort.key])?.getTime() || 0;
        const tb = parseLeadDate(b[dateSort.key])?.getTime() || 0;
        return dateSort.dir === 'asc' ? ta - tb : tb - ta;
      })
    : filteredLeads;
  const pagedLeads = visibleLeads.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(visibleLeads.length / pageSize));
  const activeFilterCount = [
    priority !== 'All',
    source !== 'All',
    staffId !== 'All',
    starredOnly,
    dateFilters.created_at.preset !== 'all',
    dateFilters.updated_at.preset !== 'all',
    bhkFilter !== 'All',
    statusColFilter !== 'All',
    priceFilter.preset !== 'all',
  ].filter(Boolean).length;

  const isColFilterActive = (key) => {
    if (key === 'priority') return priority !== 'All';
    if (key === 'source') return source !== 'All';
    if (key === 'bhk') return bhkFilter !== 'All';
    if (key === 'price') return priceFilter.preset !== 'all' || priceFilter.sort !== 'none';
    if (key === 'staff_name') return staffId !== 'All';
    if (key === 'stage') return statusColFilter !== 'All';
    return false;
  };

  const filterSourceOptions = Array.from(new Set([
    'Manual Entry', 'Facebook', '99Acres', 'MagicBricks', 'Housing.com', 'Square Yards', 'NoBroker', 'IndiaMART', 'TradeIndia', 'JustDial', 'Website', 'Chat', 'ChatGPT', 'OLX', 'Reference', 'Walk-in',
    ...leads.map((l) => l.source).filter(Boolean),
  ]));
  const filterBhkOptions = Array.from(new Set([
    '1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5 BHK', 'Office', 'Shop', 'Plot',
    ...leads.map((l) => l.bhk).filter(Boolean),
  ]));
  const filterStatusOptions = Array.from(new Set([
    'Fresh Lead', 'Contacted', 'Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation', 'Cold Leads', 'Follow Up', 'Others',
    ...leads.map((l) => l.stage).filter(Boolean),
  ]));

  const stageTabs = ['All', 'Fresh Lead', 'Contacted', 'Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation', 'Cold Leads', 'Others'];

  const priorityBadge = (p) => {
    if (p === 'High') return 'bg-rose-500 text-white';
    if (p === 'Medium') return 'bg-amber-400 text-white';
    return 'bg-emerald-500 text-white';
  };

  const toggleCol = (key) => {
    setVisibleCols((cols) => (cols.includes(key) ? cols.filter((c) => c !== key) : [...cols, key]));
  };

  return (
    <Layout title="Leads">
      <div className="space-y-3">
        {/* Toolbar matching 1080p video */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 flex-1">
              <div className="relative min-w-[200px] w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, phone, tags..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-[#155DFC]"
                />
              </div>
              <button onClick={handleExport} title="Download CSV" className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
                <Download className="w-3.5 h-3.5" />
              </button>
              <Link to="/dashboard/realestate-leads/bulk-upload" title="Bulk Upload" className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
              </Link>
              <Link to="/dashboard/realestate-leads/bulk-upload" title="Upload & Status History" className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
                <History className="w-3.5 h-3.5" />
              </Link>
              <button onClick={() => setShowColDrawer(true)} title="Column Settings" className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
                <Settings className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setShowAddModal(true)} title="Add New Lead" className="p-2 rounded-lg bg-[#155DFC] text-white hover:bg-blue-700">
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setShowWalkin(true)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#155DFC] text-white rounded-lg hover:bg-blue-700">
                <Plus className="w-3.5 h-3.5" /> Add walk-in info
              </button>
              <button
                onClick={() => setStarredOnly((v) => !v)}
                title="Starred Only"
                className={`p-2 rounded-lg border ${starredOnly ? 'bg-amber-50 border-amber-300 text-amber-600' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setStaffId(staffId === 'All' ? '' : 'All')}
                title="Filter Unassigned"
                className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
              >
                <UserX className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button onClick={() => navigate('/dashboard/settings')} title="Auto-Assign Rules" className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                <GitFork className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setShowFilters((s) => !s)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50">
                <Filter className="w-3.5 h-3.5" /> Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
              <button onClick={() => { setShowAddModal(true); setShowAiExtract(true); }} title="AI Extract Lead" className="p-2 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600 hover:bg-indigo-100">
                <Sparkles className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="grid sm:grid-cols-4 gap-3 pt-2.5 border-t border-slate-100 text-xs">
              <div>
                <label className="block text-slate-500 mb-1 font-medium">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg">
                  <option value="All">All Priorities</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1 font-medium">Source</label>
                <select value={source} onChange={(e) => setSource(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg">
                  <option value="All">All Sources</option>
                  {['Manual Entry', 'Facebook', '99Acres', 'MagicBricks', 'Housing.com', 'Square Yards', 'NoBroker', 'IndiaMART', 'TradeIndia', 'JustDial', 'Website', 'Chat', 'OLX', 'Reference', 'Walk-in'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1 font-medium">Assigned Staff</label>
                <select value={staffId} onChange={(e) => setStaffId(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg">
                  <option value="All">All Staff</option>
                  {staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setPriority('All');
                    setSource('All');
                    setStaffId('All');
                    setStarredOnly(false);
                    setDateFilters({ created_at: { preset: 'all', from: '', to: '' }, updated_at: { preset: 'all', from: '', to: '' } });
                    setDateSort({ key: null, dir: 'desc' });
                    setBhkFilter('All');
                    setStatusColFilter('All');
                    setPriceFilter({ preset: 'all', min: '', max: '', sort: 'none' });
                  }}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 font-semibold hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          )}

          {/* Stage Underline Tabs matching 1080p video */}
          <div className="flex overflow-x-auto gap-1 border-b border-slate-100 -mx-3 px-3 pt-1">
            {stageTabs.map((t) => {
              const active = stage === t;
              return (
                <button
                  key={t}
                  onClick={() => setStage(t)}
                  className={`px-3 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap border-b-2 transition ${
                    active ? 'border-[#155DFC] text-[#155DFC]' : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{t}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${active ? 'bg-blue-50 text-[#155DFC]' : 'bg-slate-100 text-slate-600'}`}>
                    {stageCounts[t] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bulk Actions Bar */}
        {selectedIds.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-blue-900">{selectedIds.length} lead(s) selected</span>
            <div className="flex flex-wrap items-center gap-2">
              <select onChange={(e) => { if (e.target.value) { runBulkAction({ action: 'assign', assigned_staff_id: e.target.value }); e.target.value = ''; } }} className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-semibold">
                <option value="">Bulk Assign Staff...</option>
                {staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select onChange={(e) => { if (e.target.value) { runBulkAction({ action: 'stage', stage: e.target.value }); e.target.value = ''; } }} className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-semibold">
                <option value="">Bulk Change Stage...</option>
                {['Fresh Lead', 'Contacted', 'Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation', 'Sales', 'Rejected'].map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
              <button onClick={() => runBulkAction({ action: 'delete' })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
              <button onClick={() => setSelectedIds([])} className="px-2.5 py-1.5 rounded-lg border bg-white font-semibold">Clear</button>
            </div>
          </div>
        )}

        {/* Leads Data Table */}
        <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="px-3 py-3 w-8">
                    <input type="checkbox" checked={pagedLeads.length > 0 && pagedLeads.every((l) => selectedIds.includes(l.id))} onChange={(e) => setSelectedIds(e.target.checked ? pagedLeads.map((l) => l.id) : [])} />
                  </th>
                  <th className="px-3 py-3">#</th>
                  {ALL_COLUMNS.filter((c) => visibleCols.includes(c.key)).map((c) => {
                    const isDateCol = c.key === 'created_at' || c.key === 'updated_at';
                    const isFilterableCol = ['priority', 'source', 'bhk', 'price', 'staff_name', 'stage'].includes(c.key);
                    const colActive = isFilterableCol && isColFilterActive(c.key);
                    return (
                      <th key={c.key} className="px-3 py-3 whitespace-nowrap">
                        {c.key === 'starred' ? (
                          <Star className="w-3.5 h-3.5 text-slate-400" />
                        ) : isDateCol ? (
                          <button
                            type="button"
                            onClick={(e) => { setColMenu(null); openDatePopover(c.key, e); }}
                            title={`Filter or sort ${c.label}`}
                            className={`inline-flex items-center gap-1 uppercase font-bold tracking-wider rounded px-1.5 py-0.5 -mx-1.5 transition ${
                              dateFilters[c.key]?.preset !== 'all' || dateSort.key === c.key
                                ? 'text-[#155DFC] bg-blue-50'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            <span>{c.label}</span>
                            <ArrowUpDown className={`w-3 h-3 ${dateFilters[c.key]?.preset !== 'all' || dateSort.key === c.key ? 'text-[#155DFC]' : 'text-slate-400'}`} />
                            {dateFilters[c.key]?.preset !== 'all' && <span className="w-1.5 h-1.5 rounded-full bg-[#155DFC]" />}
                          </button>
                        ) : isFilterableCol ? (
                          <button
                            type="button"
                            onClick={(e) => openColPopover(c.key, e)}
                            title={`Filter ${c.label}`}
                            className={`inline-flex items-center gap-1 uppercase font-bold tracking-wider rounded px-1.5 py-0.5 -mx-1.5 transition ${
                              colActive
                                ? 'text-[#155DFC] bg-blue-50'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            <span>{c.label}</span>
                            {c.key === 'price' ? (
                              <ArrowUpDown className={`w-3 h-3 ${colActive ? 'text-[#155DFC]' : 'text-slate-400'}`} />
                            ) : (
                              <Filter className={`w-2.5 h-2.5 ${colActive ? 'text-[#155DFC] fill-[#155DFC]' : 'text-slate-400'}`} />
                            )}
                            {colActive && <span className="w-1.5 h-1.5 rounded-full bg-[#155DFC]" />}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1">{c.label}</span>
                        )}
                      </th>
                    );
                  })}
                  <th className="px-3 py-3 text-right sticky right-0 bg-slate-50/95 border-l border-slate-100">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedLeads.length === 0 ? (
                  <tr><td colSpan={22} className="py-12 text-center text-slate-400">No leads found matching current filters.</td></tr>
                ) : pagedLeads.map((l, idx) => {
                  const areas = parseJson(l.areas_json, []);
                  const created = formatAntocDate(l.created_at);
                  const updated = formatAntocDate(l.updated_at);
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-3 py-3">
                        <input type="checkbox" checked={selectedIds.includes(l.id)} onChange={() => setSelectedIds((ids) => ids.includes(l.id) ? ids.filter((x) => x !== l.id) : [...ids, l.id])} />
                      </td>
                      <td className="px-3 py-3 text-slate-500 font-medium">{(page - 1) * pageSize + idx + 1}</td>
                      {visibleCols.includes('name') && (
                        <td className="px-3 py-3 whitespace-nowrap">
                          <Link to={`/dashboard/realestate-leads/${l.id}`} className="font-semibold text-slate-900 hover:text-[#155DFC] flex items-center gap-1.5">
                            <span>{l.name}</span>
                            {l.is_duplicate ? <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-bold">DUP</span> : null}
                          </Link>
                          <div className="text-slate-500 flex items-center gap-1.5 mt-0.5 text-[11px]">
                            <span>+91-{l.phone}</span>
                            <button
                              type="button"
                              onClick={() => copyPhoneNumber(l)}
                              className={copiedId === l.id ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-700'}
                              title="Copy Number"
                            >
                              {copiedId === l.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            </button>
                            <a
                              href={`https://wa.me/91${String(l.phone || '').replace(/\D/g, '').slice(-10)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#22C55E] hover:opacity-80"
                              title="Original WhatsApp"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5" filled />
                            </a>
                            <button
                              type="button"
                              onClick={() => openAntocWhatsapp(l)}
                              className="text-[#155DFC] hover:opacity-80"
                              title="Antoc WhatsApp"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCallLead(l);
                                setCallForm({ status: 'Answered', duration_seconds: 60, after_stage: l.stage, notes: '' });
                              }}
                              className="text-emerald-600 hover:text-emerald-700 hover:scale-110 transition"
                              title={`Call +91-${l.phone}`}
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                      {visibleCols.includes('created_at') && (
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="font-bold text-slate-800 text-[11px]">{created.date}</div>
                          <div className="text-[11px] text-slate-400">{created.time}</div>
                        </td>
                      )}
                      {visibleCols.includes('starred') && (
                        <td className="px-3 py-3">
                          <button onClick={() => toggleStar(l)} className="text-slate-300 hover:text-amber-500">
                            <Star className={`w-4 h-4 ${l.starred ? 'fill-amber-400 text-amber-500' : ''}`} />
                          </button>
                        </td>
                      )}
                      {visibleCols.includes('updated_at') && (
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="font-bold text-slate-800 text-[11px]">{updated.date}</div>
                          <div className="text-[11px] text-slate-400">{updated.time}</div>
                        </td>
                      )}
                      {visibleCols.includes('priority') && (
                        <td className="px-3 py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${priorityBadge(l.priority)}`}>{l.priority}</span>
                        </td>
                      )}
                      {visibleCols.includes('email') && (
                        <td className="px-3 py-3 text-[#155DFC]">{l.email || '—'}</td>
                      )}
                      {visibleCols.includes('source') && (
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                            {String(l.source).toLowerCase().includes('web') ? <Globe className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-[#155DFC]" />}
                            {l.source}
                          </span>
                        </td>
                      )}
                      {visibleCols.includes('project_name') && <td className="px-3 py-3 text-slate-600">{l.project_name || '—'}</td>}
                      {visibleCols.includes('listing_type') && <td className="px-3 py-3">{l.listing_type}</td>}
                      {visibleCols.includes('property_type') && <td className="px-3 py-3">{l.property_type}</td>}
                      {visibleCols.includes('bhk') && <td className="px-3 py-3 font-medium">{l.bhk}</td>}
                      {visibleCols.includes('price') && <td className="px-3 py-3 whitespace-nowrap">{l.max_price ? formatINR(l.max_price) : '—'}</td>}
                      {visibleCols.includes('city') && <td className="px-3 py-3 text-slate-600">{[l.city, ...areas].filter(Boolean).join(', ')}</td>}
                      {visibleCols.includes('furnishing') && <td className="px-3 py-3">{l.furnishing}</td>}
                      {visibleCols.includes('additional_requirements') && <td className="px-3 py-3 max-w-[180px] truncate">{l.additional_requirements || '—'}</td>}
                      {visibleCols.includes('latest_remark') && <td className="px-3 py-3 max-w-[160px] truncate text-slate-600">{l.latest_remark || '—'}</td>}
                      {visibleCols.includes('staff_name') && <td className="px-3 py-3 font-medium text-slate-700">{l.staff_name || 'Unassigned'}</td>}
                      {visibleCols.includes('stage') && (
                        <td className="px-3 py-3">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] font-semibold whitespace-nowrap">{l.stage}</span>
                        </td>
                      )}
                      {visibleCols.includes('reengaged_count') && <td className="px-3 py-3">{l.reengaged_count}</td>}
                      {visibleCols.includes('is_duplicate') && <td className="px-3 py-3">{l.is_duplicate ? 'Yes' : 'No'}</td>}
                      <td className="px-3 py-3 text-right sticky right-0 bg-white border-l border-slate-100 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link to={`/dashboard/realestate-leads/${l.id}`} title="Edit / Open Lead" className="p-1.5 rounded hover:bg-slate-100 text-slate-600">
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => { setQuickLead(l); setQuickRemark({ remark_status: 'Follow Up', next_stage: l.stage, message: '', scheduled_at: '' }); }}
                            title="Quick Remark"
                            className="w-6 h-6 rounded-full bg-[#155DFC] text-white inline-flex items-center justify-center hover:bg-blue-700"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-3">
            <span>
              {visibleLeads.length === 0 ? '0' : `${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, visibleLeads.length)}`} of {visibleLeads.length} leads
            </span>
            <div className="flex items-center gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-2 py-1 rounded border border-slate-200 disabled:opacity-40">&lt;</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((n) => (
                <button key={n} onClick={() => setPage(n)} className={`w-7 h-7 rounded-lg font-semibold ${page === n ? 'bg-[#155DFC] text-white' : 'hover:bg-slate-100'}`}>{n}</button>
              ))}
              <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-2 py-1 rounded border border-slate-200 disabled:opacity-40">&gt;</button>
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="ml-2 px-2 py-1 border border-slate-200 rounded-lg bg-white">
                <option value={20}>20 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Column Settings Drawer */}
      {showColDrawer && (
        <div className="fixed inset-0 z-50 bg-black/30 flex justify-end" onClick={() => setShowColDrawer(false)}>
          <div className="w-80 bg-white h-full p-5 shadow-2xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Column Settings</h3>
                <p className="text-[11px] text-slate-500">Customize your table view</p>
              </div>
              <button onClick={() => setShowColDrawer(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="py-3 space-y-2">
              <button onClick={() => setVisibleCols(ALL_COLUMNS.map((c) => c.key))} className="text-xs font-semibold text-[#155DFC] hover:underline mr-4">Show All Columns</button>
              <button onClick={() => setVisibleCols(DEFAULT_VISIBLE)} className="text-xs font-semibold text-slate-500 hover:underline">Reset Order</button>
              <div className="space-y-1.5 pt-2">
                {ALL_COLUMNS.map((c) => (
                  <label key={c.key} className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-100 hover:bg-slate-50 text-xs cursor-pointer">
                    <input type="checkbox" checked={visibleCols.includes(c.key)} onChange={() => toggleCol(c.key)} />
                    <span className="font-medium text-slate-700">{c.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add New Lead Modal matching 1080p video */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#155DFC] text-white flex items-center justify-center"><Plus className="w-4 h-4" /></div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Add New Lead</h3>
                  <p className="text-[11px] text-slate-500">Capture a new lead and assign your team</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold">✓ Saved</span>
                <button
                  type="button"
                  onClick={() => setShowAiExtract((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Fill from text
                </button>
                <button onClick={() => setShowAddModal(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
              </div>
            </div>

            <form onSubmit={handleAddLead} className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {showAiExtract && (
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                  <div className="font-semibold text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" /> AI lead extract
                  </div>
                  <textarea
                    rows={2}
                    value={aiText}
                    onChange={(e) => setAiText(e.target.value)}
                    placeholder="e.g., Neel wants 2 BHK in Ahmedabad Bopal, budget 60 lakh, 7069167000"
                    className="w-full p-2.5 rounded-lg border border-indigo-200 bg-white outline-none text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setShowAiExtract(false)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white">Cancel</button>
                    <button type="button" onClick={handleAiExtract} className="px-3 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold">Fill form</button>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl border border-slate-200 space-y-3.5">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <div className="w-6 h-6 rounded-full bg-blue-50 text-[#155DFC] flex items-center justify-center"><UserPlus className="w-3.5 h-3.5" /></div>
                  <div>
                    <div>Basic information</div>
                    <div className="text-[11px] font-normal text-slate-400">Full name, phone, priority, source &amp; staff</div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold mb-1">Full Name *</label>
                    <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rajesh Kumar" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Phone *</label>
                    <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                      <span className="px-2.5 py-2 bg-slate-50 border-r border-slate-200 text-slate-700 inline-flex items-center gap-1.5"><IndianFlag /> +91</span>
                      <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="e.g. 9876543210" className="flex-1 px-3 py-2 outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Priority</label>
                    <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                      <option value="High">🔴 High Priority</option>
                      <option value="Medium">🟡 Medium Priority</option>
                      <option value="Low">🟢 Low Priority</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Source</label>
                    <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                      {['Manual Entry', 'Walk-in', 'Reference', 'Chat', 'Facebook', '99Acres', 'MagicBricks', 'Housing.com', 'Square Yards', 'NoBroker', 'IndiaMART', 'TradeIndia', 'JustDial', 'Website'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Assign Staff</label>
                    <select value={form.assigned_staff_id} onChange={(e) => setForm({ ...form, assigned_staff_id: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                      <option value="">No Staff</option>
                      {staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Email</label>
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="e.g. name@email.com" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Channel Partner</label>
                    <input value={form.channel_partner} onChange={(e) => setForm({ ...form, channel_partner: e.target.value })} placeholder="Channel partner name" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Project</label>
                    <input value={form.project_name} onChange={(e) => setForm({ ...form, project_name: e.target.value })} placeholder="Type project name" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="font-bold text-slate-800">Requirements</div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Listing Type</label>
                    <div className="flex gap-2">
                      {['Buy', 'Rent'].map((t) => (
                        <button key={t} type="button" onClick={() => setForm({ ...form, listing_type: t })} className={`flex-1 py-1.5 rounded-lg border font-medium ${form.listing_type === t ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200'}`}>{t}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Construction Type</label>
                    <select value={form.construction_type} onChange={(e) => setForm({ ...form, construction_type: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                      <option>Ready to Move</option><option>Under Construction</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Property Type</label>
                    <select value={form.property_type} onChange={(e) => setForm({ ...form, property_type: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                      <option>Residential</option><option>Commercial</option><option>Land/Plot</option><option>Industrial</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">BHK</label>
                    <select value={form.bhk} onChange={(e) => setForm({ ...form, bhk: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                      {['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5 BHK', 'Office', 'Shop'].map((b) => <option key={b}>{b}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">City</label>
                    <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Furnishing</label>
                    <select value={form.furnishing} onChange={(e) => setForm({ ...form, furnishing: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                      <option>Unfurnished</option><option>Semi-furnished</option><option>Furnished</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Min Price (₹)</label>
                    <input type="number" value={form.min_price} onChange={(e) => setForm({ ...form, min_price: e.target.value })} placeholder="e.g. 5000000" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Max Price (₹)</label>
                    <input type="number" value={form.max_price} onChange={(e) => setForm({ ...form, max_price: e.target.value })} placeholder="e.g. 8500000" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Areas (comma separated)</label>
                    <input value={form.areas.join(', ')} onChange={(e) => setForm({ ...form, areas: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} placeholder="Bopal, Satellite" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold">Min Area ({areaUnit === 'sqyd' ? 'Sq. Yards' : 'Sq. Ft.'})</label>
                      <button type="button" onClick={() => setAreaUnit((u) => u === 'sqft' ? 'sqyd' : 'sqft')} className="text-[10px] font-bold text-[#155DFC] hover:underline">
                        Switch to {areaUnit === 'sqft' ? 'Sq. Yards' : 'Sq. Ft.'}
                      </button>
                    </div>
                    <input type="number" value={form.min_area} onChange={(e) => setForm({ ...form, min_area: e.target.value })} placeholder={areaUnit === 'sqyd' ? 'e.g. 120' : 'e.g. 1080'} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Max Area ({areaUnit === 'sqyd' ? 'Sq. Yards' : 'Sq. Ft.'})</label>
                    <input type="number" value={form.max_area} onChange={(e) => setForm({ ...form, max_area: e.target.value })} placeholder={areaUnit === 'sqyd' ? 'e.g. 250' : 'e.g. 2250'} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Area Unit</label>
                    <div className="flex gap-2">
                      {[['sqft', 'Sq. Ft.'], ['sqyd', 'Sq. Yards']].map(([u, lbl]) => (
                        <button key={u} type="button" onClick={() => setAreaUnit(u)} className={`flex-1 py-1.5 rounded-lg border font-medium ${areaUnit === u ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200'}`}>{lbl}</button>
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Additional Requirements</label>
                  <textarea rows={2} value={form.additional_requirements} onChange={(e) => setForm({ ...form, additional_requirements: e.target.value })} placeholder="Enter any additional requirements..." className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                </div>
              </div>

              <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
                <input type="checkbox" checked={form.shareWhatsapp} onChange={(e) => setForm({ ...form, shareWhatsapp: e.target.checked })} />
                <span className="font-medium text-slate-700">Do you want to share this on WhatsApp?</span>
              </label>

              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <button type="button" onClick={resetAddForm} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-red-200 text-red-600 font-semibold hover:bg-red-50">
                  <RotateCcw className="w-3.5 h-3.5" /> Clear All
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
                  Add Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Remark Modal from Table */}
      {quickLead && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setQuickLead(null)}>
          <form onSubmit={submitQuickRemark} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b"><h3 className="font-bold text-sm">Add Remark • {quickLead.name}</h3><button type="button" onClick={() => setQuickLead(null)}><X className="w-4 h-4" /></button></div>
            <div className="flex flex-wrap gap-1.5">
              {['Follow Up', 'Site Visit', 'Site Visit Done', 'Not Answered', 'Other'].map((rt) => (
                <button key={rt} type="button" onClick={() => setQuickRemark({ ...quickRemark, remark_status: rt })} className={`px-2.5 py-1 rounded-lg border font-medium ${quickRemark.remark_status === rt ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200'}`}>{rt}</button>
              ))}
            </div>
            <select value={quickRemark.next_stage} onChange={(e) => setQuickRemark({ ...quickRemark, next_stage: e.target.value })} className="w-full p-2 border rounded-lg">
              {['Fresh Lead', 'Contacted', 'Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation', 'Cold Leads', 'Sales', 'Rejected'].map((st) => <option key={st}>{st}</option>)}
            </select>
            <textarea rows={2} required value={quickRemark.message} onChange={(e) => setQuickRemark({ ...quickRemark, message: e.target.value })} placeholder="Enter remark message..." className="w-full p-2 border rounded-lg" />
            <input type="datetime-local" value={quickRemark.scheduled_at} onChange={(e) => setQuickRemark({ ...quickRemark, scheduled_at: e.target.value })} className="w-full p-2 border rounded-lg" />
            <div className="flex justify-end gap-2"><button type="submit" className="px-4 py-2 bg-[#155DFC] text-white rounded-lg font-semibold">Save Remark</button></div>
          </form>
        </div>
      )}

      {/* Walk-in Info Modal */}
      {showWalkin && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowWalkin(false)}>
          <form onSubmit={handleWalkin} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm">Add Walk-in Visitor</h3>
              <button type="button" onClick={() => setShowWalkin(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div><label className="block font-semibold mb-1">Visitor Name *</label><input required value={walkinForm.name} onChange={(e) => setWalkinForm({ ...walkinForm, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" /></div>
            <div><label className="block font-semibold mb-1">Phone *</label><input required value={walkinForm.phone} onChange={(e) => setWalkinForm({ ...walkinForm, phone: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" /></div>
            <div><label className="block font-semibold mb-1">Looking For</label><input value={walkinForm.bhk} onChange={(e) => setWalkinForm({ ...walkinForm, bhk: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" /></div>
            <div><label className="block font-semibold mb-1">Notes</label><textarea rows={2} value={walkinForm.additional_requirements} onChange={(e) => setWalkinForm({ ...walkinForm, additional_requirements: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowWalkin(false)} className="px-3 py-1.5 border border-slate-200 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-1.5 bg-[#155DFC] text-white rounded-lg font-semibold">Save Walk-in</button>
            </div>
          </form>
        </div>
      )}

      {/* Date & Time / Updated Date Header Filter Popover */}
      {dateMenu && (
        <div className="fixed inset-0 z-50" onClick={() => setDateMenu(null)}>
          <div
            className="fixed w-72 bg-white rounded-xl border border-slate-200 shadow-xl p-3.5 space-y-3 text-xs"
            style={{ top: dateMenu.top, left: dateMenu.left }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#155DFC]" />
                {dateMenu.key === 'created_at' ? 'Date & Time Filter' : 'Updated Date Filter'}
              </span>
              <button type="button" onClick={() => setDateMenu(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Sort Order</div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'desc', label: 'Newest First' },
                  { id: 'asc', label: 'Oldest First' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraftDate((d) => ({ ...d, sortDir: opt.id }))}
                    className={`px-2.5 py-1.5 rounded-lg border font-semibold transition ${
                      draftDate.sortDir === opt.id ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Filter by Date</div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'all', label: 'All Dates' },
                  { id: 'today', label: 'Today' },
                  { id: 'yesterday', label: 'Yesterday' },
                  { id: 'last7', label: 'Last 7 Days' },
                  { id: 'last30', label: 'Last 30 Days' },
                  { id: 'thisMonth', label: 'This Month' },
                  { id: 'custom', label: 'Custom' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setDraftDate((d) => ({ ...d, preset: p.id }))}
                    className={`px-2.5 py-1.5 rounded-lg border font-medium text-left flex items-center justify-between transition ${
                      p.id === 'custom' ? 'col-span-2' : ''
                    } ${
                      draftDate.preset === p.id ? 'border-[#155DFC] bg-blue-50 text-[#155DFC] font-semibold' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{p.label}</span>
                    {draftDate.preset === p.id && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            </div>

            {draftDate.preset === 'custom' && (
              <div className="grid grid-cols-2 gap-2 pt-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">From Date</label>
                  <input
                    type="date"
                    value={draftDate.from}
                    onChange={(e) => setDraftDate((d) => ({ ...d, from: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-[11px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">To Date</label>
                  <input
                    type="date"
                    value={draftDate.to}
                    onChange={(e) => setDraftDate((d) => ({ ...d, to: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-[11px]"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => clearDatePopover(dateMenu.key)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={applyDatePopover}
                className="px-4 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Call & Log Call Modal */}
      {callLead && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setCallLead(null)}>
          <form onSubmit={submitCallLog} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3.5 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Call {callLead.name}</h3>
                  <div className="text-[11px] text-slate-500">+91-{callLead.phone}</div>
                </div>
              </div>
              <button type="button" onClick={() => setCallLead(null)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>

            <div className="flex items-center gap-2 bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5">
              <a
                href={`tel:+91${callLead.phone}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
              >
                <Phone className="w-3.5 h-3.5" /> Dial +91-{callLead.phone}
              </a>
              <button
                type="button"
                onClick={() => { navigator.clipboard.writeText(`+91${callLead.phone}`); notify('Number copied!'); }}
                className="px-3 py-2 rounded-lg border border-emerald-200 bg-white text-slate-700 font-semibold inline-flex items-center gap-1 hover:bg-slate-50"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Call Outcome</label>
              <div className="grid grid-cols-3 gap-1.5">
                {['Answered', 'Not Answered', 'Busy'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setCallForm((f) => ({ ...f, status: st }))}
                    className={`py-1.5 rounded-lg border font-semibold ${
                      callForm.status === st ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {callForm.status === 'Answered' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Duration (seconds)</label>
                  <input
                    type="number"
                    min={0}
                    value={callForm.duration_seconds}
                    onChange={(e) => setCallForm((f) => ({ ...f, duration_seconds: e.target.value }))}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Next Stage</label>
                  <select
                    value={callForm.after_stage}
                    onChange={(e) => setCallForm((f) => ({ ...f, after_stage: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                  >
                    {['Fresh Lead', 'Contacted', 'Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation', 'Cold Leads', 'Sales', 'Rejected'].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Call Notes</label>
              <textarea
                rows={2}
                value={callForm.notes}
                onChange={(e) => setCallForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Discussed budget, site visit availability..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setCallLead(null)} className="px-3.5 py-1.5 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-1.5 bg-[#155DFC] text-white rounded-lg font-semibold hover:bg-blue-700">Save Call Log</button>
            </div>
          </form>
        </div>
      )}

      {/* Antoc WhatsApp Quick Chat Modal */}
      {waLead && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setWaLead(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3 bg-[#155DFC] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="font-bold text-sm">Antoc WhatsApp • {waLead.name}</div>
                  <div className="text-[11px] text-blue-100">+91-{waLead.phone}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/91${String(waLead.phone || '').replace(/\D/g, '').slice(-10)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2 py-1 rounded bg-emerald-500 text-white text-[10px] font-semibold inline-flex items-center gap-1 hover:bg-emerald-600"
                  title="Open Original WhatsApp"
                >
                  Original WA <ExternalLink className="w-3 h-3" />
                </a>
                <button type="button" onClick={() => setWaLead(null)} className="text-white/80 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-50 max-h-52 overflow-y-auto space-y-2 border-b border-slate-100">
              {waMsgs.length === 0 ? (
                <div className="text-center text-slate-400 py-5">No Antoc WhatsApp messages yet. Send a message or template below.</div>
              ) : (
                waMsgs.map((m, i) => (
                  <div key={m.id || i} className={`flex ${m.sender === 'agent' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[82%] px-3 py-2 rounded-xl ${m.sender === 'agent' ? 'bg-[#155DFC] text-white' : 'bg-white border border-slate-200 text-slate-800'}`}>
                      <div className="whitespace-pre-wrap">{m.body}</div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {waTemplates.length > 0 && (
              <div className="px-3 pt-2.5 flex items-center gap-1.5 overflow-x-auto">
                <span className="text-[10px] font-bold uppercase text-slate-400 shrink-0">Templates:</span>
                {waTemplates.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWaInput((t.body_text || '').replace('{{1}}', waLead.name).replace('{{2}}', waLead.project_name || waLead.bhk || 'Property'))}
                    className="px-2 py-1 rounded-full bg-blue-50 text-[#155DFC] font-semibold text-[10px] whitespace-nowrap hover:bg-blue-100"
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={sendAntocWhatsapp} className="p-3 space-y-2.5">
              <textarea
                rows={3}
                value={waInput}
                onChange={(e) => setWaInput(e.target.value)}
                placeholder="Type Antoc WhatsApp message..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#155DFC]"
              />
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => { setWaLead(null); navigate('/dashboard/whatsapp'); }}
                  className="text-[#155DFC] font-semibold hover:underline"
                >
                  Open Full WhatsApp Suite →
                </button>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setWaLead(null)} className="px-3 py-1.5 border border-slate-200 rounded-lg font-semibold">Close</button>
                  <button type="submit" disabled={waSending} className="px-4 py-1.5 bg-[#155DFC] text-white rounded-lg font-semibold inline-flex items-center gap-1.5 hover:bg-blue-700 disabled:opacity-50">
                    <Send className="w-3.5 h-3.5" /> {waSending ? 'Sending...' : 'Send via Antoc WA'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Column Header Filter Popover: Priority, Source, BHK, Price, Staff, Status */}
      {colMenu && (
        <div className="fixed inset-0 z-50" onClick={() => setColMenu(null)}>
          <div
            className="fixed w-64 bg-white rounded-xl border border-slate-200 shadow-xl p-3 space-y-2.5 text-xs"
            style={{ top: colMenu.top, left: colMenu.left }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-[#155DFC]" />
                {colMenu.key === 'priority' && 'Filter Priority'}
                {colMenu.key === 'source' && 'Filter Source'}
                {colMenu.key === 'bhk' && 'Filter BHK'}
                {colMenu.key === 'price' && 'Filter & Sort Price'}
                {colMenu.key === 'staff_name' && 'Filter Staff'}
                {colMenu.key === 'stage' && 'Filter Status'}
              </span>
              <button type="button" onClick={() => setColMenu(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {colMenu.key === 'priority' && (
              <div className="space-y-1">
                {[
                  { value: 'All', label: 'All Priorities', dot: 'bg-slate-300' },
                  { value: 'High', label: 'High', dot: 'bg-rose-500' },
                  { value: 'Medium', label: 'Medium', dot: 'bg-amber-400' },
                  { value: 'Low', label: 'Low', dot: 'bg-emerald-500' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => { setPriority(opt.value); setColMenu(null); }}
                    className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between transition ${
                      priority === opt.value ? 'bg-blue-50 text-[#155DFC] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                      {opt.label}
                    </span>
                    {priority === opt.value && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}

            {colMenu.key === 'source' && (
              <div className="max-h-60 overflow-y-auto space-y-1 pr-0.5">
                {['All', ...filterSourceOptions].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => { setSource(s); setColMenu(null); }}
                    className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-left transition ${
                      source === s ? 'bg-blue-50 text-[#155DFC] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{s === 'All' ? 'All Sources' : s}</span>
                    {source === s && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}

            {colMenu.key === 'bhk' && (
              <div className="max-h-60 overflow-y-auto grid grid-cols-2 gap-1.5 pr-0.5">
                {['All', ...filterBhkOptions].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => { setBhkFilter(b); setPage(1); setColMenu(null); }}
                    className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between transition ${
                      b === 'All' ? 'col-span-2' : ''
                    } ${
                      bhkFilter === b ? 'border-[#155DFC] bg-blue-50 text-[#155DFC] font-semibold' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{b === 'All' ? 'All BHK / Types' : b}</span>
                    {bhkFilter === b && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}

            {colMenu.key === 'staff_name' && (
              <div className="max-h-60 overflow-y-auto space-y-1 pr-0.5">
                {[
                  { id: 'All', name: 'All Staff' },
                  { id: 'UNASSIGNED', name: 'Unassigned' },
                  ...staffList.map((s) => ({ id: String(s.id), name: s.name })),
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { setStaffId(s.id); setPage(1); setColMenu(null); }}
                    className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-left transition ${
                      String(staffId) === String(s.id) ? 'bg-blue-50 text-[#155DFC] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{s.name}</span>
                    {String(staffId) === String(s.id) && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}

            {colMenu.key === 'stage' && (
              <div className="max-h-60 overflow-y-auto space-y-1 pr-0.5">
                {['All', ...filterStatusOptions].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => { setStatusColFilter(st); setPage(1); setColMenu(null); }}
                    className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-left transition ${
                      statusColFilter === st ? 'bg-blue-50 text-[#155DFC] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{st === 'All' ? 'All Statuses' : st}</span>
                    {statusColFilter === st && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}

            {colMenu.key === 'price' && (
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Sort Price</div>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'none', label: 'Default' },
                      { id: 'asc', label: 'Low → High' },
                      { id: 'desc', label: 'High → Low' },
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setDraftPrice((p) => ({ ...p, sort: s.id }))}
                        className={`py-1.5 px-1.5 rounded-lg border font-semibold text-[11px] transition ${
                          draftPrice.sort === s.id ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Budget Range</div>
                  <div className="space-y-1">
                    {[
                      { id: 'all', label: 'All Prices' },
                      { id: 'under50l', label: 'Under ₹50 Lakh' },
                      { id: '50lto1cr', label: '₹50 Lakh – ₹1 Cr' },
                      { id: '1crto2cr', label: '₹1 Cr – ₹2 Cr' },
                      { id: 'above2cr', label: 'Above ₹2 Cr' },
                      { id: 'custom', label: 'Custom Range' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftPrice((p) => ({ ...p, preset: opt.id }))}
                        className={`w-full px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-left transition ${
                          draftPrice.preset === opt.id ? 'border-[#155DFC] bg-blue-50 text-[#155DFC] font-semibold' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {draftPrice.preset === opt.id && <Check className="w-3 h-3" />}
                      </button>
                    ))}
                  </div>
                </div>

                {draftPrice.preset === 'custom' && (
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">Min (₹)</label>
                      <input
                        type="number"
                        placeholder="e.g. 5000000"
                        value={draftPrice.min}
                        onChange={(e) => setDraftPrice((p) => ({ ...p, min: e.target.value }))}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">Max (₹)</label>
                      <input
                        type="number"
                        placeholder="e.g. 12000000"
                        value={draftPrice.max}
                        onChange={(e) => setDraftPrice((p) => ({ ...p, max: e.target.value }))}
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white text-[11px]"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => { setPriceFilter({ preset: 'all', min: '', max: '', sort: 'none' }); setPage(1); setColMenu(null); }}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPriceFilter({ ...draftPrice }); setPage(1); setColMenu(null); }}
                    className="px-3.5 py-1 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
