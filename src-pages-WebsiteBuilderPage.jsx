import React, { useEffect, useState } from 'react';
import { Copy, ExternalLink, Globe, Save, CheckCircle2, Eye, RotateCcw, Plus, Trash2, Upload, Link2, Mail } from 'lucide-react';
import Layout from '../components/Layout';
import { api, uploadFile, formatINR, parseJson } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AntocLogo } from '../components/AntocSymbols';

const DEFAULT_EXPLORE = [
  { title: 'Residential Flats', subtitle: '2, 3 & 4 BHK Luxury Homes', count: '42 Listings' },
  { title: 'Bungalows & Villas', subtitle: 'Gated Community Estates', count: '14 Listings' },
  { title: 'Commercial Offices', subtitle: 'IT Parks & High-Street Retail', count: '19 Listings' },
  { title: 'Pre-Launch Projects', subtitle: 'RERA Approved Early Bird Deals', count: '8 Projects' },
];

export default function WebsiteBuilderPage() {
  const { notify } = useAuth();
  const [tab, setTab] = useState('content'); // 'content' | 'links' | 'submissions' | 'domain'
  const [config, setConfig] = useState(null);
  const [customDomain, setCustomDomain] = useState('');
  const [published, setPublished] = useState(true);
  const [submissions, setSubmissions] = useState([]);
  const [links, setLinks] = useState([]);
  const [properties, setProperties] = useState([]);
  const [projects, setProjects] = useState([]);
  const [openSec, setOpenSec] = useState('00');
  const [newLink, setNewLink] = useState({ slug: '', target_title: 'Featured Launch', target_url: '/site', utm_source: 'meta_ads' });

  const load = async () => {
    const [res, pRes, prRes] = await Promise.all([api('/website'), api('/properties'), api('/projects')]);
    const cfg = res.config || {};
    if (!cfg.exploreCategories) cfg.exploreCategories = DEFAULT_EXPLORE;
    if (!cfg.featuredPropertyIds) cfg.featuredPropertyIds = (pRes.properties || []).slice(0, 6).map((p) => p.id);
    if (!cfg.featuredProjectIds) cfg.featuredProjectIds = (prRes.projects || []).slice(0, 4).map((p) => p.id);
    setConfig(cfg);
    setCustomDomain(res.customDomain || '');
    setPublished(res.published);
    setSubmissions(res.submissions || []);
    setLinks(res.links || []);
    setProperties(pRes.properties || []);
    setProjects(prRes.projects || []);
  };
  useEffect(() => { load(); }, []);

  const save = async (nextPub = published) => {
    await api('/website', { method: 'PUT', body: { config, customDomain, published: nextPub } });
    notify('Website changes saved & published!');
    load();
  };

  const handleImageUpload = async (field, file) => {
    if (!file) return;
    try {
      const up = await uploadFile(file);
      setConfig((c) => ({ ...c, [field]: up.url }));
      notify('Image uploaded!');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleFeatured = (key, id) => {
    setConfig((c) => {
      const list = c[key] || [];
      return { ...c, [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
    });
  };

  const addTrackingLink = async (e) => {
    e.preventDefault();
    await api('/website/links', { method: 'POST', body: newLink });
    notify('Tracking link created!');
    setNewLink({ slug: '', target_title: 'Featured Launch', target_url: '/site', utm_source: 'meta_ads' });
    load();
  };

  if (!config) return <Layout title="Website"><div className="py-20 text-center text-sm text-slate-400">Loading website builder...</div></Layout>;

  const liveUrl = `${window.location.origin}/site`;

  return (
    <Layout title="Website">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">Manage website</h2>
            <p className="text-xs text-slate-500">Edit branding, sections, featured listings and settings</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button onClick={() => { navigator.clipboard.writeText(liveUrl); notify('Website URL copied!'); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50">
              <Copy className="w-3.5 h-3.5" /> Copy URL
            </button>
            <a href="/site" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50">
              <ExternalLink className="w-3.5 h-3.5" /> View site
            </a>
            <button onClick={() => save(!published)} className={`px-3.5 py-1.5 rounded-lg font-semibold ${published ? 'bg-slate-900 text-white' : 'bg-emerald-600 text-white'}`}>
              {published ? 'Unpublish' : 'Publish'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 px-1 text-xs font-semibold">
          {[
            ['content', 'Content', null],
            ['links', `Link Management`, Link2],
            ['submissions', `Submissions`, Mail],
            ['domain', 'Domain Connect', Globe],
          ].map(([k, lbl, Icon]) => (
            <button key={k} onClick={() => setTab(k)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${tab === k ? 'bg-slate-200/80 text-slate-900' : 'text-slate-600 hover:bg-slate-100'}`}>
              {Icon && <Icon className="w-3.5 h-3.5" />}
              <span>{lbl}</span>
            </button>
          ))}
        </div>

        {tab === 'content' && (
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
              <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b">
                <div>
                  <span className="font-bold text-sm text-slate-900">Site content</span>
                  <span className="ml-2 text-[11px] text-emerald-600 font-medium">All changes saved</span>
                </div>
                <div className="flex items-center gap-2">
                  <a href="/site" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50">
                    <Eye className="w-3.5 h-3.5" /> Preview site
                  </a>
                  <button type="button" onClick={() => { load(); notify('Preview link refreshed'); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50">
                    <RotateCcw className="w-3.5 h-3.5" /> Reset preview link
                  </button>
                  <button onClick={() => save(published)} className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-[#2563EB] text-white font-semibold">
                    <Save className="w-3.5 h-3.5" /> Save changes
                  </button>
                </div>
              </div>

              {[
                ['00', '00 Content & function'],
                ['01', '01 Hero section'],
                ['02', '02 About section'],
                ['03', '03 Featured property & projects'],
                ['04', '04 Explore real estate we work'],
                ['05', '05 What customers say'],
                ['06', '06 Numbers'],
                ['07', '07 Frequently asked questions'],
              ].map(([sec, title]) => (
                <div key={sec} className="border border-slate-200 rounded-xl overflow-hidden">
                  <button type="button" onClick={() => setOpenSec(openSec === sec ? '' : sec)} className="w-full px-4 py-3 bg-slate-50 font-bold text-left flex justify-between items-center">
                    <span>{title}</span><span>{openSec === sec ? '−' : '+'}</span>
                  </button>
                  {openSec === sec && (
                    <div className="p-4 space-y-3">
                      {sec === '00' && (
                        <>
                          <div><label className="block font-semibold mb-1">Brand name *</label><input value={config.brandName || ''} onChange={(e) => setConfig({ ...config, brandName: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                          <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block font-semibold mb-1">Logo</label>
                              <div className="flex items-center gap-2">
                                <div className="w-12 h-12 rounded-lg border bg-slate-50 flex items-center justify-center overflow-hidden">
                                  {config.logoUrl ? <img src={config.logoUrl} alt="" className="w-full h-full object-cover" /> : <AntocLogo size={48} rounded="rounded-lg" />}
                                </div>
                                <label className="px-2.5 py-1.5 rounded border border-slate-200 cursor-pointer font-semibold hover:bg-slate-50">
                                  Replace
                                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload('logoUrl', e.target.files?.[0])} />
                                </label>
                                {config.logoUrl && <button type="button" onClick={() => setConfig({ ...config, logoUrl: '' })} className="px-2 py-1.5 text-red-600 font-semibold">Remove</button>}
                              </div>
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">Favicon</label>
                              <div className="flex items-center gap-2">
                                <div className="w-12 h-12 rounded-lg border bg-slate-50 flex items-center justify-center overflow-hidden">
                                  {config.faviconUrl ? <img src={config.faviconUrl} alt="" className="w-full h-full object-cover" /> : <AntocLogo size={48} rounded="rounded-lg" />}
                                </div>
                                <label className="px-2.5 py-1.5 rounded border border-slate-200 cursor-pointer font-semibold hover:bg-slate-50">
                                  Replace
                                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload('faviconUrl', e.target.files?.[0])} />
                                </label>
                                {config.faviconUrl && <button type="button" onClick={() => setConfig({ ...config, faviconUrl: '' })} className="px-2 py-1.5 text-red-600 font-semibold">Remove</button>}
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block font-semibold mb-1">Brand colour</label>
                              <div className="flex items-center gap-2">
                                <input type="color" value={config.brandColor || '#6e59f1'} onChange={(e) => setConfig({ ...config, brandColor: e.target.value })} className="w-12 h-9 p-1 border rounded-lg" />
                                <input value={config.brandColor || '#6e59f1'} onChange={(e) => setConfig({ ...config, brandColor: e.target.value })} className="flex-1 p-2 border rounded-lg font-mono" />
                              </div>
                            </div>
                            <div><label className="block font-semibold mb-1">SEO title *</label><input value={config.seoTitle || ''} onChange={(e) => setConfig({ ...config, seoTitle: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                          </div>
                        </>
                      )}

                      {sec === '01' && (
                        <>
                          <div><label className="block font-semibold mb-1">Hero text *</label><input value={config.heroText || ''} onChange={(e) => setConfig({ ...config, heroText: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                          <div><label className="block font-semibold mb-1">Hero subtext</label><textarea rows={2} value={config.heroSubtext || ''} onChange={(e) => setConfig({ ...config, heroSubtext: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                          <div>
                            <label className="block font-semibold mb-1">Hero image *</label>
                            <div className="flex items-center gap-3 mb-2">
                              {config.heroImage && <img src={config.heroImage} alt="" className="w-24 h-14 rounded-lg object-cover border" />}
                              <label className="px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer font-semibold inline-flex items-center gap-1 hover:bg-slate-50">
                                <Upload className="w-3.5 h-3.5" /> Replace
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload('heroImage', e.target.files?.[0])} />
                              </label>
                            </div>
                            <input value={config.heroImage || ''} onChange={(e) => setConfig({ ...config, heroImage: e.target.value })} placeholder="Or paste image URL..." className="w-full p-2 border rounded-lg" />
                          </div>
                        </>
                      )}

                      {sec === '02' && (
                        <>
                          <div><label className="block font-semibold mb-1">About Title</label><input value={config.aboutTitle || ''} onChange={(e) => setConfig({ ...config, aboutTitle: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                          <div><label className="block font-semibold mb-1">About Text</label><textarea rows={3} value={config.aboutText || ''} onChange={(e) => setConfig({ ...config, aboutText: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                          <div>
                            <label className="block font-semibold mb-1">About Image</label>
                            <div className="flex items-center gap-3 mb-2">
                              {config.aboutImage && <img src={config.aboutImage} alt="" className="w-20 h-14 rounded-lg object-cover border" />}
                              <label className="px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer font-semibold inline-flex items-center gap-1 hover:bg-slate-50">
                                <Upload className="w-3.5 h-3.5" /> Upload
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload('aboutImage', e.target.files?.[0])} />
                              </label>
                            </div>
                            <input value={config.aboutImage || ''} onChange={(e) => setConfig({ ...config, aboutImage: e.target.value })} className="w-full p-2 border rounded-lg" />
                          </div>
                        </>
                      )}

                      {sec === '03' && (
                        <div className="space-y-4">
                          <div>
                            <div className="font-bold mb-2">Featured Properties ({(config.featuredPropertyIds || []).length} selected)</div>
                            <div className="grid sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                              {properties.map((p) => {
                                const checked = (config.featuredPropertyIds || []).includes(p.id);
                                return (
                                  <label key={p.id} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${checked ? 'border-blue-500 bg-blue-50/40' : 'border-slate-200'}`}>
                                    <input type="checkbox" checked={checked} onChange={() => toggleFeatured('featuredPropertyIds', p.id)} />
                                    <span className="truncate font-semibold">{p.title}</span>
                                    <span className="ml-auto text-slate-500">{formatINR(p.price)}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                          <div>
                            <div className="font-bold mb-2">Featured Projects ({(config.featuredProjectIds || []).length} selected)</div>
                            <div className="grid sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                              {projects.map((pr) => {
                                const checked = (config.featuredProjectIds || []).includes(pr.id);
                                return (
                                  <label key={pr.id} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${checked ? 'border-blue-500 bg-blue-50/40' : 'border-slate-200'}`}>
                                    <input type="checkbox" checked={checked} onChange={() => toggleFeatured('featuredProjectIds', pr.id)} />
                                    <span className="truncate font-semibold">{pr.title}</span>
                                    <span className="ml-auto text-slate-500">{pr.status}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {sec === '04' && (
                        <div className="space-y-2">
                          {(config.exploreCategories || []).map((cat, i) => (
                            <div key={i} className="p-2.5 border rounded-lg grid sm:grid-cols-3 gap-2 items-center">
                              <input value={cat.title} onChange={(e) => { const next = [...config.exploreCategories]; next[i].title = e.target.value; setConfig({ ...config, exploreCategories: next }); }} placeholder="Category Title" className="p-1.5 border rounded font-semibold" />
                              <input value={cat.subtitle} onChange={(e) => { const next = [...config.exploreCategories]; next[i].subtitle = e.target.value; setConfig({ ...config, exploreCategories: next }); }} placeholder="Subtitle" className="p-1.5 border rounded" />
                              <div className="flex gap-1.5">
                                <input value={cat.count} onChange={(e) => { const next = [...config.exploreCategories]; next[i].count = e.target.value; setConfig({ ...config, exploreCategories: next }); }} placeholder="e.g. 24 Listings" className="flex-1 p-1.5 border rounded" />
                                <button type="button" onClick={() => setConfig({ ...config, exploreCategories: config.exploreCategories.filter((_, idx) => idx !== i) })} className="p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                            </div>
                          ))}
                          <button type="button" onClick={() => setConfig({ ...config, exploreCategories: [...(config.exploreCategories || []), { title: 'New Category', subtitle: 'Curated options', count: '10+ Listings' }] })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold">
                            <Plus className="w-3.5 h-3.5" /> Add Category
                          </button>
                        </div>
                      )}

                      {sec === '05' && (
                        <div className="space-y-2">
                          {(config.testimonials || []).map((t, i) => (
                            <div key={i} className="p-2.5 border rounded-lg space-y-1.5">
                              <div className="flex gap-2">
                                <input value={t.name} onChange={(e) => { const next = [...config.testimonials]; next[i].name = e.target.value; setConfig({ ...config, testimonials: next }); }} placeholder="Customer Name" className="flex-1 p-1.5 border rounded font-semibold" />
                                <input value={t.role || ''} onChange={(e) => { const next = [...config.testimonials]; next[i].role = e.target.value; setConfig({ ...config, testimonials: next }); }} placeholder="Deal / Role" className="flex-1 p-1.5 border rounded" />
                                <button type="button" onClick={() => setConfig({ ...config, testimonials: config.testimonials.filter((_, idx) => idx !== i) })} className="p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                              <textarea rows={2} value={t.quote} onChange={(e) => { const next = [...config.testimonials]; next[i].quote = e.target.value; setConfig({ ...config, testimonials: next }); }} className="w-full p-1.5 border rounded" />
                            </div>
                          ))}
                          <button type="button" onClick={() => setConfig({ ...config, testimonials: [...(config.testimonials || []), { name: 'New Buyer', role: 'Verified Client', quote: 'Seamless advisory & site tour experience.' }] })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold">
                            <Plus className="w-3.5 h-3.5" /> Add Testimonial
                          </button>
                        </div>
                      )}

                      {sec === '06' && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            {(config.numbers || []).map((n, i) => (
                              <div key={i} className="p-2 border rounded-lg space-y-1">
                                <div className="flex gap-1">
                                  <input value={n.value} onChange={(e) => { const next = [...config.numbers]; next[i].value = e.target.value; setConfig({ ...config, numbers: next }); }} className="flex-1 p-1 border rounded font-bold" />
                                  <button type="button" onClick={() => setConfig({ ...config, numbers: config.numbers.filter((_, idx) => idx !== i) })} className="text-red-500 px-1"><Trash2 className="w-3 h-3" /></button>
                                </div>
                                <input value={n.label} onChange={(e) => { const next = [...config.numbers]; next[i].label = e.target.value; setConfig({ ...config, numbers: next }); }} className="w-full p-1 border rounded" />
                              </div>
                            ))}
                          </div>
                          <button type="button" onClick={() => setConfig({ ...config, numbers: [...(config.numbers || []), { value: '100+', label: 'Active Listings' }] })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold">
                            <Plus className="w-3.5 h-3.5" /> Add Metric
                          </button>
                        </div>
                      )}

                      {sec === '07' && (
                        <div className="space-y-2">
                          {(config.faqs || []).map((f, i) => (
                            <div key={i} className="p-2 border rounded-lg space-y-1">
                              <div className="flex gap-2">
                                <input value={f.q} onChange={(e) => { const next = [...config.faqs]; next[i].q = e.target.value; setConfig({ ...config, faqs: next }); }} className="flex-1 p-1.5 border rounded font-semibold" />
                                <button type="button" onClick={() => setConfig({ ...config, faqs: config.faqs.filter((_, idx) => idx !== i) })} className="text-red-500 px-1"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                              <textarea rows={2} value={f.a} onChange={(e) => { const next = [...config.faqs]; next[i].a = e.target.value; setConfig({ ...config, faqs: next }); }} className="w-full p-1.5 border rounded" />
                            </div>
                          ))}
                          <button type="button" onClick={() => setConfig({ ...config, faqs: [...(config.faqs || []), { q: 'How do I book a site visit?', a: 'Submit your details in the inquiry form and our advisor will arrange a guided tour.' }] })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold">
                            <Plus className="w-3.5 h-3.5" /> Add FAQ
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Live Preview Right Pane matching 1080p video */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 h-fit sticky top-20">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold">Live preview</span>
                <span className="text-emerald-600 font-semibold">● {published ? 'Published' : 'Draft'}</span>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-inner bg-white max-h-[540px] overflow-y-auto">
                <div className="bg-[#0B0D12] text-white px-3 py-2 flex items-center justify-between text-[10px]">
                  <span className="font-bold inline-flex items-center gap-1.5">
                    {config.logoUrl ? <img src={config.logoUrl} alt="" className="w-4 h-4 rounded" /> : <AntocLogo size={16} rounded="rounded" />}
                    {config.brandName}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#16A34A] text-white font-semibold">Book Visit</span>
                </div>
                <div className="relative h-44 bg-slate-950 text-white p-5 flex flex-col justify-center">
                  <img src={config.heroImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" />
                  <div className="relative z-10 max-w-[85%]">
                    <div className="text-lg font-extrabold leading-tight">{config.heroText}</div>
                    <div className="text-[10px] opacity-90 mt-1.5 line-clamp-2">{config.heroSubtext}</div>
                  </div>
                </div>
                <div className="p-4 bg-white grid grid-cols-2 gap-3 items-center">
                  <div>
                    <div className="text-[8px] font-bold uppercase text-slate-400">About Us</div>
                    <div className="font-extrabold text-xs text-slate-900 leading-tight mt-0.5">{config.aboutTitle}</div>
                    <p className="text-[9px] text-slate-500 line-clamp-3 mt-1">{config.aboutText}</p>
                  </div>
                  <img src={config.aboutImage} alt="" className="w-full h-24 object-cover rounded-lg" />
                </div>
                <div className="p-4 bg-[#0A0A0A] text-white space-y-2.5">
                  <div className="font-bold text-xs">Explore diverse real estate</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(config.exploreCategories || []).slice(0, 4).map((c, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-[#121212] border border-white/10">
                        <div className="font-bold text-[10px] text-white truncate">{c.title}</div>
                        <div className="text-[9px] text-slate-400 truncate">{c.subtitle}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 grid grid-cols-2 gap-2">
                  {properties.filter((p) => (config.featuredPropertyIds || []).includes(p.id)).slice(0, 2).map((p) => {
                    const imgs = parseJson(p.images_json, []);
                    return (
                      <div key={p.id} className="rounded-lg border bg-white overflow-hidden">
                        <img src={imgs[0]} alt="" className="w-full h-14 object-cover" />
                        <div className="p-1.5 text-[10px] font-semibold truncate">{p.title}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="text-[10px] text-slate-400">Scroll inside the frame. Unsaved edits appear after Save.</div>
            </div>
          </div>
        )}

        {tab === 'links' && (
          <div className="grid lg:grid-cols-12 gap-5 text-xs">
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit">
              <h3 className="font-bold text-sm">Contact Buttons & Site Links</h3>
              <div><label className="block font-semibold mb-1">WhatsApp Number</label><input value={config.whatsappNumber || ''} onChange={(e) => setConfig({ ...config, whatsappNumber: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
              <div><label className="block font-semibold mb-1">Call Number</label><input value={config.callNumber || ''} onChange={(e) => setConfig({ ...config, callNumber: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
              <button onClick={() => save(published)} className="px-4 py-2 rounded-lg bg-[#2563EB] text-white font-semibold">Save Contact Buttons</button>

              <form onSubmit={addTrackingLink} className="pt-4 border-t border-slate-100 space-y-2.5">
                <div className="font-bold text-sm">Create Campaign Shortlink</div>
                <input required placeholder="Slug (e.g., meta-2bhk-ambawadi)" value={newLink.slug} onChange={(e) => setNewLink({ ...newLink, slug: e.target.value })} className="w-full p-2 border rounded-lg" />
                <input required placeholder="Target Label" value={newLink.target_title} onChange={(e) => setNewLink({ ...newLink, target_title: e.target.value })} className="w-full p-2 border rounded-lg" />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Target URL (/site)" value={newLink.target_url} onChange={(e) => setNewLink({ ...newLink, target_url: e.target.value })} className="p-2 border rounded-lg" />
                  <input placeholder="UTM Source" value={newLink.utm_source} onChange={(e) => setNewLink({ ...newLink, utm_source: e.target.value })} className="p-2 border rounded-lg" />
                </div>
                <button type="submit" className="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold inline-flex items-center justify-center gap-1">
                  <Link2 className="w-3.5 h-3.5" /> Create Tracking Link
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-4 border-b font-bold text-sm">Tracked Website Links ({links.length})</div>
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                  <tr><th className="px-4 py-2.5">Shortlink</th><th className="px-4 py-2.5">Target</th><th className="px-4 py-2.5">UTM</th><th className="px-4 py-2.5">Clicks</th><th className="px-4 py-2.5 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {links.length === 0 ? (
                    <tr><td colSpan={5} className="py-10 text-center text-slate-400">No tracking links created yet.</td></tr>
                  ) : links.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3 font-mono text-blue-600">/{l.slug}</td>
                      <td className="px-4 py-3 font-semibold">{l.target_title}</td>
                      <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-slate-100">{l.utm_source}</span></td>
                      <td className="px-4 py-3 font-bold">{l.clicks}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/api/public/site/go/${l.slug}`); notify('Tracking URL copied!'); }} className="text-blue-600 font-semibold">Copy</button>
                        <button onClick={async () => { await api(`/website/links/${l.id}`, { method: 'DELETE' }); load(); }} className="text-red-500">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'submissions' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b text-slate-500 uppercase text-[11px]">
                <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Interest</th><th className="px-4 py-3">Message</th><th className="px-4 py-3 text-right">Lead Sync</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-semibold">{s.name}</td>
                    <td className="px-4 py-3">+91-{s.phone}</td>
                    <td className="px-4 py-3">{s.property_interest || '—'}</td>
                    <td className="px-4 py-3">{s.message}</td>
                    <td className="px-4 py-3 text-right">
                      {s.synced_lead_id ? (
                        <span className="text-emerald-600 font-semibold inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Synced to Leads</span>
                      ) : (
                        <button onClick={async () => { await api(`/website/submissions/${s.id}/sync-lead`, { method: 'POST' }); notify('Synced to Leads!'); load(); }} className="px-3 py-1 rounded bg-blue-600 text-white font-semibold">
                          Sync to Leads
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'domain' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs max-w-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2"><Globe className="w-4 h-4 text-blue-600" /> Custom Domain</h3>
              {customDomain && <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">Active</span>}
            </div>
            <p className="text-slate-500">Point your own hostname to this site. Once active, share your custom domain instead of the default path URL.</p>
            <div className="flex gap-2">
              <input value={customDomain} onChange={(e) => setCustomDomain(e.target.value)} placeholder="e.g., keval.passdn.com" className="flex-1 p-2.5 border rounded-lg font-medium" />
              {customDomain && (
                <button type="button" onClick={() => { setCustomDomain(''); save(published); }} className="px-3 py-2 border rounded-lg text-red-600 font-semibold">Remove</button>
              )}
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-mono">
              Type: CNAME • Name: @ or www • Target: {window.location.hostname}
            </div>
            <button onClick={() => save(published)} className="px-4 py-2 rounded-lg bg-[#2563EB] text-white font-semibold">Save Custom Domain</button>
          </div>
        )}
      </div>
    </Layout>
  );
}
