import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  MapPin, Phone, Waves, Dumbbell, Baby, Trees, Activity, Car, Shield,
  Home, Footprints, Heart, Zap, ArrowUpDown, Camera, PhoneCall, Droplets,
  Sun, Users, BookOpen, Gamepad2, Sparkles, Coffee, ShoppingBag, Dog, Bike, Wind, CheckCircle2
} from 'lucide-react';
import { api, formatINR, parseJson } from '../lib/api';
import { WhatsAppIcon } from '../components/AntocSymbols';

const AMENITY_ICONS = {
  'Swimming Pool': Waves,
  'Gym/Fitness Center': Dumbbell,
  "Children's Play Area": Baby,
  'Garden/Park': Trees,
  'Sports Court': Activity,
  'Parking': Car,
  '24/7 Security': Shield,
  'Clubhouse': Home,
  'Jogging Track': Footprints,
  'Yoga/Meditation Area': Heart,
  'Power Backup': Zap,
  'Elevator': ArrowUpDown,
  'CCTV Surveillance': Camera,
  'Intercom Facility': PhoneCall,
  'Rainwater Harvesting': Droplets,
  'Solar Panels': Sun,
  'Landscaped Gardens': Trees,
  'Community Hall': Users,
  'Library': BookOpen,
  'Indoor Games Room': Gamepad2,
  'Spa/Sauna': Sparkles,
  'Cafeteria': Coffee,
  'Convenience Store': ShoppingBag,
  'Pet Park': Dog,
  'Cycling Track': Bike,
  'Ventilation System': Wind,
};

export default function PublicProjectPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);

  useEffect(() => {
    api(`/public/projects/${id}`).then(setData).catch(() => {});
  }, [id]);

  if (!data) return <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">Loading project preview...</div>;

  const { project: p, business } = data;
  const imgs = parseJson(p.images_json, []);
  const amenities = parseJson(p.amenities_json, []);
  const nearby = parseJson(p.nearby_locations_json, []);
  const unitPlans = parseJson(p.unit_plans_json, []);
  const phone = business?.owner_phone || '7048136875';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between sticky top-0 z-20">
        <div className="px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200">
          <div className="font-bold text-slate-900 text-xs">{business?.business_name || 'Antoc Demo'}</div>
          <div className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">Project Powered by Antoc AI CRM</div>
        </div>
        <div className="flex gap-2">
          <a href={`tel:+91${phone}`} className="px-3.5 py-1.5 rounded-lg bg-[#155DFC] text-white text-xs font-semibold inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> Call</a>
          <a href={`https://wa.me/91${phone}`} target="_blank" rel="noreferrer" className="px-3.5 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold inline-flex items-center gap-1"><WhatsAppIcon className="w-3.5 h-3.5" filled /> WhatsApp</a>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="grid md:grid-cols-3 gap-3">
          <img src={imgs[0] || '/images/project-aerial.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/project-aerial.svg'; }} alt="" className="md:col-span-2 w-full h-80 object-cover rounded-2xl" />
          <div className="grid grid-rows-2 gap-3">
            <img src={imgs[1] || '/images/prop-interior.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/prop-interior.svg'; }} alt="" className="w-full h-full object-cover rounded-2xl" />
            <img src={imgs[2] || '/images/hero-tower.svg'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/hero-tower.svg'; }} alt="" className="w-full h-full object-cover rounded-2xl" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-semibold">{p.project_type}</span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">{p.status}</span>
            {p.rera_number && <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">RERA: {p.rera_number}</span>}
          </div>
          <h1 className="text-3xl font-bold text-slate-900">{p.title}</h1>
          <p className="text-sm text-slate-500 flex items-center gap-1"><MapPin className="w-4 h-4" /> {p.address}</p>
          <div className="text-xl font-bold text-[#155DFC]">Starting from {formatINR(p.starting_price)}</div>
          <p className="text-sm text-slate-600 pt-2">{p.description}</p>
        </div>

        {unitPlans.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-bold text-slate-900 text-base">Unit Floor Plans</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {unitPlans.map((u, i) => (
                <div key={i} className="p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-900 text-sm">{u.title}</div>
                  <div className="text-xs text-slate-600">{u.description}</div>
                  {(u.specs || []).length > 0 && (
                    <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                      {u.specs.map((sp, j) => (
                        <div key={j} className="flex justify-between bg-slate-50 p-2 rounded">
                          <span className="text-slate-500">{sp.label}</span>
                          <b className="text-slate-900">{sp.value}</b>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {amenities.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-bold text-slate-900 mb-4 text-base">Amenities</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {amenities.map((a) => {
                const Icon = AMENITY_ICONS[a] || CheckCircle2;
                return (
                  <div key={a} className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2.5 font-semibold text-slate-800">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#155DFC] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="truncate">{a}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {nearby.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-bold text-slate-900 mb-3 text-base">Nearby Locations</h2>
            <div className="grid sm:grid-cols-2 gap-2 text-xs">
              {nearby.map((n, i) => (
                <div key={i} className="flex justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="font-medium text-slate-800">{n.name}</span>
                  <span className="font-bold text-[#155DFC]">{n.distance}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
