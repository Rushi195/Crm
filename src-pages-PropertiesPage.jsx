import React, { useEffect, useState } from 'react';
import {
  Plus, Search, Sparkles, Lock, Unlock, ExternalLink, Share2, X, History,
  Upload, Download, Edit3, Trash2, Phone, Copy, Settings, Palette, SlidersHorizontal,
  Shield, RotateCcw, ArrowLeft, FileText
} from 'lucide-react';
import Layout from '../components/Layout';
import { api, downloadTextFile, formatINR, parseJson, uploadFile } from '../lib/api';
import { useAuth } from '../context/AuthContext';

function maskPhone(p) {
  const s = String(p || '').replace(/\D/g, '');
  if (s.length < 6) return p || '—';
  return `${s.slice(0, 2)}******${s.slice(-2)}`;
}

export default function PropertiesPage() {
  const { notify } = useAuth();
  const [properties, setProperties] = useState([]);
  const [search, setSearch] = useState('');
  const [listingFilter, setListingFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Slide-over drawer
  const [activeProp, setActiveProp] = useState(null);
  const [drawerTab, setDrawerTab] = useState('details'); // 'details' | 'leads'
  const [matchingLeads, setMatchingLeads] = useState([]);
  const [showLockHist, setShowLockHist] = useState(false);

  // Add / Edit Property Modal
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState(null);
  const [showAiFill, setShowAiFill] = useState(false);
  const [aiText, setAiText] = useState('');
  const [areaUnit, setAreaUnit] = useState('sqft');
  const [form, setForm] = useState({
    title: '', property_by: 'Owner', owner_name: '', owner_phone: '', listing_type: 'Sell',
    construction_status: 'Ready to Move', category: 'Residential', property_type: 'Flat',
    furnishing: 'Semi-furnished', bhk: '2 BHK', wing: '', unit_number: '', description: '',
    city: 'Ahmedabad', availability_status: 'Active', area_name: '', area_sqft: '',
    landmark: '', facing: '', parking: '1 Covered', price: '', locked_fields: [], images: [],
  });

  // Bulk Property Upload Modal
  const [showBulk, setShowBulk] = useState(false);
  const [bulkRows, setBulkRows] = useState([]);
  const [bulkFilename, setBulkFilename] = useState('');

  const load = async () => {
    const res = await api(`/properties?search=${encodeURIComponent(search)}&listing_type=${listingFilter}&category=${categoryFilter}`);
    setProperties(res.properties || []);
    setPage(1);
  };

  useEffect(() => { load(); }, [search, listingFilter, categoryFilter]);

  const openAdd = () => {
    setEditId(null);
    setAreaUnit('sqft');
    setForm({
      title: '', property_by: 'Owner', owner_name: '', owner_phone: '', listing_type: 'Sell',
      construction_status: 'Ready to Move', category: 'Residential', property_type: 'Flat',
      furnishing: 'Semi-furnished', bhk: '2 BHK', wing: '', unit_number: '', description: '',
      city: 'Ahmedabad', availability_status: 'Active', area_name: '', area_sqft: '',
      landmark: '', facing: '', parking: '1 Covered', price: '', locked_fields: [], images: [],
    });
    setShowAdd(true);
  };

  const openEdit = (p) => {
    setEditId(p.id);
    setAreaUnit('sqft');
    setForm({
      title: p.title, property_by: p.property_by || 'Owner', owner_name: p.owner_name || '', owner_phone: p.owner_phone || '',
      listing_type: p.listing_type || 'Sell', construction_status: p.construction_status || 'Ready to Move',
      category: p.category || 'Residential', property_type: p.property_type || 'Flat',
      furnishing: p.furnishing || 'Semi-furnished', bhk: p.bhk || '2 BHK', wing: p.wing || '', unit_number: p.unit_number || '',
      description: p.description || '', city: p.city || 'Ahmedabad', availability_status: p.availability_status || 'Active',
      area_name: p.area_name || '', area_sqft: p.area_sqft || '', landmark: p.landmark || '',
      facing: p.facing || '', parking: p.parking || '1 Covered', price: p.price || '',
      locked_fields: parseJson(p.locked_fields_json, []), images: parseJson(p.images_json, []),
    });
    setShowAdd(true);
  };

  const openDrawer = async (p) => {
    setActiveProp(p);
    setDrawerTab('details');
    setShowLockHist(false);
    const res = await api(`/properties/${p.id}/matching-leads`);
    setMatchingLeads(res.matches || []);
  };

  const toggleLock = async (propId, field) => {
    const res = await api(`/properties/${propId}/toggle-lock`, { method: 'POST', body: { field } });
    notify(`Field "${field}" lock updated`);
    setActiveProp((prev) => prev ? { ...prev, locked_fields_json: JSON.stringify(res.lockedFields), lock_history_json: JSON.stringify(res.lockHistory) } : prev);
    load();
  };

  const handleAiFill = async () => {
    if (!aiText.trim()) return;
    const parsed = await api('/properties/extract', { method: 'POST', body: { text: aiText } });
    setForm((f) => ({ ...f, ...parsed }));
    notify('Property fields filled from text — review and save.');
    setShowAiFill(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        area_sqft: areaUnit === 'sqyd' && form.area_sqft ? Math.round(Number(form.area_sqft) * 9) : form.area_sqft,
      };
      if (editId) {
        await api(`/properties/${editId}`, { method: 'PUT', body: payload });
        notify('Property updated!');
      } else {
        await api('/properties', { method: 'POST', body: payload });
        notify('Property added successfully!');
      }
      setShowAdd(false);
      load();
    } catch (err) { notify(err.message, 'error'); }
  };

  const handleBulkCsv = (file) => {
    if (!file) return;
    setBulkFilename(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const lines = String(ev.target.result || '').split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return notify('CSV must include header & at least 1 property', 'error');
      const hdr = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const parsed = lines.slice(1).map((line) => {
        const vals = line.split(',');
        const obj = {};
        hdr.forEach((h, i) => { obj[h] = (vals[i] || '').trim(); });
        return obj;
      });
      setBulkRows(parsed);
    };
    reader.readAsText(file);
  };

  const submitBulk = async () => {
    const res = await api('/properties/bulk', { method: 'POST', body: { rows: bulkRows, filename: bulkFilename } });
    notify(`Imported ${res.imported} properties!`);
    setShowBulk(false);
    setBulkRows([]);
    load();
  };

  const exportCsv = () => {
    const hdr = 'title,location,phone,area_sqft,price,for,property_by,type,furnishing';
    const body = properties.map((p) => `${p.title},"${p.area_name}, ${p.city}",${p.owner_phone},${p.area_sqft || ''},${p.price || ''},${p.listing_type},${p.property_by},${p.category},${p.furnishing}`).join('\n');
    downloadTextFile('antoc_properties.csv', `${hdr}\n${body}`);
    notify('Properties exported!');
  };

  const paged = properties.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(properties.length / pageSize));

  return (
    <Layout title="Properties">
      <div className="space-y-3">
        {/* Toolbar matching 1080p Properties video */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 flex-1">
              <div className="relative w-64 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search properties..." className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-[#155DFC]" />
              </div>
              <button onClick={() => setShowFilters((v) => !v)} title="Column & Filter Options" className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
                <Settings className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setShowBulk(true)} title="Bulk upload" className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
              </button>
              <button onClick={exportCsv} title="Download CSV" className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
                <Download className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setListingFilter((l) => l === 'All' ? 'Sell' : l === 'Sell' ? 'Rent' : 'All')} title={`Filter: ${listingFilter}`} className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
                <Palette className="w-3.5 h-3.5" />
              </button>
              <button onClick={openAdd} title="Add Property" className="p-2 rounded-lg bg-[#155DFC] text-white hover:bg-blue-700">
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setShowFilters((v) => !v)} title="Filters" className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {selectedIds.length > 0 && (
              <button onClick={() => { navigator.clipboard.writeText(selectedIds.map((id) => `${window.location.origin}/property/${id}`).join('\n')); notify(`Copied ${selectedIds.length} property link(s) for WhatsApp!`); setSelectedIds([]); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                <Share2 className="w-3.5 h-3.5" /> Share on WhatsApp ({selectedIds.length})
              </button>
            )}
          </div>

          {showFilters && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
              <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
                {['All', 'Sell', 'Rent'].map((t) => (
                  <button key={t} onClick={() => setListingFilter(t)} className={`px-3 py-1 rounded-md font-medium ${listingFilter === t ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600'}`}>{t}</button>
                ))}
              </div>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-lg">
                <option value="All">All Categories</option><option>Residential</option><option>Commercial</option><option>Land/Plot</option><option>Industrial</option>
              </select>
            </div>
          )}
        </div>

        {/* Properties Table matching 1080p video */}
        <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="px-3 py-3 w-8"><input type="checkbox" checked={paged.length > 0 && paged.every((p) => selectedIds.includes(p.id))} onChange={(e) => setSelectedIds(e.target.checked ? paged.map((p) => p.id) : [])} /></th>
                  <th className="px-3 py-3">#</th>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Area (Sq Ft)</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">For</th>
                  <th className="px-4 py-3">Property By</th>
                  <th className="px-4 py-3 text-right sticky right-0 bg-slate-50/95 border-l border-slate-100">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paged.map((p, idx) => {
                  const imgs = parseJson(p.images_json, []);
                  const locked = parseJson(p.locked_fields_json, []);
                  const isSale = p.listing_type === 'Sell' || p.listing_type === 'Sale';
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 cursor-pointer" onClick={() => openDrawer(p)}>
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => setSelectedIds((ids) => ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id])} />
                      </td>
                      <td className="px-3 py-3 text-slate-500">{(page - 1) * pageSize + idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <img src={imgs[0] || '/images/prop-flat.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/prop-flat.svg'; }} alt="" className="w-9 h-9 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-100" />
                          <div>
                            <div className="font-semibold text-slate-900 flex items-center gap-1">
                              <span>{p.title}</span>
                              {locked.length > 0 && <Lock className="w-3 h-3 text-amber-500" title="Has locked fields" />}
                            </div>
                            <div className="text-[11px] text-slate-400">{p.wing || p.bhk || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.area_name || p.city || '—'}</td>
                      <td className="px-4 py-3 text-slate-600 font-mono text-[11px]">{maskPhone(p.owner_phone)}</td>
                      <td className="px-4 py-3">
                        {p.area_sqft ? (
                          <div>
                            <div className="font-medium text-slate-800">{Number(p.area_sqft).toLocaleString('en-IN')} sq.ft</div>
                            <div className="text-[10px] text-slate-400">{Math.round(Number(p.area_sqft) / 9).toLocaleString('en-IN')} sq.yd</div>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{p.price ? formatINR(p.price) : '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isSale ? 'bg-orange-50 text-orange-700' : 'bg-amber-50 text-amber-700'}`}>
                          {isSale ? 'Sale' : 'Rent'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{p.property_by || 'Owner'}</td>
                      <td className="px-4 py-3 text-right sticky right-0 bg-white border-l border-slate-100 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="grid grid-cols-2 gap-1 w-14 ml-auto">
                          <button onClick={() => openEdit(p)} className="p-1 rounded hover:bg-slate-100 text-slate-600 flex justify-center" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                          <a href={`tel:+91${p.owner_phone}`} className="p-1 rounded hover:bg-slate-100 text-slate-600 flex justify-center" title="Call Owner"><Phone className="w-3.5 h-3.5" /></a>
                          <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/property/${p.id}`); notify('Property link copied!'); }} className="p-1 rounded hover:bg-slate-100 text-slate-600 flex justify-center" title="Copy Link"><Copy className="w-3.5 h-3.5" /></button>
                          <a href={`/property/${p.id}`} target="_blank" rel="noreferrer" className="p-1 rounded hover:bg-blue-50 text-[#155DFC] flex justify-center" title="View Microsite"><ExternalLink className="w-3.5 h-3.5" /></a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-3">
            <span>{properties.length === 0 ? '0' : `${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, properties.length)}`} of {properties.length} items</span>
            <div className="flex items-center gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-2 py-1 rounded border border-slate-200 disabled:opacity-40">&lt;</button>
              <button className="w-7 h-7 rounded-lg bg-[#155DFC] text-white font-semibold">{page}</button>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-2 py-1 rounded border border-slate-200 disabled:opacity-40">&gt;</button>
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="ml-2 px-2 py-1 border border-slate-200 rounded-lg bg-white">
                <option value={20}>20 / page</option>
                <option value={50}>50 / page</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Right Slide-Over Drawer (Matches PDF Page 100) */}
      {activeProp && (
        <div className="fixed inset-0 z-50 bg-black/30 flex justify-end" onClick={() => setActiveProp(null)}>
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">{activeProp.title}</h3>
                <p className="text-xs text-slate-500">📍 {activeProp.area_name || activeProp.city}</p>
              </div>
              <button onClick={() => setActiveProp(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <div className="flex border-b border-slate-200 px-4 text-xs font-semibold gap-5">
              <button onClick={() => setDrawerTab('details')} className={`py-2.5 border-b-2 ${drawerTab === 'details' ? 'border-[#155DFC] text-[#155DFC]' : 'border-transparent text-slate-500'}`}>Property Details</button>
              <button onClick={() => setDrawerTab('leads')} className={`py-2.5 border-b-2 ${drawerTab === 'leads' ? 'border-[#155DFC] text-[#155DFC]' : 'border-transparent text-slate-500'}`}>Matching Leads ({matchingLeads.length})</button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              {drawerTab === 'details' ? (
                <>
                  <img src={parseJson(activeProp.images_json, [])[0] || '/images/prop-flat.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/prop-flat.svg'; }} alt="" className="w-full h-44 object-cover rounded-xl" />
                  <div className="space-y-2">
                    {[
                      ['PROPERTY TITLE', activeProp.title, 'title'],
                      ['LISTING TYPE', activeProp.listing_type, 'listing_type'],
                      ['PRICE', formatINR(activeProp.price), 'price'],
                      ['BHK & FURNISHING', `${activeProp.bhk} • ${activeProp.furnishing}`, 'bhk'],
                      ['WING / UNIT', `${activeProp.wing || '—'} / ${activeProp.unit_number || '—'}`, 'unit_number'],
                      ['AREA', `${activeProp.area_name || '—'} (${activeProp.area_sqft || 0} sq.ft / ${Math.round((activeProp.area_sqft || 0) / 9)} sq.yd)`, 'area'],
                      ['OWNER / CONTACT', `${activeProp.owner_name} (${activeProp.owner_phone})`, 'owner_phone'],
                    ].map(([label, val, key]) => {
                      const locked = parseJson(activeProp.locked_fields_json, []).includes(key);
                      return (
                        <div key={key} className="flex items-center justify-between py-2 border-b border-slate-100">
                          <div>
                            <div className="text-[10px] text-slate-400 font-semibold">{label}</div>
                            <div className="font-semibold text-slate-800">{val}</div>
                          </div>
                          <button onClick={() => toggleLock(activeProp.id, key)} className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1 ${locked ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600'}`}>
                            {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                            {locked ? 'Locked' : 'Lock'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {showLockHist && (
                    <div className="bg-slate-50 p-3 rounded-lg space-y-1.5 border border-slate-200">
                      <div className="font-bold text-slate-700 mb-1">Field Lock Audit History</div>
                      {parseJson(activeProp.lock_history_json, []).length === 0 ? (
                        <div className="text-slate-400">No lock events recorded yet.</div>
                      ) : parseJson(activeProp.lock_history_json, []).map((h, i) => (
                        <div key={i} className="flex justify-between text-[11px]">
                          <span><b>{h.field}</b> {h.action} by {h.by}</span>
                          <span className="text-slate-400">{h.at}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  {matchingLeads.map((m) => (
                    <div key={m.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{m.name}</div>
                          <div className="text-slate-500">Assigned to: {m.staff_name || 'Unassigned'}</div>
                        </div>
                        <div className="text-right">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] text-[10px] font-bold uppercase">{m.stage}</span>
                          <div className="text-rose-600 font-bold mt-1">{m.matchPct}% match <span className="text-[10px] text-slate-400 font-normal">(optional fields)</span></div>
                        </div>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-lg space-y-1 text-[11px]">
                        <div className="font-bold text-slate-700">✓ MANDATORY FIELDS</div>
                        {m.mandatoryChecks.map((c) => (
                          <div key={c.label} className="flex justify-between">
                            <span>{c.label}:</span>
                            <span className={c.matched ? 'text-emerald-600 font-semibold' : 'text-rose-500'}>{c.matched ? '✓ Matched' : '× Not Matched'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 flex items-center gap-2">
              <button onClick={() => { setActiveProp(null); openEdit(activeProp); }} className="flex-1 py-2 rounded-lg bg-[#155DFC] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5" /> Edit Property
              </button>
              <button onClick={() => setShowLockHist((s) => !s)} className="px-3 py-2 rounded-lg border border-slate-200 font-semibold text-xs inline-flex items-center gap-1">
                <History className="w-3.5 h-3.5" /> View lock history
              </button>
              <a href={`/property/${activeProp.id}`} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-rose-500 text-white" title="Open Public Property Micro-Site">
                <Shield className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Property Upload Modal */}
      {showBulk && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowBulk(false)}>
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b">
              <h3 className="font-bold text-base">Bulk Property Upload</h3>
              <button onClick={() => setShowBulk(false)}><X className="w-4 h-4" /></button>
            </div>
            <button onClick={() => downloadTextFile('antoc_sample_properties.csv', 'title,listing_type,category,property_type,bhk,furnishing,city,area_name,area_sqft,price,owner_name,owner_phone\n3 BHK Flat in Satellite,Sell,Residential,Flat,3 BHK,Semi-furnished,Ahmedabad,Satellite,1800,12000000,Rajesh,9876543210')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold">
              <Download className="w-3.5 h-3.5" /> Download Sample
            </button>
            <input type="file" accept=".csv" onChange={(e) => handleBulkCsv(e.target.files?.[0])} className="block w-full border p-3 rounded-xl" />
            {bulkRows.length > 0 && <div className="text-emerald-600 font-bold">✓ {bulkRows.length} properties ready from {bulkFilename}</div>}
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowBulk(false)} className="px-3 py-1.5 border rounded-lg">Cancel</button>
              <button disabled={bulkRows.length === 0} onClick={submitBulk} className="px-4 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold disabled:opacity-40">Import Properties</button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Property Modal matching 1080p video */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setShowAdd(false)} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold inline-flex items-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <div>
                  <h3 className="font-bold text-slate-900">{editId ? 'Edit Property' : 'Add Property'}</h3>
                  <p className="text-[11px] text-slate-500">Add new property and reach more buyers</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowAiFill((s) => !s)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" /> Fill from text
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              {showAiFill && (
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2">
                  <div className="font-bold text-indigo-900 flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> Fill property from text</div>
                  <textarea rows={2} value={aiText} onChange={(e) => setAiText(e.target.value)} placeholder="Paste property details — e.g. 3 BHK flat in Satellite, 1800 sqft, 1.2 Cr, owner Rajesh 9876543210" className="w-full p-2.5 rounded-lg border border-indigo-200 bg-white" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setShowAiFill(false)} className="px-3 py-1 border rounded-lg bg-white">Cancel</button>
                    <button type="button" onClick={handleAiFill} className="px-3 py-1 rounded-lg bg-[#155DFC] text-white font-semibold">Fill form</button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 font-bold text-slate-800">
                <FileText className="w-4 h-4 text-[#155DFC]" />
                <div>
                  <div>Property information</div>
                  <div className="text-[11px] font-normal text-slate-400">Owner, details, location, media &amp; more</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-3">
                <div className="flex items-center gap-1.5 text-[#155DFC] font-bold">
                  <Shield className="w-4 h-4" /> Secure Information
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><label className="block font-semibold mb-1">Property By</label><select value={form.property_by} onChange={(e) => setForm({ ...form, property_by: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200 bg-white"><option>Owner</option><option>Broker</option></select></div>
                  <div>
                    <label className="block font-semibold mb-1">Availability Status</label>
                    <select value={form.availability_status} onChange={(e) => setForm({ ...form, availability_status: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200 bg-white">
                      <option>Active</option><option>Sold</option><option>On Hold</option>
                    </select>
                  </div>
                  <div><label className="block font-semibold mb-1">Owner Name *</label><input value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200 bg-white" /></div>
                  <div><label className="block font-semibold mb-1">Owner Number *</label><input value={form.owner_phone} onChange={(e) => setForm({ ...form, owner_phone: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200 bg-white" /></div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2"><label className="block font-semibold mb-1">Title / Name *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., 3 BHK flat in Satellite" className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div>
                  <label className="block font-semibold mb-1">Listing Type</label>
                  <div className="flex gap-2">
                    {['Sell', 'Rent'].map((t) => (
                      <button key={t} type="button" onClick={() => setForm({ ...form, listing_type: t })} className={`flex-1 py-2 rounded-lg border font-semibold ${form.listing_type === t ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200'}`}>{t}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Construction Status</label>
                  <div className="flex gap-2">
                    {['Under Construction', 'Ready to Move'].map((t) => (
                      <button key={t} type="button" onClick={() => setForm({ ...form, construction_status: t })} className={`flex-1 py-2 rounded-lg border font-semibold ${form.construction_status === t ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200'}`}>{t}</button>
                    ))}
                  </div>
                </div>
                <div><label className="block font-semibold mb-1">Category</label><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200"><option>Residential</option><option>Commercial</option><option>Land/Plot</option><option>Industrial</option></select></div>
                <div><label className="block font-semibold mb-1">Property Type</label><input value={form.property_type} onChange={(e) => setForm({ ...form, property_type: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div><label className="block font-semibold mb-1">BHK</label><input value={form.bhk} onChange={(e) => setForm({ ...form, bhk: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div><label className="block font-semibold mb-1">Furnishing</label><select value={form.furnishing} onChange={(e) => setForm({ ...form, furnishing: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200"><option>Unfurnished</option><option>Semi-furnished</option><option>Furnished</option></select></div>
                <div><label className="block font-semibold mb-1">Wing</label><input value={form.wing} onChange={(e) => setForm({ ...form, wing: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div><label className="block font-semibold mb-1">Unit Number</label><input value={form.unit_number} onChange={(e) => setForm({ ...form, unit_number: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div><label className="block font-semibold mb-1">City</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div><label className="block font-semibold mb-1">Area / Locality</label><input value={form.area_name} onChange={(e) => setForm({ ...form, area_name: e.target.value })} placeholder="e.g., Satellite" className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold">Area ({areaUnit === 'sqyd' ? 'Sq. Yards' : 'Sq. Ft.'})</label>
                    <div className="flex gap-1 text-[10px]">
                      {[['sqft', 'Sq Ft'], ['sqyd', 'Sq Yards']].map(([u, lbl]) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => {
                            if (u === areaUnit) return;
                            const cur = Number(form.area_sqft || 0);
                            const converted = cur ? (u === 'sqyd' ? Math.round(cur / 9) : Math.round(cur * 9)) : '';
                            setAreaUnit(u);
                            setForm({ ...form, area_sqft: converted });
                          }}
                          className={`px-1.5 py-0.5 rounded font-semibold ${areaUnit === u ? 'bg-[#155DFC] text-white' : 'bg-slate-100 text-slate-600'}`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input type="number" value={form.area_sqft} onChange={(e) => setForm({ ...form, area_sqft: e.target.value })} placeholder={areaUnit === 'sqyd' ? 'e.g., 150 sq.yd' : 'e.g., 1350 sq.ft'} className="w-full p-2 rounded-lg border border-slate-200" />
                  {Number(form.area_sqft) > 0 && (
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {areaUnit === 'sqyd'
                        ? `≈ ${(Number(form.area_sqft) * 9).toLocaleString('en-IN')} sq.ft`
                        : `≈ ${Math.round(Number(form.area_sqft) / 9).toLocaleString('en-IN')} sq.yd`}
                    </div>
                  )}
                </div>
                <div><label className="block font-semibold mb-1">Price (₹)</label><input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="e.g., 8500000" className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div><label className="block font-semibold mb-1">Facing Direction</label><input value={form.facing} onChange={(e) => setForm({ ...form, facing: e.target.value })} placeholder="North / East" className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div><label className="block font-semibold mb-1">Parking</label><input value={form.parking} onChange={(e) => setForm({ ...form, parking: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div className="sm:col-span-2"><label className="block font-semibold mb-1">Description</label><textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Property Images</label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50 font-semibold">
                    <Upload className="w-3.5 h-3.5" /> Upload Image
                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const u = await uploadFile(f); setForm({ ...form, images: [...(form.images || []), u.url] }); notify('Image uploaded!'); } }} />
                  </label>
                  {(form.images || []).length > 0 && <span className="ml-2 text-emerald-600 font-semibold">{form.images.length} image(s) attached</span>}
                </div>
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                <button type="button" onClick={openAdd} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-rose-200 text-rose-600 font-semibold">
                  <RotateCcw className="w-3.5 h-3.5" /> Clear All
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg border border-slate-200">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-lg bg-[#155DFC] text-white font-semibold">{editId ? 'Save Changes' : 'Add Property'}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
