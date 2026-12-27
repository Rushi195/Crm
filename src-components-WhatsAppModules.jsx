import React, { useState } from 'react';
import {
  ArrowLeft, BarChart2, Bell, Check, ChevronRight, Code, Copy, Database, Download, Eye, GitBranch,
  Layers, LayoutGrid, List, Lock, Maximize2, MessageSquare, Moon, Pencil, Plus,
  Redo2, RotateCcw, Save, Search as SearchIcon, Send, Shield, SlidersHorizontal, Sparkles,
  Sun, Trash2, Undo2, Upload, UserPlus, X, Zap, HelpCircle, Play,
} from 'lucide-react';
import { AntocLogo, PlatformLogo } from './AntocSymbols';
import { api, uploadFile } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export const AUTO_SOURCES = [
  { id: 'Meta', platformKey: 'meta', name: 'Meta', sub: 'Facebook + Instagram' },
  { id: 'WhatsApp', platformKey: 'whatsapp', name: 'WhatsApp', sub: 'Chats + chatbot leads' },
  { id: '99Acres', platformKey: '99acres', name: '99 Acres', sub: 'Property portal' },
  { id: 'MagicBricks', platformKey: 'magicbricks', name: 'MagicBricks', sub: 'Property portal' },
  { id: 'Housing.com', platformKey: 'housing', name: 'Housing.com', sub: 'Property portal' },
  { id: 'NoBroker', platformKey: 'nobroker', name: 'NoBroker', sub: 'Zero brokerage' },
  { id: 'OLX', platformKey: 'olx', name: 'OLX', sub: 'Classifieds' },
  { id: 'Justdial', platformKey: 'justdial', name: 'Justdial', sub: 'Local inquiries' },
  { id: 'MyGate', platformKey: 'mygate', name: 'MyGate', sub: 'Society leads' },
  { id: 'Quikr Homes', platformKey: 'quikr', name: 'Quikr Homes', sub: 'Classifieds' },
  { id: 'Google Ads', platformKey: 'google_ads', name: 'Google Ads', sub: 'Search & YouTube' },
  { id: 'Webhook', platformKey: 'webhook', name: 'Webhook', sub: 'Custom integrations' },
  { id: 'Manual', platformKey: 'manual', name: 'Manual', sub: 'Added in CRM / app' },
];

export const META_FORMS = [
  'Antoc CRM · Antoc Now',
  'Antoc Skyview · 3 BHK Launch',
  'Skyline Residences · NRI Buyer Form',
  'Emerald Greens · Weekend Site Visit',
  'Commercial Hub · Office Enquiry',
  'Waterfront Villas · VIP Access',
];

export const LEAD_FIELDS = [
  'Lead Name', 'Phone', 'Email', 'BHK', 'Budget', 'Location', 'Source', 'Assigned Staff', 'Project Name', 'Stage', 'Custom',
];

export const PIPELINE_STAGES = [
  'Fresh Lead', 'Contacted', 'Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation',
];

export const REMINDER_OFFSETS = [
  'Follow-up before 5 min',
  'Site visit before 30 min',
  'On follow-up (at scheduled time)',
  'On site visit (at scheduled time)',
  'On follow-up scheduled',
  'On site visit scheduled',
];

export function VariableMapperBox({ template, varMap = {}, onChangeVarMap, leadNameOverride = '' }) {
  if (!template) return null;
  const tplVars = extractTemplateVars(template.body_text);
  const customKeys = Object.keys(varMap || {}).filter((k) => !tplVars.includes(k));
  const allKeys = [...tplVars, ...customKeys];

  const addCustomVar = () => {
    let idx = allKeys.length + 1;
    while (varMap?.[String(idx)] !== undefined) idx += 1;
    onChangeVarMap({
      ...(varMap || {}),
      [String(idx)]: { field: 'Custom', fallback: '', customKey: `custom_${idx}`, isCustomRow: true },
    });
  };

  const removeCustomVar = (k) => {
    const next = { ...(varMap || {}) };
    delete next[k];
    onChangeVarMap(next);
  };

  return (
    <div className="space-y-2 pt-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Fill variables from lead</span>
        <button
          type="button"
          onClick={addCustomVar}
          className="px-2 py-0.5 rounded-md border border-blue-200 bg-blue-50 text-[#155DFC] text-[10px] font-bold hover:bg-blue-100"
        >
          + Custom
        </button>
      </div>
      {allKeys.length === 0 && (
        <div className="text-[11px] text-slate-400">No template placeholders detected. Click <b>+ Custom</b> to add a custom field.</div>
      )}
      {allKeys.map((v) => {
        const entry = varMap?.[v] || {};
        const isExtraCustom = !tplVars.includes(v);
        return (
          <div key={v} className="grid grid-cols-12 gap-2 items-center">
            {isExtraCustom ? (
              <input
                value={entry.customKey ?? v}
                onChange={(e) => onChangeVarMap({ ...varMap, [v]: { ...entry, customKey: e.target.value } })}
                placeholder={`{{${v}}}`}
                className="col-span-2 p-1.5 border border-slate-200 rounded-lg bg-slate-50 font-mono text-[10px] text-slate-700"
              />
            ) : (
              <div className="col-span-2 font-mono text-[11px] text-slate-500">{`{{${v}}}`}</div>
            )}
            <select
              value={entry.field || ''}
              onChange={(e) => onChangeVarMap({ ...varMap, [v]: { ...entry, field: e.target.value } })}
              className="col-span-5 p-2 border border-amber-300/80 rounded-lg bg-white text-xs"
            >
              <option value="">Lead field...</option>
              {LEAD_FIELDS.map((lf) => <option key={lf} value={lf}>{lf}</option>)}
            </select>
            <div className="col-span-5 flex items-center gap-1">
              <input
                value={entry.fallback || ''}
                onChange={(e) => onChangeVarMap({ ...varMap, [v]: { ...entry, fallback: e.target.value } })}
                placeholder={
                  entry.field === 'Custom'
                    ? 'Enter custom value...'
                    : entry.field === 'Lead Name'
                    ? (leadNameOverride || 'Enter Lead Name')
                    : 'Fallback text'
                }
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs"
              />
              {isExtraCustom && (
                <button type="button" onClick={() => removeCustomVar(v)} className="text-slate-400 hover:text-rose-500 shrink-0" title="Remove custom variable">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export const META_TEMPLATE_LIBRARY = [
  {
    name: 'welcome_onboard',
    category: 'UTILITY',
    language: 'en',
    vertical: 'Real Estate',
    header_type: 'None',
    header_text: '',
    body_text: 'Thanks for joining us!\n\nWe\'re excited to have you onboard.\n\nStart managing your leads, properties, and deals smarter with ANTOC.\n\nIf you need any help, our team is always here for you 🤝',
    footer_text: 'Antoc AI CRM',
    buttons: [{ type: 'Visit Website', text: 'Get Started', value: 'https://antoc.ai' }],
    sample_vars: {},
  },
  {
    name: 'enquiry_template',
    category: 'MARKETING',
    language: 'en',
    vertical: 'Real Estate',
    header_type: 'None',
    header_text: '',
    body_text: 'Hi {{1}} 👋\n\nThank you for your enquiry on {{2}} 🎉\n\nWe help buyers explore verified 2 BHK, 3 BHK & commercial spaces with instant site visit scheduling.\n\nWould you like to book a site visit with our team? 👇',
    footer_text: 'Reply STOP to opt out',
    buttons: [{ type: 'Quick Reply', text: 'Book Demo', value: '' }, { type: 'Call Phone Number', text: 'Call Now', value: '+917048136875' }],
    sample_vars: { '1': 'there', '2': 'Antoc CRM' },
  },
  {
    name: 'site_visit_confirmation',
    category: 'UTILITY',
    language: 'en',
    vertical: 'Real Estate',
    header_type: 'Text',
    header_text: 'Site Visit Confirmed 📍',
    body_text: 'Hello {{1}},\n\nYour site visit for *{{2}}* is scheduled at {{3}}.\n\nOur advisor {{4}} will assist you at the project experience center.',
    footer_text: 'Reply RESCHEDULE if needed',
    buttons: [{ type: 'Quick Reply', text: 'Confirm Visit', value: '' }, { type: 'Quick Reply', text: 'Share Location', value: '' }],
    sample_vars: { '1': 'Rahul Sharma', '2': 'Antoc Skyview', '3': '4:30 PM', '4': 'Keval' },
  },
  {
    name: 'new_project_launch_offer',
    category: 'MARKETING',
    language: 'en',
    vertical: 'Real Estate',
    header_type: 'Text',
    header_text: 'New Project Launch 🏡',
    body_text: '🏡 *{{1}} — New Project Launch!*\n\nDiscover your dream home with {{2}}!\n\n📍 Location: {{3}}\n🏠 Property Type: {{4}}\n💰 Starting Price: {{5}}\n\nReply *INTERESTED* to know more!',
    footer_text: 'Sun Developers',
    buttons: [{ type: 'Quick Reply', text: 'Buy Now', value: '' }, { type: 'Quick Reply', text: 'Get Brochure', value: '' }],
    sample_vars: { '1': 'Antoc Skyview', '2': 'Zero Floor Rise', '3': 'SG Highway', '4': '3 & 4 BHK', '5': '₹98 Lakh' },
  },
  {
    name: 'chat_flow_intro',
    category: 'MARKETING',
    language: 'en',
    vertical: 'Real Estate',
    header_type: 'None',
    header_text: '',
    body_text: 'Hey,\nWe got something for you.\n\nAre you looking for *Residential* or *Commercial* property?',
    footer_text: '',
    buttons: [{ type: 'Quick Reply', text: 'Yes', value: '' }, { type: 'Quick Reply', text: 'No', value: '' }],
    sample_vars: {},
  },
];

export const FLOW_TEMPLATES = [
  {
    id: 'ft_qualifier',
    name: 'Real Estate Lead Qualifier Bot',
    category: 'Incoming',
    badge: 'Popular',
    desc: 'Greets inbound prospects, qualifies BHK & budget, saves to CRM, and sends project brochure.',
    keywords: ['hi', 'hello', 'price', 'brochure', '2bhk', '3bhk'],
    flow: {
      nodes: [
        { id: 'n1', type: 'set_buttons', label: 'Set Buttons', text: 'Welcome to Antoc Real Estate! 🏡 Which configuration are you looking for?', buttons: ['2 BHK', '3 BHK', 'Commercial'], x: 180, y: 40 },
        { id: 'n2', type: 'set_question', label: 'Set Question', text: 'Great choice! What is your preferred budget range (e.g., 75L - 1.5 Cr)?', buttons: [], x: 180, y: 220 },
        { id: 'n3', type: 'save_data', label: 'Save Data', text: 'Save buyer budget & BHK requirement to CRM Lead field', fieldKey: 'budget', x: 180, y: 400 },
        { id: 'n4', type: 'template_message', label: 'Template Message', text: 'Thank you! Our advisor will share verified floor plans & confirm your VIP site visit shortly.', buttons: ['Book Site Visit'], x: 180, y: 580 },
      ],
      edges: [{ from: 'n1', to: 'n2' }, { from: 'n2', to: 'n3' }, { from: 'n3', to: 'n4' }],
    },
  },
  {
    id: 'ft_visit',
    name: 'Site Visit Booking & Map Bot',
    category: 'Incoming',
    badge: 'Site Visit',
    desc: 'Lets buyers pick weekend/weekday visit slot, shares Google Maps pin & assigns advisor.',
    keywords: ['visit', 'location', 'map', 'address'],
    flow: {
      nodes: [
        { id: 'n1', type: 'set_buttons', label: 'Set Buttons', text: 'Would you like to schedule a guided Site Visit this week? 📍', buttons: ['Tomorrow 11 AM', 'Weekend 4 PM', 'Call Me First'], x: 180, y: 40 },
        { id: 'n2', type: 'send_message', label: 'Send Message', text: 'Awesome! Your visit request is noted. Here is the project brochure & location pin: https://maps.google.com', x: 180, y: 220 },
        { id: 'n3', type: 'end_flow', label: 'End Flow', text: 'Site visit workflow completed.', x: 180, y: 400 },
      ],
      edges: [{ from: 'n1', to: 'n2' }, { from: 'n2', to: 'n3' }],
    },
  },
  {
    id: 'ft_welcome',
    name: 'Instant New Lead Welcome (Meta + Portals)',
    category: 'Lead added',
    badge: 'Instant',
    desc: 'Sends branded brochure + interactive buttons seconds after a Meta / 99Acres / MagicBricks lead arrives.',
    keywords: [],
    flow: {
      nodes: [
        { id: 'n1', type: 'new_lead', label: 'New Lead Message', text: 'Hi {{1}} 👋 Thank you for enquiring about {{2}}! Tap below to get price sheet & book a site visit.', buttons: ['Download Price Sheet', 'Book Site Visit'], x: 180, y: 40 },
        { id: 'n2', type: 'end_flow', label: 'End Flow', text: 'Welcome sequence finished.', x: 180, y: 220 },
      ],
      edges: [{ from: 'n1', to: 'n2' }],
    },
  },
  {
    id: 'ft_reminder',
    name: 'Site Visit Reminder (30 min before)',
    category: 'Reminder',
    badge: 'High Show-Up',
    desc: 'Reminds lead 30 minutes prior to site visit and alerts assigned sales advisor on WhatsApp.',
    keywords: [],
    flow: {
      nodes: [
        { id: 'n1', type: 'reminder', label: 'Reminder', text: 'Reminder: Your scheduled site visit starts in 30 minutes! Our advisor is waiting to welcome you.', offset: 'Site visit before 30 min', template: 'welcome_onboard', notifyStaff: true, notes: 'Send 30 mins before site visit', x: 180, y: 40 },
        { id: 'n2', type: 'end_flow', label: 'End Flow', text: 'Reminder dispatched.', x: 180, y: 220 },
      ],
      edges: [{ from: 'n1', to: 'n2' }],
    },
  },
];

export function extractTemplateVars(text) {
  const matches = String(text || '').match(/\{\{(\d+)\}\}/g) || [];
  const nums = Array.from(new Set(matches.map((m) => m.replace(/[{}]/g, '')))).sort((a, b) => Number(a) - Number(b));
  return nums;
}

export function resolveTemplateText(text, sampleVars = {}) {
  let out = String(text || '');
  Object.entries(sampleVars || {}).forEach(([k, v]) => {
    if (v) out = out.replaceAll(`{{${k}}}`, v);
  });
  return out;
}

export function parseBtns(raw) {
  try {
    const arr = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
    return arr.map((b) => (typeof b === 'string' ? { type: 'Quick Reply', text: b, value: '' } : { type: b.type || 'Quick Reply', text: b.text || '', value: b.value || '' }));
  } catch {
    return [];
  }
}

/* ==================== WHATSAPP BUBBLE PREVIEW CARD ==================== */
export function WhatsAppBubblePreview({ template, varMap }) {
  if (!template) {
    return (
      <div className="p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-[11px] text-slate-400 text-center">
        Select an approved template to see live message preview
      </div>
    );
  }
  const sampleMap = typeof template.sample_vars_json === 'string'
    ? (() => { try { return JSON.parse(template.sample_vars_json || '{}'); } catch { return {}; } })()
    : (template.sample_vars || {});
  const mergedVars = { ...sampleMap };
  if (varMap) {
    Object.entries(varMap).forEach(([k, v]) => {
      if (v?.fallback) mergedVars[k] = v.fallback;
      else if (typeof v === 'string' && v) mergedVars[k] = v;
    });
  }
  const btns = parseBtns(template.buttons_json || template.buttons);
  const text = resolveTemplateText(template.body_text, mergedVars);

  const wrapStyle = { overflowWrap: 'anywhere', wordBreak: 'break-word' };
  return (
    <div className="rounded-xl bg-[#ECE5DD] p-2.5 border border-slate-200 space-y-1.5 overflow-hidden w-full min-w-0">
      <div className="bg-[#D9FDD3] rounded-lg p-2.5 shadow-xs text-[11px] text-slate-800 space-y-1 w-full min-w-0 overflow-hidden">
        {template.header_type === 'Text' && template.header_text && (
          <div className="font-bold text-slate-900 break-words" style={wrapStyle}>{template.header_text}</div>
        )}
        {template.header_type === 'Image' && template.header_media_url && (
          <img src={template.header_media_url} alt="Header" className="w-full max-w-full h-24 object-cover rounded-md mb-1 block" />
        )}
        <div className="whitespace-pre-wrap break-words leading-relaxed" style={wrapStyle}>{text}</div>
        {template.footer_text && <div className="text-[10px] text-slate-500 pt-0.5 break-words" style={wrapStyle}>{template.footer_text}</div>}
        <div className="text-right text-[9px] text-slate-500">10:30 ✓✓</div>
      </div>
      {btns.map((b, i) => (
        <div key={i} className="bg-white rounded-lg py-1.5 px-2 text-center text-[11px] font-semibold text-[#00A5F4] shadow-xs border border-slate-100">
          {b.type === 'Visit Website' ? '↗ ' : b.type === 'Call Phone Number' ? '📞 ' : '↩ '}{b.text}
        </div>
      ))}
    </div>
  );
}

/* ==================== WHATSAPP IPHONE MOCKUP FRAME ==================== */
export function WhatsAppPhoneFrame({
  headerTitle = 'Antoc CRM',
  headerSub = '+917048136875',
  darkMode = false,
  messages = [],
  noticeBanner = '',
  showInput = true,
  inputPlaceholder = 'Waiting...',
  onSendMessage,
  onClickButton,
}) {
  const [draft, setDraft] = useState('');
  return (
    <div className={`rounded-[34px] border-[7px] border-slate-900 flex flex-col overflow-hidden shadow-xl ${darkMode ? 'bg-[#0B141A]' : 'bg-[#EFEAE2]'}`} style={{ minHeight: 500 }}>
      {/* Dynamic Island + Status Bar */}
      <div className={`px-4 pt-2 pb-1 flex items-center justify-between text-[10px] font-bold ${darkMode ? 'bg-[#202C33] text-slate-100' : 'bg-[#F0F2F5] text-slate-900'}`}>
        <span>15:25</span>
        <div className="w-16 h-3.5 rounded-full bg-slate-950" />
        <span>••• 100%</span>
      </div>

      {/* Chat Header */}
      <div className={`px-3 py-2 flex items-center gap-2 border-b ${darkMode ? 'bg-[#202C33] text-white border-slate-700' : 'bg-white text-slate-900 border-slate-200'}`}>
        <AntocLogo size={26} rounded="rounded-full" />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="font-bold text-xs truncate">{headerTitle}</div>
          <div className={`text-[10px] truncate ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{headerSub}</div>
        </div>
      </div>

      {/* Conversation Feed */}
      <div className="flex-1 p-3 space-y-2.5 overflow-y-auto overflow-x-hidden text-[11px]" style={{ maxHeight: 410 }}>
        <div className="text-center">
          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-semibold shadow-xs ${darkMode ? 'bg-[#182229] text-slate-300' : 'bg-white/90 text-slate-600'}`}>Today</span>
        </div>
        {noticeBanner && (
          <div className="px-2.5 py-1.5 rounded-lg bg-[#FFF5C4] text-slate-700 text-[10px] text-center shadow-xs">
            {noticeBanner}
          </div>
        )}
        {messages.length === 0 ? (
          <div className="mt-14 text-center px-4 space-y-1">
            <div className={`font-semibold text-xs ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>No template yet</div>
            <div className="text-[10px] text-slate-400">Pick a template on the left to preview it here.</div>
          </div>
        ) : (
          messages.map((m, idx) => (
            <React.Fragment key={idx}>
              {m.pill && (
                <div className="text-center">
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-semibold ${darkMode ? 'bg-[#182229] text-slate-300' : 'bg-[#EAE4DC] text-slate-600'}`}>{m.pill}</span>
                </div>
              )}
              <div className={`flex flex-col w-full min-w-0 ${m.from === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`rounded-xl px-2.5 py-2 max-w-[92%] min-w-0 overflow-hidden shadow-xs space-y-1 ${m.headerMedia ? 'w-[92%]' : ''} ${
                    m.from === 'user'
                      ? (darkMode ? 'bg-[#005C4B] text-white' : 'bg-[#DCF8C6] text-slate-900')
                      : (darkMode ? 'bg-[#202C33] text-slate-100' : 'bg-white text-slate-900')
                  }`}
                >
                  {m.headerMedia && <img src={m.headerMedia} alt="Header" className="w-full max-w-full h-24 object-cover rounded-lg mb-1 block" />}
                  {m.headerText && <div className="font-bold text-xs break-words" style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{m.headerText}</div>}
                  <div className="whitespace-pre-wrap break-words leading-relaxed" style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{m.text}</div>
                  {m.footerText && <div className="text-[9px] opacity-60 break-words" style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{m.footerText}</div>}
                  <div className="text-right text-[9px] opacity-55">{m.time || '03:25 PM'}</div>
                </div>
                {m.buttons?.length > 0 && (
                  <div className="w-[92%] space-y-1 mt-1">
                    {m.buttons.map((btn, bi) => {
                      const label = typeof btn === 'string' ? btn : btn.text;
                      return (
                        <button
                          key={bi}
                          type="button"
                          onClick={() => onClickButton?.(label)}
                          className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-semibold border shadow-xs text-center transition ${
                            darkMode ? 'bg-[#202C33] border-slate-700 text-[#53BDEB]' : 'bg-white border-slate-200 text-[#027EB5] hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </React.Fragment>
          ))
        )}
      </div>

      {/* Bottom Input */}
      {showInput && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim() || !onSendMessage) return;
            onSendMessage(draft);
            setDraft('');
          }}
          className={`px-2.5 py-2 flex items-center gap-1.5 border-t ${darkMode ? 'bg-[#202C33] border-slate-700' : 'bg-[#F0F2F5] border-slate-200'}`}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={!onSendMessage}
            placeholder={inputPlaceholder}
            className={`flex-1 px-3 py-1.5 rounded-full text-[11px] outline-none ${darkMode ? 'bg-[#2A3942] text-white placeholder-slate-400' : 'bg-white text-slate-800 placeholder-slate-400'}`}
          />
          {onSendMessage && (
            <button type="submit" className="w-7 h-7 rounded-full bg-[#00A884] text-white flex items-center justify-center shrink-0">
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      )}
    </div>
  );
}

/* ==================== NEW / EDIT TEMPLATE FULL VIEW ==================== */
export function TemplateBuilderView({
  editingTemplate,
  profile,
  onCancel,
  onSaved,
}) {
  const { notify } = useAuth();
  const initBtns = editingTemplate ? parseBtns(editingTemplate.buttons_json) : [];
  const initVars = editingTemplate?.sample_vars_json
    ? (() => { try { return JSON.parse(editingTemplate.sample_vars_json || '{}'); } catch { return {}; } })()
    : {};

  const [form, setForm] = useState({
    id: editingTemplate?.id || null,
    name: editingTemplate?.name || '',
    category: (editingTemplate?.category || 'UTILITY').toUpperCase(),
    language: editingTemplate?.language || 'en',
    vertical: editingTemplate?.vertical || 'Other',
    header_type: editingTemplate?.header_type || 'None',
    header_text: editingTemplate?.header_text || '',
    header_media_url: editingTemplate?.header_media_url || '',
    header_media_name: editingTemplate?.header_media_name || '',
    header_media_size: editingTemplate?.header_media_size || '',
    body_text: editingTemplate?.body_text || '',
    footer_text: editingTemplate?.footer_text || '',
    buttons: initBtns,
    sample_vars: initVars,
  });

  const [showAiBar, setShowAiBar] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [showMetaLib, setShowMetaLib] = useState(false);
  const [showExample, setShowExample] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const vars = extractTemplateVars(form.body_text);
  const renderedBody = resolveTemplateText(form.body_text, form.sample_vars);

  const uploadMedia = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const data = await uploadFile(file);
      const mb = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
      setForm((f) => ({
        ...f,
        header_media_url: data.url,
        header_media_name: file.name,
        header_media_size: mb,
      }));
      notify(`${file.name} uploaded!`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const generateFromText = async () => {
    try {
      const res = await api('/whatsapp/templates/from-text', { method: 'POST', body: { prompt: aiPrompt } });
      setForm((f) => ({
        ...f,
        name: res.name || f.name,
        category: (res.category || 'MARKETING').toUpperCase(),
        header_type: res.header_type || 'Text',
        header_text: res.header_text || '',
        body_text: res.body_text || '',
        footer_text: res.footer_text || '',
        buttons: parseBtns(res.buttons || []),
      }));
      setShowAiBar(false);
      notify('AI generated WhatsApp template!');
    } catch (err) { notify(err.message, 'error'); }
  };

  const aiRewrite = async () => {
    try {
      const res = await api('/whatsapp/templates/rewrite', {
        method: 'POST',
        body: { body_text: form.body_text, category: form.category },
      });
      setForm((f) => ({
        ...f,
        body_text: res.body_text || f.body_text,
        sample_vars: { ...f.sample_vars, ...(res.sample_vars || {}) },
      }));
      notify('AI populated sample variables & copy!');
    } catch (err) { notify(err.message, 'error'); }
  };

  const applyLibraryPreset = (preset) => {
    setForm((f) => ({
      ...f,
      name: preset.name,
      category: preset.category,
      language: preset.language,
      vertical: preset.vertical,
      header_type: preset.header_type,
      header_text: preset.header_text,
      body_text: preset.body_text,
      footer_text: preset.footer_text,
      buttons: preset.buttons,
      sample_vars: preset.sample_vars || {},
    }));
    setShowMetaLib(false);
    notify(`Loaded Meta Library template "${preset.name}"`);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.body_text.trim()) {
      notify('Template name and body are required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (form.id) {
        await api(`/whatsapp/templates/${form.id}`, { method: 'PUT', body: form });
        notify('Template updated & re-approved!');
      } else {
        await api('/whatsapp/templates', { method: 'POST', body: form });
        notify('WhatsApp template submitted & approved!');
      }
      onSaved();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submitForm} className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onCancel} className="w-8 h-8 rounded-full border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50">
            <ArrowLeft className="w-4 h-4 text-slate-700" />
          </button>
          <div>
            <h2 className="text-base font-bold text-slate-900">{form.id ? 'Edit template' : 'New template'}</h2>
            <p className="text-xs text-slate-500">Submit for WhatsApp approval</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowAiBar((v) => !v)} className="px-3.5 py-2 rounded-lg border border-indigo-200 bg-white text-indigo-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-indigo-50">
            <Sparkles className="w-3.5 h-3.5" /> Create from text
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-[#155DFC] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-blue-700 disabled:opacity-60">
            <Send className="w-3.5 h-3.5" /> {saving ? 'Submitting...' : 'Submit for approval'}
          </button>
        </div>
      </div>

      {showAiBar && (
        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-wrap gap-2 items-center text-xs">
          <input value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="Describe template for AI (e.g., 3 BHK luxury launch invite with brochure button)..." className="flex-1 p-2 rounded-lg border border-indigo-200 bg-white" />
          <button type="button" onClick={generateFromText} className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white font-semibold">Generate Template</button>
        </div>
      )}

      {/* Meta Fast Approve Banner */}
      <button type="button" onClick={() => setShowMetaLib(true)} className="w-full py-2.5 px-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-center gap-2 hover:bg-emerald-50">
        <span>Use Meta Template Library</span>
        <span className="px-1.5 py-0.5 rounded bg-lime-400 text-slate-900 text-[10px] font-extrabold">FAST APPROVE</span>
      </button>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left Form Column */}
        <div className="lg:col-span-8 min-w-0 space-y-4 text-xs">
          {/* Template Information */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-slate-900 text-xs">Template Information</h3>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Template Name (element_name) *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })}
                placeholder="order_confirmation"
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:border-[#155DFC] outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">Use lowercase letters, numbers, and underscores only. Must start with a letter.</p>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full p-2.5 border border-slate-200 rounded-lg bg-white">
                  <option value="UTILITY">UTILITY</option>
                  <option value="MARKETING">MARKETING</option>
                  <option value="AUTHENTICATION">AUTHENTICATION</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Language *</label>
                <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} className="w-full p-2.5 border border-slate-200 rounded-lg bg-white">
                  <option value="en">English (en)</option>
                  <option value="hi">Hindi (hi)</option>
                  <option value="gu">Gujarati (gu)</option>
                  <option value="mr">Marathi (mr)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vertical</label>
                <select value={form.vertical} onChange={(e) => setForm({ ...form, vertical: e.target.value })} className="w-full p-2.5 border border-slate-200 rounded-lg bg-white">
                  <option value="Other">Other</option>
                  <option value="Real Estate">Real Estate</option>
                  <option value="Finance">Finance</option>
                  <option value="Education">Education</option>
                </select>
              </div>
            </div>
          </div>

          {/* Header (Optional) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900">Header</h3>
              <span className="text-[11px] text-slate-400">Optional</span>
            </div>
            <div className="flex flex-wrap gap-4">
              {['None', 'Text', 'Image', 'Video', 'Document', 'Location'].map((ht) => (
                <label key={ht} className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700">
                  <input type="radio" checked={form.header_type === ht} onChange={() => setForm({ ...form, header_type: ht })} />
                  <span>{ht}</span>
                </label>
              ))}
            </div>
            {form.header_type === 'Text' && (
              <div>
                <input
                  maxLength={60}
                  value={form.header_text}
                  onChange={(e) => setForm({ ...form, header_text: e.target.value })}
                  placeholder="Enter header text..."
                  className="w-full p-2.5 border border-slate-200 rounded-lg"
                />
                <div className="text-right text-[10px] text-slate-400 mt-1">{form.header_text.length}/60</div>
              </div>
            )}
            {['Image', 'Video', 'Document'].includes(form.header_type) && (
              <div className="space-y-2.5">
                <label className="block border-2 border-dashed border-slate-200 rounded-xl p-5 text-center cursor-pointer hover:border-[#155DFC] hover:bg-blue-50/20">
                  <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1.5" />
                  <div className="font-medium text-slate-600 mb-2">Upload {form.header_type.toLowerCase()} file</div>
                  <span className="inline-block px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700">
                    {uploading ? 'Uploading...' : 'Choose File'}
                  </span>
                  <input
                    type="file"
                    accept={form.header_type === 'Image' ? 'image/*' : form.header_type === 'Video' ? 'video/*' : '.pdf,.doc,.docx'}
                    onChange={uploadMedia}
                    className="hidden"
                  />
                </label>
                {form.header_media_name && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">✓</span>
                      <div>
                        <div className="font-semibold text-emerald-900">{form.header_media_name}</div>
                        <div className="text-[10px] text-emerald-600">{form.header_media_size || 'Uploaded'}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {form.header_media_url && (
                        <a href={form.header_media_url} target="_blank" rel="noreferrer" className="text-emerald-700 font-semibold hover:underline">View full size</a>
                      )}
                      <button type="button" onClick={() => setForm({ ...form, header_media_url: '', header_media_name: '', header_media_size: '' })} className="text-emerald-700 hover:text-red-500">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {form.header_type === 'Location' && (
              <input value={form.header_text} onChange={(e) => setForm({ ...form, header_text: e.target.value })} placeholder="Site address or Google Maps coordinates..." className="w-full p-2.5 border border-slate-200 rounded-lg" />
            )}
          </div>

          {/* Template Content */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900">Template Content</h3>
                <p className="text-[11px] text-slate-500">Use variables to personalize your messages. Variables are replaced with actual values when sending.</p>
              </div>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, body_text: `${f.body_text}${f.body_text && !f.body_text.endsWith(' ') ? ' ' : ''}{{${vars.length + 1}}}` }))}
                className="text-emerald-600 font-semibold hover:underline shrink-0"
              >
                + Add Variable
              </button>
            </div>

            <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-3 text-slate-700">
              <button type="button" onClick={() => setForm({ ...form, body_text: `${form.body_text} *bold*` })} className="font-bold px-1.5 py-0.5 rounded hover:bg-white">B</button>
              <button type="button" onClick={() => setForm({ ...form, body_text: `${form.body_text} _italic_` })} className="italic px-1.5 py-0.5 rounded hover:bg-white">I</button>
              <button type="button" onClick={() => setForm({ ...form, body_text: `${form.body_text} ~strike~` })} className="underline px-1.5 py-0.5 rounded hover:bg-white">U</button>
              <span className="h-4 w-px bg-slate-300" />
              <button type="button" onClick={() => setShowExample((v) => !v)} className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#155DFC]">
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Message Content *</label>
              <textarea
                rows={5}
                required
                maxLength={1024}
                value={form.body_text}
                onChange={(e) => setForm({ ...form, body_text: e.target.value })}
                placeholder="Enter your template message here..."
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:border-[#155DFC] outline-none"
              />
              <div className="text-right text-[10px] text-slate-400 mt-1">{form.body_text.length}/1024</div>
            </div>

            {showExample && renderedBody && (
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-blue-800 space-y-1 min-w-0 overflow-hidden">
                <div className="font-bold text-[11px]">Example:</div>
                <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{renderedBody}</div>
              </div>
            )}

            {vars.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-bold text-slate-900">Variables</div>
                    <div className="text-[11px] text-slate-500">Enter sample values for your variables to give context to the WhatsApp template approval team.</div>
                  </div>
                  <button type="button" onClick={aiRewrite} className="inline-flex items-center gap-1 text-[#155DFC] font-semibold hover:underline">
                    <RotateCcw className="w-3 h-3" /> AI Rewrite
                  </button>
                </div>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="grid grid-cols-12 bg-slate-50 px-3 py-2 text-[10px] font-bold text-slate-500 uppercase">
                    <div className="col-span-4">Variable Name</div>
                    <div className="col-span-8">Sample Value</div>
                  </div>
                  {vars.map((v) => (
                    <div key={v} className="grid grid-cols-12 items-center px-3 py-2 border-t border-slate-100 gap-2">
                      <div className="col-span-4 font-semibold text-slate-700">{v}</div>
                      <div className="col-span-8">
                        <input
                          value={form.sample_vars?.[v] || ''}
                          onChange={(e) => setForm({ ...form, sample_vars: { ...form.sample_vars, [v]: e.target.value } })}
                          placeholder="Enter sample value"
                          className="w-full p-1.5 border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Buttons (Optional) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900">Buttons (Optional)</h3>
                <p className="text-[11px] text-slate-500">Add up to 3 interactive buttons to your template. Quick Reply buttons are recommended.</p>
              </div>
              {form.buttons.length < 3 && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, buttons: [...form.buttons, { type: 'Quick Reply', text: 'Buy Now', value: '' }] })}
                  className="text-[#155DFC] font-semibold hover:underline"
                >
                  + Add Button
                </button>
              )}
            </div>
            {form.buttons.map((b, bi) => (
              <div key={bi} className="p-3 rounded-xl border border-slate-200 space-y-2 relative">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800">Button {bi + 1}</span>
                  <button type="button" onClick={() => setForm({ ...form, buttons: form.buttons.filter((_, idx) => idx !== bi) })} className="text-rose-500 hover:text-rose-700">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-500 mb-1">Button Type</label>
                    <select
                      value={b.type}
                      onChange={(e) => {
                        const next = [...form.buttons];
                        next[bi] = { ...next[bi], type: e.target.value };
                        setForm({ ...form, buttons: next });
                      }}
                      className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option>Quick Reply</option>
                      <option>Visit Website</option>
                      <option>Call Phone Number</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Button Text *</label>
                    <input
                      value={b.text}
                      onChange={(e) => {
                        const next = [...form.buttons];
                        next[bi] = { ...next[bi], text: e.target.value };
                        setForm({ ...form, buttons: next });
                      }}
                      placeholder="Buy Now"
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
                {b.type !== 'Quick Reply' && (
                  <input
                    value={b.value || ''}
                    onChange={(e) => {
                      const next = [...form.buttons];
                      next[bi] = { ...next[bi], value: e.target.value };
                      setForm({ ...form, buttons: next });
                    }}
                    placeholder={b.type === 'Visit Website' ? 'https://yourproject.com' : '+917048136875'}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Footer (Optional) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <h3 className="font-bold text-slate-900">Footer (Optional)</h3>
            <input
              maxLength={60}
              value={form.footer_text}
              onChange={(e) => setForm({ ...form, footer_text: e.target.value })}
              placeholder="Sun Developers"
              className="w-full p-2.5 border border-slate-200 rounded-lg"
            />
            <div className="text-right text-[10px] text-slate-400">{form.footer_text.length}/60</div>
          </div>
        </div>

        {/* Right Sticky Phone Preview */}
        <div className="lg:col-span-4 min-w-0 lg:sticky lg:top-4 space-y-3 text-xs">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="font-bold text-slate-900">Preview</div>
            <WhatsAppPhoneFrame
              headerTitle={profile?.displayName || 'AntocAIKeval163'}
              headerSub="Online"
              noticeBanner="This business uses a secure service from Meta to manage this chat."
              showInput={false}
              messages={[
                {
                  from: 'bot',
                  headerText: form.header_type === 'Text' ? form.header_text : '',
                  headerMedia: form.header_type === 'Image' ? form.header_media_url : '',
                  text: renderedBody || 'Enter your template content to see preview...',
                  footerText: form.footer_text,
                  buttons: form.buttons,
                  time: '11:22 AM',
                },
              ]}
            />
            <div className="rounded-xl border border-slate-200 p-3 space-y-1.5 bg-slate-50/70">
              <div className="flex justify-between"><span className="text-slate-500">Name:</span><b>{form.name || 'Untitled'}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Category:</span><b>{form.category}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Language:</span><b>{form.language.toUpperCase()}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Header Type:</span><b>{form.header_type.toUpperCase()}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Variables:</span><b>{vars.length}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Buttons:</span><b>{form.buttons.length}</b></div>
            </div>
          </div>
        </div>
      </div>

      {/* Meta Template Library Modal */}
      {showMetaLib && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShowMetaLib(false)}>
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-y-auto p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b">
              <div>
                <h3 className="font-bold text-base text-slate-900">Meta Template Library</h3>
                <p className="text-slate-500">Pick a fast-approved Real Estate or Utility template</p>
              </div>
              <button type="button" onClick={() => setShowMetaLib(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {META_TEMPLATE_LIBRARY.map((p) => (
                <div key={p.name} className="p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-2 hover:border-[#155DFC]">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-slate-900">{p.name}</span>
                      <span className="px-2 py-0.5 rounded bg-lime-100 text-emerald-800 text-[10px] font-bold">{p.category}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#DCF8C6]/60 text-slate-800 whitespace-pre-wrap text-[11px]">{p.body_text}</div>
                  </div>
                  <button type="button" onClick={() => applyLibraryPreset(p)} className="w-full py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
                    Use Template
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

/* ==================== STAGE NURTURE SEQUENCE FULL VIEW ==================== */
export function StageSequenceView({
  editingAuto,
  templates,
  onCancel,
  onSaved,
}) {
  const { notify } = useAuth();
  const initCfg = editingAuto
    ? (() => { try { return JSON.parse(editingAuto.trigger_config_json || '{}'); } catch { return {}; } })()
    : {};

  const [stage, setStage] = useState(initCfg.stage || 'Contacted');
  const [enterEnabled, setEnterEnabled] = useState(initCfg.enterEnabled !== false);
  const [onEnterTemplate, setOnEnterTemplate] = useState(initCfg.onEnterTemplate || templates[0]?.name || '');
  const [onEnterVarMap, setOnEnterVarMap] = useState(initCfg.onEnterVarMap || {});
  const [sendAtTime, setSendAtTime] = useState(initCfg.sendAtTime || '');
  const [testLeadName, setTestLeadName] = useState('Rahul Sharma');
  const [steps, setSteps] = useState(initCfg.steps?.length ? initCfg.steps : []);
  const [runsMode, setRunsMode] = useState(editingAuto?.runs_mode || 'Every time');
  const [isLive, setIsLive] = useState(editingAuto ? Boolean(editingAuto.is_active) : true);
  const [saving, setSaving] = useState(false);

  const findTpl = (name) => templates.find((t) => t.name === name);
  const enterTpl = findTpl(onEnterTemplate);

  const mapVarsForPreview = (vm = {}) =>
    Object.fromEntries(
      Object.entries(vm || {}).map(([k, v]) => [
        k,
        v?.fallback || (v?.field === 'Lead Name' ? (testLeadName || 'Rahul Sharma') : v?.field ? `[${v.field}]` : `{{${k}}}`),
      ])
    );

  const previewMsgs = [];
  if (enterEnabled && enterTpl) {
    previewMsgs.push({
      from: 'bot',
      pill: 'When they enter this stage',
      text: resolveTemplateText(enterTpl.body_text, mapVarsForPreview(onEnterVarMap)),
      buttons: parseBtns(enterTpl.buttons_json),
      time: '03:27 PM',
    });
  }
  steps.forEach((st) => {
    const t = findTpl(st.template);
    if (!t) return;
    const pill = st.scheduleType === 'Fixed'
      ? `At ${st.fixedTime || '10:00 AM'}`
      : `After ${st.days || 0} ${Number(st.days) === 1 ? 'day' : 'days'}${Number(st.hours) > 0 ? ` ${st.hours} hrs` : ''}`;
    previewMsgs.push({
      from: 'bot',
      pill,
      text: resolveTemplateText(t.body_text, mapVarsForPreview(st.varMap)),
      buttons: parseBtns(t.buttons_json),
      time: '03:27 PM',
    });
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const cfg = {
        stage,
        enterEnabled,
        onEnterTemplate,
        onEnterVarMap,
        sendAtTime,
        steps,
      };
      const payload = {
        name: `${stage} · Stage nurture`,
        category: 'Stage nurture',
        trigger_type: 'stage_enter',
        trigger_config: cfg,
        runs_mode: runsMode,
        is_active: isLive,
        flow: { nodes: [{ id: 'n1', type: 'template_message', label: `${stage} Stage`, text: enterTpl?.body_text || `Nurture for ${stage}` }], edges: [] },
      };
      if (editingAuto?.id) {
        await api(`/whatsapp/automations/${editingAuto.id}`, { method: 'PUT', body: payload });
      } else {
        await api('/whatsapp/automations', { method: 'POST', body: payload });
      }
      notify('Stage nurture sequence saved!');
      onSaved();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onCancel} className="w-8 h-8 rounded-full border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-base font-bold text-slate-900">{editingAuto ? 'Edit stage sequence' : 'New stage sequence'}</h2>
            <p className="text-xs text-slate-500">Sends only while the lead stays in this stage.</p>
          </div>
        </div>
        <button type="button" onClick={handleSave} disabled={saving} className="px-4 py-2 rounded-lg bg-[#155DFC] text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60">
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start text-xs">
        <div className="lg:col-span-8 space-y-4">
          {/* Stage Picker */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <label className="block font-bold text-slate-900">Stage</label>
            <select value={stage} onChange={(e) => setStage(e.target.value)} className="w-full p-2.5 border border-slate-200 rounded-lg bg-white font-medium">
              {PIPELINE_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
            <p className="text-[11px] text-slate-400">Pick which pipeline stage this sequence belongs to.</p>
          </div>

          {/* Send on Stage Enter */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">Send when they enter this stage</div>
                <div className="text-[11px] text-slate-400">Optional. Fires on transfer into the stage.</div>
              </div>
              <button
                type="button"
                onClick={() => setEnterEnabled((v) => !v)}
                className={`w-10 h-5 rounded-full relative transition ${enterEnabled ? 'bg-[#155DFC]' : 'bg-slate-300'}`}
              >
                <span className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition ${enterEnabled ? 'right-0.5' : 'left-0.5'}`} />
              </button>
            </div>

            {enterEnabled && (
              <>
                <select value={onEnterTemplate} onChange={(e) => setOnEnterTemplate(e.target.value)} className="w-full p-2.5 border border-slate-200 rounded-lg bg-white">
                  <option value="">Select template...</option>
                  {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-600 font-medium">Send at</span>
                  <input type="time" value={sendAtTime} onChange={(e) => setSendAtTime(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50" />
                  <span className="text-[11px] text-slate-400">Optional. Leave empty to send immediately on stage entry.</span>
                </div>
                {enterTpl && (
                  <>
                    <WhatsAppBubblePreview template={enterTpl} varMap={onEnterVarMap} />
                    <VariableMapperBox
                      template={enterTpl}
                      varMap={onEnterVarMap}
                      leadNameOverride={testLeadName}
                      onChangeVarMap={(nextMap) => setOnEnterVarMap(nextMap)}
                    />
                  </>
                )}
              </>
            )}
          </div>

          {/* Follow-up Drip Steps */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">Follow-ups</div>
                <div className="text-[11px] text-slate-400">If the lead leaves this stage, later templates do not send.</div>
              </div>
              <button
                type="button"
                onClick={() => setSteps((s) => [...s, { scheduleType: 'Relative', days: s.length + 1, hours: 0, fixedTime: '', template: templates[0]?.name || '', varMap: {} }])}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50"
              >
                + Add step
              </button>
            </div>

            {steps.length === 0 ? (
              <div className="p-3 rounded-lg border border-slate-200 text-slate-400">
                No delay steps yet. Add one if you want a drip after they enter.
              </div>
            ) : (
              <div className="space-y-3">
                {steps.map((st, idx) => {
                  const stTpl = findTpl(st.template);
                  const stepVars = stTpl ? extractTemplateVars(stTpl.body_text) : [];
                  return (
                    <div key={idx} className="p-3.5 rounded-xl border border-slate-200 space-y-3 bg-slate-50/40">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500 font-semibold">Schedule</span>
                          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                            {['Relative', 'Fixed'].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => {
                                  const next = [...steps];
                                  next[idx] = { ...next[idx], scheduleType: m };
                                  setSteps(next);
                                }}
                                className={`px-2.5 py-1 rounded-md font-semibold ${st.scheduleType === m ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`}
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button type="button" onClick={() => setSteps(steps.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-rose-500">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {st.scheduleType === 'Relative' ? (
                          <>
                            <span className="text-slate-600">After</span>
                            <input
                              type="number"
                              min="0"
                              value={st.days}
                              onChange={(e) => {
                                const next = [...steps];
                                next[idx] = { ...next[idx], days: Number(e.target.value) };
                                setSteps(next);
                              }}
                              className="w-16 p-1.5 border border-slate-200 rounded-lg bg-white text-center font-semibold"
                            />
                            <span className="text-slate-600">days</span>
                            <input
                              type="number"
                              min="0"
                              max="23"
                              value={st.hours || 0}
                              onChange={(e) => {
                                const next = [...steps];
                                next[idx] = { ...next[idx], hours: Number(e.target.value) };
                                setSteps(next);
                              }}
                              className="w-16 p-1.5 border border-slate-200 rounded-lg bg-white text-center font-semibold"
                            />
                            <span className="text-slate-600">hrs at</span>
                            <input
                              type="time"
                              value={st.fixedTime || ''}
                              onChange={(e) => {
                                const next = [...steps];
                                next[idx] = { ...next[idx], fixedTime: e.target.value };
                                setSteps(next);
                              }}
                              className="p-1.5 border border-slate-200 rounded-lg bg-white"
                            />
                          </>
                        ) : (
                          <>
                            <span className="text-slate-600">Send on fixed date/time</span>
                            <input
                              type="datetime-local"
                              value={st.fixedTime || ''}
                              onChange={(e) => {
                                const next = [...steps];
                                next[idx] = { ...next[idx], fixedTime: e.target.value };
                                setSteps(next);
                              }}
                              className="p-1.5 border border-slate-200 rounded-lg bg-white"
                            />
                          </>
                        )}
                        <select
                          value={st.template}
                          onChange={(e) => {
                            const next = [...steps];
                            next[idx] = { ...next[idx], template: e.target.value };
                            setSteps(next);
                          }}
                          className="flex-1 min-w-[160px] p-1.5 border border-slate-200 rounded-lg bg-white font-semibold"
                        >
                          {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                        </select>
                      </div>

                      <VariableMapperBox
                        template={stTpl}
                        varMap={st.varMap || {}}
                        leadNameOverride={testLeadName}
                        onChangeVarMap={(nextMap) => {
                          const next = [...steps];
                          next[idx] = { ...next[idx], varMap: nextMap };
                          setSteps(next);
                        }}
                      />

                      {stTpl && <WhatsAppBubblePreview template={stTpl} varMap={st.varMap} />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Runs & Live Footer */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-slate-900 mb-1">Runs</div>
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                {['Every time', 'Once'].map((rm) => (
                  <button
                    key={rm}
                    type="button"
                    onClick={() => setRunsMode(rm)}
                    className={`px-3 py-1 rounded-md font-semibold ${runsMode === rm ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`}
                  >
                    {rm}
                  </button>
                ))}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{runsMode === 'Every time' ? 'Every time they enter this stage.' : 'Only the first time this lead enters this stage.'}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Live</span>
              <button
                type="button"
                onClick={() => setIsLive((v) => !v)}
                className={`w-10 h-5 rounded-full relative transition ${isLive ? 'bg-[#155DFC]' : 'bg-slate-300'}`}
              >
                <span className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition ${isLive ? 'right-0.5' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Right Sticky WhatsApp Preview */}
        <div className="lg:col-span-4 lg:sticky lg:top-4 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-900">WhatsApp preview</span>
            <input
              value={testLeadName}
              onChange={(e) => setTestLeadName(e.target.value)}
              placeholder="Lead Name preview..."
              className="px-2 py-1 border border-slate-200 rounded-lg bg-white text-[11px] w-36"
            />
          </div>
          <WhatsAppPhoneFrame
            headerTitle={stage}
            headerSub="online"
            messages={previewMsgs}
            showInput={true}
            inputPlaceholder="Waiting..."
          />
        </div>
      </div>
    </div>
  );
}

/* ==================== WHEN IT RUNS SLIDE-OVER DRAWER ==================== */
export function WhenItRunsDrawer({
  configAuto,
  setConfigAuto,
  templates,
  onSave,
  onOpenBuilder,
}) {
  if (!configAuto) return null;
  const cfg = configAuto.cfg || {};
  const setCfg = (patch) => setConfigAuto({ ...configAuto, cfg: { ...cfg, ...patch } });

  const kwList = (cfg.keywords || []).map((k) => (typeof k === 'object' ? k : { operator: 'Contains', value: k }));
  const selectedSources = cfg.sources || [];
  const selectedTpl = templates.find((t) => t.name === cfg.fallbackTemplate);
  const vars = selectedTpl ? extractTemplateVars(selectedTpl.body_text) : [];
  const rules = cfg.campaignRules || [{ field: 'Form ID', operator: 'Equals', value: META_FORMS[0], template: templates[0]?.name || '' }];

  return (
    <div className="fixed inset-0 z-50 bg-black/35 flex justify-end" onClick={() => setConfigAuto(null)}>
      <div className="w-full max-w-xl bg-white h-full flex flex-col shadow-2xl text-xs" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-base text-slate-900">When it runs</h3>
            <p className="text-slate-500">{configAuto.name}</p>
          </div>
          <button type="button" onClick={() => setConfigAuto(null)} className="p-1 rounded hover:bg-slate-100"><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* INCOMING MESSAGE CONFIG */}
          {configAuto.category === 'Incoming' && (
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <MessageSquare className="w-4 h-4 text-[#155DFC]" /> Incoming WhatsApp message
              </div>

              {[
                ['any', 'Any message', 'Starts for every message that no keyword flow picks up.'],
                ['keywords', 'Only when the message matches', 'Starts only when the customer\'s message matches a keyword.'],
              ].map(([m, title, desc]) => (
                <div
                  key={m}
                  onClick={() => setCfg({ mode: m })}
                  className={`p-3 rounded-xl border-2 cursor-pointer transition ${cfg.mode === m ? 'border-[#155DFC] bg-blue-50/30' : 'border-slate-200 bg-white'}`}
                >
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <input type="radio" checked={cfg.mode === m} onChange={() => setCfg({ mode: m })} />
                    <span>{title}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 pl-5 mt-0.5">{desc}</div>
                </div>
              ))}

              {cfg.mode !== 'any' && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  {kwList.map((kw, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={kw.operator || 'Contains'}
                        onChange={(e) => {
                          const next = [...kwList];
                          next[idx] = { ...next[idx], operator: e.target.value };
                          setCfg({ keywords: next });
                        }}
                        className="p-2 border border-slate-200 rounded-lg bg-white w-32"
                      >
                        <option>Contains</option>
                        <option>Exact match</option>
                        <option>Starts with</option>
                      </select>
                      <input
                        value={kw.value}
                        onChange={(e) => {
                          const next = [...kwList];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setCfg({ keywords: next });
                        }}
                        placeholder="Keyword (e.g. price)"
                        className="flex-1 p-2 border border-slate-200 rounded-lg bg-white"
                      />
                      <button type="button" onClick={() => setCfg({ keywords: kwList.filter((_, i) => i !== idx) })} className="text-slate-400 hover:text-rose-500">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setCfg({ keywords: [...kwList, { operator: 'Contains', value: '' }] })}
                      className="text-[#155DFC] font-semibold hover:underline"
                    >
                      + Add keyword
                    </button>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                      {[['any', 'Any match'], ['all', 'All match']].map(([mt, lbl]) => (
                        <button
                          key={mt}
                          type="button"
                          onClick={() => setCfg({ matchType: mt })}
                          className={`px-2.5 py-1 rounded-md font-semibold ${cfg.matchType === mt || (mt === 'any' && cfg.matchType !== 'all') ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-slate-400">Keyword flows are checked first. If none match, the newest "Any message" flow runs.</p>
            </div>
          )}

          {/* NEW LEAD ADDED CONFIG */}
          {configAuto.category === 'Lead added' && (
            <>
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2"><UserPlus className="w-4 h-4 text-[#155DFC]" /> New lead from these sources</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {selectedSources.length === 0 ? 'Nothing selected: runs for leads from every source.' : 'Runs only for leads from the selected sources.'}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {AUTO_SOURCES.map((src) => {
                    const active = selectedSources.includes(src.id);
                    return (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => setCfg({ sources: active ? selectedSources.filter((x) => x !== src.id) : [...selectedSources, src.id] })}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition ${active ? 'border-[#155DFC] bg-blue-50/40 ring-1 ring-[#155DFC]' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PlatformLogo platformKey={src.platformKey} name={src.name} size={34} />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{src.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{src.sub}</div>
                          </div>
                        </div>
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${active ? 'bg-[#155DFC] border-[#155DFC] text-white' : 'border-slate-300'}`}>
                          {active && <Check className="w-2.5 h-2.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div>
                  <div className="font-bold text-slate-900">Message template</div>
                  <div className="text-[11px] text-slate-400">
                    {cfg.ruleMode === 'campaign' ? 'Rules are checked top to bottom. The first match sends its template.' : 'The WhatsApp template sent to each new lead.'}
                  </div>
                </div>

                <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setCfg({ ruleMode: 'same' })}
                    className={`py-1.5 rounded-lg font-semibold ${cfg.ruleMode !== 'campaign' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  >
                    Same for every lead
                  </button>
                  <button
                    type="button"
                    onClick={() => setCfg({ ruleMode: 'campaign' })}
                    className={`py-1.5 rounded-lg font-semibold ${cfg.ruleMode === 'campaign' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  >
                    By campaign / form
                  </button>
                </div>

                {cfg.ruleMode === 'campaign' && (
                  <div className="space-y-3">
                    <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Meta connected · 6 forms, 2 pages ready to pick
                    </div>

                    {rules.map((r, rIdx) => {
                      const rTpl = templates.find((t) => t.name === r.template);
                      return (
                        <div key={rIdx} className="p-3 rounded-xl border border-slate-200 space-y-2.5 bg-slate-50/40">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2 font-bold text-slate-900">
                              <span className="w-5 h-5 rounded-full bg-[#155DFC] text-white inline-flex items-center justify-center text-[10px]">{rIdx + 1}</span>
                              <span>Rule {rIdx + 1}</span>
                            </div>
                            <button type="button" onClick={() => setCfg({ campaignRules: rules.filter((_, i) => i !== rIdx) })} className="text-slate-400 hover:text-rose-500">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase">When</div>
                          <div className="grid grid-cols-2 gap-2">
                            <select value={r.field} onChange={(e) => { const next = [...rules]; next[rIdx].field = e.target.value; setCfg({ campaignRules: next }); }} className="p-2 border rounded-lg bg-white">
                              <option>Form ID</option><option>Campaign Name</option><option>Ad Name</option>
                            </select>
                            <select value={r.operator} onChange={(e) => { const next = [...rules]; next[rIdx].operator = e.target.value; setCfg({ campaignRules: next }); }} className="p-2 border rounded-lg bg-white">
                              <option>Equals</option><option>Contains</option>
                            </select>
                          </div>
                          <select value={r.value} onChange={(e) => { const next = [...rules]; next[rIdx].value = e.target.value; setCfg({ campaignRules: next }); }} className="w-full p-2 border rounded-lg bg-white">
                            {META_FORMS.map((mf) => <option key={mf}>{mf}</option>)}
                          </select>
                          <div className="text-[10px] font-bold text-slate-400 uppercase">Send</div>
                          <select value={r.template} onChange={(e) => { const next = [...rules]; next[rIdx].template = e.target.value; setCfg({ campaignRules: next }); }} className="w-full p-2 border rounded-lg bg-white">
                            <option value="">Select an approved template</option>
                            {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                          </select>
                          {rTpl && (
                            <>
                              <WhatsAppBubblePreview template={rTpl} varMap={r.varMap} />
                              <VariableMapperBox
                                template={rTpl}
                                varMap={r.varMap || {}}
                                onChangeVarMap={(nextMap) => {
                                  const next = [...rules];
                                  next[rIdx] = { ...next[rIdx], varMap: nextMap };
                                  setCfg({ campaignRules: next });
                                }}
                              />
                            </>
                          )}
                        </div>
                      );
                    })}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setCfg({ campaignRules: [...rules, { field: 'Form ID', operator: 'Equals', value: META_FORMS[1], template: templates[0]?.name || '' }] })}
                        className="px-3 py-1.5 rounded-lg border border-dashed border-slate-300 font-semibold hover:bg-slate-50"
                      >
                        + Add rule
                      </button>
                      <select
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setCfg({ campaignRules: [...rules, { field: 'Form ID', operator: 'Equals', value: e.target.value, template: templates[0]?.name || '' }] });
                          e.target.value = '';
                        }}
                        className="flex-1 p-1.5 border border-slate-200 rounded-lg bg-white text-slate-600"
                      >
                        <option value="">+ Rule for a Meta form...</option>
                        {META_FORMS.map((mf) => <option key={mf} value={mf}>{mf}</option>)}
                      </select>
                    </div>
                  </div>
                )}

                <label className="flex items-start gap-2 pt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cfg.ruleMode !== 'campaign' || cfg.useFallback !== false}
                    onChange={(e) => setCfg({ useFallback: e.target.checked })}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-bold text-slate-900">
                      {cfg.ruleMode === 'campaign' ? 'If no rule matches, send a fallback' : 'Approved template for every new lead'}
                    </div>
                    <div className="text-[11px] text-slate-400">Off: leads that match no rule get no message.</div>
                  </div>
                </label>

                <select value={cfg.fallbackTemplate || ''} onChange={(e) => setCfg({ fallbackTemplate: e.target.value })} className="w-full p-2.5 border border-slate-200 rounded-lg bg-white font-semibold">
                  <option value="">Select an approved template</option>
                  {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>

                {selectedTpl && <WhatsAppBubblePreview template={selectedTpl} varMap={cfg.varMap} />}

                <VariableMapperBox
                  template={selectedTpl}
                  varMap={cfg.varMap || {}}
                  onChangeVarMap={(nextMap) => setCfg({ varMap: nextMap })}
                />
              </div>
            </>
          )}

          {/* REMINDER CONFIG */}
          {configAuto.category === 'Reminder' && (
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                <div className="font-bold">Reminder → WhatsApp to lead</div>
                <div className="text-[11px] mt-0.5">When the selected event fires, the template is sent to the lead&apos;s phone automatically.</div>
              </div>
              <div>
                <label className="block font-semibold mb-1">When to send</label>
                <select value={cfg.offset || REMINDER_OFFSETS[0]} onChange={(e) => setCfg({ offset: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                  {REMINDER_OFFSETS.map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Message template (to lead)</label>
                <select value={cfg.leadTemplate || ''} onChange={(e) => setCfg({ leadTemplate: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                  <option value="">Select template...</option>
                  {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
              </div>
              {findTplByName(templates, cfg.leadTemplate) && (
                <>
                  <WhatsAppBubblePreview template={findTplByName(templates, cfg.leadTemplate)} varMap={cfg.varMap} />
                  <VariableMapperBox
                    template={findTplByName(templates, cfg.leadTemplate)}
                    varMap={cfg.varMap || {}}
                    onChangeVarMap={(nextMap) => setCfg({ varMap: nextMap })}
                  />
                </>
              )}
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                <div>
                  <div className="font-semibold text-slate-900">Also notify assigned staff</div>
                  <div className="text-[11px] text-slate-500">Send a WhatsApp template to the staff member assigned on the follow-up / site visit.</div>
                </div>
                <button
                  type="button"
                  onClick={() => setCfg({ notifyStaff: !cfg.notifyStaff })}
                  className={`w-10 h-5 rounded-full relative transition shrink-0 ${cfg.notifyStaff ? 'bg-[#155DFC]' : 'bg-slate-300'}`}
                >
                  <span className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition ${cfg.notifyStaff ? 'right-0.5' : 'left-0.5'}`} />
                </button>
              </div>
              {cfg.notifyStaff && (
                <div>
                  <label className="block font-semibold mb-1">Staff alert template</label>
                  <select value={cfg.staffTemplate || cfg.leadTemplate || ''} onChange={(e) => setCfg({ staffTemplate: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                    <option value="">Use lead reminder template</option>
                    {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1">Internal notes (optional)</label>
                <textarea rows={2} value={cfg.notes || ''} onChange={(e) => setCfg({ notes: e.target.value })} placeholder="Notes about this reminder automation..." className="w-full p-2 border border-slate-200 rounded-lg bg-white" />
              </div>
            </div>
          )}

          {/* How Often Box */}
          <div className="rounded-xl border border-slate-200 p-4 flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-900">How often</div>
              <div className="text-[11px] text-slate-400">{configAuto.runs_mode === 'Every time' ? 'Every time it is triggered.' : 'Once per lead.'}</div>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {['Every time', 'Once'].map((rm) => (
                <button
                  key={rm}
                  type="button"
                  onClick={() => setConfigAuto({ ...configAuto, runs_mode: rm })}
                  className={`px-3 py-1 rounded-md font-semibold ${configAuto.runs_mode === rm ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`}
                >
                  {rm}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between bg-slate-50">
          <button type="button" onClick={() => onOpenBuilder(configAuto)} className="font-semibold text-slate-700 hover:text-[#155DFC]">
            Open in builder
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfigAuto(null)} className="px-4 py-2 rounded-lg border border-slate-200 bg-white font-semibold">Cancel</button>
            <button type="button" onClick={onSave} className="px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">Save</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function findTplByName(templates, name) {
  return templates.find((t) => t.name === name);
}

const NODE_PALETTE = [
  {
    cat: 'MESSAGES',
    items: [
      ['send_message', 'Send Message', MessageSquare, 'text-rose-500'],
      ['template_message', 'Template Message', Layers, 'text-purple-600'],
      ['new_lead', 'New Lead Message', Bell, 'text-rose-500'],
      ['reminder', 'Reminder', Bell, 'text-amber-500'],
    ],
  },
  {
    cat: 'ASK',
    items: [
      ['set_question', 'Set Question', HelpCircle, 'text-emerald-600'],
      ['set_buttons', 'Set Buttons', Zap, 'text-amber-500'],
      ['set_list', 'Set List', List, 'text-blue-600'],
    ],
  },
  {
    cat: 'LOGIC',
    items: [
      ['set_condition', 'Set Condition', GitBranch, 'text-indigo-600'],
      ['save_data', 'Save Data', Database, 'text-purple-600'],
    ],
  },
  {
    cat: 'FINISH',
    items: [
      ['end_flow', 'End Flow', Shield, 'text-rose-500'],
    ],
  },
];

const NODE_META = Object.fromEntries(
  NODE_PALETTE.flatMap((g) => g.items.map(([type, label, Icon, color]) => [type, { label, Icon, color }]))
);

/* ==================== VISUAL CHATBOT FLOW BUILDER ==================== */
export function FlowBuilderView({
  builderAuto,
  templates,
  profile,
  onBack,
  onSaved,
}) {
  const { notify } = useAuth();
  const initCfg = (() => {
    try { return JSON.parse(builderAuto.trigger_config_json || '{}'); } catch { return {}; }
  })();
  const initFlow = (() => {
    try {
      const p = JSON.parse(builderAuto.flow_json || '{}');
      if (p.nodes?.length) {
        return {
          nodes: p.nodes.map((n, idx) => ({
            ...n,
            x: typeof n.x === 'number' && n.x < 120 ? n.x : 55 + (idx % 2) * 35,
            y: typeof n.y === 'number' ? n.y : 55 + idx * 165,
          })),
          edges: p.edges?.length
            ? p.edges
            : p.nodes.slice(0, -1).map((n, idx) => ({ from: n.id, to: p.nodes[idx + 1].id })),
        };
      }
      const firstType = builderAuto.category === 'Reminder' ? 'reminder' : 'set_buttons';
      return {
        nodes: [{
          id: 'n1',
          type: firstType,
          label: firstType === 'reminder' ? 'Reminder' : 'Set Buttons',
          text: firstType === 'reminder' ? 'Follow-up / site visit → WhatsApp to lead' : 'Welcome! How can I help you today?',
          offset: initCfg.offset || REMINDER_OFFSETS[0],
          runsMode: builderAuto.runs_mode || 'Every time',
          template: initCfg.leadTemplate || '',
          varMap: initCfg.varMap || {},
          notifyStaff: Boolean(initCfg.notifyStaff),
          buttons: firstType === 'set_buttons' ? ['Book Site Visit', 'Get Price Sheet'] : [],
          x: 60,
          y: 55,
        }],
        edges: [],
      };
    } catch {
      return { nodes: [{ id: 'n1', type: 'set_buttons', label: 'Set Buttons', text: 'Welcome! How can I help you today?', buttons: ['Buy', 'Rent'], x: 60, y: 55 }], edges: [] };
    }
  })();

  const [flowName, setFlowName] = useState(builderAuto.name);
  const [editingTitle, setEditingTitle] = useState(false);
  const [flowData, setFlowData] = useState(initFlow);
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [selectedId, setSelectedId] = useState(initFlow.nodes[0]?.id || null);
  const [showAiInput, setShowAiInput] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [zoom, setZoom] = useState(1);
  const [locked, setLocked] = useState(false);
  const [darkPreview, setDarkPreview] = useState(false);
  const [previewLeadName, setPreviewLeadName] = useState('Rahul Sharma');
  const [saving, setSaving] = useState(false);
  const [dragState, setDragState] = useState(null);

  // Build WhatsApp phone bubble from any node with live Lead Name / varMap substitution
  const nodeToBubble = (node) => {
    if (!node) return null;
    const isTplNode = ['reminder', 'template_message', 'new_lead'].includes(node.type);
    const tpl = isTplNode && node.template ? findTplByName(templates, node.template) : null;
    if (tpl) {
      const varMap = Object.fromEntries(
        extractTemplateVars(tpl.body_text).map((v) => {
          const m = node.varMap?.[v];
          const val = m?.fallback || (m?.field === 'Lead Name' ? (previewLeadName || 'Rahul Sharma') : m?.field ? `[${m.field}]` : `{{${v}}}`);
          return [v, val];
        })
      );
      return {
        from: 'bot',
        headerText: tpl.header_type === 'Text' ? tpl.header_text : '',
        headerMedia: tpl.header_type === 'Image' ? tpl.header_media_url : '',
        text: resolveTemplateText(tpl.body_text, varMap),
        footerText: tpl.footer_text,
        buttons: parseBtns(tpl.buttons_json),
        time: '03:25 PM',
      };
    }
    if (node.type === 'end_flow') return null;
    const body = String(node.text || '')
      .replace(/\{\{1\}\}|\{\{lead_name\}\}/gi, previewLeadName || 'Rahul Sharma');
    return {
      from: 'bot',
      text: body || `${node.label}`,
      buttons: node.type === 'set_list' ? (node.listItems || ['2 BHK Luxury', '3 BHK Villa']) : (node.buttons || []),
      time: '03:25 PM',
    };
  };

  // Interactive simulator state
  const [simStepIdx, setSimStepIdx] = useState(0);
  const [simExtraMsgs, setSimExtraMsgs] = useState([]);

  const pushFlow = (next) => {
    setHistory((h) => [...h.slice(-15), flowData]);
    setRedoStack([]);
    setFlowData(next);
  };

  const undo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [flowData, ...r]);
    setHistory((h) => h.slice(0, -1));
    setFlowData(prev);
  };

  const redo = () => {
    if (!redoStack.length) return;
    const next = redoStack[0];
    setHistory((h) => [...h, flowData]);
    setRedoStack((r) => r.slice(1));
    setFlowData(next);
  };

  const addNode = (type, label) => {
    const id = `n${Date.now()}`;
    const last = flowData.nodes[flowData.nodes.length - 1];
    const nextX = last ? Math.min(180, Math.max(40, (last.x ?? 60) + (type === 'end_flow' ? 35 : 0))) : 60;
    const nextY = last ? (last.y ?? 55) + (type === 'end_flow' ? 145 : 155) : 55;
    const nextNode = {
      id,
      type,
      label,
      text: type === 'end_flow'
        ? ''
        : type === 'reminder'
        ? 'Follow-up / site visit → WhatsApp to lead'
        : type === 'set_question'
        ? 'Hi {{lead_name}}, what is your preferred budget or BHK?'
        : type === 'set_condition'
        ? 'Check if Lead message matches condition'
        : type === 'save_data'
        ? 'Save buyer response to Lead field'
        : `${label} — type your WhatsApp message`,
      buttons: type === 'set_buttons' ? ['Option A', 'Option B'] : [],
      listItems: type === 'set_list' ? ['2 BHK Apartment', '3 BHK Villa'] : [],
      saveField: type === 'set_question' || type === 'save_data' ? 'Lead Name' : '',
      condField: 'Message text',
      condOp: 'Contains',
      condVal: 'price',
      template: '',
      varMap: {},
      offset: REMINDER_OFFSETS[0],
      runsMode: 'Every time',
      notifyStaff: false,
      staffTemplate: '',
      x: nextX,
      y: nextY,
    };
    const nextEdges = last ? [...(flowData.edges || []), { from: last.id, to: id }] : (flowData.edges || []);
    pushFlow({ ...flowData, nodes: [...flowData.nodes, nextNode], edges: nextEdges });
    setSelectedId(id);
  };

  const updateNode = (id, patch) => {
    const next = flowData.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n));
    setFlowData({ ...flowData, nodes: next });
  };

  const selectedNode = flowData.nodes.find((n) => n.id === selectedId);

  const generateAI = async () => {
    if (!aiPrompt.trim()) return;
    const res = await api('/whatsapp/automations/from-text', { method: 'POST', body: { prompt: aiPrompt } });
    const mapped = {
      nodes: (res.flow.nodes || []).map((n, idx) => ({ ...n, x: 180 + (idx % 2) * 140, y: 60 + idx * 170 })),
      edges: res.flow.edges || [],
    };
    pushFlow(mapped);
    setSelectedId(mapped.nodes[0]?.id || null);
    setSimStepIdx(0);
    setSimExtraMsgs([]);
    setShowAiInput(false);
    notify('AI generated chatbot flow!');
  };

  const saveFlow = async () => {
    setSaving(true);
    try {
      const remNode = flowData.nodes.find((n) => n.type === 'reminder');
      const payload = { name: flowName, flow: flowData };
      if (builderAuto.category === 'Reminder' && remNode) {
        payload.runs_mode = remNode.runsMode || builderAuto.runs_mode || 'Every time';
        payload.trigger_config = {
          offset: remNode.offset || REMINDER_OFFSETS[0],
          leadTemplate: remNode.template || '',
          varMap: remNode.varMap || {},
          notifyStaff: Boolean(remNode.notifyStaff),
          staffTemplate: remNode.staffTemplate || '',
          notes: remNode.notes || '',
        };
      }
      await api(`/whatsapp/automations/${builderAuto.id}`, {
        method: 'PUT',
        body: payload,
      });
      notify('Flow saved successfully!');
      onSaved();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const runTestCommand = async () => {
    try {
      await saveFlow();
      const res = await api(`/whatsapp/automations/${builderAuto.id}/test-run`, { method: 'POST' });
      notify(`Test sent to ${previewLeadName || 'Lead'}! (${res.runs_count} total runs)`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const simAdvance = (userReply) => {
    const nextIdx = simStepIdx + 1;
    const nextNode = flowData.nodes[nextIdx];
    const additions = [{ from: 'user', text: userReply, time: '03:26 PM' }];
    if (nextNode) {
      const b = nodeToBubble(nextNode);
      if (b) additions.push(b);
      setSimStepIdx(nextIdx);
    }
    setSimExtraMsgs((m) => [...m, ...additions]);
  };

  const restartSim = () => {
    setSimStepIdx(0);
    setSimExtraMsgs([]);
  };

  // Live synced preview messages (active node / start node + interactive turns)
  const activeSimMsgs = (() => {
    const baseNode = (selectedNode && selectedNode.type !== 'end_flow' ? selectedNode : flowData.nodes[0]);
    const b0 = nodeToBubble(baseNode);
    if (!b0 && simExtraMsgs.length === 0) return [];
    return [...(b0 ? [b0] : []), ...simExtraMsgs];
  })();

  const onCanvasMouseMove = (e) => {
    if (!dragState || locked) return;
    const dx = (e.clientX - dragState.startX) / zoom;
    const dy = (e.clientY - dragState.startY) / zoom;
    updateNode(dragState.id, {
      x: Math.max(20, Math.round(dragState.origX + dx)),
      y: Math.max(20, Math.round(dragState.origY + dy)),
    });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-110px)]">
      {/* Header Bar */}
      <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white">
        <div className="flex items-center gap-2.5 text-xs">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <span className="text-slate-300">|</span>
          {editingTitle ? (
            <input
              value={flowName}
              onChange={(e) => setFlowName(e.target.value)}
              onBlur={() => setEditingTitle(false)}
              autoFocus
              className="px-2 py-0.5 border border-[#155DFC] rounded font-bold text-sm"
            />
          ) : (
            <button type="button" onClick={() => setEditingTitle(true)} className="inline-flex items-center gap-1.5 font-bold text-sm text-slate-900">
              <span>{flowName}</span>
              <Pencil className="w-3 h-3 text-slate-400" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button type="button" disabled={!history.length} onClick={undo} className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-35" title="Undo"><Undo2 className="w-3.5 h-3.5" /></button>
          <button type="button" disabled={!redoStack.length} onClick={redo} className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-35" title="Redo"><Redo2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setShowAiInput((v) => !v)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200">
            <Sparkles className="w-3.5 h-3.5" /> Create from text
          </button>
          <span className="text-[11px] text-emerald-600 font-medium px-2">Draft saved locally</span>
          <button type="button" onClick={() => { navigator.clipboard.writeText(JSON.stringify(flowData, null, 2)); notify('Flow JSON copied!'); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50">
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button type="button" onClick={saveFlow} disabled={saving} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {showAiInput && (
        <div className="px-4 py-2 bg-indigo-50 border-b border-indigo-200 flex gap-2 text-xs">
          <input value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="Describe real estate chatbot flow (e.g., ask 2BHK or 3BHK, budget, book site visit)..." className="flex-1 px-3 py-1.5 border border-indigo-200 rounded-lg bg-white" />
          <button type="button" onClick={generateAI} className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold">Generate Flow</button>
        </div>
      )}

      {/* Main 4-Pane Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Left Palette (Exact Multicolor Icons) */}
        <div className="w-44 border-r border-slate-200 p-2.5 overflow-y-auto bg-white flex flex-col justify-between shrink-0 text-[11px]">
          <div className="space-y-4">
            {NODE_PALETTE.map((grp) => (
              <div key={grp.cat}>
                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1.5">{grp.cat}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {grp.items.map(([type, label, Icon, color]) => (
                    <button key={type} type="button" onClick={() => addNode(type, label)} className="p-2 rounded-xl border border-slate-200 hover:border-[#155DFC] hover:bg-blue-50/40 flex flex-col items-center gap-1.5 text-center font-semibold text-slate-700 leading-tight bg-white">
                      <Icon className={`w-4 h-4 ${color}`} />
                      <span className="text-[10px]">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="text-[10px] text-slate-400 text-center pt-3 border-t border-slate-100">Powered by antoc.ai</div>
        </div>

        {/* Center Spatial 2D Dot Canvas */}
        <div
          className="flex-1 relative overflow-auto"
          style={{ backgroundColor: '#FAFBFD', backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '18px 18px' }}
          onMouseMove={onCanvasMouseMove}
          onMouseUp={() => setDragState(null)}
          onMouseLeave={() => setDragState(null)}
        >
          <div
            className="relative min-h-[680px] min-w-[380px] origin-top-left transition-transform"
            style={{ transform: `scale(${zoom})` }}
          >
            {/* Dashed Bezier Edges */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ minWidth: 380, minHeight: 680 }}>
              {(flowData.edges || []).map((ed, idx) => {
                const fromN = flowData.nodes.find((n) => n.id === ed.from);
                const toN = flowData.nodes.find((n) => n.id === ed.to);
                if (!fromN || !toN) return null;
                const x1 = (fromN.x ?? 60) + (fromN.type === 'end_flow' ? 95 : 120);
                const y1 = (fromN.y ?? 55) + (fromN.type === 'end_flow' ? 46 : fromN.template ? 168 : 112);
                const x2 = (toN.x ?? 60) + (toN.type === 'end_flow' ? 95 : 120);
                const y2 = (toN.y ?? 55);
                const cy = (y1 + y2) / 2;
                return (
                  <path
                    key={idx}
                    d={`M ${x1} ${y1} C ${x1} ${cy}, ${x2} ${cy}, ${x2} ${y2}`}
                    stroke="#334155"
                    strokeWidth="1.8"
                    strokeDasharray="4 4"
                    fill="none"
                  />
                );
              })}
            </svg>

            {/* Draggable Node Cards */}
            {flowData.nodes.map((node, i) => {
              const isSelected = selectedId === node.id;
              const meta = NODE_META[node.type] || { label: node.label, Icon: MessageSquare, color: 'text-[#155DFC]' };
              const Icon = meta.Icon;
              const isTplNode = ['reminder', 'template_message', 'new_lead'].includes(node.type);
              const nTpl = isTplNode && node.template ? findTplByName(templates, node.template) : null;

              return (
                <div
                  key={node.id}
                  style={{ left: node.x ?? 200, top: node.y ?? (70 + i * 165), width: node.type === 'end_flow' ? 190 : 240 }}
                  onMouseDown={(e) => {
                    setSelectedId(node.id);
                    if (!locked) {
                      setDragState({ id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x ?? 200, origY: node.y ?? (70 + i * 165) });
                    }
                  }}
                  className={`absolute bg-white rounded-2xl border-2 shadow-sm cursor-grab active:cursor-grabbing select-none text-xs transition ${
                    isSelected ? 'border-[#155DFC] ring-2 ring-[#155DFC]/20 z-10' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Top Handle Dot */}
                  {i > 0 && <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border-2 border-white absolute -top-1.5 left-1/2 -translate-x-1/2" />}

                  <div className="p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${meta.color}`} />
                        <span className="font-bold text-slate-900 truncate">{node.label}</span>
                        {i === 0 && <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[9px] uppercase">START</span>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setSelectedId(node.id); }}
                          className="p-0.5 text-slate-400 hover:text-[#155DFC]"
                          title="Inspect / Preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const remaining = flowData.nodes.filter((n) => n.id !== node.id);
                            pushFlow({
                              ...flowData,
                              nodes: remaining,
                              edges: (flowData.edges || []).filter((ed) => ed.from !== node.id && ed.to !== node.id),
                            });
                            if (selectedId === node.id) setSelectedId(remaining[0]?.id || null);
                          }}
                          className="p-0.5 text-slate-400 hover:text-rose-500"
                          title="Delete node"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {node.type === 'reminder' && (
                      <>
                        <div className="px-2 py-1.5 rounded-lg bg-amber-50 text-amber-800 text-[10px] leading-snug">
                          <div className="font-semibold">Follow-up / site visit → WhatsApp to lead</div>
                          <div className="text-amber-700 mt-0.5">When: {node.offset || REMINDER_OFFSETS[0]}</div>
                        </div>
                        {nTpl ? (
                          <div className="px-2 py-1.5 rounded-lg bg-[#DCF8C6]/75 text-slate-700 text-[10px] line-clamp-2">
                            <span className="font-bold block text-emerald-800">{nTpl.name}</span>
                            {nTpl.body_text}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400 italic px-1">Select WhatsApp template on the right</div>
                        )}
                      </>
                    )}

                    {node.type !== 'reminder' && node.type !== 'end_flow' && (
                      nTpl ? (
                        <div className="px-2 py-1.5 rounded-lg bg-[#DCF8C6]/75 text-slate-700 text-[10px] line-clamp-2">
                          <span className="font-bold block text-emerald-800">{nTpl.name}</span>
                          {nTpl.body_text}
                        </div>
                      ) : (
                        <div className="px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-slate-700 text-[10px] line-clamp-2">
                          {node.text || `${node.label}`}
                        </div>
                      )
                    )}

                    {node.type === 'set_buttons' && node.buttons?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {node.buttons.map((b, bi) => <span key={bi} className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-semibold">{b}</span>)}
                      </div>
                    )}
                  </div>

                  {/* Bottom Handle Dot */}
                  {node.type !== 'end_flow' && <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border-2 border-white absolute -bottom-1.5 left-1/2 -translate-x-1/2" />}
                </div>
              );
            })}
          </div>

          {/* Bottom-left Zoom Controls */}
          <div className="fixed lg:sticky bottom-3 left-3 w-fit bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col overflow-hidden text-slate-600 z-20">
            <button type="button" onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(1)))} className="px-2 py-1 border-b border-slate-100 font-bold hover:bg-slate-50" title="Zoom In">+</button>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.1).toFixed(1)))} className="px-2 py-1 border-b border-slate-100 font-bold hover:bg-slate-50" title="Zoom Out">-</button>
            <button type="button" onClick={() => setZoom(1)} className="px-2 py-1 border-b border-slate-100 hover:bg-slate-50" title="Reset Zoom"><Maximize2 className="w-3 h-3" /></button>
            <button type="button" onClick={() => setLocked((v) => !v)} className={`px-2 py-1 hover:bg-slate-50 ${locked ? 'text-[#155DFC]' : ''}`} title={locked ? 'Unlock dragging' : 'Lock canvas'}><Lock className="w-3 h-3" /></button>
          </div>

          {/* Bottom-right Live Spatial Minimap */}
          <div className="sticky bottom-3 float-right mr-3 w-32 h-22 rounded-lg border border-slate-200 bg-white/95 shadow-sm relative overflow-hidden hidden sm:block z-20">
            {flowData.nodes.map((n) => (
              <div
                key={n.id}
                style={{
                  left: Math.min(100, Math.max(6, Math.round((n.x || 200) / 6))),
                  top: Math.min(68, Math.max(6, Math.round((n.y || 70) / 9))),
                }}
                className={`absolute w-5 h-3 rounded-xs ${n.id === selectedId ? 'bg-[#155DFC]' : n.type === 'end_flow' ? 'bg-rose-500' : 'bg-amber-600/80'}`}
              />
            ))}
            <span className="absolute bottom-1 right-1.5 text-[8px] text-slate-400">React Flow</span>
          </div>
        </div>

        {/* Middle-Right Selected Node Inspector */}
        {selectedNode && (
          <div className="w-76 border-l border-slate-200 bg-white p-3.5 overflow-y-auto space-y-3 text-xs shrink-0">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="font-bold text-slate-900">
                {selectedNode.type === 'reminder' ? 'Reminder (Follow-up / Site visit)' : selectedNode.label}
              </div>
              <button type="button" onClick={() => setSelectedId(null)} className="text-slate-400 hover:text-slate-700"><X className="w-3.5 h-3.5" /></button>
            </div>

            {selectedNode.type === 'reminder' ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
                  <div className="font-bold">Reminder → WhatsApp to lead</div>
                  <div className="mt-0.5 leading-relaxed">When the selected event fires, the template is sent to the lead&apos;s phone. Offsets are fixed: follow-up before 5 min, site visit before 30 min. You can create multiple reminder flows for different triggers.</div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">When to send</label>
                  <select value={selectedNode.offset || REMINDER_OFFSETS[0]} onChange={(e) => updateNode(selectedNode.id, { offset: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                    {REMINDER_OFFSETS.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">How often should this run?</label>
                  <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                    {['Every time', 'Once'].map((rm) => (
                      <button
                        key={rm}
                        type="button"
                        onClick={() => updateNode(selectedNode.id, { runsMode: rm })}
                        className={`px-3 py-1 rounded-md font-semibold ${(selectedNode.runsMode || 'Every time') === rm ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`}
                      >
                        {rm}
                      </button>
                    ))}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    {(selectedNode.runsMode || 'Every time') === 'Every time' ? 'Runs every time this reminder trigger fires (default).' : 'Runs once per lead for this reminder.'}
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Message template (to lead)</label>
                  <select value={selectedNode.template || ''} onChange={(e) => updateNode(selectedNode.id, { template: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                    <option value="">Select template</option>
                    {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                  </select>
                </div>
                {findTplByName(templates, selectedNode.template) && (
                  <>
                    <WhatsAppBubblePreview template={findTplByName(templates, selectedNode.template)} varMap={selectedNode.varMap} />
                    <VariableMapperBox
                      template={findTplByName(templates, selectedNode.template)}
                      varMap={selectedNode.varMap || {}}
                      leadNameOverride={previewLeadName}
                      onChangeVarMap={(nextMap) => updateNode(selectedNode.id, { varMap: nextMap })}
                    />
                  </>
                )}
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                  <div>
                    <div className="font-semibold text-slate-900">Also notify assigned staff</div>
                    <div className="text-[10px] text-slate-400">Send a WhatsApp template to the staff member assigned on the follow-up / site visit.</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateNode(selectedNode.id, { notifyStaff: !selectedNode.notifyStaff })}
                    className={`w-10 h-5 rounded-full relative transition shrink-0 ${selectedNode.notifyStaff ? 'bg-[#155DFC]' : 'bg-slate-300'}`}
                  >
                    <span className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition ${selectedNode.notifyStaff ? 'right-0.5' : 'left-0.5'}`} />
                  </button>
                </div>
                {selectedNode.notifyStaff && (
                  <div>
                    <label className="block font-semibold mb-1">Staff alert template</label>
                    <select value={selectedNode.staffTemplate || ''} onChange={(e) => updateNode(selectedNode.id, { staffTemplate: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                      <option value="">Same as lead template</option>
                      {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block font-semibold mb-1">Internal notes (optional)</label>
                  <textarea rows={2} value={selectedNode.notes || ''} onChange={(e) => updateNode(selectedNode.id, { notes: e.target.value })} placeholder="Notes about this reminder automation..." className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedNode.type !== 'end_flow' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold">Message Text</label>
                      <button
                        type="button"
                        onClick={() => updateNode(selectedNode.id, { text: `${selectedNode.text || ''}${selectedNode.text ? ' ' : ''}{{lead_name}}` })}
                        className="px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] font-semibold text-[10px] hover:bg-blue-100"
                      >
                        + Lead Name
                      </button>
                    </div>
                    <textarea rows={3} value={selectedNode.text || ''} onChange={(e) => updateNode(selectedNode.id, { text: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg" />
                  </div>
                )}
                {['template_message', 'new_lead'].includes(selectedNode.type) && (
                  <>
                    <div>
                      <label className="block font-semibold mb-1">Message template (to lead)</label>
                      <select value={selectedNode.template || ''} onChange={(e) => updateNode(selectedNode.id, { template: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                        <option value="">Custom Text</option>
                        {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                      </select>
                    </div>
                    {findTplByName(templates, selectedNode.template) && (
                      <>
                        <WhatsAppBubblePreview template={findTplByName(templates, selectedNode.template)} varMap={selectedNode.varMap} />
                        <VariableMapperBox
                          template={findTplByName(templates, selectedNode.template)}
                          varMap={selectedNode.varMap || {}}
                          leadNameOverride={previewLeadName}
                          onChangeVarMap={(nextMap) => updateNode(selectedNode.id, { varMap: nextMap })}
                        />
                      </>
                    )}
                  </>
                )}
                {['set_question', 'save_data'].includes(selectedNode.type) && (
                  <div>
                    <label className="block font-semibold mb-1">Target CRM Lead Field</label>
                    <select value={selectedNode.saveField || 'Lead Name'} onChange={(e) => updateNode(selectedNode.id, { saveField: e.target.value })} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                      {LEAD_FIELDS.map((lf) => <option key={lf}>{lf}</option>)}
                    </select>
                  </div>
                )}
                {selectedNode.type === 'set_condition' && (
                  <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="block font-semibold">Condition Rule</label>
                    <select value={selectedNode.condField || 'Message text'} onChange={(e) => updateNode(selectedNode.id, { condField: e.target.value })} className="w-full p-2 border rounded-lg bg-white">
                      <option>Message text</option><option>Lead Name</option><option>Budget</option><option>BHK</option><option>Source</option>
                    </select>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select value={selectedNode.condOp || 'Contains'} onChange={(e) => updateNode(selectedNode.id, { condOp: e.target.value })} className="p-1.5 border rounded-lg bg-white">
                        <option>Contains</option><option>Equals</option><option>Starts with</option>
                      </select>
                      <input value={selectedNode.condVal || ''} onChange={(e) => updateNode(selectedNode.id, { condVal: e.target.value })} placeholder="Value" className="p-1.5 border rounded-lg bg-white" />
                    </div>
                  </div>
                )}
                {selectedNode.type === 'set_buttons' && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">Quick Reply Buttons</span>
                      <button type="button" onClick={() => updateNode(selectedNode.id, { buttons: [...(selectedNode.buttons || []), `Option ${(selectedNode.buttons?.length || 0) + 1}`] })} className="text-[#155DFC] font-semibold">+ Add</button>
                    </div>
                    {(selectedNode.buttons || []).map((b, bi) => (
                      <div key={bi} className="flex gap-1.5">
                        <input
                          value={b}
                          onChange={(e) => {
                            const next = [...selectedNode.buttons];
                            next[bi] = e.target.value;
                            updateNode(selectedNode.id, { buttons: next });
                          }}
                          className="flex-1 p-1.5 border border-slate-200 rounded-lg"
                        />
                        <button type="button" onClick={() => updateNode(selectedNode.id, { buttons: selectedNode.buttons.filter((_, i) => i !== bi) })} className="text-rose-500"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                )}
                {selectedNode.type === 'set_list' && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">Menu List Options</span>
                      <button type="button" onClick={() => updateNode(selectedNode.id, { listItems: [...(selectedNode.listItems || []), `Item ${(selectedNode.listItems?.length || 0) + 1}`] })} className="text-[#155DFC] font-semibold">+ Add Row</button>
                    </div>
                    {(selectedNode.listItems || []).map((b, bi) => (
                      <div key={bi} className="flex gap-1.5">
                        <input
                          value={b}
                          onChange={(e) => {
                            const next = [...(selectedNode.listItems || [])];
                            next[bi] = e.target.value;
                            updateNode(selectedNode.id, { listItems: next });
                          }}
                          className="flex-1 p-1.5 border border-slate-200 rounded-lg"
                        />
                        <button type="button" onClick={() => updateNode(selectedNode.id, { listItems: (selectedNode.listItems || []).filter((_, i) => i !== bi) })} className="text-rose-500"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                )}
                {selectedNode.type === 'end_flow' && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                    Marks the end of this automated WhatsApp sequence.
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={runTestCommand} className="w-full py-2 rounded-lg border border-[#155DFC] text-[#155DFC] font-semibold hover:bg-blue-50 inline-flex items-center justify-center gap-1.5">
                <Play className="w-3.5 h-3.5" /> Test / Trigger Command
              </button>
              <button type="button" onClick={() => { setSelectedId(null); restartSim(); }} className="w-full py-2 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
                Done
              </button>
            </div>
          </div>
        )}

        {/* Right Live Preview iPhone */}
        <div className="w-68 border-l border-slate-200 p-2.5 bg-white flex flex-col shrink-0 text-xs">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <span className="font-bold text-slate-900">Live Preview</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setDarkPreview((v) => !v)} className="p-1 rounded hover:bg-slate-100" title="Toggle theme">
                {darkPreview ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5 text-slate-500" />}
              </button>
              <button type="button" onClick={restartSim} className="inline-flex items-center gap-1 text-[#155DFC] font-semibold">
                <RotateCcw className="w-3 h-3" /> Restart
              </button>
            </div>
          </div>
          <div className="mb-2 flex items-center gap-1.5">
            <span className="text-[10px] font-semibold text-slate-500 shrink-0">Lead Name:</span>
            <input
              value={previewLeadName}
              onChange={(e) => setPreviewLeadName(e.target.value)}
              placeholder="Enter Lead Name..."
              className="flex-1 px-2 py-1 border border-slate-200 rounded-lg text-[11px]"
            />
          </div>
          <WhatsAppPhoneFrame
            headerTitle={profile?.displayName || 'Antoc CRM'}
            headerSub={profile?.phone || '+917048136875'}
            darkMode={darkPreview}
            noticeBanner="Live edit · type to start chat"
            messages={activeSimMsgs}
            showInput={true}
            inputPlaceholder="Message"
            onSendMessage={simAdvance}
            onClickButton={simAdvance}
          />
        </div>
      </div>
    </div>
  );
}

/* ==================== BROWSE CHATFLOW TEMPLATES MODAL ==================== */
export function BrowseFlowTemplatesModal({ open, onClose, onUseTemplate }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-y-auto p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center pb-2 border-b">
          <div>
            <h3 className="font-bold text-base text-slate-900">Browse Automation Templates</h3>
            <p className="text-slate-500">Clone a proven real estate WhatsApp chatflow or reminder in one click</p>
          </div>
          <button type="button" onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {FLOW_TEMPLATES.map((ft) => (
            <div key={ft.id} className="p-4 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3 hover:border-[#155DFC]">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#155DFC] font-bold text-[10px]">{ft.category}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">{ft.badge}</span>
                </div>
                <div className="font-bold text-sm text-slate-900 mt-1">{ft.name}</div>
                <p className="text-slate-500 mt-1">{ft.desc}</p>
                <div className="mt-2 text-[10px] text-slate-400">{ft.flow.nodes.length} visual steps included</div>
              </div>
              <button type="button" onClick={() => onUseTemplate(ft)} className="w-full py-2 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
                Use This Chatflow
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==================== TEMPLATE PREVIEW MODAL ==================== */
export function TemplatePreviewModal({ template, profile, onClose }) {
  if (!template) return null;
  const sampleMap = (() => { try { return JSON.parse(template.sample_vars_json || '{}'); } catch { return {}; } })();
  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-sm p-4 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center">
          <div>
            <div className="font-bold text-sm text-slate-900">{template.name}</div>
            <div className="text-[11px] text-slate-500">{template.category} • {template.language?.toUpperCase() || 'EN'}</div>
          </div>
          <button type="button" onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <WhatsAppPhoneFrame
          headerTitle={profile?.displayName || 'AntocAIKeval163'}
          headerSub="Online"
          noticeBanner="This business uses a secure service from Meta to manage this chat."
          showInput={false}
          messages={[
            {
              from: 'bot',
              headerText: template.header_type === 'Text' ? template.header_text : '',
              headerMedia: template.header_type === 'Image' ? (template.header_media_url || '/images/hero-cityline.svg') : '',
              text: resolveTemplateText(template.body_text, sampleMap),
              footerText: template.footer_text,
              buttons: parseBtns(template.buttons_json),
              time: '11:22 AM',
            },
          ]}
        />
      </div>
    </div>
  );
}

/* ==================== TEMPLATES FULL TAB PANEL ==================== */
export function TemplatesTabPanel({
  templates,
  profile,
  onReload,
}) {
  const { notify } = useAuth();
  const [builderTpl, setBuilderTpl] = useState(null); // null | 'new' | template object
  const [previewTpl, setPreviewTpl] = useState(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState('grid');

  // Template Insights inline card state
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [tplA, setTplA] = useState('');
  const [tplB, setTplB] = useState('');
  const [product, setProduct] = useState('Cloud API');
  const [range, setRange] = useState('30 days');
  const [insightResult, setInsightResult] = useState(null);

  if (builderTpl !== null) {
    return (
      <TemplateBuilderView
        editingTemplate={builderTpl === 'new' ? null : builderTpl}
        profile={profile}
        onCancel={() => setBuilderTpl(null)}
        onSaved={() => { setBuilderTpl(null); onReload(); }}
      />
    );
  }

  const runInsights = async (compareMode) => {
    const primaryName = tplA || templates[0]?.name || '';
    const secondaryName = compareMode ? (tplB || templates[1]?.name || '') : '';
    const res = await api('/whatsapp/templates/analytics', {
      method: 'POST',
      body: { templateA: primaryName, templateB: secondaryName, product, range },
    });
    setAnalyticsEnabled(true);
    setInsightResult(res);
    notify(compareMode ? 'Loaded template comparison analytics!' : 'Loaded template insights!');
  };

  const filtered = templates.filter((t) => {
    const matchCat = catFilter === 'All' || String(t.category || '').toUpperCase() === catFilter.toUpperCase();
    const matchStatus = statusFilter === 'All' || String(t.status || '').toLowerCase() === statusFilter.toLowerCase();
    const matchQ = `${t.name} ${t.body_text}`.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchStatus && matchQ;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Templates</h2>
          <p className="text-xs text-slate-500">Message templates for broadcasts</p>
        </div>
        <button
          type="button"
          onClick={() => setBuilderTpl('new')}
          className="px-4 py-2 rounded-lg bg-[#155DFC] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-blue-700"
        >
          <Plus className="w-3.5 h-3.5" /> New Template
        </button>
      </div>

      {/* Guidelines Notice Banner */}
      <div className="px-4 py-2.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-800">
        WhatsApp templates require approval before use. All templates must follow{' '}
        <button type="button" onClick={() => notify('Templates must avoid promotional spam, include sample variables, and keep opt-out footer clear.')} className="underline font-semibold">
          WhatsApp&apos;s guidelines
        </button>. Prefer{' '}
        <button type="button" onClick={() => setBuilderTpl('new')} className="underline font-semibold">
          Meta Template Library
        </button> for fast-approved utility templates.
      </div>

      {/* Inline Template Insights Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-slate-600" />
            <div>
              <div className="font-bold text-slate-900">Template insights</div>
              <div className="text-[11px] text-slate-500">Analytics &amp; comparison · enable once per WhatsApp number</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setAnalyticsEnabled((v) => !v); notify(analyticsEnabled ? 'Analytics paused' : 'Template analytics enabled for your WABA number!'); }}
            className={`px-3 py-1 rounded-lg border font-semibold ${analyticsEnabled ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            {analyticsEnabled ? 'Analytics Enabled' : 'Enable analytics'}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-slate-500 font-semibold mb-1">Template</label>
            <select value={tplA} onChange={(e) => setTplA(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
              <option value="">Select...</option>
              {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-semibold mb-1">Compare with</label>
            <select value={tplB} onChange={(e) => setTplB(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
              <option value="">Select...</option>
              {templates.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-semibold mb-1">Product</label>
            <select value={product} onChange={(e) => setProduct(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
              <option>Cloud API</option>
              <option>Marketing Messages</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 font-semibold mb-1">Range</label>
            <select value={range} onChange={(e) => setRange(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg bg-white">
              <option>7 days</option>
              <option>30 days</option>
              <option>90 days</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => runInsights(false)} className="px-3.5 py-1.5 rounded-lg bg-[#155DFC] text-white font-semibold inline-flex items-center gap-1.5 hover:bg-blue-700">
            <RotateCcw className="w-3.5 h-3.5" /> Load analytics
          </button>
          <button type="button" onClick={() => runInsights(true)} className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50">
            <GitBranch className="w-3.5 h-3.5" /> Compare
          </button>
        </div>

        {insightResult?.primary && (
          <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            {[insightResult.primary, insightResult.secondary].filter(Boolean).map((st, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">{st.name}</div>
                  <div className="text-[11px] text-slate-500">{st.product} • {st.range}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-emerald-600">{st.readRate}% Read • {st.replyRate}% Reply</div>
                  <div className="text-[11px] text-slate-500">{st.sent} sent • {st.delivered} delivered</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter & View Toggle Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <SearchIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search templates..." className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg" />
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white">
          <option value="All">All Categories</option>
          <option value="MARKETING">Marketing</option>
          <option value="UTILITY">Utility</option>
          <option value="AUTHENTICATION">Authentication</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white">
          <option value="All">All Status</option>
          <option value="Approved">Approved</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
        </select>
        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
          <button type="button" onClick={() => setViewMode('grid')} className={`p-1.5 rounded-md ${viewMode === 'grid' ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`} title="Grid view">
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setViewMode('list')} className={`p-1.5 rounded-md ${viewMode === 'list' ? 'bg-[#155DFC] text-white' : 'text-slate-600'}`} title="List view">
            <List className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Templates Grid or List */}
      {viewMode === 'grid' ? (
        <div className="grid md:grid-cols-3 gap-4 text-xs">
          {filtered.map((t, idx) => {
            const hType = (t.header_type || 'TEXT').toUpperCase();
            return (
              <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between space-y-3 hover:border-slate-300 transition">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 truncate"><span className="text-slate-400 mr-1">{idx + 1}</span> {t.name}</span>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold">
                      <button type="button" onClick={() => setPreviewTpl(t)} className="inline-flex items-center gap-0.5 text-slate-600 hover:text-slate-900"><Eye className="w-3 h-3" /> Preview</button>
                      <button type="button" onClick={() => setBuilderTpl(t)} className="inline-flex items-center gap-0.5 text-[#155DFC] hover:underline"><Pencil className="w-3 h-3" /> Edit</button>
                      <button type="button" onClick={async () => { await api(`/whatsapp/templates/${t.id}`, { method: 'DELETE' }); notify('Template deleted'); onReload(); }} className="inline-flex items-center gap-0.5 text-rose-500 hover:text-rose-700"><Trash2 className="w-3 h-3" /> Delete</button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#155DFC] text-[10px] font-bold uppercase">{t.category || 'MARKETING'}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${t.status === 'Failed' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700'}`}>
                      <Check className="w-2.5 h-2.5" /> {t.status || 'Approved'}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    Language: {(t.language || 'en').toUpperCase()} &nbsp; Type: {hType} • Quality: {t.quality || 'UNKNOWN'}
                  </div>

                  {hType === 'IMAGE' && (
                    <div className="space-y-1.5">
                      <div className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#155DFC] font-semibold text-[11px]">IMAGE Template</div>
                      {t.header_media_url && <img src={t.header_media_url} alt={t.name} className="w-full h-24 object-cover rounded-lg" />}
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-700 whitespace-pre-wrap break-words [overflow-wrap:anywhere] line-clamp-4">
                    {t.body_text}
                  </div>
                </div>
                <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                  Updated: {t.updated_at ? t.updated_at.slice(0, 10) : 'Recently'}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
              <tr><th className="px-4 py-2.5">Name</th><th className="px-4 py-2.5">Category</th><th className="px-4 py-2.5">Type</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-bold text-slate-900">{t.name}</td>
                  <td className="px-4 py-2.5 uppercase">{t.category}</td>
                  <td className="px-4 py-2.5">{t.header_type || 'TEXT'}</td>
                  <td className="px-4 py-2.5"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">{t.status}</span></td>
                  <td className="px-4 py-2.5 text-right space-x-2">
                    <button type="button" onClick={() => setPreviewTpl(t)} className="text-slate-600 font-semibold">Preview</button>
                    <button type="button" onClick={() => setBuilderTpl(t)} className="text-[#155DFC] font-semibold">Edit</button>
                    <button type="button" onClick={async () => { await api(`/whatsapp/templates/${t.id}`, { method: 'DELETE' }); onReload(); }} className="text-rose-500 font-semibold">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TemplatePreviewModal template={previewTpl} profile={profile} onClose={() => setPreviewTpl(null)} />
    </div>
  );
}

/* ==================== AUTOMATIONS FULL TAB PANEL ==================== */
export function AutomationsTabPanel({
  automations,
  templates,
  onOpenBuilder,
  onReload,
}) {
  const { notify } = useAuth();
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [configAuto, setConfigAuto] = useState(null);
  const [stageEditor, setStageEditor] = useState(null); // null | 'new' | autoObj
  const [showBrowseModal, setShowBrowseModal] = useState(false);

  // Create wizard modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState(null);
  const [autoName, setAutoName] = useState('');
  const [firstReply, setFirstReply] = useState('Welcome! How can I help you today?');
  const [skipBuilder, setSkipBuilder] = useState(true);

  if (stageEditor !== null) {
    return (
      <StageSequenceView
        editingAuto={stageEditor === 'new' ? null : stageEditor}
        templates={templates}
        onCancel={() => setStageEditor(null)}
        onSaved={() => { setStageEditor(null); onReload(); }}
      />
    );
  }

  const ctaLabel = filter === 'Lead added'
    ? '+ Add new-lead automation'
    : filter === 'Reminder'
    ? '+ Add reminder'
    : filter === 'Stage nurture'
    ? '+ Add stage sequence'
    : '+ Create automation';

  const openCreateForFilter = () => {
    if (filter === 'Stage nurture') {
      setStageEditor('new');
      return;
    }
    setCreateType(filter === 'All' ? null : filter);
    setAutoName(filter === 'Reminder' ? 'Reminder' : '');
    setFirstReply('Welcome! How can I help you today?');
    setSkipBuilder(true);
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!autoName.trim()) return;
    const type = createType || 'Incoming';
    const tpl0 = templates[0]?.name || 'welcome_onboard';
    const cfg = type === 'Incoming'
      ? { mode: 'any', matchType: 'any', keywords: [] }
      : type === 'Lead added'
      ? { sources: [], ruleMode: 'same', fallbackTemplate: tpl0, varMap: {} }
      : { offset: 'Follow-up before 5 min', leadTemplate: tpl0, notifyStaff: false, notes: '' };
    const initNode = type === 'Reminder'
      ? { id: 'n1', type: 'reminder', label: 'Reminder', offset: 'Follow-up before 5 min', runsMode: 'Every time', template: '', varMap: {}, notifyStaff: false, text: 'Reminder → WhatsApp to lead', x: 240, y: 80 }
      : type === 'Lead added'
      ? { id: 'n1', type: 'new_lead', label: 'New Lead Message', template: tpl0, varMap: {}, text: 'Welcome! Thanks for reaching out.', x: 240, y: 80 }
      : { id: 'n1', type: 'send_message', label: 'Send Message', template: '', text: firstReply, x: 240, y: 80 };

    const res = await api('/whatsapp/automations', {
      method: 'POST',
      body: {
        name: autoName,
        category: type,
        trigger_type: type === 'Incoming' ? 'any_message' : type === 'Lead added' ? 'new_lead' : 'reminder',
        trigger_config: cfg,
        flow: { nodes: [initNode], edges: [] },
      },
    });
    setShowCreateModal(false);
    setCreateType(null);
    setAutoName('');
    await onReload();
    notify(`Created ${type} automation!`);
    const createdObj = { id: res.id, name: autoName, category: type, trigger_config_json: JSON.stringify(cfg), flow_json: JSON.stringify({ nodes: [initNode], edges: [] }), runs_mode: 'Every time', is_active: 1 };
    if (skipBuilder && type !== 'Reminder') {
      setConfigAuto({ ...createdObj, cfg });
    } else {
      onOpenBuilder(createdObj);
    }
  };

  const handleUseFlowTemplate = async (ft) => {
    const cfg = ft.category === 'Incoming'
      ? { mode: 'keywords', matchType: 'any', keywords: (ft.keywords || []).map((k) => ({ operator: 'Contains', value: k })) }
      : ft.category === 'Lead added'
      ? { sources: ['Meta', '99Acres', 'Housing.com'], ruleMode: 'same', fallbackTemplate: templates[0]?.name || '' }
      : { offset: 'Site visit before 30 min', leadTemplate: templates[0]?.name || '', notifyStaff: true };
    const res = await api('/whatsapp/automations', {
      method: 'POST',
      body: {
        name: ft.name,
        category: ft.category,
        trigger_type: ft.category === 'Incoming' ? 'keyword_match' : ft.category === 'Lead added' ? 'new_lead' : 'reminder',
        trigger_config: cfg,
        flow: ft.flow,
      },
    });
    setShowBrowseModal(false);
    await onReload();
    notify(`Added template "${ft.name}"!`);
    onOpenBuilder({ id: res.id, name: ft.name, category: ft.category, flow_json: JSON.stringify(ft.flow), trigger_config_json: JSON.stringify(cfg) });
  };

  const filtered = automations.filter((a) => (filter === 'All' || a.category === filter) && a.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-base">Automations</h3>
          <p className="text-xs text-slate-500">Your chatflows ({automations.length})</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowBrowseModal(true)} className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50">
            <Layers className="w-3.5 h-3.5" /> Browse templates
          </button>
          <button type="button" onClick={openCreateForFilter} className="px-4 py-2 rounded-lg bg-[#155DFC] text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-blue-700">
            {ctaLabel}
          </button>
        </div>
      </div>

      {/* Category Filter Pills & Search */}
      <div className="space-y-2.5 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Incoming', 'Lead added', 'Reminder', 'Stage nurture'].map((t) => (
            <button key={t} type="button" onClick={() => setFilter(t)} className={`px-3.5 py-1.5 rounded-full font-semibold ${filter === t ? 'bg-[#155DFC] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="relative max-w-md">
          <SearchIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search chatflows..." className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg" />
        </div>
      </div>

      {/* Empty State or Table */}
      {filtered.length === 0 ? (
        <div className="py-12 px-4 rounded-xl border border-slate-200 text-center space-y-2.5 text-xs">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-[#155DFC] flex items-center justify-center mx-auto">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="font-bold text-sm text-slate-900">No chatflows yet</div>
          <div className="text-slate-500">Create your first automation to start chatting with customers.</div>
          <button type="button" onClick={openCreateForFilter} className="px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
            {ctaLabel}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-400 uppercase text-[10px] font-bold">
              <tr>
                <th className="px-3 py-2.5">Chatflow Name</th>
                <th className="px-3 py-2.5">When It Runs</th>
                <th className="px-3 py-2.5">Runs</th>
                <th className="px-3 py-2.5">Analytics</th>
                <th className="px-3 py-2.5">Updated</th>
                <th className="px-3 py-2.5">Actions</th>
                <th className="px-3 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((a) => {
                const cfg = (() => { try { return JSON.parse(a.trigger_config_json || '{}'); } catch { return {}; } })();
                const kws = (cfg.keywords || []).map((k) => (typeof k === 'object' ? k.value : k)).filter(Boolean);
                const isStage = a.category === 'Stage nurture';
                const isLead = a.category === 'Lead added';
                const isRem = a.category === 'Reminder';

                return (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3.5">
                      {isStage && <span className="inline-block mb-1 px-2 py-0.5 rounded bg-purple-100 text-purple-700 text-[10px] font-bold">Stage nurture</span>}
                      <div>
                        <button type="button" onClick={() => (isStage ? setStageEditor(a) : onOpenBuilder(a))} className="font-semibold text-[#155DFC] hover:underline text-left">
                          {a.name}
                        </button>
                      </div>
                      {isStage && (
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {cfg.enterEnabled !== false ? 'On enter · ' : ''}{(cfg.steps || []).length} follow-ups
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => (isStage ? setStageEditor(a) : setConfigAuto({ ...a, cfg }))}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-left min-w-[205px] flex items-center justify-between gap-2"
                      >
                        <div className="space-y-1">
                          {isStage ? (
                            <>
                              <div className="font-semibold text-slate-800 flex items-center gap-1.5"><Layers className="w-3.5 h-3.5 text-purple-600" /> Lead enters stage</div>
                              <span className="inline-block px-2 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-semibold">{cfg.stage || 'Contacted'}</span>
                            </>
                          ) : isRem ? (
                            <>
                              <div className="font-semibold text-slate-800 flex items-center gap-1.5"><Bell className="w-3.5 h-3.5 text-amber-500" /> Reminder</div>
                              <div className="text-[10px] text-slate-500">{cfg.offset || 'Follow-up before 5 min'}</div>
                            </>
                          ) : isLead ? (
                            <>
                              <div className="font-semibold text-slate-800 flex items-center gap-1.5"><UserPlus className="w-3.5 h-3.5 text-blue-600" /> New lead added</div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                                {(cfg.sources || []).slice(0, 3).map((sId) => {
                                  const srcMeta = AUTO_SOURCES.find((x) => x.id === sId || x.name === sId);
                                  return <PlatformLogo key={sId} platformKey={srcMeta?.platformKey || sId} name={sId} size={16} />;
                                })}
                                <span>{cfg.sources?.length ? `${cfg.sources.length} sources` : 'From any source'}</span>
                              </div>
                              {cfg.ruleMode === 'campaign' && (
                                <div className="text-[10px] text-slate-500">{(cfg.campaignRules || []).length || 1} campaign rule</div>
                              )}
                            </>
                          ) : kws.length > 0 && cfg.mode !== 'any' ? (
                            <>
                              <div className="font-semibold text-slate-800 flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-emerald-600" /> Keyword match</div>
                              <div className="flex flex-wrap gap-1">
                                {kws.slice(0, 3).map((kw, ki) => (
                                  <span key={ki} className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-medium">{kw}</span>
                                ))}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="font-semibold text-slate-800 flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-slate-500" /> Any message</div>
                              <div className="text-[10px] text-slate-400">Every incoming chat</div>
                            </>
                          )}
                        </div>
                        <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    </td>

                    <td className="px-3 py-3.5">
                      <div className="inline-flex rounded-full border border-slate-200 p-0.5 bg-slate-50 text-[10px] font-semibold">
                        {['Every time', 'Once'].map((rm) => (
                          <button
                            key={rm}
                            type="button"
                            onClick={async () => {
                              await api(`/whatsapp/automations/${a.id}`, { method: 'PUT', body: { runs_mode: rm } });
                              onReload();
                            }}
                            className={`px-2 py-0.5 rounded-full transition ${a.runs_mode === rm ? 'bg-[#155DFC] text-white' : 'text-slate-500'}`}
                          >
                            {rm}
                          </button>
                        ))}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-slate-700">
                      <div className="font-bold">{a.runs_count || 0} {isStage ? 'entered' : 'runs'}</div>
                      <div className="text-[11px] text-slate-400">{a.done_count || 0} {isStage ? 'sent' : 'done'}</div>
                    </td>

                    <td className="px-3 py-3.5 text-slate-500 text-[11px]">
                      <div className="font-medium text-slate-700">{a.updated_at ? a.updated_at.slice(0, 16) : 'Recently'}</div>
                      <div className="text-[10px] text-slate-400">Created {a.created_at ? a.created_at.slice(0, 10) : 'CRM'}</div>
                    </td>

                    <td className="px-3 py-3.5">
                      <div className="inline-flex items-center gap-1 border border-slate-200 rounded-lg px-1.5 py-1 bg-white">
                        {!isStage && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await api(`/whatsapp/automations/${a.id}/test-run`, { method: 'POST' });
                                notify(res.summary || 'Simulated run!');
                                onReload();
                              }}
                              className="p-1 rounded hover:bg-slate-100 text-slate-600"
                              title="Simulate Test Run"
                            >
                              <Database className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await api(`/whatsapp/automations/${a.id}/duplicate`, { method: 'POST' });
                                notify('Automation duplicated!');
                                onReload();
                              }}
                              className="p-1 rounded hover:bg-slate-100 text-slate-600"
                              title="Duplicate"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button type="button" onClick={() => (isStage ? setStageEditor(a) : onOpenBuilder(a))} className="p-1 rounded hover:bg-blue-50 text-[#155DFC]" title="Edit">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api(`/whatsapp/automations/${a.id}`, { method: 'DELETE' });
                            notify('Automation deleted');
                            onReload();
                          }}
                          className="p-1 rounded hover:bg-rose-50 text-rose-500"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/whatsapp/automations/${a.id}`, { method: 'PUT', body: { is_active: !a.is_active } });
                          notify(`Automation ${a.is_active ? 'turned off' : 'activated'}`);
                          onReload();
                        }}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700"
                      >
                        <span className={`w-8 h-4.5 rounded-full relative inline-block transition ${a.is_active ? 'bg-[#155DFC]' : 'bg-slate-300'}`}>
                          <span className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition ${a.is_active ? 'right-0.5' : 'left-0.5'}`} />
                        </span>
                        <span>{a.is_active ? 'On' : 'Off'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* When It Runs Slide-over */}
      <WhenItRunsDrawer
        configAuto={configAuto}
        setConfigAuto={setConfigAuto}
        templates={templates}
        onSave={async () => {
          await api(`/whatsapp/automations/${configAuto.id}`, {
            method: 'PUT',
            body: { name: configAuto.name, runs_mode: configAuto.runs_mode, trigger_config: configAuto.cfg },
          });
          notify('Automation rules saved!');
          setConfigAuto(null);
          onReload();
        }}
        onOpenBuilder={(target) => { setConfigAuto(null); onOpenBuilder(target); }}
      />

      {/* Browse Automation Templates Modal */}
      <BrowseFlowTemplatesModal open={showBrowseModal} onClose={() => setShowBrowseModal(false)} onUseTemplate={handleUseFlowTemplate} />

      {/* Create Automation Wizard Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => { setShowCreateModal(false); setCreateType(null); }}>
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  {!createType
                    ? 'Create automation'
                    : createType === 'Incoming'
                    ? 'Create New Chatbot'
                    : createType === 'Lead added'
                    ? 'Create new-lead automation'
                    : 'Create Reminder'}
                </h3>
                {!createType && <p className="text-slate-500 mt-0.5">Why do you want to create this automation? Pick what should start it.</p>}
                {createType === 'Lead added' && <p className="text-slate-500 mt-0.5">Send a WhatsApp template as soon as a lead comes in.</p>}
                {createType === 'Incoming' && <p className="text-slate-500 mt-0.5">Enter a name for your chatbot flow. You can customize it later.</p>}
                {createType === 'Reminder' && <p className="text-slate-500 mt-0.5">Name this reminder, then pick the template and trigger in the editor. Preview shows on the phone mockup.</p>}
              </div>
              <button type="button" onClick={() => { setShowCreateModal(false); setCreateType(null); }}><X className="w-4 h-4" /></button>
            </div>

            {!createType ? (
              <div className="space-y-2.5 pt-1">
                {[
                  ['Incoming', 'Customer sends a message', 'Auto-reply or run a chatbot when someone messages you on WhatsApp.', MessageSquare, 'bg-emerald-50 text-emerald-600'],
                  ['Lead added', 'A new lead comes in', 'Send a template the moment a lead arrives from Meta, a website, WhatsApp or manual entry.', UserPlus, 'bg-blue-50 text-blue-600'],
                  ['Stage nurture', 'Lead is on a pipeline stage', 'Nurture leads with a sequence of messages while they stay on a stage.', Layers, 'bg-purple-50 text-purple-600'],
                  ['Reminder', 'Follow-up or site visit reminder', 'Remind the lead (and staff) before a scheduled follow-up or visit.', Bell, 'bg-amber-50 text-amber-600'],
                ].map(([type, title, desc, Icon, badgeCls]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      if (type === 'Stage nurture') {
                        setShowCreateModal(false);
                        setStageEditor('new');
                      } else {
                        setCreateType(type);
                        setAutoName(type === 'Reminder' ? 'Reminder' : '');
                      }
                    }}
                    className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-[#155DFC] hover:bg-blue-50/30 flex items-center gap-3 transition"
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${badgeCls}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-slate-900 text-sm">{title}</div>
                      <div className="text-slate-500 mt-0.5">{desc}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-3 pt-1">
                {filter === 'All' && (
                  <button type="button" onClick={() => setCreateType(null)} className="text-slate-500 hover:text-slate-800 font-medium">← Change what starts it</button>
                )}
                <div>
                  <label className="block font-semibold mb-1">{createType === 'Incoming' ? 'Chatbot Name' : createType === 'Reminder' ? 'Reminder name' : 'Automation name'}</label>
                  <input
                    required
                    value={autoName}
                    onChange={(e) => setAutoName(e.target.value)}
                    placeholder={createType === 'Incoming' ? 'e.g., Real Estate Lead Generator' : createType === 'Reminder' ? 'e.g., Site visit reminder' : 'e.g., Welcome'}
                    className="w-full p-2.5 border border-slate-200 rounded-lg focus:border-[#155DFC] outline-none"
                  />
                </div>
                {createType === 'Incoming' && (
                  <div>
                    <label className="block font-semibold mb-1">First reply</label>
                    <textarea rows={3} value={firstReply} onChange={(e) => setFirstReply(e.target.value)} className="w-full p-2.5 border border-slate-200 rounded-lg" />
                  </div>
                )}
                {createType !== 'Reminder' && (
                  <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                    <input type="checkbox" checked={skipBuilder} onChange={(e) => setSkipBuilder(e.target.checked)} className="mt-0.5" />
                    <div>
                      <div className="font-semibold text-slate-900">Set it up here, skip the builder</div>
                      <div className="text-[11px] text-slate-400">
                        {createType === 'Lead added'
                          ? 'Choose lead sources, the template and campaign / form rules next.'
                          : 'Choose keywords next. Add menus and buttons in the builder later.'}
                      </div>
                    </div>
                  </label>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => { setShowCreateModal(false); setCreateType(null); }} className="px-4 py-2 rounded-lg border border-slate-200 font-semibold">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#155DFC] text-white font-semibold hover:bg-blue-700">
                    {createType === 'Incoming' ? 'Create Chatbot' : createType === 'Reminder' ? 'Create reminder' : 'Create automation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
