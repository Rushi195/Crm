import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Phone, Share2, MapPin, Building2, CheckCircle2, Tag, Layers, Car, Sofa, Compass, Home } from 'lucide-react';
import { api, formatINR, parseJson } from '../lib/api';
import { WhatsAppIcon } from '../components/AntocSymbols';

export default function PublicPropertyPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);

  useEffect(() => {
    api(`/public/properties/${id}`).then(setData).catch(() => {});
  }, [id]);

  if (!data) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">Loading property micro-site...</div>;
  }

  const { property: p, business } = data;
  const imgs = parseJson(p.images_json, []);
  const phone = business?.owner_phone || '7048136875';
  const bizName = business?.business_name || 'Antoc CRM Official';

  return (
    <div className="min-h-screen bg-[#EEF2FF]/60">
      {/* Top Vivid Blue Shared Banner matching 1080p video */}
      <div className="bg-[#155DFC] text-white px-4 py-3 shadow-xs">
        <div className="max-w-5xl mx-auto flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/15 border border-white/25 font-bold text-sm flex items-center justify-center">
              {bizName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider opacity-80 font-semibold">{bizName}</div>
              <div className="font-bold text-sm">{bizName} shared this property with you</div>
              <div className="opacity-85 text-[11px] flex items-center gap-1"><Home className="w-3 h-3" /> {p.title}</div>
            </div>
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(window.location.href)}
            className="px-4 py-1.5 rounded-full bg-white text-[#155DFC] font-bold inline-flex items-center gap-1.5 shadow-xs hover:bg-slate-50"
          >
            <Share2 className="w-3.5 h-3.5" /> Share
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        {/* Hero Image Mosaic */}
        <div className="grid sm:grid-cols-3 gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
          <img src={imgs[0] || '/images/prop-flat.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/prop-flat.svg'; }} alt="" className="sm:col-span-2 w-full h-72 sm:h-96 object-cover rounded-xl" />
          <div className="grid grid-rows-2 gap-3">
            <img src={imgs[1] || '/images/prop-interior.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/prop-interior.svg'; }} alt="" className="w-full h-full object-cover rounded-xl" />
            <img src={imgs[2] || '/images/about-villa.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/about-villa.svg'; }} alt="" className="w-full h-full object-cover rounded-xl" />
          </div>
        </div>

        {/* Title + Right Contact Card */}
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                  <Building2 className="w-3 h-3" /> {p.category || p.property_type}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                  <Tag className="w-3 h-3" /> {p.listing_type === 'Sell' ? 'Sale' : p.listing_type}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 text-[11px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> {p.construction_status}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{p.title}</h1>
              <div className="text-xs font-semibold text-[#155DFC] mt-1">by {bizName}</div>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1.5">
                <MapPin className="w-3.5 h-3.5" /> {p.landmark ? `${p.landmark}, ` : ''}{p.area_name}, {p.city}
              </p>
              <div className="text-2xl font-extrabold text-[#155DFC] mt-3">{formatINR(p.price)}</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
              <h2 className="font-bold text-slate-900 text-base">More about {p.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{p.description || 'Verified real estate listing managed by Antoc AI CRM.'}</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-bold text-slate-900 text-base">Specifications</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  ['Property type', p.property_type || p.bhk, Home],
                  ['Wing', p.wing || 'A', Building2],
                  ['Unit', p.unit_number || '404', Tag],
                  ['Furnishing', p.furnishing, Sofa],
                  ['Parking', p.parking || '1 Covered', Car],
                  ['Area', p.area_sqft ? `${p.area_sqft} sq.ft` : '—', Layers],
                  ['Facing', p.facing || 'East', Compass],
                  ['Status', p.availability_status || 'Active', CheckCircle2],
                ].map(([k, v, Icon]) => (
                  <div key={k} className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-[#155DFC] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-slate-400 text-[11px]">{k}</div>
                      <div className="font-bold text-slate-900">{v}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5 sticky top-6">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact {bizName}</div>
            <a href={`tel:+91${phone}`} className="w-full py-2.5 px-4 rounded-xl bg-[#155DFC] text-white font-semibold text-xs flex items-center justify-center gap-2 hover:bg-blue-700">
              <Phone className="w-4 h-4" /> Call
            </a>
            <a href={`https://wa.me/91${phone}?text=${encodeURIComponent(`Hi, I am interested in ${p.title}`)}`} target="_blank" rel="noreferrer" className="w-full py-2.5 px-4 rounded-xl bg-[#16A34A] text-white font-semibold text-xs flex items-center justify-center gap-2 hover:bg-emerald-700">
              <WhatsAppIcon className="w-4 h-4" filled /> WhatsApp
            </a>
            <button onClick={() => navigator.clipboard.writeText(window.location.href)} className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center justify-center gap-1.5">
              <Share2 className="w-3.5 h-3.5" /> Share listing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
