import React, { useEffect, useState } from 'react';
import { MapPin, CheckCircle2, ArrowRight, Home, Building2, KeyRound, Landmark } from 'lucide-react';
import { api, formatINR, parseJson } from '../lib/api';
import { AntocLogo, WhatsAppIcon } from '../components/AntocSymbols';

export default function PublicWebsitePage() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', property_interest: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    api('/public/site').then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">Loading website...</div>;

  const { config, business, properties, projects } = data;
  const brandColor = config.brandColor || '#6e59f1';
  const phone = config.whatsappNumber || business.phone || '7048136875';
  const displayProperties = (config.featuredPropertyIds?.length
    ? properties.filter((p) => config.featuredPropertyIds.includes(p.id))
    : properties);
  const displayProjects = (config.featuredProjectIds?.length
    ? projects.filter((pr) => config.featuredProjectIds.includes(pr.id))
    : projects);

  const submitLead = async (e) => {
    e.preventDefault();
    await api('/public/site/submit', { method: 'POST', body: form });
    setSubmitted(true);
    setForm({ name: '', phone: '', email: '', property_interest: '', message: '' });
  };

  const catIcons = [KeyRound, Building2, Home, Landmark];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Dark Translucent Header matching 1080p Website Builder Live Preview */}
      <header className="sticky top-0 z-30 bg-[#0B0D12]/95 backdrop-blur border-b border-white/10 px-6 py-3 text-white">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {config.logoUrl ? (
              <img src={config.logoUrl} alt="" className="w-8 h-8 rounded-lg object-cover" />
            ) : (
              <AntocLogo size={32} rounded="rounded-lg" />
            )}
            <span className="font-bold text-base tracking-tight">{config.brandName || 'Antoc Realty'}</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
            <a href="#about" className="hover:text-white">About</a>
            <a href="#explore" className="hover:text-white">Explore</a>
            <a href="#listings" className="hover:text-white">Properties</a>
            <a href="#projects" className="hover:text-white">Projects</a>
            <a href="#faqs" className="hover:text-white">FAQs</a>
            <a href={`https://wa.me/91${phone}`} target="_blank" rel="noreferrer" className="px-4 py-1.5 rounded-full bg-[#16A34A] text-white font-semibold inline-flex items-center gap-1.5">
              <WhatsAppIcon className="w-3.5 h-3.5" filled /> Book Site Visit
            </a>
          </nav>
        </div>
      </header>

      {/* Hero matching 1080p Website Builder Live Preview */}
      <section className="relative h-[500px] bg-slate-950 text-white flex items-center">
        <img src={config.heroImage || '/images/hero-tower.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/hero-tower.svg'; }} alt="" className="absolute inset-0 w-full h-full object-cover opacity-65" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent" />
        <div className="relative z-10 max-w-6xl mx-auto px-6 w-full">
          <div className="max-w-xl space-y-4">
            <h1 className="text-4xl sm:text-5xl font-extrabold leading-[1.1] tracking-tight">{config.heroText}</h1>
            <p className="text-slate-200 text-sm sm:text-base max-w-md">{config.heroSubtext}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a href="#listings" className="px-5 py-2.5 rounded-xl text-white font-semibold text-xs inline-flex items-center gap-2" style={{ backgroundColor: brandColor }}>
                Explore Properties <ArrowRight className="w-4 h-4" />
              </a>
              <a href={`https://wa.me/91${phone}`} target="_blank" rel="noreferrer" className="px-5 py-2.5 rounded-xl bg-[#16A34A] text-white font-semibold text-xs inline-flex items-center gap-2">
                <WhatsAppIcon className="w-4 h-4" filled /> WhatsApp Us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* About Us — Architectural Editorial Split matching 1080p Live Preview */}
      <section id="about" className="max-w-6xl mx-auto px-6 py-20 grid md:grid-cols-2 gap-12 items-center">
        <div className="space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">About Us</div>
          <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-slate-950">{config.aboutTitle}</h2>
          <p className="text-slate-600 text-sm leading-relaxed">{config.aboutText}</p>
        </div>
        <img src={config.aboutImage || '/images/about-villa.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/about-villa.svg'; }} alt="" className="w-full h-80 object-cover rounded-2xl shadow-lg" />
      </section>

      {/* Explore Diverse Real Estate — Pure Black Band matching 1080p Live Preview */}
      {(config.exploreCategories || []).length > 0 && (
        <section id="explore" className="bg-[#0A0A0A] text-white py-20 px-6">
          <div className="max-w-6xl mx-auto space-y-8">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Explore diverse real estate</h2>
              <p className="text-xs text-slate-400 mt-1.5">Every asset class we actively transact in, with live inventory across our markets.</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {config.exploreCategories.map((c, idx) => {
                const Icon = catIcons[idx % catIcons.length];
                return (
                  <a key={idx} href="#listings" className="p-6 rounded-2xl bg-[#121212] border border-white/10 hover:border-white/30 transition space-y-3 block">
                    <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-slate-200">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="font-bold text-base text-white">{c.title}</div>
                    <div className="text-xs text-slate-400">{c.subtitle}</div>
                    <div className="text-[11px] font-bold pt-1" style={{ color: brandColor }}>{c.count}</div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Featured Properties */}
      <section id="listings" className="bg-slate-50 py-16 px-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div>
            <h2 className="text-2xl font-bold">Featured Properties</h2>
            <p className="text-sm text-slate-500">Handpicked verified residences &amp; commercial spaces</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {displayProperties.map((p) => {
              const imgs = parseJson(p.images_json, []);
              return (
                <a key={p.id} href={`/property/${p.id}`} className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition">
                  <img src={imgs[0] || '/images/prop-flat.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/prop-flat.svg'; }} alt="" className="w-full h-48 object-cover" />
                  <div className="p-4 space-y-1.5">
                    <div className="flex justify-between text-xs"><span className="font-bold text-[#155DFC]">{p.listing_type}</span><span>{p.bhk}</span></div>
                    <h3 className="font-bold text-slate-900">{p.title}</h3>
                    <div className="text-xs text-slate-500 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {p.area_name}, {p.city}</div>
                    <div className="font-extrabold text-base pt-1" style={{ color: brandColor }}>{formatINR(p.price)}</div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Projects */}
      <section id="projects" className="max-w-6xl mx-auto px-6 py-16 space-y-6">
        <h2 className="text-2xl font-bold">Signature Projects</h2>
        <div className="grid md:grid-cols-2 gap-6">
          {displayProjects.map((pr) => {
            const imgs = parseJson(pr.images_json, []);
            return (
              <a key={pr.id} href={`/projects/${pr.id}`} className="rounded-2xl border border-slate-200 overflow-hidden flex flex-col sm:flex-row hover:shadow-md transition">
                <img src={imgs[0] || '/images/project-aerial.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/project-aerial.svg'; }} alt="" className="sm:w-52 h-48 object-cover" />
                <div className="p-5 space-y-2">
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-bold">{pr.status} • RERA {pr.rera_number}</span>
                  <h3 className="font-bold text-lg">{pr.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{pr.description}</p>
                  <div className="font-bold text-sm" style={{ color: brandColor }}>From {formatINR(pr.starting_price)}</div>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Numbers */}
      <section className="bg-[#0A0A0A] text-white py-12 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {(config.numbers || []).map((n, i) => (
            <div key={i}>
              <div className="text-3xl font-extrabold" style={{ color: brandColor }}>{n.value}</div>
              <div className="text-xs text-slate-400 mt-1">{n.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-slate-900 text-white py-16 px-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <h2 className="text-2xl font-bold">What Customers Say</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {(config.testimonials || []).map((t, i) => (
              <div key={i} className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                <p className="text-sm text-slate-300">“{t.quote}”</p>
                <div><div className="font-bold text-sm">{t.name}</div><div className="text-xs text-slate-400">{t.role}</div></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs + Contact Form */}
      <section id="faqs" className="max-w-6xl mx-auto px-6 py-16 grid md:grid-cols-2 gap-10">
        <div className="space-y-4">
          <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
          {(config.faqs || []).map((f, i) => (
            <div key={i} className="p-4 rounded-xl border border-slate-200">
              <div className="font-bold text-sm">{f.q}</div>
              <p className="text-xs text-slate-600 mt-1">{f.a}</p>
            </div>
          ))}
        </div>

        <div id="contact" className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
          <h2 className="text-xl font-bold">Schedule a Consultation</h2>
          {submitted ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" /> Thank you! Your inquiry is synced with our CRM team.
            </div>
          ) : (
            <form onSubmit={submitLead} className="space-y-3 text-xs">
              <input required placeholder="Your Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full p-2.5 rounded-lg border bg-white" />
              <input required placeholder="10-Digit Phone Number *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full p-2.5 rounded-lg border bg-white" />
              <input type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full p-2.5 rounded-lg border bg-white" />
              <input placeholder="Property / Project Interest" value={form.property_interest} onChange={(e) => setForm({ ...form, property_interest: e.target.value })} className="w-full p-2.5 rounded-lg border bg-white" />
              <textarea rows={3} placeholder="Your requirements..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full p-2.5 rounded-lg border bg-white" />
              <button type="submit" className="w-full py-3 rounded-xl text-white font-bold text-sm" style={{ backgroundColor: brandColor }}>
                Request Callback
              </button>
            </form>
          )}
        </div>
      </section>

      <footer className="border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {config.brandName} • Powered by Antoc AI CRM
      </footer>
    </div>
  );
}
