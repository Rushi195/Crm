import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, Users, TrendingUp, Building2, Plug, CheckCircle2, Ban,
  MessageSquare, Settings, Sparkles, ArrowRight, RefreshCw, Phone, Mail, User
} from 'lucide-react';
import Layout from '../components/Layout';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function AdminPage() {
  const { user, notify } = useAuth();
  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState([]);
  const [staff, setStaff] = useState([]);
  const [properties, setProperties] = useState([]);
  const [integrations, setIntegrations] = useState([]);

  const [waConnected, setWaConnected] = useState(() => localStorage.getItem('antoc_wa_connected') === 'true');
  const [waForm, setWaForm] = useState({
    displayName: localStorage.getItem('antoc_wa_name') || 'AntocAIKeval163',
    adminName: localStorage.getItem('antoc_wa_admin') || (user?.name || 'Admin'),
    email: localStorage.getItem('antoc_wa_email') || (user?.email || ''),
    phone: localStorage.getItem('antoc_wa_phone') || '+91 ',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ld, st, pr, ig] = await Promise.all([
        api('/leads').catch(() => ({ leads: [] })),
        api('/staff').catch(() => ({ staff: [] })),
        api('/properties').catch(() => ({ properties: [] })),
        api('/integrations').catch(() => ({ platforms: [] })),
      ]);
      setLeads(ld.leads || []);
      setStaff(st.staff || []);
      setProperties(pr.properties || []);
      setIntegrations(ig.platforms || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleWhatsApp = async (nextState) => {
    if (nextState) {
      if (!waForm.email.trim().includes('@') || waForm.phone.trim().length < 8) {
        notify('Enter valid Email & WhatsApp Business phone number first', 'error');
        return;
      }
      try {
        await api('/whatsapp/profile', {
          method: 'PUT',
          body: { displayName: waForm.displayName, adminName: waForm.adminName, email: waForm.email, phone: waForm.phone },
        });
      } catch {}
      localStorage.setItem('antoc_wa_connected', 'true');
      localStorage.setItem('antoc_wa_name', waForm.displayName.trim());
      localStorage.setItem('antoc_wa_admin', waForm.adminName.trim());
      localStorage.setItem('antoc_wa_email', waForm.email.trim());
      localStorage.setItem('antoc_wa_phone', waForm.phone.trim());
      setWaConnected(true);
      notify('WhatsApp Business enabled from Admin panel!');
    } else {
      localStorage.removeItem('antoc_wa_connected');
      setWaConnected(false);
      notify('WhatsApp Business disconnected from Admin panel.');
    }
  };

  const toggleIntegration = async (p) => {
    const next = !p.is_connected;
    try {
      await api(`/integrations/${p.platform_key}`, {
        method: 'PUT',
        body: { is_connected: next, config: {} },
      });
      setIntegrations((prev) => prev.map((x) => (x.platform_key === p.platform_key ? { ...x, is_connected: next ? 1 : 0 } : x)));
      notify(`${p.name} ${next ? 'connected' : 'disconnected'}.`);
    } catch (err) {
      notify(err.message || 'Failed to update integration', 'error');
    }
  };

  const connectedIntegrations = integrations.filter((p) => p.is_connected).length;

  return (
    <Layout title="Admin">
      <div className="space-y-5">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-[#155DFC] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Admin Control Center</h2>
              <p className="text-xs text-slate-500">
                Full master control for {user?.name || 'Admin'} — manage WhatsApp, staff, integrations, and CRM modules from one place.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Data
          </button>
        </div>

        {/* Master KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5"><TrendingUp className="w-3 h-3" /> Total Leads</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{leads.length}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5"><Users className="w-3 h-3" /> Staff Members</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{staff.length}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5"><Building2 className="w-3 h-3" /> Properties</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{properties.length}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5"><Plug className="w-3 h-3" /> Integrations</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{connectedIntegrations}/{integrations.length}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5"><MessageSquare className="w-3 h-3" /> WhatsApp</div>
            <div className="mt-1.5">
              {waConnected ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-xs font-bold">
                  <Ban className="w-3.5 h-3.5" /> Not connected
                </span>
              )}
            </div>
          </div>
        </div>

        {/* WhatsApp Business Master Control */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900">WhatsApp Business Access Control</h3>
              <p className="text-xs text-slate-500">Connect or disconnect WhatsApp Business globally across all WhatsApp tabs.</p>
            </div>
            <div className="flex items-center gap-2">
              {waConnected ? (
                <button
                  type="button"
                  onClick={() => toggleWhatsApp(false)}
                  className="px-4 py-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                >
                  Disconnect WhatsApp
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleWhatsApp(true)}
                  className="px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-green-700"
                >
                  Connect &amp; Activate WhatsApp
                </button>
              )}
              <Link to="/dashboard/whatsapp" className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1">
                Open WhatsApp <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-1"><User className="w-3 h-3" /> Display Name</label>
              <input value={waForm.displayName} onChange={(e) => setWaForm((f) => ({ ...f, displayName: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-[#155DFC]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Admin Name</label>
              <input value={waForm.adminName} onChange={(e) => setWaForm((f) => ({ ...f, adminName: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-[#155DFC]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-1"><Mail className="w-3 h-3" /> Business Email</label>
              <input type="email" value={waForm.email} onChange={(e) => setWaForm((f) => ({ ...f, email: e.target.value }))} placeholder="admin@company.com" className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-[#155DFC]" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-1"><Phone className="w-3 h-3" /> WhatsApp Number</label>
              <input value={waForm.phone} onChange={(e) => setWaForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+91 70481 36875" className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-[#155DFC]" />
            </div>
          </div>
        </div>

        {/* Staff & Integrations Split Control */}
        <div className="grid lg:grid-cols-2 gap-4">
          {/* Staff Overview */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Staff &amp; Permissions</h3>
              <Link to="/dashboard/staff" className="text-xs font-semibold text-[#155DFC] hover:underline inline-flex items-center gap-1">
                Manage All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto text-xs">
              {staff.map((st) => (
                <div key={st.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-900">{st.name}</div>
                    <div className="text-[11px] text-slate-500">{st.email || st.phone || 'No contact'}</div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                    {st.role || 'Staff'}
                  </span>
                </div>
              ))}
              {staff.length === 0 && <div className="py-6 text-center text-slate-400">No staff found</div>}
            </div>
          </div>

          {/* Integrations Quick Toggle */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Integrations Quick Toggle</h3>
              <Link to="/dashboard/integration" className="text-xs font-semibold text-[#155DFC] hover:underline inline-flex items-center gap-1">
                All Platforms <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto text-xs">
              {integrations.slice(0, 12).map((p) => (
                <div key={p.platform_key} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-900">{p.name}</div>
                    <div className="text-[11px] text-slate-400">{p.category || 'Platform'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleIntegration(p)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold transition ${
                      p.is_connected
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {p.is_connected ? 'Connected' : 'Enable'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* All Modules Quick Control */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3 shadow-2xs">
          <h3 className="font-bold text-sm text-slate-900">All CRM Modules</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
            {[
              ['Dashboard', '/dashboard/realestate-dashboard'],
              ['Leads', '/dashboard/realestate-leads'],
              ['Deals', '/dashboard/deals'],
              ['Properties', '/dashboard/properties'],
              ['Projects', '/dashboard/projects'],
              ['Building Mgmt', '/dashboard/building-management'],
              ['WhatsApp', '/dashboard/whatsapp'],
              ['Reports', '/dashboard/reports'],
              ['Brochure', '/dashboard/brochure'],
              ['Website', '/dashboard/website'],
              ['Settings', '/dashboard/settings'],
              ['AI Agent', '/dashboard/ai-agent'],
            ].map(([label, path]) => (
              <Link
                key={path}
                to={path}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-blue-50 hover:border-blue-300 text-slate-800 font-semibold flex items-center justify-between transition"
              >
                <span>{label}</span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
