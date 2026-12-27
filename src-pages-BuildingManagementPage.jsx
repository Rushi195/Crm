import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus, ArrowLeft, Search, X, Trash2, Share2, Upload, Building2, Layers, List,
  MessageSquare, SlidersHorizontal, FilePlus2, Download, CheckCircle2, Clock, Home, MapPin, Phone, User
} from 'lucide-react';
import Layout from '../components/Layout';
import { api, downloadTextFile, formatINR, parseJson, uploadFile } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function BuildingManagementPage() {
  const { notify } = useAuth();
  const [buildings, setBuildings] = useState([]);
  const [viewType, setViewType] = useState('cards'); // 'cards' | 'table'
  const [search, setSearch] = useState('');

  // Selected Building Inventory Matrix
  const [selected, setSelected] = useState(null);
  const [units, setUnits] = useState([]);
  const [wingFilter, setWingFilter] = useState('All');
  const [floorFilter, setFloorFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [detailView, setDetailView] = useState('floor'); // 'floor' | 'building' | 'list'
  const [unitSearch, setUnitSearch] = useState('');

  // Create Building Modal
  const [showCreate, setShowCreate] = useState(false);
  const [quickWings, setQuickWings] = useState(2);
  const [quickFloors, setQuickFloors] = useState(5);
  const [quickFlats, setQuickFlats] = useState(4);
  const [quickConfig, setQuickConfig] = useState('2 BHK');
  const [quickArea, setQuickArea] = useState(1250);
  const [bForm, setBForm] = useState({
    name: '', address: '', description: '', latitude: '23.0225', longitude: '72.5714', cover_image: '', building_type: 'Residential',
    wings: [{ code: 'A', name: 'Wing A', floors: 5, flatsPerFloor: 4, configuration: '2 BHK', area_sqft: 1250, layoutMode: 'same', customFloors: [{ floorNo: 1, flats: 4, configuration: '2 BHK' }] }],
  });

  // Edit Building & Add Wing Modals inside selected building
  const [showEditBuilding, setShowEditBuilding] = useState(false);
  const [editBForm, setEditBForm] = useState({ name: '', address: '', description: '', building_type: 'Residential', status: 'Active', cover_image: '' });
  const [showAddWing, setShowAddWing] = useState(false);
  const [wingAddForm, setWingAddForm] = useState({ code: 'C', name: 'Wing C', floors: 5, flatsPerFloor: 4, configuration: '2 BHK', area_sqft: 1250 });

  // Unit Action Modal (Available / Hold / Booked)
  const [activeUnit, setActiveUnit] = useState(null);
  const [uForm, setUForm] = useState({});
  const [leadQuery, setLeadQuery] = useState('');
  const [leadResults, setLeadResults] = useState([]);
  const [unitRemarks, setUnitRemarks] = useState([]);
  const [newRemarkText, setNewRemarkText] = useState('');

  const load = async () => {
    const res = await api('/buildings');
    setBuildings(res.buildings || []);
  };

  useEffect(() => { load(); }, []);

  const openBuilding = async (b) => {
    const res = await api(`/buildings/${b.id}`);
    setSelected(res.building);
    setUnits(res.units || []);
    setWingFilter('All');
    setFloorFilter('All');
    setStatusFilter('All');
    setUnitSearch('');
    setDetailView('floor');
  };

  const refreshSelected = async () => {
    if (!selected) return;
    const res = await api(`/buildings/${selected.id}`);
    setSelected(res.building);
    setUnits(res.units || []);
  };

  const autoGenerateWings = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const arr = [];
    const cnt = Math.min(Math.max(1, Number(quickWings || 1)), 10);
    const fl = Math.min(Math.max(1, Number(quickFloors || 1)), 30);
    const fp = Math.min(Math.max(1, Number(quickFlats || 1)), 25);
    for (let i = 0; i < cnt; i++) {
      const code = letters[i];
      arr.push({
        code,
        name: `Wing ${code}`,
        floors: fl,
        flatsPerFloor: fp,
        configuration: quickConfig,
        area_sqft: Number(quickArea || 1250),
        layoutMode: 'same',
        customFloors: Array.from({ length: fl }, (_, fi) => ({ floorNo: fi + 1, flats: fp, configuration: quickConfig })),
      });
    }
    setBForm({ ...bForm, wings: arr });
    notify(`Generated ${arr.length} wings (${arr.length * fl * fp} units)`);
  };

  const addManualWing = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const code = letters[bForm.wings.length % 26] || 'Z';
    setBForm({
      ...bForm,
      wings: [
        ...bForm.wings,
        { code, name: `Wing ${code}`, floors: 4, flatsPerFloor: 4, configuration: '2 BHK', area_sqft: 1250, layoutMode: 'same', customFloors: [{ floorNo: 1, flats: 4, configuration: '2 BHK' }, { floorNo: 2, flats: 4, configuration: '2 BHK' }] },
      ],
    });
  };

  const updateWingField = (idx, patch) => {
    setBForm((prev) => ({
      ...prev,
      wings: prev.wings.map((w, i) => (i === idx ? { ...w, ...patch } : w)),
    }));
  };

  const createBuilding = async (e) => {
    e.preventDefault();
    try {
      await api('/buildings', { method: 'POST', body: bForm });
      notify('Building & units created!');
      setShowCreate(false);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const saveEditBuilding = async (e) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await api(`/buildings/${selected.id}`, { method: 'PUT', body: editBForm });
      notify('Building updated!');
      setShowEditBuilding(false);
      refreshSelected();
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const submitAddWing = async (e) => {
    e.preventDefault();
    if (!selected) return;
    try {
      const res = await api(`/buildings/${selected.id}/wings`, { method: 'POST', body: wingAddForm });
      notify(`Added ${res.added || 0} units in ${wingAddForm.name}!`);
      setShowAddWing(false);
      refreshSelected();
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const exportBuildingCsv = (rows) => {
    const hdr = 'unit_number,wing_code,floor_no,configuration,area_sqft,area_sqyd,status,customer_name,customer_phone,hold_amount,agreement_value';
    const body = rows.map((u) => [
      u.unit_number, u.wing_code, u.floor_no, u.configuration, u.area_sqft || 0,
      u.area_sqft ? Math.round(Number(u.area_sqft) / 9) : 0,
      u.status, `"${String(u.customer_name || '').replace(/"/g, '""')}"`, u.customer_phone || '',
      u.hold_amount || 0, u.agreement_value || 0,
    ].join(','));
    downloadTextFile(`${(selected?.name || 'building').toLowerCase().replace(/\s+/g, '_')}_inventory.csv`, [hdr, ...body].join('\n'));
    notify('Building inventory exported!');
  };

  const openUnitModal = (u) => {
    setActiveUnit(u);
    setLeadQuery('');
    setLeadResults([]);
    setNewRemarkText('');
    setUnitRemarks(parseJson(u.remarks_json, []));
    setUForm({
      status: u.status,
      configuration: u.configuration || '2 BHK',
      area_sqft: u.area_sqft || 1250,
      hold_amount: u.hold_amount || 50000,
      hold_date: u.hold_date || new Date().toISOString().slice(0, 10),
      hold_remark: u.hold_remark || '',
      booking_date: u.booking_date || new Date().toISOString().slice(0, 10),
      booking_remark: u.booking_remark || '',
      agreement_value: u.agreement_value || 8500000,
      customer_name: u.customer_name || '',
      customer_phone: u.customer_phone || '',
      lead_id: u.lead_id || null,
    });
  };

  const searchLeadsForUnit = async (val) => {
    setLeadQuery(val);
    if (val.trim().length < 2) { setLeadResults([]); return; }
    try {
      const res = await api(`/leads?search=${encodeURIComponent(val)}`);
      setLeadResults((res.leads || []).slice(0, 5));
    } catch { setLeadResults([]); }
  };

  const addUnitRemark = async () => {
    if (!newRemarkText.trim() || !activeUnit) return;
    const res = await api(`/buildings/units/${activeUnit.id}/remarks`, { method: 'POST', body: { text: newRemarkText } });
    setUnitRemarks(res.remarks || []);
    setNewRemarkText('');
    notify('Unit remark added!');
    refreshSelected();
  };

  const saveUnit = async (e) => {
    e.preventDefault();
    await api(`/buildings/units/${activeUnit.id}`, { method: 'PUT', body: uForm });
    notify(`Unit ${activeUnit.unit_number} saved as ${uForm.status}!`);
    setActiveUnit(null);
    refreshSelected();
    load();
  };

  const totalUnitsAll = buildings.reduce((s, b) => s + b.totalUnits, 0);
  const availAll = buildings.reduce((s, b) => s + b.available, 0);
  const holdAll = buildings.reduce((s, b) => s + b.hold, 0);
  const bookedAll = buildings.reduce((s, b) => s + b.booked, 0);
  const pct = (part, total) => (total ? Math.round((part / total) * 100) : 0);

  if (selected) {
    const wings = [...new Set(units.map((u) => u.wing_code))];
    const wingUnits = wingFilter === 'All' ? units : units.filter((u) => u.wing_code === wingFilter);
    const floors = [...new Set(wingUnits.map((u) => u.floor_no))].sort((a, b) => a - b);
    const filteredUnits = wingUnits.filter((u) => {
      if (floorFilter !== 'All' && String(u.floor_no) !== String(floorFilter)) return false;
      if (statusFilter !== 'All' && u.status !== statusFilter) return false;
      if (unitSearch && !`${u.unit_number} ${u.customer_name || ''}`.toLowerCase().includes(unitSearch.toLowerCase())) return false;
      return true;
    });

    const wTotal = wingUnits.length;
    const wAvail = wingUnits.filter((u) => u.status === 'Available').length;
    const wHold = wingUnits.filter((u) => u.status === 'Hold').length;
    const wBooked = wingUnits.filter((u) => u.status === 'Booked').length;

    const unitStyle = (st) => {
      if (st === 'Available') return 'border-emerald-300 bg-white hover:border-emerald-500 text-slate-900';
      if (st === 'Hold') return 'border-amber-400 bg-amber-50/60 hover:border-amber-500 text-amber-950';
      return 'border-slate-800 bg-slate-900 text-white';
    };

    const groupedByFloor = [...new Set(filteredUnits.map((u) => `${u.wing_code}::${u.floor_no}`))];

    return (
      <Layout title="Building Management">
        <div className="space-y-4">
          {/* Header Bar matching Video Frame 9-10 */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button onClick={() => setSelected(null)} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"><ArrowLeft className="w-4 h-4" /></button>
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold text-slate-900">{selected.name}</h2>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">{selected.status}</span>
                  <span className="px-2 py-0.5 rounded bg-[#155DFC] text-white text-[10px] font-bold">{selected.building_type}</span>
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3" /> {selected.address || 'No address added'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input value={unitSearch} onChange={(e) => setUnitSearch(e.target.value)} placeholder="Search A-101..." className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg w-44 outline-none focus:border-[#155DFC]" />
              </div>
              <button
                onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/building/${selected.id}`); notify('Shareable building inventory link copied!'); }}
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                title="Share Public Inventory Matrix"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setEditBForm({
                    name: selected.name || '', address: selected.address || '', description: selected.description || '',
                    building_type: selected.building_type || 'Residential', status: selected.status || 'Active', cover_image: selected.cover_image || '',
                  });
                  setShowEditBuilding(true);
                }}
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                title="Edit Building Settings"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
                  const nextCode = letters.split('').find((c) => !wings.includes(c)) || 'C';
                  setWingAddForm({ code: nextCode, name: `Wing ${nextCode}`, floors: 5, flatsPerFloor: 4, configuration: '2 BHK', area_sqft: 1250 });
                  setShowAddWing(true);
                }}
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                title="Add Wing / Units"
              >
                <FilePlus2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => exportBuildingCsv(filteredUnits)}
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                title="Download CSV"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 4 Dynamic Tinted KPI Summary Cards matching Frame 10 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white text-[#155DFC] flex items-center justify-center shadow-2xs"><Home className="w-4 h-4" /></div>
              <div>
                <div className="text-lg font-extrabold text-slate-900">{wTotal}</div>
                <div className="text-[11px] text-[#155DFC] font-semibold">{wingFilter === 'All' ? 'Total units' : `Wing ${wingFilter} units`}</div>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white text-emerald-600 flex items-center justify-center shadow-2xs"><CheckCircle2 className="w-4 h-4" /></div>
              <div>
                <div className="text-lg font-extrabold text-emerald-900">{wAvail}</div>
                <div className="text-[11px] text-emerald-700 font-semibold">Available</div>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white text-amber-600 flex items-center justify-center shadow-2xs"><Clock className="w-4 h-4" /></div>
              <div>
                <div className="text-lg font-extrabold text-amber-900">{wHold}</div>
                <div className="text-[11px] text-amber-700 font-semibold">Hold</div>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-100/80 border border-slate-200 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white text-slate-700 flex items-center justify-center shadow-2xs"><Building2 className="w-4 h-4" /></div>
              <div>
                <div className="text-lg font-extrabold text-slate-900">{wBooked}</div>
                <div className="text-[11px] text-slate-600 font-semibold">Booked</div>
              </div>
            </div>
          </div>

          {/* Wing Tabs + Floor Numbers + View & Status Switchers */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => { setWingFilter('All'); setFloorFilter('All'); }} className={`px-3 py-1.5 rounded-lg font-semibold ${wingFilter === 'All' ? 'bg-[#155DFC] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200/60'}`}>All wings</button>
                {wings.map((w) => (
                  <button key={w} onClick={() => { setWingFilter(w); setFloorFilter('All'); }} className={`px-3 py-1.5 rounded-lg font-semibold ${wingFilter === w ? 'bg-[#155DFC] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200/60'}`}>Wing {w}</button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-slate-100 p-0.5 rounded-lg">
                  {[
                    ['floor', 'Floor', Layers],
                    ['building', 'Building', Building2],
                    ['list', 'List', List],
                  ].map(([k, lbl, Icon]) => (
                    <button key={k} onClick={() => setDetailView(k)} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-semibold ${detailView === k ? 'bg-blue-50 text-[#155DFC] border border-blue-200 shadow-2xs' : 'text-slate-600'}`}>
                      <Icon className="w-3 h-3" /> {lbl}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {[
                    ['All', null],
                    ['Available', 'bg-emerald-500'],
                    ['Hold', 'bg-amber-500'],
                    ['Booked', 'bg-slate-800'],
                  ].map(([st, dot]) => (
                    <button key={st} onClick={() => setStatusFilter(st)} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold ${statusFilter === st ? 'bg-[#155DFC] text-white' : 'bg-slate-100 text-slate-700'}`}>
                      {dot && <span className={`w-1.5 h-1.5 rounded-full ${statusFilter === st ? 'bg-white' : dot}`} />}
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button onClick={() => setFloorFilter('All')} className={`px-2.5 py-1 rounded font-semibold ${floorFilter === 'All' ? 'bg-[#155DFC] text-white' : 'bg-slate-100 text-slate-600'}`}>All</button>
              {floors.map((f) => (
                <button key={f} onClick={() => setFloorFilter(f)} className={`w-7 h-7 rounded font-semibold border ${String(floorFilter) === String(f) ? 'bg-[#155DFC] text-white border-[#155DFC]' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{f}</button>
              ))}
            </div>

            {detailView === 'list' ? (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b text-slate-500 uppercase text-[10px]">
                    <tr><th className="px-3 py-2">Unit</th><th className="px-3 py-2">Wing / Floor</th><th className="px-3 py-2">Config</th><th className="px-3 py-2">Area</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Customer</th><th className="px-3 py-2 text-right">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUnits.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => openUnitModal(u)}>
                        <td className="px-3 py-2.5 font-bold">{u.unit_number}</td>
                        <td className="px-3 py-2.5">Wing {u.wing_code} • Floor {u.floor_no}</td>
                        <td className="px-3 py-2.5">{u.configuration}</td>
                        <td className="px-3 py-2.5">{u.area_sqft ? `${u.area_sqft} sq.ft (${Math.round(u.area_sqft / 9)} sq.yd)` : 'Area not set'}</td>
                        <td className="px-3 py-2.5"><span className={`px-2 py-0.5 rounded font-bold ${u.status === 'Available' ? 'bg-emerald-100 text-emerald-700' : u.status === 'Hold' ? 'bg-amber-100 text-amber-800' : 'bg-slate-900 text-white'}`}>{u.status}</span></td>
                        <td className="px-3 py-2.5">{u.customer_name || '—'}</td>
                        <td className="px-3 py-2.5 text-right text-[#155DFC] font-semibold">Manage</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : detailView === 'building' ? (
              <div className="space-y-3 pt-2">
                {groupedByFloor.sort((a, b) => Number(b.split('::')[1]) - Number(a.split('::')[1])).map((key) => {
                  const [wCode, fNo] = key.split('::');
                  const rowUnits = filteredUnits.filter((u) => u.wing_code === wCode && String(u.floor_no) === fNo);
                  return (
                    <div key={key} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                      <div className="font-bold text-slate-700">Wing {wCode} - Floor {fNo} ({rowUnits.length} flats)</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                        {rowUnits.map((u) => (
                          <button key={u.id} onClick={() => openUnitModal(u)} className={`p-2.5 rounded-lg border text-left transition hover:shadow-xs ${unitStyle(u.status)}`}>
                            <div className="flex justify-between items-center"><span className="font-bold">{u.unit_number}</span><span className={`text-[9px] uppercase font-bold ${u.status === 'Available' ? 'text-emerald-600' : ''}`}>• {u.status}</span></div>
                            <div className="text-[10px] opacity-80">{u.configuration}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-5 pt-2">
                {groupedByFloor.map((key) => {
                  const [wCode, fNo] = key.split('::');
                  const rowUnits = filteredUnits.filter((u) => u.wing_code === wCode && String(u.floor_no) === fNo);
                  const configs = [...new Set(rowUnits.map((u) => u.configuration))].join(', ');
                  return (
                    <div key={key} className="space-y-2.5">
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">Wing {wCode} - Floor {fNo}</h3>
                        <p className="text-[11px] text-slate-400">{configs} • {rowUnits.length} flats on this floor</p>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {rowUnits.map((u) => (
                          <button key={u.id} onClick={() => openUnitModal(u)} className={`p-3.5 rounded-xl border text-left transition hover:shadow-sm ${unitStyle(u.status)}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm">{u.unit_number}</span>
                              <span className={`text-[10px] font-bold uppercase ${u.status === 'Available' ? 'text-emerald-600' : u.status === 'Hold' ? 'text-amber-700' : 'text-slate-200'}`}>
                                • {u.status}
                              </span>
                            </div>
                            <div className={`text-[11px] mt-1 ${u.status === 'Booked' ? 'text-slate-300' : 'text-slate-600'}`}>{u.configuration}</div>
                            <div className={`text-[11px] mt-0.5 ${u.status === 'Booked' ? 'text-slate-400' : 'text-slate-400'}`}>
                              {u.area_sqft ? `${Number(u.area_sqft).toLocaleString('en-IN')} sq.ft • ${Math.round(Number(u.area_sqft) / 9)} sq.yd` : 'Area not set'}
                            </div>
                            {u.customer_name && <div className={`text-[10px] font-semibold mt-1.5 truncate ${u.status === 'Booked' ? 'text-emerald-300' : 'text-[#155DFC]'}`}>{u.customer_name}</div>}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Unit Action Modal with 6-tile Spec Header matching Frame 11 */}
        {activeUnit && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setActiveUnit(null)}>
            <form onSubmit={saveUnit} className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-start pb-3 border-b border-slate-100">
                <div>
                  <div className="text-[11px] text-slate-400">{selected.name} › {activeUnit.wing_name} › Floor {activeUnit.floor_no} › {activeUnit.unit_number}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <h3 className="text-lg font-bold text-slate-900">{activeUnit.unit_number}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${uForm.status === 'Available' ? 'bg-emerald-50 text-emerald-700' : uForm.status === 'Hold' ? 'bg-amber-50 text-amber-700' : 'bg-slate-900 text-white'}`}>
                      • {uForm.status}
                    </span>
                  </div>
                  <p className="text-slate-500 mt-0.5">Update availability, lead, and booking details for this flat.</p>
                </div>
                <button type="button" onClick={() => setActiveUnit(null)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>

              {/* 6-Tile Unit Spec Grid matching Frame 11 */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Project</div>
                  <div className="font-bold text-slate-900 mt-0.5 truncate">{selected.name}</div>
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Wing</div>
                  <div className="font-bold text-slate-900 mt-0.5">{activeUnit.wing_code}</div>
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                  <div className="text-[10px] font-bold uppercase text-slate-400"># Floor</div>
                  <div className="font-bold text-slate-900 mt-0.5">{activeUnit.floor_no}</div>
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Unit</div>
                  <div className="font-bold text-slate-900 mt-0.5">{activeUnit.unit_number}</div>
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Config &amp; Area</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <select value={uForm.configuration} onChange={(e) => setUForm({ ...uForm, configuration: e.target.value })} className="font-bold text-slate-900 bg-white border border-slate-200 rounded px-1.5 py-0.5">
                      {['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5 BHK', 'Office', 'Shop', 'Plot'].map((cfg) => <option key={cfg}>{cfg}</option>)}
                    </select>
                    <input type="number" value={uForm.area_sqft} onChange={(e) => setUForm({ ...uForm, area_sqft: e.target.value })} className="w-16 font-semibold text-slate-800 bg-white border border-slate-200 rounded px-1.5 py-0.5" title="Area sq.ft" />
                    <span className="text-[10px] text-slate-400">sqft</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Customer</div>
                  <div className="font-bold text-slate-900 mt-0.5 truncate">{uForm.customer_name || 'Not linked'}</div>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { k: 'Available', cls: 'bg-[#10B981] text-white border-[#10B981]' },
                    { k: 'Hold', cls: 'bg-amber-500 text-white border-amber-500' },
                    { k: 'Booked', cls: 'bg-slate-900 text-white border-slate-900' },
                  ].map((s) => (
                    <button key={s.k} type="button" onClick={() => setUForm({ ...uForm, status: s.k })} className={`py-2 rounded-lg border font-bold ${uForm.status === s.k ? s.cls : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                      • {s.k}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mint-tinted CUSTOMER DETAILS card matching Frame 11 */}
              <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Customer Details</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Name</label>
                    <div className="relative">
                      <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input value={uForm.customer_name} onChange={(e) => setUForm({ ...uForm, customer_name: e.target.value })} placeholder="Customer name" className="w-full pl-8 pr-2.5 py-2 rounded-lg border border-slate-200 bg-white" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Number</label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input value={uForm.customer_phone} onChange={(e) => setUForm({ ...uForm, customer_phone: e.target.value })} placeholder="10-digit phone" maxLength={10} className="w-full pl-8 pr-2.5 py-2 rounded-lg border border-slate-200 bg-white" />
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Exactly 10 digits</div>
                  </div>
                </div>
                <div className="text-center text-[10px] font-bold uppercase text-slate-400 tracking-wider">Or Search Lead</div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input value={leadQuery} onChange={(e) => searchLeadsForUnit(e.target.value)} placeholder="Search name / phone / lead id..." className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 bg-white" />
                </div>
                {leadResults.length > 0 && (
                  <div className="border rounded-lg bg-white shadow-md divide-y max-h-32 overflow-y-auto">
                    {leadResults.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          setUForm({ ...uForm, customer_name: l.name, customer_phone: l.phone, lead_id: l.id });
                          setLeadQuery(`${l.name} (${l.phone})`);
                          setLeadResults([]);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 flex justify-between"
                      >
                        <span className="font-semibold">{l.name}</span>
                        <span className="text-slate-500">+91-{l.phone} • {l.stage}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {uForm.status === 'Hold' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Hold Amount (₹)</label>
                    <input type="number" value={uForm.hold_amount} onChange={(e) => setUForm({ ...uForm, hold_amount: e.target.value })} className="w-full p-2 rounded border border-amber-200 bg-white" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Hold Date</label>
                    <input type="date" value={uForm.hold_date} onChange={(e) => setUForm({ ...uForm, hold_date: e.target.value })} className="w-full p-2 rounded border border-amber-200 bg-white" />
                  </div>
                  <div className="col-span-2">
                    <label className="block font-semibold mb-1">Hold Remark</label>
                    <input value={uForm.hold_remark} onChange={(e) => setUForm({ ...uForm, hold_remark: e.target.value })} className="w-full p-2 rounded border border-amber-200 bg-white" />
                  </div>
                </div>
              )}

              {uForm.status === 'Booked' && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Booking Date</label>
                    <input type="date" value={uForm.booking_date} onChange={(e) => setUForm({ ...uForm, booking_date: e.target.value })} className="w-full p-2 rounded border border-slate-200 bg-white" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Agreement Value (₹)</label>
                    <input type="number" value={uForm.agreement_value} onChange={(e) => setUForm({ ...uForm, agreement_value: e.target.value })} className="w-full p-2 rounded border border-slate-200 bg-white" />
                  </div>
                  <div className="col-span-2">
                    <label className="block font-semibold mb-1">Booking Remark</label>
                    <input value={uForm.booking_remark} onChange={(e) => setUForm({ ...uForm, booking_remark: e.target.value })} className="w-full p-2 rounded border border-slate-200 bg-white" />
                  </div>
                </div>
              )}

              {/* Unit Remarks */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#155DFC]" /> Remarks ({unitRemarks.length})
                </div>
                <div className="flex gap-2">
                  <input value={newRemarkText} onChange={(e) => setNewRemarkText(e.target.value)} placeholder="Add a remark..." className="flex-1 p-2 rounded-lg border border-slate-200 bg-white" />
                  <button type="button" onClick={addUnitRemark} className="px-3 py-2 rounded-lg bg-[#155DFC] text-white font-semibold">+ Add</button>
                </div>
                {unitRemarks.length === 0 ? (
                  <p className="text-slate-400 text-center py-2">No remarks yet</p>
                ) : (
                  <div className="space-y-1.5 max-h-28 overflow-y-auto">
                    {unitRemarks.map((r, i) => (
                      <div key={i} className="p-2 rounded bg-white border border-slate-100 flex justify-between">
                        <span>{r.text}</span>
                        <span className="text-[10px] text-slate-400 shrink-0 ml-2">{r.by} • {r.date}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setActiveUnit(null)} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">Cancel</button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-lg text-white font-semibold ${uForm.status === 'Available' ? 'bg-[#10B981] hover:bg-emerald-600' : uForm.status === 'Hold' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-slate-900 hover:bg-slate-800'}`}
                >
                  Save as {uForm.status}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Edit Building Settings Modal */}
        {showEditBuilding && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowEditBuilding(false)}>
            <form onSubmit={saveEditBuilding} className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h3 className="font-bold text-base text-slate-900">Edit Building Settings</h3>
                <button type="button" onClick={() => setShowEditBuilding(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div><label className="block font-semibold mb-1">Building Name *</label><input required value={editBForm.name} onChange={(e) => setEditBForm({ ...editBForm, name: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" /></div>
              <div><label className="block font-semibold mb-1">Address</label><input value={editBForm.address} onChange={(e) => setEditBForm({ ...editBForm, address: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Building Type</label>
                  <select value={editBForm.building_type} onChange={(e) => setEditBForm({ ...editBForm, building_type: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg">
                    <option>Residential</option><option>Commercial</option><option>Mixed Use</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Status</label>
                  <select value={editBForm.status} onChange={(e) => setEditBForm({ ...editBForm, status: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg">
                    <option>Active</option><option>Inactive</option>
                  </select>
                </div>
              </div>
              <div><label className="block font-semibold mb-1">Description</label><textarea rows={2} value={editBForm.description} onChange={(e) => setEditBForm({ ...editBForm, description: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" /></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowEditBuilding(false)} className="px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#155DFC] text-white rounded-lg font-semibold">Save Changes</button>
              </div>
            </form>
          </div>
        )}

        {/* Add Wing / Expand Units Modal */}
        {showAddWing && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAddWing(false)}>
            <form onSubmit={submitAddWing} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h3 className="font-bold text-base text-slate-900">Add Wing / Units to {selected.name}</h3>
                <button type="button" onClick={() => setShowAddWing(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block font-semibold mb-1">Wing Code *</label><input required value={wingAddForm.code} onChange={(e) => setWingAddForm({ ...wingAddForm, code: e.target.value.toUpperCase() })} className="w-full p-2 border border-slate-200 rounded-lg" /></div>
                <div><label className="block font-semibold mb-1">Wing Name *</label><input required value={wingAddForm.name} onChange={(e) => setWingAddForm({ ...wingAddForm, name: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" /></div>
                <div><label className="block font-semibold mb-1">Floors</label><input type="number" min="1" max="30" value={wingAddForm.floors} onChange={(e) => setWingAddForm({ ...wingAddForm, floors: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" /></div>
                <div><label className="block font-semibold mb-1">Units / Floor</label><input type="number" min="1" max="25" value={wingAddForm.flatsPerFloor} onChange={(e) => setWingAddForm({ ...wingAddForm, flatsPerFloor: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" /></div>
                <div>
                  <label className="block font-semibold mb-1">Configuration</label>
                  <select value={wingAddForm.configuration} onChange={(e) => setWingAddForm({ ...wingAddForm, configuration: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg">
                    {['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5 BHK', 'Office', 'Shop', 'Plot'].map((cfg) => <option key={cfg}>{cfg}</option>)}
                  </select>
                </div>
                <div><label className="block font-semibold mb-1">Area (sq.ft)</label><input type="number" value={wingAddForm.area_sqft} onChange={(e) => setWingAddForm({ ...wingAddForm, area_sqft: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" /></div>
              </div>
              <p className="text-[11px] text-slate-500">Will generate up to {Number(wingAddForm.floors || 1) * Number(wingAddForm.flatsPerFloor || 1)} new units (existing unit numbers are preserved).</p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddWing(false)} className="px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#155DFC] text-white rounded-lg font-semibold">Generate Units</button>
              </div>
            </form>
          </div>
        )}
      </Layout>
    );
  }

  const filteredBuildings = buildings.filter((b) => `${b.name} ${b.address}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <Layout title="Building Management">
      <div className="space-y-4">
        {/* Top Bar matching Video Frame 0 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900 text-base">{buildings.length} buildings</h2>
            <p className="text-xs text-slate-500">{totalUnitsAll} units • {availAll} available • {holdAll} on hold • {bookedAll} booked</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button onClick={() => { navigator.clipboard.writeText(window.location.href); notify('Portfolio link copied!'); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 font-semibold hover:bg-slate-50">
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>
            <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
              <Plus className="w-3.5 h-3.5" /> Add Building
            </button>
          </div>
        </div>

        {/* 5 KPI Cards matching Video Frame 0 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center"><Building2 className="w-4 h-4" /></div>
            <div className="text-2xl font-bold text-slate-900">{buildings.length}</div>
            <div className="text-xs text-slate-500">Buildings</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center"><Home className="w-4 h-4" /></div>
            <div className="text-2xl font-bold text-slate-900">{totalUnitsAll}</div>
            <div className="text-xs text-slate-500">Total Units</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-2 relative">
            <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">{pct(availAll, totalUnitsAll)}%</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-4 h-4" /></div>
            <div className="text-2xl font-bold text-slate-900">{availAll}</div>
            <div className="text-xs text-slate-500">Available</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-2 relative">
            <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold">{pct(holdAll, totalUnitsAll)}%</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-4 h-4" /></div>
            <div className="text-2xl font-bold text-slate-900">{holdAll}</div>
            <div className="text-xs text-slate-500">On Hold</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-2 relative">
            <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-blue-50 text-[#155DFC] text-[10px] font-bold">{pct(bookedAll, totalUnitsAll)}%</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#155DFC] flex items-center justify-center"><Building2 className="w-4 h-4" /></div>
            <div className="text-2xl font-bold text-slate-900">{bookedAll}</div>
            <div className="text-xs text-slate-500">Booked</div>
          </div>
        </div>

        {/* Search + Cards / Table Switcher Bar */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search building name or address..." className="w-full pl-8 pr-3 py-1.5 outline-none" />
          </div>
          <div className="flex bg-slate-100 p-0.5 rounded-lg">
            <button onClick={() => setViewType('cards')} className={`px-3 py-1.5 rounded-md font-semibold ${viewType === 'cards' ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`}>Cards</button>
            <button onClick={() => setViewType('table')} className={`px-3 py-1.5 rounded-md font-semibold ${viewType === 'table' ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`}>Table</button>
          </div>
        </div>

        {viewType === 'table' ? (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b text-slate-500 uppercase text-[11px]">
                <tr><th className="px-4 py-3">Building</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Total Units</th><th className="px-4 py-3">Available</th><th className="px-4 py-3">Hold</th><th className="px-4 py-3">Booked</th><th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBuildings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold">{b.name}<div className="text-[11px] font-normal text-slate-500">{b.address}</div></td>
                    <td className="px-4 py-3">{b.building_type}</td>
                    <td className="px-4 py-3 font-bold">{b.totalUnits}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">{b.available}</td>
                    <td className="px-4 py-3 text-amber-600 font-bold">{b.hold}</td>
                    <td className="px-4 py-3 font-bold">{b.booked}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => openBuilding(b)} className="px-3 py-1 rounded bg-[#155DFC] text-white font-semibold">Open</button>
                      <button onClick={async () => { await api(`/buildings/${b.id}`, { method: 'DELETE' }); load(); }} className="text-red-500"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filteredBuildings.map((b) => {
              const availPct = pct(b.available, b.totalUnits);
              const holdPct = pct(b.hold, b.totalUnits);
              const bookedPct = pct(b.booked, b.totalUnits);
              const occPct = pct(b.hold + b.booked, b.totalUnits);
              return (
                <div key={b.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  <div className="relative h-40 bg-slate-900">
                    <img src={b.cover_image || '/images/project-aerial.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/project-aerial.svg'; }} alt="" className="w-full h-full object-cover opacity-80" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                      <div>
                        <h3 className="font-bold text-lg leading-tight">{b.name}</h3>
                        <p className="text-[11px] text-slate-200 flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3" /> {b.address || 'No address'}</p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded bg-emerald-500 text-white text-[10px] font-bold shrink-0">{b.status}</span>
                    </div>
                  </div>
                  <div className="p-4 space-y-3 text-xs">
                    {/* Metadata Chips matching Frame 0 */}
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {(b.configs || []).length > 0 && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] font-semibold">{b.configs.join(', ')}</span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">{b.building_type}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">{b.wingCount || 1} Wings</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">{b.maxFloors || 5} Floors</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">{b.maxPerFloor || 4}/floor</span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="p-2.5 rounded-xl bg-slate-100"><div className="text-base font-extrabold">{b.totalUnits}</div><div className="text-[10px] text-slate-500">Total</div></div>
                      <div className="p-2.5 rounded-xl bg-emerald-500 text-white"><div className="text-base font-extrabold">{b.available}</div><div className="text-[10px] opacity-90">Avail</div></div>
                      <div className="p-2.5 rounded-xl bg-amber-500 text-white"><div className="text-base font-extrabold">{b.hold}</div><div className="text-[10px] opacity-90">Hold</div></div>
                      <div className="p-2.5 rounded-xl border border-dashed border-slate-300 bg-white text-slate-800"><div className="text-base font-extrabold">{b.booked}</div><div className="text-[10px] text-slate-500">Booked</div></div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500">Occupied <b className="text-slate-900">{occPct}%</b> • Free <b className="text-emerald-600">{availPct}%</b></span>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/building/${b.id}`); notify('Shareable building URL copied!'); }} className="p-1.5 rounded-lg text-slate-400 hover:text-[#155DFC] hover:bg-blue-50" title="Share Inventory"><Share2 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => openBuilding(b)} className="px-3.5 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">Open</button>
                        <button onClick={async () => { await api(`/buildings/${b.id}`, { method: 'DELETE' }); load(); }} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg" title="Delete Building"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>

                    <div className="w-full h-2 rounded-full overflow-hidden flex bg-slate-100">
                      <div style={{ width: `${availPct}%` }} className="bg-emerald-500" />
                      <div style={{ width: `${holdPct}%` }} className="bg-amber-500" />
                      <div style={{ width: `${bookedPct}%` }} className="bg-slate-900" />
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">Available {b.available} • {availPct}%</span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">Hold {b.hold} • {holdPct}%</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">Booked {b.booked} • {bookedPct}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Building Modal with Editable Per-Wing Cards & Custom Floor Layout Mode matching Video Frames 1-7 */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <form onSubmit={createBuilding} className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">Create Building</h3>
              <button type="button" onClick={() => setShowCreate(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">Building Name *</label><input required value={bForm.name} onChange={(e) => setBForm({ ...bForm, name: e.target.value })} placeholder="e.g. Sunshine Residency" className="w-full p-2 border border-slate-200 rounded-lg" /></div>
              <div><label className="block font-semibold mb-1">Address</label><input value={bForm.address} onChange={(e) => setBForm({ ...bForm, address: e.target.value })} placeholder="e.g. 123 Main Street, Ahmedabad" className="w-full p-2 border border-slate-200 rounded-lg" /></div>
              <div className="sm:col-span-2"><label className="block font-semibold mb-1">Description</label><textarea rows={2} value={bForm.description} onChange={(e) => setBForm({ ...bForm, description: e.target.value })} placeholder="e.g. Premium residential complex" className="w-full p-2 border border-slate-200 rounded-lg" /></div>
              <div><label className="block font-semibold mb-1">Latitude</label><input value={bForm.latitude} onChange={(e) => setBForm({ ...bForm, latitude: e.target.value })} placeholder="e.g. 23.0225" className="w-full p-2 border border-slate-200 rounded-lg" /></div>
              <div><label className="block font-semibold mb-1">Longitude</label><input value={bForm.longitude} onChange={(e) => setBForm({ ...bForm, longitude: e.target.value })} placeholder="e.g. 72.5714" className="w-full p-2 border border-slate-200 rounded-lg" /></div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Cover Image</label>
                <div className="flex gap-2">
                  <label className="px-3 py-2 rounded-lg border border-slate-200 cursor-pointer font-semibold inline-flex items-center gap-1 hover:bg-slate-50">
                    <Upload className="w-3.5 h-3.5" /> Upload Image
                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const u = await uploadFile(f); setBForm({ ...bForm, cover_image: u.url }); notify('Cover image uploaded'); } }} />
                  </label>
                  <input value={bForm.cover_image} onChange={(e) => setBForm({ ...bForm, cover_image: e.target.value })} placeholder="or provide URL" className="flex-1 p-2 border border-slate-200 rounded-lg" />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Wings Configuration</span>
                <button type="button" onClick={addManualWing} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50">+ Add Wing</button>
              </div>
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-2">
                <div className="text-[11px] font-bold text-slate-700">Quick Auto Setup</div>
                <div className="grid grid-cols-5 gap-2 items-end">
                  <div><label className="block mb-1">No. of Wings</label><input type="number" min="1" max="10" value={quickWings} onChange={(e) => setQuickWings(e.target.value)} className="w-full p-2 border border-slate-200 rounded bg-white" /></div>
                  <div><label className="block mb-1">Floors</label><input type="number" min="1" max="30" value={quickFloors} onChange={(e) => setQuickFloors(e.target.value)} className="w-full p-2 border border-slate-200 rounded bg-white" /></div>
                  <div><label className="block mb-1">Units / Floor</label><input type="number" min="1" max="25" value={quickFlats} onChange={(e) => setQuickFlats(e.target.value)} className="w-full p-2 border border-slate-200 rounded bg-white" /></div>
                  <div>
                    <label className="block mb-1">Configuration</label>
                    <select value={quickConfig} onChange={(e) => setQuickConfig(e.target.value)} className="w-full p-2 border border-slate-200 rounded bg-white">
                      <option>1 BHK</option><option>2 BHK</option><option>3 BHK</option><option>4 BHK</option><option>5 BHK</option><option>Shop</option><option>Office</option><option>Plot</option>
                    </select>
                  </div>
                  <button type="button" onClick={autoGenerateWings} className="py-2 px-2 rounded-lg bg-white border border-slate-300 text-slate-900 font-bold hover:bg-slate-50">Auto Generate</button>
                </div>
                <div className="text-[10px] text-slate-500">
                  Creates wings as A, B, C... with auto names like Wing A, Wing B.
                  <span className="block text-[#155DFC] font-semibold">Auto creates approx {Number(quickWings || 1) * Number(quickFloors || 1) * Number(quickFlats || 1)} units ({quickWings} wings × {quickFloors} floors × {quickFlats} units/floor).</span>
                </div>
              </div>

              {/* Editable Per-Wing Cards matching Frame 4 & Frame 7 */}
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-0.5">
                {bForm.wings.map((w, i) => (
                  <div key={i} className="p-3 bg-white rounded-xl border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">Wing {i + 1}</span>
                      {bForm.wings.length > 1 && (
                        <button type="button" onClick={() => setBForm({ ...bForm, wings: bForm.wings.filter((_, idx) => idx !== i) })} className="px-2 py-1 rounded border border-red-200 text-red-600 text-[10px] font-semibold inline-flex items-center gap-1 hover:bg-red-50">
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block font-semibold mb-1">Wing Code *</label>
                        <input required value={w.code} onChange={(e) => updateWingField(i, { code: e.target.value.toUpperCase() })} className="w-full p-2 border border-slate-200 rounded-lg" />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Wing Name *</label>
                        <input required value={w.name} onChange={(e) => updateWingField(i, { name: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Configuration</label>
                        <select value={w.configuration} onChange={(e) => updateWingField(i, { configuration: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg">
                          <option>1 RK</option><option>1 BHK</option><option>2 BHK</option><option>3 BHK</option><option>4 BHK</option><option>5 BHK</option><option>Office</option><option>Shop</option><option>Plot</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block font-semibold mb-1">Layout mode</label>
                        <select value={w.layoutMode || 'same'} onChange={(e) => updateWingField(i, { layoutMode: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg">
                          <option value="same">Same flats on every floor</option>
                          <option value="custom">Custom per floor</option>
                        </select>
                      </div>
                      {(w.layoutMode || 'same') === 'same' ? (
                        <>
                          <div>
                            <label className="block font-semibold mb-1">Total floors</label>
                            <input type="number" min="1" max="30" value={w.floors} onChange={(e) => updateWingField(i, { floors: Number(e.target.value || 1) })} className="w-full p-2 border border-slate-200 rounded-lg" />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Flats per floor</label>
                            <input type="number" min="1" max="25" value={w.flatsPerFloor} onChange={(e) => updateWingField(i, { flatsPerFloor: Number(e.target.value || 1) })} className="w-full p-2 border border-slate-200 rounded-lg" />
                          </div>
                        </>
                      ) : (
                        <div className="col-span-2 flex items-end justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              const list = w.customFloors || [];
                              updateWingField(i, { customFloors: [...list, { floorNo: list.length + 1, flats: 4, configuration: w.configuration || '2 BHK' }] });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#155DFC] font-semibold"
                          >
                            + Add Floor Row
                          </button>
                        </div>
                      )}
                    </div>
                    {w.layoutMode === 'custom' && (
                      <div className="space-y-1.5 bg-slate-50 p-2 rounded-lg border border-slate-100">
                        {(w.customFloors || []).map((cf, fi) => (
                          <div key={fi} className="grid grid-cols-3 gap-2 items-center">
                            <span className="font-semibold text-slate-600">Floor {cf.floorNo}</span>
                            <input
                              type="number"
                              min="1"
                              max="25"
                              value={cf.flats}
                              onChange={(e) => {
                                const next = (w.customFloors || []).map((x, xi) => (xi === fi ? { ...x, flats: Number(e.target.value || 1) } : x));
                                updateWingField(i, { customFloors: next });
                              }}
                              className="p-1.5 border rounded bg-white"
                              placeholder="Flats"
                            />
                            <select
                              value={cf.configuration}
                              onChange={(e) => {
                                const next = (w.customFloors || []).map((x, xi) => (xi === fi ? { ...x, configuration: e.target.value } : x));
                                updateWingField(i, { customFloors: next });
                              }}
                              className="p-1.5 border rounded bg-white"
                            >
                              <option>1 BHK</option><option>2 BHK</option><option>3 BHK</option><option>4 BHK</option><option>Shop</option><option>Office</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setBForm({ name: '', address: '', description: '', latitude: '', longitude: '', cover_image: '', building_type: 'Residential', wings: [{ code: 'A', name: 'Wing A', floors: 1, flatsPerFloor: 1, configuration: '2 BHK', layoutMode: 'same', customFloors: [{ floorNo: 1, flats: 1, configuration: '2 BHK' }] }] })} className="text-slate-500 font-semibold">Clear Form</button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-lg border border-slate-200">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">Create Building</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}

/**
 * Public customer-facing Building Availability Matrix (/building/:id) for Share links.
 */
export function PublicBuildingPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [wingFilter, setWingFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    fetch(`/api/public/buildings/${id}`).then((r) => r.json()).then(setData).catch(() => {});
  }, [id]);

  if (!data?.building) return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading building availability...</div>;
  const { building, units = [] } = data;
  const wings = [...new Set(units.map((u) => u.wing_code))];
  const filtered = units.filter((u) => (wingFilter === 'All' || u.wing_code === wingFilter) && (statusFilter === 'All' || u.status === statusFilter));
  const floors = [...new Set(filtered.map((u) => `${u.wing_code}::${u.floor_no}`))];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="bg-[#155DFC] text-white px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-blue-100 font-semibold">Live Building Availability Matrix</div>
            <h1 className="text-xl font-bold">{building.name}</h1>
            <p className="text-xs text-blue-100">{building.address}</p>
          </div>
          <div className="flex gap-2 text-xs font-semibold">
            <span className="px-3 py-1 rounded-full bg-white/15">{units.filter((u) => u.status === 'Available').length} Available</span>
            <span className="px-3 py-1 rounded-full bg-white/15">{units.length} Total Units</span>
          </div>
        </div>
      </header>
      <div className="max-w-6xl mx-auto p-6 space-y-5 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setWingFilter('All')} className={`px-3 py-1.5 rounded-lg font-semibold ${wingFilter === 'All' ? 'bg-[#155DFC] text-white' : 'bg-slate-100'}`}>All Wings</button>
            {wings.map((w) => <button key={w} onClick={() => setWingFilter(w)} className={`px-3 py-1.5 rounded-lg font-semibold ${wingFilter === w ? 'bg-[#155DFC] text-white' : 'bg-slate-100'}`}>Wing {w}</button>)}
          </div>
          <div className="flex gap-1.5">
            {['All', 'Available', 'Hold', 'Booked'].map((st) => (
              <button key={st} onClick={() => setStatusFilter(st)} className={`px-2.5 py-1.5 rounded-lg font-semibold ${statusFilter === st ? 'bg-slate-900 text-white' : 'bg-slate-100'}`}>{st}</button>
            ))}
          </div>
        </div>
        {floors.map((k) => {
          const [wc, fn] = k.split('::');
          const row = filtered.filter((u) => u.wing_code === wc && String(u.floor_no) === fn);
          return (
            <div key={k} className="space-y-2">
              <h2 className="font-bold text-sm text-slate-800">Wing {wc} - Floor {fn}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {row.map((u) => (
                  <div key={u.id} className={`p-3 rounded-xl border ${u.status === 'Available' ? 'bg-white border-emerald-300' : u.status === 'Hold' ? 'bg-amber-50 border-amber-300' : 'bg-slate-900 text-white border-slate-900'}`}>
                    <div className="flex justify-between font-bold"><span>{u.unit_number}</span><span className="text-[10px] uppercase">{u.status}</span></div>
                    <div className="text-[11px] opacity-80 mt-1">{u.configuration} • {u.area_sqft} sq.ft</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
