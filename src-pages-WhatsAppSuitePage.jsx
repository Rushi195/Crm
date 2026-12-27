import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, LayoutGrid, MessageSquare, FileText, Radio, Bot, User, CreditCard,
  Receipt, Code, Plus, Send, Sparkles, RotateCcw, Download, Trash2, X, Search, SlidersHorizontal, BarChart2, Phone, Ban
} from 'lucide-react';
import Layout from '../components/Layout';
import { AutomationsTabPanel, FlowBuilderView, TemplatesTabPanel } from '../components/WhatsAppModules';
import { GroupedBarChart } from '../components/Charts';
import { api, parseJson } from '../lib/api';
import { useAuth } from '../context/AuthContext';

import { WhatsAppIcon, AntocLogo } from '../components/AntocSymbols';

const WA_TABS = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid },
  { key: 'chat', label: 'Chat', icon: MessageSquare },
  { key: 'templates', label: 'Templates', icon: FileText },
  { key: 'broadcast', label: 'Broadcast', icon: Radio },
  { key: 'automations', label: 'Automations', icon: Bot },
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'billing', label: 'Billing', icon: CreditCard },
  { key: 'transactions', label: 'Transactions', icon: Receipt },
  { key: 'apidocs', label: 'API Docs', icon: Code },
];

const LEAD_SOURCES = ['Meta', 'WhatsApp', '99Acres', 'Housing.com', 'MagicBricks', 'IndiaMART', 'OLX', 'JustDial', 'MyGate', 'QuikrHomes', 'Google Ads', 'Webhook', 'Manual'];

export default function WhatsAppSuitePage() {
  const { notify } = useAuth();
  const [subTab, setSubTab] = useState('overview');

  const [overview, setOverview] = useState(null);
  const [waConnected, setWaConnected] = useState(() => localStorage.getItem('antoc_wa_connected') === 'true');
  const [waLinkedPhone, setWaLinkedPhone] = useState(() => localStorage.getItem('antoc_wa_phone') || '');
  const [waLinkedName, setWaLinkedName] = useState(() => localStorage.getItem('antoc_wa_name') || '');
  const [waLinkedEmail, setWaLinkedEmail] = useState(() => localStorage.getItem('antoc_wa_email') || '');
  const [waLinkedAdmin, setWaLinkedAdmin] = useState(() => localStorage.getItem('antoc_wa_admin') || '');
  const [showConnectWaModal, setShowConnectWaModal] = useState(false);
  const [connectForm, setConnectForm] = useState({ displayName: 'AntocAIKeval163', adminName: '', email: '', phone: '+91 ' });
  const [waTime, setWaTime] = useState('7d');
  const [waCustomFrom, setWaCustomFrom] = useState('');
  const [waCustomTo, setWaCustomTo] = useState('');
  const [showMmBanner, setShowMmBanner] = useState(true);
  const [chats, setChats] = useState([]);
  const [chatSearch, setChatSearch] = useState('');
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgInput, setMsgInput] = useState('');

  // Templates & Insights
  const [templates, setTemplates] = useState([]);
  const [tplSearch, setTplSearch] = useState('');
  const [tplCat, setTplCat] = useState('All');
  const [showInsights, setShowInsights] = useState(false);
  const [insightTplA, setInsightTplA] = useState('');
  const [insightTplB, setInsightTplB] = useState('');
  const [showTplModal, setShowTplModal] = useState(false);
  const [aiTplPrompt, setAiTplPrompt] = useState('');
  const [tplForm, setTplForm] = useState({
    name: '', category: 'Marketing', language: 'en', vertical: 'Real Estate',
    header_type: 'None', header_text: '',
    body_text: 'Hello {{1}}!\nDiscover our latest residential project {{2}}.\nReply INTERESTED to know more!',
    footer_text: 'Reply STOP to opt out',
    buttons: [{ type: 'QUICK_REPLY', text: 'Book Site Visit' }],
  });

  // Broadcasts
  const [broadcasts, setBroadcasts] = useState([]);
  const [crmLeads, setCrmLeads] = useState([]);
  const [showBcModal, setShowBcModal] = useState(false);
  const [bcForm, setBcForm] = useState({ name: '', template_name: '', recipients_count: 50, scheduled_at: '', selectedLeadIds: [], mode: 'now' });

  // Automations
  const [automations, setAutomations] = useState([]);
  const [autoFilter, setAutoFilter] = useState('All');
  const [autoSearch, setAutoSearch] = useState('');
  const [showCreateAutoModal, setShowCreateAutoModal] = useState(false);
  const [newAutoType, setNewAutoType] = useState(null);
  const [newAutoName, setNewAutoName] = useState('');
  const [skipBuilder, setSkipBuilder] = useState(true);
  const [newAutoKeywords, setNewAutoKeywords] = useState('price, location, bhk');
  const [newAutoStage, setNewAutoStage] = useState('Contacted');
  const [configAuto, setConfigAuto] = useState(null); // Slide-over "When it runs" config editor

  // Visual Flow Builder
  const [builderAuto, setBuilderAuto] = useState(null);
  const [flowData, setFlowData] = useState({ nodes: [], edges: [] });
  const [flowHistory, setFlowHistory] = useState([]);
  const [aiFlowPrompt, setAiFlowPrompt] = useState('');
  const [simMsgs, setSimMsgs] = useState([]);
  const [simStepIdx, setSimStepIdx] = useState(0);

  // Profile, Billing, Transactions
  const [profileForm, setProfileForm] = useState({ displayName: '', phone: '', about: 'RERA Verified Real Estate Advisory' });
  const [customTopup, setCustomTopup] = useState(2000);
  const [txnFilter, setTxnFilter] = useState('All');

  const loadAll = async () => {
    const [ov, ch, tp, bc, au, ld] = await Promise.all([
      api('/whatsapp/overview'),
      api('/whatsapp/chats'),
      api('/whatsapp/templates'),
      api('/whatsapp/broadcasts'),
      api('/whatsapp/automations'),
      api('/leads'),
    ]);
    setOverview(ov);
    setProfileForm({ displayName: ov.profile?.displayName || 'AntocAIKeval163', phone: ov.profile?.phone || '+91 70481 36875', about: ov.profile?.about || 'RERA Verified Real Estate Advisory' });
    setChats(ch.chats || []);
    setTemplates(tp.templates || []);
    if (tp.templates?.length) {
      setInsightTplA((prev) => prev || tp.templates[0].name);
      setInsightTplB((prev) => prev || (tp.templates[1]?.name || tp.templates[0].name));
    }
    setBroadcasts(bc.broadcasts || []);
    setAutomations(au.automations || []);
    setCrmLeads(ld.leads || []);
    if (ch.chats?.length && !activeChat) selectChat(ch.chats[0]);
  };

  useEffect(() => { loadAll(); }, []);

  const selectChat = async (c) => {
    setActiveChat(c);
    const res = await api(`/whatsapp/chats/${c.id}/messages`);
    setMessages(res.messages || []);
  };

  const sendChatMessage = async (e) => {
    e.preventDefault();
    if (!msgInput.trim() || !activeChat) return;
    await api(`/whatsapp/chats/${activeChat.id}/messages`, { method: 'POST', body: { body: msgInput } });
    setMsgInput('');
    selectChat(activeChat);
    loadAll();
  };

  const simulateIncoming = async () => {
    if (!activeChat) return;
    const res = await api(`/whatsapp/chats/${activeChat.id}/simulate-incoming`, {
      method: 'POST',
      body: { body: 'Hi, please share 2 BHK price and location details' },
    });
    notify(res.autoReply ? 'Customer message received & Automation triggered!' : 'Customer message simulated!');
    selectChat(activeChat);
    loadAll();
  };

  const generateTemplateAI = async () => {
    const res = await api('/whatsapp/templates/from-text', { method: 'POST', body: { prompt: aiTplPrompt } });
    setTplForm((f) => ({ ...f, ...res }));
    notify('AI generated WhatsApp template!');
  };

  const createTemplate = async (e) => {
    e.preventDefault();
    try {
      await api('/whatsapp/templates', { method: 'POST', body: tplForm });
      notify('WhatsApp template submitted & approved!');
      setShowTplModal(false);
      loadAll();
    } catch (err) { notify(err.message, 'error'); }
  };

  const createBroadcast = async (e) => {
    e.preventDefault();
    try {
      const count = bcForm.selectedLeadIds.length > 0 ? bcForm.selectedLeadIds.length : Number(bcForm.recipients_count || 1);
      await api('/whatsapp/broadcasts', {
        method: 'POST',
        body: {
          name: bcForm.name,
          template_name: bcForm.template_name,
          recipients_count: count,
          scheduled_at: bcForm.mode === 'later' ? bcForm.scheduled_at : '',
        },
      });
      notify(bcForm.mode === 'later' ? 'Broadcast scheduled!' : 'Broadcast dispatched!');
      setShowBcModal(false);
      loadAll();
    } catch (err) { notify(err.message, 'error'); }
  };

  const createAutomation = async (e) => {
    e.preventDefault();
    if (!newAutoName.trim()) return;
    const triggerConfig =
      newAutoType === 'Incoming'
        ? { mode: 'keywords', matchType: 'any', keywords: newAutoKeywords.split(',').map((s) => s.trim()).filter(Boolean) }
        : newAutoType === 'Stage nurture'
        ? { stage: newAutoStage, enterEnabled: true, onEnterTemplate: templates[0]?.name || 'welcome_onboard', steps: [{ scheduleType: 'Relative', days: 1, hours: 0, template: templates[1]?.name || templates[0]?.name || 'template_enquiry' }] }
        : newAutoType === 'Reminder'
        ? { offset: 'Site visit before 30 min', leadTemplate: templates[0]?.name || 'site_visit_reminder', notifyStaff: true, staffTemplate: templates[0]?.name || '', notes: '' }
        : { sources: ['Meta', 'Website', '99Acres'], ruleMode: 'same', fallbackTemplate: templates[0]?.name || 'template_enquiry', varMap: { '1': 'Lead Name', '2': 'Project Name' } };

    const res = await api('/whatsapp/automations', {
      method: 'POST',
      body: {
        name: newAutoName,
        category: newAutoType,
        trigger_type: newAutoType === 'Incoming' ? 'keyword_match' : newAutoType === 'Stage nurture' ? 'stage_enter' : newAutoType === 'Reminder' ? 'reminder' : 'new_lead',
        trigger_config: triggerConfig,
      },
    });
    notify('Automation created!');
    setShowCreateAutoModal(false);
    setNewAutoType(null);
    setNewAutoName('');
    await loadAll();
    if (!skipBuilder && res.id) {
      const created = { id: res.id, name: newAutoName, category: newAutoType, flow_json: JSON.stringify({ nodes: [] }), trigger_config_json: JSON.stringify(triggerConfig) };
      openBuilder(created);
    }
  };

  const openConfigDrawer = (a) => {
    const cfg = parseJson(a.trigger_config_json, {});
    setConfigAuto({ ...a, cfg });
  };

  const saveConfigDrawer = async () => {
    if (!configAuto) return;
    await api(`/whatsapp/automations/${configAuto.id}`, {
      method: 'PUT',
      body: { name: configAuto.name, runs_mode: configAuto.runs_mode, trigger_config: configAuto.cfg },
    });
    notify('Automation rules saved!');
    setConfigAuto(null);
    loadAll();
  };

  const toggleAutomation = async (a) => {
    await api(`/whatsapp/automations/${a.id}`, { method: 'PUT', body: { is_active: !a.is_active } });
    notify(`Automation ${a.is_active ? 'paused' : 'activated'}`);
    loadAll();
  };

  const openBuilder = (a) => {
    const parsed = parseJson(a.flow_json, { nodes: [] });
    const nodes = parsed.nodes?.length
      ? parsed.nodes
      : [{ id: 'n1', type: 'set_buttons', label: 'Set Buttons', text: 'Welcome! Are you looking to Buy or Rent?', buttons: ['Buy', 'Rent'], x: 140, y: 140 }];
    setBuilderAuto(a);
    setFlowData({ nodes, edges: parsed.edges || [] });
    setFlowHistory([]);
    setSimMsgs([{ from: 'bot', text: nodes[0]?.text, buttons: nodes[0]?.buttons || [] }]);
    setSimStepIdx(0);
  };

  const pushFlow = (next) => {
    setFlowHistory((h) => [...h.slice(-15), flowData]);
    setFlowData(next);
  };

  const addBuilderNode = (type, label) => {
    const id = `n${Date.now()}`;
    const nextNode = {
      id, type, label,
      text: type === 'end_flow' ? 'Thank you! Flow ended.' : `${label} — configure message here`,
      buttons: type === 'set_buttons' ? ['Option A', 'Option B'] : [],
      x: 160 + (flowData.nodes.length % 3) * 240,
      y: 120 + Math.floor(flowData.nodes.length / 3) * 140,
    };
    pushFlow({ ...flowData, nodes: [...flowData.nodes, nextNode] });
  };

  const generateFlowFromText = async () => {
    if (!aiFlowPrompt.trim()) return;
    const res = await api('/whatsapp/automations/from-text', { method: 'POST', body: { prompt: aiFlowPrompt } });
    pushFlow(res.flow);
    setSimMsgs([{ from: 'bot', text: res.flow.nodes[0]?.text, buttons: res.flow.nodes[0]?.buttons || [] }]);
    setSimStepIdx(0);
    notify('AI generated chatbot flow!');
  };

  const saveBuilderFlow = async () => {
    await api(`/whatsapp/automations/${builderAuto.id}`, { method: 'PUT', body: { flow: flowData } });
    notify('Chatbot flow saved!');
    loadAll();
  };

  const simAdvance = (userReply) => {
    const nextIdx = simStepIdx + 1;
    const nextNode = flowData.nodes[nextIdx];
    const additions = [{ from: 'user', text: userReply }];
    if (nextNode) {
      additions.push({ from: 'bot', text: nextNode.text, buttons: nextNode.buttons || [] });
      setSimStepIdx(nextIdx);
    }
    setSimMsgs((m) => [...m, ...additions]);
  };

  // Visual Chatbot Flow Builder View
  if (builderAuto) {
    return (
      <Layout title={`WhatsApp / Flow Builder — ${builderAuto.name}`}>
        <FlowBuilderView
          builderAuto={builderAuto}
          templates={templates}
          profile={overview?.profile}
          onBack={() => setBuilderAuto(null)}
          onSaved={loadAll}
        />
      </Layout>
    );
  }

  const totalSentBc = broadcasts.reduce((s, b) => s + Number(b.sent_count || 0), 0);
  const totalRecBc = broadcasts.reduce((s, b) => s + Number(b.recipients_count || 0), 0);
  const totalFailBc = broadcasts.reduce((s, b) => s + Number(b.failed_count || 0), 0);

  return (
    <Layout title="Whatsapp">
      <div className="grid lg:grid-cols-12 gap-5">
        {/* WhatsApp Sub-Sidebar */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-2.5 h-fit space-y-1">
          <Link to="/dashboard/realestate-dashboard" className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-900 border-b border-slate-100 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Main Menu
          </Link>
          {WA_TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => setSubTab(t.key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                  subTab === t.key ? 'bg-[#1D4ED8] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* WhatsApp Main Panel */}
        <div className="lg:col-span-10 space-y-4">
          {!waConnected ? (() => {
            const handleConnectWa = async (e) => {
              e.preventDefault();
              const cleanPhone = connectForm.phone.trim();
              const cleanName = connectForm.displayName.trim() || 'WhatsApp Business';
              const cleanAdmin = connectForm.adminName.trim() || 'Admin';
              const cleanEmail = connectForm.email.trim();
              if (!cleanEmail || !cleanEmail.includes('@')) {
                notify('Please enter a valid business email address', 'error');
                return;
              }
              if (cleanPhone.length < 8) {
                notify('Please enter a valid WhatsApp Business phone number', 'error');
                return;
              }
              try {
                await api('/whatsapp/profile', {
                  method: 'PUT',
                  body: { displayName: cleanName, adminName: cleanAdmin, phone: cleanPhone, email: cleanEmail, about: profileForm.about },
                });
              } catch {}
              localStorage.setItem('antoc_wa_connected', 'true');
              localStorage.setItem('antoc_wa_phone', cleanPhone);
              localStorage.setItem('antoc_wa_name', cleanName);
              localStorage.setItem('antoc_wa_admin', cleanAdmin);
              localStorage.setItem('antoc_wa_email', cleanEmail);
              setWaLinkedPhone(cleanPhone);
              setWaLinkedName(cleanName);
              setWaLinkedAdmin(cleanAdmin);
              setWaLinkedEmail(cleanEmail);
              setWaConnected(true);
              setShowConnectWaModal(false);
              notify('WhatsApp Business connected!');
            };

            return (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Overview</h2>
                  <p className="text-xs text-slate-500">Account and message activity</p>
                </div>

                {/* Exact Not-Connected Card (Blocks ALL WhatsApp tabs/data until connected) */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex items-start gap-4 max-w-4xl shadow-2xs">
                  <div className="w-11 h-11 rounded-full bg-emerald-50/70 border border-emerald-100 text-emerald-500 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="space-y-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">WhatsApp Business</span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                          <Ban className="w-2.5 h-2.5" /> Not connected
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>No number linked</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowConnectWaModal(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-green-700 text-white text-xs font-semibold shadow-2xs transition"
                    >
                      Connect WhatsApp →
                    </button>
                  </div>
                </div>

                {/* Connect WhatsApp Business Modal (Name + Email + Phone Number) */}
                {showConnectWaModal && (
                  <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
                    <form onSubmit={handleConnectWa} className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-emerald-50 text-[#16A34A] flex items-center justify-center">
                            <WhatsAppIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-sm text-slate-900">Connect WhatsApp Business</h3>
                            <p className="text-[11px] text-slate-500">Enter your email &amp; WhatsApp number to link</p>
                          </div>
                        </div>
                        <button type="button" onClick={() => setShowConnectWaModal(false)} className="text-slate-400 hover:text-slate-600">
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-3 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Business Display Name</label>
                          <input
                            type="text"
                            required
                            value={connectForm.displayName}
                            onChange={(e) => setConnectForm((f) => ({ ...f, displayName: e.target.value }))}
                            placeholder="e.g. AntocAIKeval163"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-[#16A34A]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Admin Name</label>
                          <input
                            type="text"
                            required
                            value={connectForm.adminName}
                            onChange={(e) => setConnectForm((f) => ({ ...f, adminName: e.target.value }))}
                            placeholder="e.g. Keval (Owner / Admin)"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-[#16A34A]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Business Email Address</label>
                          <input
                            type="email"
                            required
                            value={connectForm.email}
                            onChange={(e) => setConnectForm((f) => ({ ...f, email: e.target.value }))}
                            placeholder="e.g. name@company.com"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-[#16A34A]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">WhatsApp Business Phone Number</label>
                          <input
                            type="text"
                            required
                            value={connectForm.phone}
                            onChange={(e) => setConnectForm((f) => ({ ...f, phone: e.target.value }))}
                            placeholder="+91 70481 36875"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-[#16A34A]"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowConnectWaModal(false)}
                          className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white text-xs font-semibold"
                        >
                          Connect &amp; Link
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            );
          })() : (
          <>
          {subTab === 'overview' && overview && (() => {
            const handleDisconnectWa = () => {
              localStorage.removeItem('antoc_wa_connected');
              setWaConnected(false);
              notify('WhatsApp Business disconnected.');
            };

            const waTimeLabels = {
              today: 'Today',
              yesterday: 'Yesterday',
              '7d': 'Last 7 days',
              this_week: 'This week',
              this_month: 'This month',
              all: 'All time',
              custom: waCustomFrom && waCustomTo ? `${waCustomFrom} — ${waCustomTo}` : 'Custom range',
            };
            const baseChart = overview.chart || [];
            const filteredChart = (() => {
              if (waTime === 'today') return baseChart.slice(-1);
              if (waTime === 'yesterday') return baseChart.length >= 2 ? baseChart.slice(-2, -1) : baseChart.slice(-1);
              if (waTime === 'this_week') return baseChart.slice(-5);
              return baseChart;
            })();
            const totalSent = filteredChart.reduce((s, d) => s + Number(d.sent || 0), 0);
            const totalReceived = filteredChart.reduce((s, d) => s + Number(d.received || 0), 0);
            const totalMsgs = totalSent + totalReceived;
            const dateRangeLabel = waTime === 'custom' && waCustomFrom && waCustomTo
              ? `${waCustomFrom} — ${waCustomTo}`
              : filteredChart.length > 0
                ? `${filteredChart[0].day} — ${filteredChart[filteredChart.length - 1].day}`
                : 'Selected period';

            return (
              <div className="space-y-4">
                {/* Header Row: Overview Title + Top-Right Corner Time Dropdown */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Overview</h2>
                    <p className="text-xs text-slate-500">Account and message activity</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={waTime}
                      onChange={(e) => setWaTime(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-[#155DFC]"
                    >
                      <option value="today">Today</option>
                      <option value="yesterday">Yesterday</option>
                      <option value="7d">Last 7 days</option>
                      <option value="this_week">This week</option>
                      <option value="this_month">This month</option>
                      <option value="all">All time</option>
                      <option value="custom">Custom range</option>
                    </select>
                    {waTime === 'custom' && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <input
                          type="date"
                          value={waCustomFrom}
                          onChange={(e) => setWaCustomFrom(e.target.value)}
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-700"
                        />
                        <span className="text-slate-400">to</span>
                        <input
                          type="date"
                          value={waCustomTo}
                          onChange={(e) => setWaCustomTo(e.target.value)}
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-700"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Profile / Connection Card */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 text-[#22C55E] flex items-center justify-center border border-emerald-100 shrink-0">
                      <WhatsAppIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{waLinkedName || overview.profile.displayName || 'AntocAIKeval163'}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">● Connected</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {waLinkedPhone || overview.profile.phone}{waLinkedEmail ? ` • ${waLinkedEmail}` : ''}{waLinkedAdmin ? ` • Admin: ${waLinkedAdmin}` : ''} • Since {overview.profile.since}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <button onClick={() => setSubTab('profile')} className="text-xs text-[#155DFC] font-semibold hover:underline">
                          Manage profile
                        </button>
                        <button type="button" onClick={handleDisconnectWa} className="text-xs text-rose-500 font-semibold hover:underline">
                          Disconnect
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Boost WhatsApp Message Delivery Promotional Banner */}
                {showMmBanner && (
                  <div className="rounded-2xl bg-gradient-to-r from-[#16A34A] via-[#10B981] to-[#059669] px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
                        <MessageSquare className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">Boost WhatsApp Message Delivery</span>
                          <span className="px-1.5 py-0.5 rounded bg-lime-300 text-emerald-950 text-[9px] font-extrabold tracking-wide">NEW</span>
                        </div>
                        <p className="text-[11px] text-emerald-50 mt-0.5">
                          Get better marketing delivery and deeper insights with MM Lite APIs. Same Meta rates — avoid extra Cloud API marketing markup.
                        </p>
                        <div className="text-[10px] text-emerald-100/90 mt-1">
                          Onboarding: ONBOARDED • Active for WhatsApp Cloud API
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowMmBanner(false)}
                        className="text-xs font-semibold text-white/85 hover:text-white"
                      >
                        Later
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubTab('billing')}
                        className="px-4 py-1.5 rounded-xl bg-white text-emerald-700 text-xs font-bold hover:bg-emerald-50 shadow-2xs"
                      >
                        Upgrade Now
                      </button>
                    </div>
                  </div>
                )}

                {/* TODAY KPIs */}
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Today</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400"><Send className="w-3 h-3" /> SENT</div>
                      <div className="text-2xl font-bold text-slate-900 mt-1">{overview.today.sent}</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400"><MessageSquare className="w-3 h-3" /> RECEIVED</div>
                      <div className="text-2xl font-bold text-slate-900 mt-1">{overview.today.received}</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400"><Radio className="w-3 h-3" /> BROADCASTS</div>
                      <div className="text-2xl font-bold text-slate-900 mt-1">{overview.today.broadcasts}</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400"><BarChart2 className="w-3 h-3" /> TOTAL</div>
                      <div className="text-2xl font-bold text-slate-900 mt-1">{overview.today.sent + overview.today.received}</div>
                    </div>
                  </div>
                </div>

                {/* Time-Filtered Activity Chart */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{waTimeLabels[waTime]}</h3>
                    <div className="text-[11px] text-slate-400 mt-0.5">{dateRangeLabel}</div>
                    <div className="flex flex-wrap items-center gap-3 text-xs mt-1.5">
                      <span className="font-bold text-emerald-600">{totalSent} <span className="font-normal text-slate-500">sent</span></span>
                      <span className="font-bold text-[#2563EB]">{totalReceived} <span className="font-normal text-slate-500">received</span></span>
                      <span className="font-bold text-slate-900">{totalMsgs} <span className="font-normal text-slate-500">total</span></span>
                    </div>
                  </div>
                  <GroupedBarChart
                    data={filteredChart}
                    labelKey="day"
                    legendPos="bottom"
                    height={250}
                    barWidthClass="w-4 sm:w-5"
                    series={[
                      { key: 'sent', label: 'Sent', color: '#10B981' },
                      { key: 'received', label: 'Received', color: '#2563EB' },
                    ]}
                  />
                </div>

                {/* ACCOUNT KPIs */}
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Account</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs"><div className="text-[10px] font-bold text-slate-400">ACTIVE CHATS</div><div className="text-xl font-bold text-slate-900 mt-1">{overview.counts.activeChats}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs"><div className="text-[10px] font-bold text-slate-400">TEMPLATES</div><div className="text-xl font-bold text-slate-900 mt-1">{overview.counts.templates}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs"><div className="text-[10px] font-bold text-slate-400">BROADCASTS</div><div className="text-xl font-bold text-slate-900 mt-1">{overview.counts.broadcasts}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs"><div className="text-[10px] font-bold text-slate-400">CREDITS</div><div className="text-xl font-bold text-slate-900 mt-1">{overview.credits.toFixed(0)} INR</div></div>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Quick Access</div>
                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    {[
                      ['chat', 'Chat', 'Open conversations'],
                      ['profile', 'Profile', 'Business profile'],
                      ['templates', 'Templates', 'Message templates'],
                      ['broadcast', 'Broadcast', 'Bulk campaigns'],
                      ['automations', 'Automations', 'Bots, reminders & stage nurture'],
                    ].map(([k, title, sub]) => (
                      <button key={k} onClick={() => setSubTab(k)} className="bg-white p-4 rounded-xl border border-slate-200/90 text-left hover:border-[#155DFC] flex items-center justify-between transition shadow-2xs">
                        <div>
                          <div className="font-bold text-sm text-slate-900">{title}</div>
                          <div className="text-slate-500 mt-0.5">{sub}</div>
                        </div>
                        <span className="text-slate-400 font-bold">→</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          {subTab === 'chat' && (
            <div className="bg-white rounded-xl border border-slate-200 grid md:grid-cols-12 h-[600px] overflow-hidden">
              <div className="md:col-span-4 border-r border-slate-200 flex flex-col">
                <div className="p-2.5 border-b bg-slate-50 space-y-2">
                  <div className="font-bold text-xs text-slate-500 uppercase">Active Chats ({chats.length})</div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input value={chatSearch} onChange={(e) => setChatSearch(e.target.value)} placeholder="Search by name or phone..." className="w-full pl-8 pr-2 py-1.5 text-xs border rounded-lg bg-white" />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                  {chats.filter((c) => `${c.contact_name} ${c.phone}`.toLowerCase().includes(chatSearch.toLowerCase())).map((c) => (
                    <button key={c.id} onClick={() => selectChat(c)} className={`w-full text-left p-3 hover:bg-slate-50 flex items-start gap-2.5 ${activeChat?.id === c.id ? 'bg-blue-50/70' : ''}`}>
                      <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">{c.contact_name.charAt(0)}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-xs text-slate-900 truncate">{c.contact_name}</span>
                          {c.unread_count > 0 && <span className="px-1.5 rounded-full bg-emerald-600 text-white text-[10px]">{c.unread_count}</span>}
                        </div>
                        <div className="text-[11px] text-slate-500">+91 {c.phone}</div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{c.last_message}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="md:col-span-8 flex flex-col">
                {activeChat ? (
                  <>
                    <div className="p-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                      <div>
                        <div className="font-bold text-sm">{activeChat.contact_name}</div>
                        <div className="text-xs text-slate-500">+91 {activeChat.phone} • <span className="text-emerald-600 font-semibold">{activeChat.status}</span></div>
                      </div>
                      <div className="flex gap-2">
                        <select onChange={(e) => { if (e.target.value) { setMsgInput(e.target.value); e.target.value = ''; } }} className="px-2 py-1 text-xs border rounded-lg bg-white">
                          <option value="">Insert Template...</option>
                          {templates.map((t) => <option key={t.id} value={t.body_text}>{t.name}</option>)}
                        </select>
                        <button onClick={simulateIncoming} className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-200">Simulate Incoming Msg</button>
                      </div>
                    </div>
                    <div className="flex-1 p-4 overflow-y-auto space-y-2.5 bg-[#EFEAE2]">
                      {messages.map((m) => (
                        <div key={m.id} className={`flex ${m.sender === 'agent' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[75%] rounded-xl px-3.5 py-2 text-xs shadow-xs whitespace-pre-wrap ${m.sender === 'agent' ? 'bg-[#D9FDD3] text-slate-900' : 'bg-white text-slate-900'}`}>
                            {m.template_name && <div className="text-[10px] font-bold text-emerald-700 mb-0.5">Template: {m.template_name}</div>}
                            <div>{m.body}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={sendChatMessage} className="p-3 border-t border-slate-200 flex gap-2 bg-white">
                      <input value={msgInput} onChange={(e) => setMsgInput(e.target.value)} placeholder="Type a WhatsApp message..." className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500" />
                      <button type="submit" className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1"><Send className="w-3.5 h-3.5" /> Send</button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">Select a conversation to start chatting</div>
                )}
              </div>
            </div>
          )}

          {subTab === 'templates' && (
            <TemplatesTabPanel
              templates={templates}
              profile={overview?.profile}
              onReload={loadAll}
            />
          )}

          {subTab === 'broadcast' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">Total Broadcasts</div><div className="text-2xl font-bold">{broadcasts.length}</div></div>
                <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">Total Recipients</div><div className="text-2xl font-bold text-blue-600">{totalRecBc}</div></div>
                <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">Messages Sent</div><div className="text-2xl font-bold text-emerald-600">{totalSentBc}</div></div>
                <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">Failed Messages</div><div className="text-2xl font-bold text-red-500">{totalFailBc}</div></div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900">WhatsApp Broadcasts</h3>
                    <p className="text-xs text-slate-500">Bulk campaign delivery & success rates</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setSubTab('templates')} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">Manage Templates</button>
                    <button onClick={() => { setBcForm({ ...bcForm, template_name: templates[0]?.name || '' }); setShowBcModal(true); }} className="px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1">
                      <Plus className="w-3.5 h-3.5" /> New Broadcast
                    </button>
                  </div>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                    <tr><th className="px-3 py-2.5">Broadcast Details</th><th className="px-3 py-2.5">Template</th><th className="px-3 py-2.5">Recipients</th><th className="px-3 py-2.5">Success Rate</th><th className="px-3 py-2.5">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {broadcasts.map((b) => {
                      const rate = b.recipients_count ? Math.round((b.sent_count / b.recipients_count) * 100) : 0;
                      return (
                        <tr key={b.id}>
                          <td className="px-3 py-2.5 font-semibold text-slate-900">{b.name}</td>
                          <td className="px-3 py-2.5 text-slate-600">{b.template_name}</td>
                          <td className="px-3 py-2.5">{b.sent_count} / {b.recipients_count}</td>
                          <td className="px-3 py-2.5 font-bold text-emerald-600">{rate}%</td>
                          <td className="px-3 py-2.5"><span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">{b.status}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {subTab === 'automations' && (
            <AutomationsTabPanel
              automations={automations}
              templates={templates}
              onOpenBuilder={openBuilder}
              onReload={loadAll}
            />
          )}

          {subTab === 'profile' && overview && (
            <form onSubmit={async (e) => { e.preventDefault(); await api('/whatsapp/profile', { method: 'PUT', body: profileForm }); notify('WhatsApp Business Profile saved!'); loadAll(); }} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs max-w-lg">
              <h3 className="font-bold text-base text-slate-900">WhatsApp Business Profile</h3>
              <div><label className="block text-slate-500 font-semibold mb-1">Display Name</label><input value={profileForm.displayName} onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })} className="w-full p-2 border rounded-lg font-semibold" /></div>
              <div><label className="block text-slate-500 font-semibold mb-1">Connected Number</label><input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
              <div><label className="block text-slate-500 font-semibold mb-1">About / Tagline</label><input value={profileForm.about} onChange={(e) => setProfileForm({ ...profileForm, about: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
              <div><span className="text-slate-400 block">Quality Rating</span><b className="text-emerald-600">{overview.profile.quality || 'High'}</b></div>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#2563EB] text-white font-semibold">Save Profile</button>
            </form>
          )}

          {subTab === 'billing' && overview && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs max-w-lg">
              <h3 className="font-bold text-base text-slate-900">WhatsApp Credits & Billing</h3>
              <div className="text-3xl font-extrabold text-blue-600">₹{overview.credits.toFixed(2)} INR</div>
              <div className="flex flex-wrap gap-2">
                {[500, 1000, 5000].map((amt) => (
                  <button key={amt} onClick={async () => { await api('/whatsapp/billing/topup', { method: 'POST', body: { amount: amt } }); notify(`Added ₹${amt} credits!`); loadAll(); }} className="px-4 py-2 rounded-lg bg-[#2563EB] text-white font-semibold">+ Add ₹{amt}</button>
                ))}
              </div>
              <div className="flex gap-2 pt-2 border-t">
                <input type="number" min="100" value={customTopup} onChange={(e) => setCustomTopup(e.target.value)} className="flex-1 p-2 border rounded-lg" />
                <button onClick={async () => { await api('/whatsapp/billing/topup', { method: 'POST', body: { amount: Number(customTopup || 500) } }); notify(`Added ₹${customTopup} credits!`); loadAll(); }} className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold">Custom Recharge</button>
              </div>
            </div>
          )}

          {subTab === 'transactions' && overview && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-base text-slate-900">Transactions</h3>
                <select value={txnFilter} onChange={(e) => setTxnFilter(e.target.value)} className="px-2.5 py-1.5 border rounded-lg">
                  <option value="All">All Types</option><option value="credit">Credits</option><option value="debit">Debits</option>
                </select>
              </div>
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                  <tr><th className="px-3 py-2">Description</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Balance</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.transactions.filter((t) => txnFilter === 'All' || t.tx_type === txnFilter).map((t) => (
                    <tr key={t.id}>
                      <td className="px-3 py-2.5 font-medium">{t.description}</td>
                      <td className="px-3 py-2.5 uppercase">{t.tx_type}</td>
                      <td className={`px-3 py-2.5 font-bold ${t.tx_type === 'credit' ? 'text-emerald-600' : 'text-red-600'}`}>₹{t.amount}</td>
                      <td className="px-3 py-2.5">₹{t.balance_after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {subTab === 'apidocs' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
              <h3 className="font-bold text-base text-slate-900">WhatsApp API Docs</h3>
              <p className="text-slate-600">Send automated messages or trigger broadcasts from your external systems.</p>
              <pre className="p-4 rounded-xl bg-slate-900 text-emerald-300 overflow-x-auto">{`curl -X POST ${window.location.origin}/api/whatsapp/chats/1/messages \\
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{"body":"Hello from Antoc AI CRM API"}'`}</pre>
            </div>
          )}
          </>
          )}
        </div>
      </div>

      {/* Create Template Modal (Full Meta Builder + Phone Preview) */}
      {showTplModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowTplModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b">
              <div>
                <h3 className="font-bold text-base">New template</h3>
                <p className="text-slate-500">Submit for WhatsApp approval with live preview</p>
              </div>
              <button type="button" onClick={() => setShowTplModal(false)}><X className="w-4 h-4" /></button>
            </div>

            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-wrap gap-2 items-center">
              <input value={aiTplPrompt} onChange={(e) => setAiTplPrompt(e.target.value)} placeholder="Describe template for AI (e.g., 3 BHK pre-launch invite with brochure button)..." className="flex-1 p-2 rounded-lg border bg-white" />
              <button type="button" onClick={generateTemplateAI} className="px-3 py-2 rounded-lg bg-indigo-600 text-white font-semibold inline-flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Create from text</button>
            </div>

            <form onSubmit={createTemplate} className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><label className="block font-semibold mb-1">Template Name (element_name) *</label><input required value={tplForm.name} onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })} placeholder="e.g., new_project_launch" className="w-full p-2 border rounded-lg" /></div>
                  <div><label className="block font-semibold mb-1">Category *</label><select value={tplForm.category} onChange={(e) => setTplForm({ ...tplForm, category: e.target.value })} className="w-full p-2 border rounded-lg"><option>Marketing</option><option>Utility</option><option>Authentication</option></select></div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Header (Optional)</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {['None', 'Text', 'Image', 'Video', 'Document', 'Location'].map((ht) => (
                      <label key={ht} className="inline-flex items-center gap-1 cursor-pointer"><input type="radio" checked={tplForm.header_type === ht} onChange={() => setTplForm({ ...tplForm, header_type: ht })} /> {ht}</label>
                    ))}
                  </div>
                  {tplForm.header_type === 'Text' && <input value={tplForm.header_text} onChange={(e) => setTplForm({ ...tplForm, header_text: e.target.value })} placeholder="Enter header text..." className="w-full p-2 border rounded-lg" />}
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="font-semibold">Message Content *</label>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => setTplForm({ ...tplForm, body_text: `${tplForm.body_text} *bold*` })} className="px-2 py-0.5 border rounded font-bold">B</button>
                      <button type="button" onClick={() => setTplForm({ ...tplForm, body_text: `${tplForm.body_text} _italic_` })} className="px-2 py-0.5 border rounded italic">I</button>
                      <button type="button" onClick={() => {
                        const matches = tplForm.body_text.match(/\{\{\d+\}\}/g) || [];
                        const nextVar = `{{${matches.length + 1}}}`;
                        setTplForm({ ...tplForm, body_text: `${tplForm.body_text} ${nextVar}` });
                      }} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">+ Add Variable</button>
                    </div>
                  </div>
                  <textarea rows={4} required value={tplForm.body_text} onChange={(e) => setTplForm({ ...tplForm, body_text: e.target.value })} className="w-full p-2.5 border rounded-lg" />
                </div>
                <div><label className="block font-semibold mb-1">Footer</label><input value={tplForm.footer_text} onChange={(e) => setTplForm({ ...tplForm, footer_text: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
                <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowTplModal(false)} className="px-3 py-1.5 border rounded-lg">Cancel</button><button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">Submit for approval</button></div>
              </div>

              <div className="lg:col-span-5 bg-[#EFEAE2] rounded-2xl border-4 border-slate-900 p-3 flex flex-col">
                <div className="bg-[#075E54] text-white px-3 py-2 rounded-t-xl text-xs font-bold mb-2">{overview?.profile?.displayName || 'AntocAIKeval163'} • Preview</div>
                <div className="bg-white rounded-xl p-3 shadow-sm space-y-2">
                  {tplForm.header_type === 'Text' && tplForm.header_text && <div className="font-bold text-slate-900">{tplForm.header_text}</div>}
                  <div className="whitespace-pre-wrap text-slate-800">{tplForm.body_text}</div>
                  {tplForm.footer_text && <div className="text-[10px] text-slate-400">{tplForm.footer_text}</div>}
                  <div className="pt-2 border-t space-y-1">
                    {tplForm.buttons.map((b, i) => <div key={i} className="text-center py-1 text-blue-600 font-semibold bg-slate-50 rounded">{b.text}</div>)}
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Broadcast Modal with Lead Selector */}
      {showBcModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowBcModal(false)}>
          <form onSubmit={createBroadcast} className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b"><h3 className="font-bold text-sm">New WhatsApp Broadcast</h3><button type="button" onClick={() => setShowBcModal(false)}><X className="w-4 h-4" /></button></div>
            <div><label className="block font-semibold mb-1">Broadcast Name *</label><input required value={bcForm.name} onChange={(e) => setBcForm({ ...bcForm, name: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
            <div><label className="block font-semibold mb-1">Choose Template *</label><select value={bcForm.template_name} onChange={(e) => setBcForm({ ...bcForm, template_name: e.target.value })} className="w-full p-2 border rounded-lg">{templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}</select></div>
            <div>
              <label className="block font-semibold mb-1">Select CRM Recipients ({bcForm.selectedLeadIds.length} selected, or enter count below)</label>
              <div className="max-h-32 overflow-y-auto border rounded-lg p-2 space-y-1">
                {crmLeads.slice(0, 20).map((l) => {
                  const checked = bcForm.selectedLeadIds.includes(l.id);
                  return (
                    <label key={l.id} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={checked} onChange={() => setBcForm((f) => ({ ...f, selectedLeadIds: checked ? f.selectedLeadIds.filter((x) => x !== l.id) : [...f.selectedLeadIds, l.id] }))} />
                      <span className="font-semibold">{l.name}</span> <span className="text-slate-400">+91-{l.phone}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            {bcForm.selectedLeadIds.length === 0 && (
              <div><label className="block font-semibold mb-1">Or Recipient List Size</label><input type="number" value={bcForm.recipients_count} onChange={(e) => setBcForm({ ...bcForm, recipients_count: e.target.value })} className="w-full p-2 border rounded-lg" /></div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setBcForm({ ...bcForm, mode: 'now' })} className={`py-2 rounded-lg border font-semibold ${bcForm.mode === 'now' ? 'bg-blue-50 border-blue-500 text-blue-700' : ''}`}>Send Now</button>
              <button type="button" onClick={() => setBcForm({ ...bcForm, mode: 'later' })} className={`py-2 rounded-lg border font-semibold ${bcForm.mode === 'later' ? 'bg-blue-50 border-blue-500 text-blue-700' : ''}`}>Schedule for Later</button>
            </div>
            {bcForm.mode === 'later' && <input type="datetime-local" value={bcForm.scheduled_at} onChange={(e) => setBcForm({ ...bcForm, scheduled_at: e.target.value })} className="w-full p-2 border rounded-lg" />}
            <div className="p-2.5 rounded-lg bg-slate-50 border text-[11px] flex justify-between">
              <span>Estimated Cost:</span>
              <b>₹{((bcForm.selectedLeadIds.length || Number(bcForm.recipients_count || 0)) * 0.85).toFixed(2)} INR</b>
            </div>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowBcModal(false)} className="px-3 py-1.5 border rounded-lg">Cancel</button><button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">{bcForm.mode === 'later' ? 'Schedule Broadcast' : 'Send Broadcast'}</button></div>
          </form>
        </div>
      )}

      {/* Automation Slide-Over "When it runs" Config Drawer */}
      {configAuto && (
        <div className="fixed inset-0 z-50 bg-black/30 flex justify-end" onClick={() => setConfigAuto(null)}>
          <div className="w-full max-w-xl bg-white h-full p-5 overflow-y-auto shadow-2xl space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b">
              <div>
                <h3 className="font-bold text-base">When it runs — {configAuto.category}</h3>
                <p className="text-slate-500">{configAuto.name}</p>
              </div>
              <button onClick={() => setConfigAuto(null)}><X className="w-4 h-4" /></button>
            </div>

            <div><label className="block font-semibold mb-1">Automation Name</label><input value={configAuto.name} onChange={(e) => setConfigAuto({ ...configAuto, name: e.target.value })} className="w-full p-2 border rounded-lg" /></div>

            {configAuto.category === 'Incoming' && (
              <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 border">
                <div className="font-bold">Incoming WhatsApp Message Trigger</div>
                <div className="flex gap-2">
                  {[['any', 'Any message'], ['keywords', 'Only when message matches']].map(([m, lbl]) => (
                    <button key={m} type="button" onClick={() => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, mode: m } })} className={`px-3 py-1.5 rounded-lg border font-semibold ${configAuto.cfg.mode === m ? 'bg-blue-600 text-white' : 'bg-white'}`}>{lbl}</button>
                  ))}
                </div>
                {configAuto.cfg.mode !== 'any' && (
                  <>
                    <div><label className="block font-semibold mb-1">Keywords (comma separated)</label><input value={(configAuto.cfg.keywords || []).join(', ')} onChange={(e) => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, keywords: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) } })} className="w-full p-2 border rounded-lg bg-white" /></div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, matchType: 'any' } })} className={`px-3 py-1 rounded ${configAuto.cfg.matchType !== 'all' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>Any match</button>
                      <button type="button" onClick={() => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, matchType: 'all' } })} className={`px-3 py-1 rounded ${configAuto.cfg.matchType === 'all' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>All match</button>
                    </div>
                  </>
                )}
              </div>
            )}

            {configAuto.category === 'Lead added' && (
              <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 border">
                <div className="font-bold">New Lead From These Sources</div>
                <div className="grid grid-cols-3 gap-2">
                  {LEAD_SOURCES.map((src) => {
                    const active = (configAuto.cfg.sources || []).includes(src);
                    return (
                      <label key={src} className={`flex items-center gap-1.5 p-2 rounded border cursor-pointer ${active ? 'bg-blue-50 border-blue-400' : 'bg-white'}`}>
                        <input type="checkbox" checked={active} onChange={() => {
                          const cur = configAuto.cfg.sources || [];
                          setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, sources: active ? cur.filter((x) => x !== src) : [...cur, src] } });
                        }} />
                        <span className="truncate">{src}</span>
                      </label>
                    );
                  })}
                </div>
                <div>
                  <label className="block font-semibold mb-1">Message Template</label>
                  <select value={configAuto.cfg.fallbackTemplate || ''} onChange={(e) => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, fallbackTemplate: e.target.value } })} className="w-full p-2 border rounded-lg bg-white">
                    {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="block font-semibold mb-1">Variable {'{{1}}'} Mapping</label><select value={configAuto.cfg.varMap?.['1'] || 'Lead Name'} onChange={(e) => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, varMap: { ...(configAuto.cfg.varMap || {}), '1': e.target.value } } })} className="w-full p-2 border rounded bg-white"><option>Lead Name</option><option>Lead Phone</option><option>City</option></select></div>
                  <div><label className="block font-semibold mb-1">Variable {'{{2}}'} Mapping</label><select value={configAuto.cfg.varMap?.['2'] || 'Project Name'} onChange={(e) => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, varMap: { ...(configAuto.cfg.varMap || {}), '2': e.target.value } } })} className="w-full p-2 border rounded bg-white"><option>Project Name</option><option>BHK</option><option>Assigned Staff</option></select></div>
                </div>
              </div>
            )}

            {configAuto.category === 'Stage nurture' && (
              <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 border">
                <div className="font-bold">Stage Nurture Sequence</div>
                <div>
                  <label className="block font-semibold mb-1">Pipeline Stage</label>
                  <select value={configAuto.cfg.stage || 'Contacted'} onChange={(e) => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, stage: e.target.value } })} className="w-full p-2 border rounded bg-white">
                    {['Fresh Lead', 'Contacted', 'Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation'].map((st) => <option key={st}>{st}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Follow-up Steps ({(configAuto.cfg.steps || []).length})</span>
                    <button type="button" onClick={() => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, steps: [...(configAuto.cfg.steps || []), { scheduleType: 'Relative', days: 2, hours: 0, template: templates[0]?.name || '' }] } })} className="text-blue-600 font-semibold">+ Add Step</button>
                  </div>
                  {(configAuto.cfg.steps || []).map((st, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-white border grid grid-cols-3 gap-2 items-center">
                      <input type="number" min="0" value={st.days} onChange={(e) => { const next = [...configAuto.cfg.steps]; next[idx].days = Number(e.target.value); setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, steps: next } }); }} className="p-1.5 border rounded" placeholder="Days" />
                      <select value={st.template} onChange={(e) => { const next = [...configAuto.cfg.steps]; next[idx].template = e.target.value; setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, steps: next } }); }} className="p-1.5 border rounded col-span-2">
                        {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {configAuto.category === 'Reminder' && (
              <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 border">
                <div className="font-bold">Reminder Timing & Recipients</div>
                <div>
                  <label className="block font-semibold mb-1">When to send</label>
                  <select value={configAuto.cfg.offset || 'Site visit before 30 min'} onChange={(e) => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, offset: e.target.value } })} className="w-full p-2 border rounded bg-white">
                    <option>Follow-up before 5 min</option><option>Follow-up at scheduled time</option><option>Site visit before 30 min</option><option>Site visit at scheduled time</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Message template (to lead)</label>
                  <select value={configAuto.cfg.leadTemplate || ''} onChange={(e) => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, leadTemplate: e.target.value } })} className="w-full p-2 border rounded bg-white">
                    {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                  </select>
                </div>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={Boolean(configAuto.cfg.notifyStaff)} onChange={(e) => setConfigAuto({ ...configAuto, cfg: { ...configAuto.cfg, notifyStaff: e.target.checked } })} />
                  Also notify assigned staff on WhatsApp
                </label>
              </div>
            )}

            <div className="flex gap-2">
              {['Every time', 'Once'].map((rm) => (
                <button key={rm} type="button" onClick={() => setConfigAuto({ ...configAuto, runs_mode: rm })} className={`px-3 py-1.5 rounded-lg border font-semibold ${configAuto.runs_mode === rm ? 'bg-blue-600 text-white' : 'bg-white'}`}>{rm}</button>
              ))}
            </div>

            <div className="flex justify-between pt-3 border-t">
              <button type="button" onClick={() => { const target = configAuto; setConfigAuto(null); openBuilder(target); }} className="text-blue-600 font-semibold">Open in Builder →</button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfigAuto(null)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="button" onClick={saveConfigDrawer} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">Save Rules</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Automation Wizard Modal */}
      {showCreateAutoModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => { setShowCreateAutoModal(false); setNewAutoType(null); }}>
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b">
              <h3 className="font-bold text-base">Create automation</h3>
              <button onClick={() => { setShowCreateAutoModal(false); setNewAutoType(null); }}><X className="w-4 h-4" /></button>
            </div>
            {!newAutoType ? (
              <div className="space-y-2">
                {[
                  ['Incoming', 'Customer sends a message', 'Auto-reply or run a chatbot when someone messages on WhatsApp.'],
                  ['Lead added', 'A new lead comes in', 'Send a template the moment a lead arrives from Meta, website, or manual entry.'],
                  ['Stage nurture', 'Lead is on a pipeline stage', 'Nurture leads with a sequence of messages while they stay on a stage.'],
                  ['Reminder', 'Follow-up or site visit reminder', 'Remind the lead (and staff) before a scheduled follow-up or visit.'],
                ].map(([type, title, desc]) => (
                  <button key={type} onClick={() => setNewAutoType(type)} className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 transition">
                    <div className="font-bold text-slate-900 text-sm">{title}</div>
                    <div className="text-slate-500 mt-0.5">{desc}</div>
                  </button>
                ))}
              </div>
            ) : (
              <form onSubmit={createAutomation} className="space-y-3">
                <div><label className="block font-semibold mb-1">Automation Name *</label><input required value={newAutoName} onChange={(e) => setNewAutoName(e.target.value)} placeholder={`e.g., ${newAutoType} Flow`} className="w-full p-2 border rounded-lg" /></div>
                {newAutoType === 'Incoming' && (
                  <div><label className="block font-semibold mb-1">Trigger Keywords (comma separated)</label><input value={newAutoKeywords} onChange={(e) => setNewAutoKeywords(e.target.value)} className="w-full p-2 border rounded-lg" /></div>
                )}
                {newAutoType === 'Stage nurture' && (
                  <div><label className="block font-semibold mb-1">Pipeline Stage</label><select value={newAutoStage} onChange={(e) => setNewAutoStage(e.target.value)} className="w-full p-2 border rounded-lg"><option>Fresh Lead</option><option>Contacted</option><option>Qualified Lead</option><option>Visit Booked</option></select></div>
                )}
                <label className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border cursor-pointer">
                  <input type="checkbox" checked={skipBuilder} onChange={(e) => setSkipBuilder(e.target.checked)} />
                  <span>Set it up here, skip the visual builder</span>
                </label>
                <div className="flex justify-between pt-2">
                  <button type="button" onClick={() => setNewAutoType(null)} className="text-slate-500">← Change type</button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">Create Automation</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
