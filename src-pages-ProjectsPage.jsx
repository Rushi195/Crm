import React, { useEffect, useState } from 'react';
import { Plus, Search, Eye, Trash2, X, MapPin, Check, Edit3, Copy, Upload, Building2 } from 'lucide-react';
import Layout from '../components/Layout';
import { api, formatINR, parseJson, uploadFile } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const AMENITIES_LIST = [
  'Swimming Pool', 'Gym/Fitness Center', "Children's Play Area", 'Garden/Park', 'Sports Court',
  'Parking', '24/7 Security', 'Clubhouse', 'Jogging Track', 'Yoga/Meditation Area',
  'Power Backup', 'Elevator', 'CCTV Surveillance', 'Intercom Facility', 'Rainwater Harvesting',
  'Solar Panels', 'Landscaped Gardens', 'Community Hall', 'Library', 'Indoor Games Room',
  'Spa/Sauna', 'Cafeteria', 'Convenience Store', 'Pet Park', 'Cycling Track', 'Ventilation System',
];

export default function ProjectsPage() {
  const { notify } = useAuth();
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState(null);
  const [wizTab, setWizTab] = useState('project'); // 'project' | 'unit'
  const [form, setForm] = useState({
    project_type: 'Residential', title: '', rera_number: '', starting_price: '',
    description: '', master_plan_size: '', status: 'Pre Launch', possession_date: '',
    address: '', google_maps_link: '', youtube_url: '', brochure_url: '', images: [],
    amenities: ['Swimming Pool', 'Clubhouse', '24/7 Security', 'Parking'],
    nearby_locations: [{ name: 'BRTS Station', distance: '0.5 km' }],
    unit_plans: [{ title: '2 BHK Smart Flat', description: 'Spacious 2 BHK with balcony', specs: [{ label: 'Carpet Area', value: '860 sq.ft' }] }],
  });

  const openAdd = () => {
    setEditId(null);
    setWizTab('project');
    setForm({
      project_type: 'Residential', title: '', rera_number: '', starting_price: '',
      description: '', master_plan_size: '', status: 'Pre Launch', possession_date: '',
      address: '', google_maps_link: '', youtube_url: '', brochure_url: '', images: [],
      amenities: ['Swimming Pool', 'Clubhouse', '24/7 Security', 'Parking'],
      nearby_locations: [{ name: 'BRTS Station', distance: '0.5 km' }],
      unit_plans: [{ title: '2 BHK Smart Flat', description: 'Spacious 2 BHK with balcony', specs: [{ label: 'Carpet Area', value: '860 sq.ft' }] }],
    });
    setShowAdd(true);
  };

  const openEdit = (p) => {
    setEditId(p.id);
    setWizTab('project');
    setForm({
      project_type: p.project_type || 'Residential', title: p.title, rera_number: p.rera_number || '',
      starting_price: p.starting_price || '', description: p.description || '', master_plan_size: p.master_plan_size || '',
      status: p.status || 'Pre Launch', possession_date: p.possession_date || '', address: p.address || '',
      google_maps_link: p.google_maps_link || '', youtube_url: p.youtube_url || '', brochure_url: p.brochure_url || '',
      images: parseJson(p.images_json, []),
      amenities: parseJson(p.amenities_json, []),
      nearby_locations: parseJson(p.nearby_locations_json, []),
      unit_plans: parseJson(p.unit_plans_json, []),
    });
    setShowAdd(true);
  };

  const load = async () => {
    const res = await api(`/projects?search=${encodeURIComponent(search)}&type=${typeFilter}&status=${statusFilter}`);
    setProjects(res.projects || []);
  };

  useEffect(() => { load(); }, [search, typeFilter, statusFilter]);

  const toggleAmenity = (am) => {
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(am) ? f.amenities.filter((a) => a !== am) : [...f.amenities, am],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api(`/projects/${editId}`, { method: 'PUT', body: form });
        notify('Project updated!');
      } else {
        await api('/projects', { method: 'POST', body: form });
        notify('Project created successfully!');
      }
      setShowAdd(false);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const removeProject = async (id) => {
    await api(`/projects/${id}`, { method: 'DELETE' });
    notify('Project deleted');
    load();
  };

  return (
    <Layout title="Projects">
      <div className="space-y-4">
        {/* Header matching PDF page 120 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#155DFC] flex items-center justify-center"><Building2 className="w-4 h-4" /></div>
            <div>
              <h2 className="font-bold text-slate-900 text-base">My Projects</h2>
              <p className="text-xs text-slate-500">{projects.length} of {projects.length} project(s)</p>
            </div>
          </div>
          <button onClick={openAdd} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#155DFC] text-white text-xs font-semibold hover:bg-blue-700">
            <Plus className="w-4 h-4" /> Add New Project
          </button>
        </div>

        {/* Filter Bar matching PDF page 120 */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-3 flex flex-wrap items-center gap-2.5 text-xs">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title or RERA number..." className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg outline-none" />
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white">
            <option value="All">All Types</option><option>Residential</option><option>Commercial</option><option>Mixed Use</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white">
            <option value="All">All Status</option><option>Pre Launch</option><option>Under Construction</option><option>Ready to Move</option>
          </select>
          <button onClick={load} className="px-4 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold">Apply Filters</button>
          <button onClick={() => { setSearch(''); setTypeFilter('All'); setStatusFilter('All'); }} className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-600">Clear</button>
        </div>

        {/* Project Cards matching PDF page 120 */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p) => {
            const imgs = parseJson(p.images_json, []);
            return (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col shadow-xs">
                <div className="relative h-48">
                  <img src={imgs[0] || '/images/project-aerial.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/project-aerial.svg'; }} alt="" className="w-full h-full object-cover" />
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 text-emerald-700 text-[10px] font-bold shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Live
                  </span>
                  <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-white/95 text-slate-800 text-[11px] font-semibold inline-flex items-center gap-1 shadow-xs">
                    <Building2 className="w-3 h-3 text-[#155DFC]" /> {p.project_type}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-[15px]">{p.title}</h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-semibold whitespace-nowrap">{p.status}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                      <span>RERA: {p.rera_number || '—'}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1"><Eye className="w-3 h-3" /> {p.view_count} views</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">{p.description}</p>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-2">
                      <MapPin className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{p.address}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <a href={`/projects/${p.id}`} target="_blank" rel="noreferrer" className="flex-1 py-2 rounded-lg bg-[#155DFC] text-white text-xs font-semibold text-center inline-flex items-center justify-center gap-1.5 hover:bg-blue-700">
                      <Eye className="w-3.5 h-3.5" /> View Preview
                    </a>
                    <button onClick={() => openEdit(p)} className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50" title="Edit Project"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/projects/${p.id}`); notify('Project public link copied!'); }} className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50" title="Copy Link"><Copy className="w-3.5 h-3.5" /></button>
                    <button onClick={() => removeProject(p.id)} className="p-2 rounded-lg bg-rose-600 text-white hover:bg-rose-700" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Project Wizard Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex gap-4 text-xs font-bold">
                <button onClick={() => setWizTab('project')} className={`pb-1 border-b-2 ${wizTab === 'project' ? 'border-[#155DFC] text-[#155DFC]' : 'border-transparent text-slate-500'}`}>Project Details</button>
                <button onClick={() => setWizTab('unit')} className={`pb-1 border-b-2 ${wizTab === 'unit' ? 'border-[#155DFC] text-[#155DFC]' : 'border-transparent text-slate-500'}`}>Unit Details ({form.unit_plans.length})</button>
              </div>
              <button onClick={() => setShowAdd(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-5 text-xs">
              {wizTab === 'project' ? (
                <>
                  <div>
                    <label className="block font-bold mb-2">Select Project Type *</label>
                    <div className="grid grid-cols-3 gap-3">
                      {['Residential', 'Commercial', 'Mixed Use'].map((t) => (
                        <button key={t} type="button" onClick={() => setForm({ ...form, project_type: t })} className={`p-3 rounded-xl border text-center font-semibold ${form.project_type === t ? 'border-[#155DFC] bg-blue-50 text-[#155DFC]' : 'border-slate-200'}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2"><label className="block font-semibold mb-1">Project Title *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Airway 22 At Prime Location" className="w-full p-2 rounded-lg border border-slate-200" /></div>
                    <div><label className="block font-semibold mb-1">RERA Number</label><input value={form.rera_number} onChange={(e) => setForm({ ...form, rera_number: e.target.value })} placeholder="ACD1253678" className="w-full p-2 rounded-lg border border-slate-200" /></div>
                    <div><label className="block font-semibold mb-1">Starting Price (₹)</label><input type="number" value={form.starting_price} onChange={(e) => setForm({ ...form, starting_price: e.target.value })} placeholder="5000000" className="w-full p-2 rounded-lg border border-slate-200" /></div>
                    <div><label className="block font-semibold mb-1">Project Status</label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200"><option>Pre Launch</option><option>Under Construction</option><option>Ready to Move</option></select></div>
                    <div><label className="block font-semibold mb-1">Possession Date</label><input type="date" value={form.possession_date} onChange={(e) => setForm({ ...form, possession_date: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                    <div className="sm:col-span-2"><label className="block font-semibold mb-1">Address</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Enter full address" className="w-full p-2 rounded-lg border border-slate-200" /></div>
                    <div className="sm:col-span-2"><label className="block font-semibold mb-1">Description</label><textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                    <div><label className="block font-semibold mb-1">Google Maps Link</label><input value={form.google_maps_link} onChange={(e) => setForm({ ...form, google_maps_link: e.target.value })} placeholder="https://maps.google.com/..." className="w-full p-2 rounded-lg border border-slate-200" /></div>
                    <div><label className="block font-semibold mb-1">YouTube Video URL</label><input value={form.youtube_url} onChange={(e) => setForm({ ...form, youtube_url: e.target.value })} placeholder="https://youtube.com/watch?v=..." className="w-full p-2 rounded-lg border border-slate-200" /></div>
                    <div className="sm:col-span-2 flex flex-wrap gap-3">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50 font-semibold">
                        <Upload className="w-3.5 h-3.5" /> Upload Project Image ({(form.images || []).length})
                        <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const u = await uploadFile(f); setForm({ ...form, images: [...(form.images || []), u.url] }); notify('Project image uploaded!'); } }} />
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50 font-semibold">
                        <Upload className="w-3.5 h-3.5" /> {form.brochure_url ? 'Brochure PDF Attached ✓' : 'Upload General Brochure PDF'}
                        <input type="file" accept=".pdf" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const u = await uploadFile(f); setForm({ ...form, brochure_url: u.url }); notify('Project brochure uploaded!'); } }} />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">Nearby Locations ({(form.nearby_locations || []).length})</span>
                      <button type="button" onClick={() => setForm({ ...form, nearby_locations: [...(form.nearby_locations || []), { name: '', distance: '' }] })} className="text-[#155DFC] font-semibold">+ Add Location</button>
                    </div>
                    {(form.nearby_locations || []).map((nl, idx) => (
                      <div key={idx} className="grid grid-cols-5 gap-2 items-center">
                        <input value={nl.name} onChange={(e) => { const next = [...form.nearby_locations]; next[idx].name = e.target.value; setForm({ ...form, nearby_locations: next }); }} placeholder="e.g. Metro Station" className="col-span-3 p-2 border rounded-lg" />
                        <input value={nl.distance} onChange={(e) => { const next = [...form.nearby_locations]; next[idx].distance = e.target.value; setForm({ ...form, nearby_locations: next }); }} placeholder="1.2 km" className="p-2 border rounded-lg" />
                        <button type="button" onClick={() => setForm({ ...form, nearby_locations: form.nearby_locations.filter((_, i) => i !== idx) })} className="text-red-500 font-semibold">Remove</button>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold">Select Amenities ({form.amenities.length} selected)</span>
                      <div className="space-x-2">
                        <button type="button" onClick={() => setForm({ ...form, amenities: AMENITIES_LIST })} className="text-[#155DFC] font-semibold">Select All</button>
                        <button type="button" onClick={() => setForm({ ...form, amenities: [] })} className="text-slate-500 font-semibold">Clear All</button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                      {AMENITIES_LIST.map((am) => {
                        const sel = form.amenities.includes(am);
                        return (
                          <button key={am} type="button" onClick={() => toggleAmenity(am)} className={`p-2 rounded-lg border text-left flex items-center justify-between ${sel ? 'border-[#155DFC] bg-blue-50 text-[#155DFC] font-semibold' : 'border-slate-200 text-slate-600'}`}>
                            <span className="truncate">{am}</span>
                            {sel && <Check className="w-3 h-3 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="bg-[#155DFC] text-white p-3 rounded-lg font-bold">Unit Plan Details</div>
                  {form.unit_plans.map((u, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-200 space-y-2">
                      <input value={u.title} onChange={(e) => { const next = [...form.unit_plans]; next[idx].title = e.target.value; setForm({ ...form, unit_plans: next }); }} placeholder="Unit Plan Title (e.g., 2 BHK Flat)" className="w-full p-2 border border-slate-200 rounded-lg font-semibold" />
                      <textarea rows={2} value={u.description} onChange={(e) => { const next = [...form.unit_plans]; next[idx].description = e.target.value; setForm({ ...form, unit_plans: next }); }} className="w-full p-2 border border-slate-200 rounded-lg" />
                    </div>
                  ))}
                  <button type="button" onClick={() => setForm({ ...form, unit_plans: [...form.unit_plans, { title: '3 BHK Flat', description: 'Corner unit plan', specs: [] }] })} className="px-3 py-1.5 border border-slate-200 rounded-lg font-semibold">
                    + Add Unit Plan
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg border border-slate-200">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#155DFC] text-white font-semibold">{editId ? 'Save Project' : 'Publish Project'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
