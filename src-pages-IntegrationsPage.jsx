import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, CheckCircle2, X, Zap, Sparkles, ExternalLink, Search, Globe2, KeyRound } from 'lucide-react';
import Layout from '../components/Layout';
import { api, parseJson } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { PlatformLogo } from '../components/AntocSymbols';

const SECTIONS = [
  { id: 'Core', title: 'Core Channels & Advertising', subtitle: 'Primary messaging, ad lead forms, webhooks, and spreadsheets' },
  { id: 'AI', title: 'AI Connectors (MCP)', subtitle: 'Connect AI assistants directly to your CRM workspace' },
  { id: 'India Real Estate', title: 'Indian Real Estate Portals', subtitle: 'Direct lead capture across India’s leading property marketplaces' },
  { id: 'India Business & B2B', title: 'Indian B2B, Trade & Local Marketplaces', subtitle: 'All-industry buyer inquiries from Indian trade & local discovery platforms' },
  { id: 'Global Real Estate', title: 'Global Real Estate Portals', subtitle: 'International property marketplaces across North America, UK & MENA' },
  { id: 'Global Lead Sources', title: 'Worldwide Lead Sources, Forms & Automation', subtitle: 'Global ad networks, form builders, scheduling, e-commerce, and workflow bridges' },
];

const FILTER_TABS = [
  { id: 'All', label: 'All Platforms' },
  { id: 'India Real Estate', label: 'India Real Estate' },
  { id: 'India Business & B2B', label: 'IndiaMART & Trade' },
  { id: 'Global Real Estate', label: 'Global Real Estate' },
  { id: 'Global Lead Sources', label: 'Global Lead Sources' },
  { id: 'Core', label: 'Core & AI' },
];

export default function IntegrationsPage() {
  const { notify } = useAuth();
  const navigate = useNavigate();
  const [platforms, setPlatforms] = useState([]);
  const [recentLeads, setRecentLeads] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [catTab, setCatTab] = useState('All');
  const [cfgForm, setCfgForm] = useState({ accountId: '', apiKey: '' });

  const load = async () => {
    const res = await api('/integrations');
    setPlatforms(res.platforms || []);
    setRecentLeads(res.recentLeads || []);
  };

  useEffect(() => { load(); }, []);

  const openModal = (p) => {
    if (String(p.platform_key || '').toLowerCase().includes('whatsapp') || String(p.name || '').toLowerCase().includes('whatsapp business')) {
      navigate('/dashboard/whatsapp');
      return;
    }
    const parsed = parseJson(p.config_json, {});
    setCfgForm({ accountId: parsed.accountId || '', apiKey: parsed.apiKey || '' });
    setSelected(p);
  };

  const saveConfigAndConnect = async (connectState) => {
    if (!selected) return;
    await api(`/integrations/${selected.platform_key}`, {
      method: 'PUT',
      body: { is_connected: connectState, config: cfgForm },
    });
    notify(`${selected.name} ${connectState ? 'connected & saved' : 'disconnected'}!`);
    setSelected({ ...selected, is_connected: connectState ? 1 : 0, config_json: JSON.stringify(cfgForm) });
    load();
  };

  const simulateWebhook = async (p) => {
    const res = await fetch(`/api/webhooks/receive/${p.platform_key}/${p.webhook_token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `${p.name} Inquiry`,
        phone: `98${Math.floor(10000000 + Math.random() * 89999999)}`,
        bhk: '3 BHK',
        city: 'Ahmedabad',
        message: `Test lead captured from ${p.name}`,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(`Test lead captured (${data.code})!`);
      load();
    } else {
      notify(data.error || 'Webhook error', 'error');
    }
  };

  const webhookUrl = (p) => `${window.location.origin}/api/webhooks/receive/${p.platform_key}/${p.webhook_token}`;

  const q = search.trim().toLowerCase();
  const visiblePlatforms = platforms.filter((p) => {
    if (q && !`${p.name} ${p.description} ${p.category}`.toLowerCase().includes(q)) return false;
    if (catTab === 'All') return true;
    if (catTab === 'Core') return p.category === 'Core' || p.category === 'AI';
    return p.category === catTab;
  });

  const connectedCount = platforms.filter((p) => p.is_connected).length;

  const renderPlatformRow = (p) => {
    const isAi = p.category === 'AI' || p.platform_key === 'claude' || p.platform_key === 'chatgpt';
    return (
      <div key={p.platform_key} className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 transition">
        <div className="flex items-center gap-3.5 max-w-2xl">
          <PlatformLogo platformKey={p.platform_key} name={p.name} size={40} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[14px] text-slate-900 tracking-tight">{p.name}</span>
              {isAi ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-semibold">
                  <Sparkles className="w-2.5 h-2.5" /> AI tools
                </span>
              ) : p.is_connected ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> Connected
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-medium">Not connected</span>
              )}
            </div>
            <p className="text-[12.5px] text-slate-500 mt-0.5 leading-snug">{p.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => openModal(p)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition ${
              isAi || p.is_connected
                ? 'border border-slate-200 text-slate-800 bg-white hover:bg-slate-50'
                : 'bg-[#155DFC] text-white hover:bg-blue-700'
            }`}
          >
            {isAi ? 'How to connect' : p.is_connected ? 'Configure' : 'Connect'}
            {isAi && <ExternalLink className="w-3 h-3" />}
          </button>
        </div>
      </div>
    );
  };

  return (
    <Layout title="Integration">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Top Filter & Search Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-[#155DFC]" />
                All-in-One Lead Integrations
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {platforms.length} Indian &amp; global platforms available • {connectedCount} connected
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search portals, IndiaMART, LinkedIn, Zillow..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#155DFC] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setCatTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  catTab === t.id
                    ? 'bg-[#155DFC] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Ordered Integration Sections */}
        {visiblePlatforms.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
            No matching integrations found.
          </div>
        ) : catTab === 'All' && !q ? (
          <div className="space-y-4">
            {SECTIONS.map((sec) => {
              const items = visiblePlatforms.filter((p) => p.category === sec.id);
              if (items.length === 0) return null;
              return (
                <div key={sec.id} className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
                  <div className="px-6 py-3 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{sec.title}</h3>
                      <p className="text-[11px] text-slate-500">{sec.subtitle}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">{items.length} apps</span>
                  </div>
                  <div className="divide-y divide-slate-100">{items.map(renderPlatformRow)}</div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden">
            {visiblePlatforms.map(renderPlatformRow)}
          </div>
        )}
      </div>

      {/* Connect & Configure Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <PlatformLogo platformKey={selected.platform_key} name={selected.name} size={40} />
                <div>
                  <h3 className="font-bold text-base text-slate-900">{selected.name} Integration</h3>
                  <p className="text-slate-500">{selected.description}</p>
                </div>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-xl font-bold">{selected.total_leads}</div><div className="text-[11px] text-slate-500">Total Leads</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-xl font-bold text-rose-600">{selected.new_leads}</div><div className="text-[11px] text-slate-500">New</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-xl font-bold text-[#155DFC]">{selected.contacted_leads}</div><div className="text-[11px] text-slate-500">Contacted</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-xl font-bold text-emerald-600">{selected.converted_leads}</div><div className="text-[11px] text-slate-500">Converted</div></div>
            </div>

            {/* Credentials / Account Mapping */}
            <div className="p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#155DFC]" /> Account Credentials &amp; Connection
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Account / Portal ID</label>
                  <input
                    value={cfgForm.accountId}
                    onChange={(e) => setCfgForm((f) => ({ ...f, accountId: e.target.value }))}
                    placeholder={`Enter ${selected.name} Account or Seller ID`}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-[#155DFC]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">API Key / CRM Pull Key</label>
                  <input
                    value={cfgForm.apiKey}
                    onChange={(e) => setCfgForm((f) => ({ ...f, apiKey: e.target.value }))}
                    placeholder="Paste API Key or Access Token (optional)"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-[#155DFC]"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="font-bold text-slate-800">Webhook Endpoint — Paste in {selected.name} Settings</div>
              <div className="flex gap-2">
                <input readOnly value={webhookUrl(selected)} className="flex-1 p-2 rounded-lg border border-slate-200 bg-white font-mono text-[11px]" />
                <button onClick={() => { navigator.clipboard.writeText(webhookUrl(selected)); notify('Webhook URL copied!'); }} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold inline-flex items-center gap-1">
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button onClick={() => simulateWebhook(selected)} className="px-3.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#155DFC] font-semibold inline-flex items-center gap-1.5 hover:bg-blue-100">
                  <Zap className="w-3.5 h-3.5" /> Test Live Lead Capture
                </button>
                <div className="flex items-center gap-2">
                  {selected.is_connected ? (
                    <>
                      <button onClick={() => saveConfigAndConnect(false)} className="px-3.5 py-1.5 rounded-lg border border-red-200 text-red-600 font-semibold hover:bg-red-50">
                        Disconnect
                      </button>
                      <button onClick={() => saveConfigAndConnect(true)} className="px-4 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
                        Save Configuration
                      </button>
                    </>
                  ) : (
                    <button onClick={() => saveConfigAndConnect(true)} className="px-4 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
                      Connect {selected.name}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <div className="font-bold text-slate-800 mb-2">Recent Leads Feed</div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {recentLeads.map((l) => (
                  <div key={l.id} className="flex justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span><b>{l.name}</b> (+91-{l.phone})</span>
                    <span className="text-[#155DFC] font-semibold">{l.source} • {l.stage}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
