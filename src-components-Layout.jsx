import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid, TrendingUp, Handshake, UserX, Building2, FolderKanban,
  BookUser, BarChart3, Clock, PhoneCall, MapPin, Plug, UserPlus, Image, Globe,
  Building, IndianRupee, Settings, User, Headphones, Sparkles, ChevronLeft,
  Search, Download, Sun, Calendar, Zap, LogOut, Menu, X, Send, GitFork, RefreshCw, Eye, ExternalLink, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { AntocLogo, WhatsAppIcon, AiCircleBadge } from './AntocSymbols';

const MAIN_MENU = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard/realestate-dashboard', icon: LayoutGrid },
  { key: 'leads', label: 'Leads', path: '/dashboard/realestate-leads', icon: TrendingUp },
  { key: 'deals', label: 'Deals', path: '/dashboard/deals', icon: Handshake },
  { key: 'lost_leads', label: 'Lost Leads', path: '/dashboard/lost-leads', icon: UserX },
  { key: 'properties', label: 'Properties', path: '/dashboard/properties', icon: Building2 },
  { key: 'projects', label: 'Projects', path: '/dashboard/projects', icon: FolderKanban },
  { key: 'whatsapp', label: 'Whatsapp', path: '/dashboard/whatsapp', icon: WhatsAppIcon },
  { key: 'contact_book', label: 'Contact Book', path: '/dashboard/contact-book', icon: BookUser },
  { key: 'reports', label: 'Reports', path: '/dashboard/reports', icon: BarChart3 },
  { key: 'attendance', label: 'Attendance', path: '/dashboard/attendance', icon: Clock },
  { key: 'call_reports', label: 'Call Reports', path: '/dashboard/call-reporting', icon: PhoneCall },
  { key: 'visit_reports', label: 'Visit Reports', path: '/dashboard/visit-reporting', icon: MapPin },
  { key: 'integration', label: 'Integration', path: '/dashboard/integration', icon: Plug },
  { key: 'staff', label: 'Staff', path: '/dashboard/staff', icon: UserPlus },
  { key: 'brochure', label: 'Brochure', path: '/dashboard/brochure', icon: Image },
  { key: 'website', label: 'Website', path: '/dashboard/website', icon: Globe },
  { key: 'building_management', label: 'Building Management', path: '/dashboard/building-management', icon: Building },
  { key: 'post_sale', label: 'Post-Sale', path: '/dashboard/post-sale', icon: IndianRupee },
  { key: 'settings', label: 'Settings', path: '/dashboard/settings', icon: Settings },
  { key: 'profile', label: 'Profile', path: '/dashboard/profile', icon: User },
  { key: 'discovery_calls', label: 'Discovery Calls', path: '/dashboard/discovery-calls', icon: Headphones },
  { key: 'ai_agent', label: 'AI Agent', path: '/dashboard/ai-agent', icon: Sparkles },
  { key: 'admin', label: 'Admin', path: '/dashboard/admin', icon: ShieldCheck },
];

export default function Layout({ title, children }) {
  const { user, business, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showQuick, setShowQuick] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Site Visit Now', body: 'Your site visit is scheduled now (06:43 PM) for lead Axay.', time: 'Feb 05, 2026 06:43 PM • 3 hours ago' },
    { id: 2, title: 'New Meta Lead', body: 'Neel inquired for 2 BHK in Bopal, Ahmedabad.', time: 'Today 11:10 AM' },
  ]);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState([
    { role: 'ai', text: 'Hi! I am Antoc AI. Ask me about leads, site visits, properties, or paste raw text to extract lead/property details.' },
  ]);

  useEffect(() => {
    api('/visits').then((res) => {
      if (res?.visits?.length) {
        const items = res.visits.slice(0, 4).map((v, idx) => ({
          id: v.id || idx + 10,
          title: 'Site Visit Scheduled',
          body: `Site visit for ${v.lead_name} (${v.property_title || 'Property'}) • ${v.staff_name || 'Keval'}`,
          time: v.visit_date || 'Scheduled',
        }));
        if (items.length) setNotifications(items);
      }
    }).catch(() => {});
  }, []);

  const currentItem = MAIN_MENU.find((m) => location.pathname.startsWith(m.path));
  const PageIcon = currentItem?.icon || LayoutGrid;

  const handleGlobalSearch = async (val) => {
    setSearchQ(val);
    if (val.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    try {
      const [leadsRes, propsRes] = await Promise.all([
        api(`/leads?search=${encodeURIComponent(val)}`),
        api(`/properties?search=${encodeURIComponent(val)}`),
      ]);
      setSearchResults({ leads: leadsRes.leads.slice(0, 5), properties: propsRes.properties.slice(0, 4) });
    } catch {
      // ignore
    }
  };

  const sendAi = async (e) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    const q = aiInput;
    setAiInput('');
    setAiMessages((prev) => [...prev, { role: 'user', text: q }]);
    try {
      const res = await api('/ai/copilot', { method: 'POST', body: { query: q } });
      setAiMessages((prev) => [...prev, { role: 'ai', text: res.reply }]);
    } catch (err) {
      setAiMessages((prev) => [...prev, { role: 'ai', text: err.message }]);
    }
  };

  return (
    <div className={`min-h-screen flex ${highContrast ? 'bg-slate-100' : 'bg-[#F8FAFC]'} text-slate-900`}>
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Left Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-white border-r border-slate-200/90 flex flex-col transition-all duration-200 ${
        collapsed ? 'w-[68px]' : 'w-[228px]'
      } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="h-14 px-3.5 flex items-center justify-between shrink-0">
          <Link to="/dashboard/realestate-dashboard" className="flex items-center gap-2.5 overflow-hidden">
            <AntocLogo size={28} rounded="rounded-lg" />
            {!collapsed && <span className="font-bold text-slate-900 text-[15px] tracking-tight whitespace-nowrap">Antoc AI CRM</span>}
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex w-6 h-6 items-center justify-center rounded-md hover:bg-slate-100 text-slate-500"
            title="Toggle Sidebar"
          >
            <ChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          </button>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden p-1 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-0.5">
          {MAIN_MENU.filter((item) => {
            if (!user || user.role === 'Owner') return true;
            const perms = user.pagePermissions || {};
            if (perms.full_staff_access || Object.keys(perms).length === 0) return true;
            return Boolean(perms[item.key]);
          }).map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path || (item.path !== '/dashboard/realestate-dashboard' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition ${
                  active
                    ? 'bg-[#155DFC] text-white font-semibold shadow-xs'
                    : 'text-slate-700 font-medium hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-600'}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Action Bar */}
        <header className="h-14 bg-white border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100">
              <Menu className="w-5 h-5" />
            </button>
            <PageIcon className="w-4 h-4 text-[#155DFC] shrink-0" />
            <h1 className="font-semibold text-slate-900 text-[15px] truncate">{title || currentItem?.label || 'Dashboard'}</h1>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 relative">
            <button
              onClick={() => navigate('/dashboard/settings')}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
              title="Pipeline & Workflow Settings"
            >
              <GitFork className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/dashboard/reports')}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
              title="Downloads & Reports"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={() => setHighContrast((c) => !c)}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
              title="Surface Contrast"
            >
              <Sun className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAiOpen(true)}
              className="p-1 rounded-full hover:bg-blue-50"
              title="Antoc AI Assistant"
            >
              <AiCircleBadge />
            </button>
            <button
              onClick={() => setShowSearch(true)}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
              title="Global Search"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowNotifs(true)}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 relative"
              title="Scheduled Follow-ups & Notifications"
            >
              <Calendar className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="w-2 h-2 bg-[#155DFC] rounded-full absolute top-1.5 right-1.5" />
              )}
            </button>
            <div className="relative">
              <button
                onClick={() => setShowQuick((q) => !q)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                title="Quick Actions"
              >
                <Zap className="w-4 h-4" />
              </button>
              {showQuick && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-50 text-xs">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase">Quick Actions</div>
                  <button onClick={() => { setShowQuick(false); navigate('/dashboard/realestate-leads'); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 font-medium">+ Add New Lead</button>
                  <button onClick={() => { setShowQuick(false); navigate('/dashboard/properties'); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 font-medium">+ Add New Property</button>
                  <button onClick={() => { setShowQuick(false); navigate('/dashboard/visit-reporting'); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 font-medium">+ Add Site Visit Done</button>
                  <Link to="/site" target="_blank" onClick={() => setShowQuick(false)} className="flex items-center justify-between px-3 py-2 hover:bg-slate-50 font-medium text-[#155DFC]">
                    <span>Open Public Website</span> <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>

            <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

            <div className="relative">
              <button
                onClick={() => setShowUserMenu((u) => !u)}
                className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-100"
              >
                <User className="w-4 h-4 text-slate-600" />
                <div className="hidden md:block text-left leading-tight">
                  <div className="text-xs font-semibold text-slate-900">{user?.name || 'Keval'}</div>
                  <div className="text-[10px] text-slate-500">{business?.business_name || 'Antoc CRM Official'}</div>
                </div>
              </button>
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-50 text-xs">
                  <button onClick={() => { setShowUserMenu(false); navigate('/dashboard/profile'); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 font-medium flex items-center gap-2">
                    <User className="w-3.5 h-3.5" /> Profile & Billing
                  </button>
                  <Link to="/site" target="_blank" onClick={() => setShowUserMenu(false)} className="w-full text-left px-3 py-2 hover:bg-slate-50 font-medium flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5" /> View Public Website
                  </Link>
                  <div className="border-t border-slate-100 my-1" />
                  <button onClick={logout} className="w-full text-left px-3 py-2 hover:bg-red-50 text-red-600 font-medium flex items-center gap-2">
                    <LogOut className="w-3.5 h-3.5" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Notifications Slide-Over Drawer (Matches PDF Page 15) */}
      {showNotifs && (
        <div className="fixed inset-0 z-50 bg-black/30 flex justify-end" onClick={() => setShowNotifs(false)}>
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-700" />
                <span className="font-bold text-slate-900">Notifications</span>
                <span className="px-2 py-0.5 rounded-full bg-[#155DFC] text-white text-[11px] font-bold">{notifications.length}</span>
                <span className="text-xs text-slate-400">({notifications.length} total)</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => {}} className="p-1.5 rounded hover:bg-slate-100 text-slate-500"><RefreshCw className="w-4 h-4" /></button>
                <button onClick={() => setShowNotifs(false)} className="p-1.5 rounded hover:bg-slate-100 text-slate-500"><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {notifications.map((n, idx) => (
                <div key={n.id} className="p-4 flex items-start gap-3 hover:bg-blue-50/30">
                  <span className="text-xs font-bold text-slate-400 mt-0.5">{idx + 1}</span>
                  <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#155DFC] flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-900">{n.title}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{n.body}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{n.time}</div>
                  </div>
                  <button onClick={() => { setShowNotifs(false); navigate('/dashboard/visit-reporting'); }} className="p-1.5 rounded hover:bg-slate-100 text-slate-400">
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-slate-200">
              <button
                onClick={() => { setShowNotifs(false); navigate('/dashboard/visit-reporting'); }}
                className="w-full py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                View All Notifications
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Search Modal */}
      {showSearch && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-20 p-4" onClick={() => setShowSearch(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-3 border-b border-slate-200 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                value={searchQ}
                onChange={(e) => handleGlobalSearch(e.target.value)}
                placeholder="Search leads by name, phone, city, or properties..."
                className="flex-1 text-sm outline-none"
              />
              <button onClick={() => setShowSearch(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-3 space-y-3 text-sm">
              {!searchResults && <div className="text-slate-400 text-center py-6">Type at least 2 characters to search...</div>}
              {searchResults?.leads?.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase mb-1">Leads</div>
                  {searchResults.leads.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => { setShowSearch(false); navigate(`/dashboard/realestate-leads/${l.id}`); }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium text-slate-800">{l.name}</div>
                        <div className="text-xs text-slate-500">+91 {l.phone} • {l.bhk} {l.city}</div>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">{l.stage}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchResults?.properties?.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase mb-1">Properties</div>
                  {searchResults.properties.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => { setShowSearch(false); navigate('/dashboard/properties'); }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium text-slate-800">{p.title}</div>
                        <div className="text-xs text-slate-500">{p.area_name}, {p.city} • {p.bhk}</div>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-medium">{p.listing_type}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom-Right Antoc AI Widget */}
      <div className="fixed bottom-5 right-5 z-40 no-print">
        {aiOpen && (
          <div className="mb-3 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col h-[420px]">
            <div className="bg-gradient-to-r from-[#5B4DF7] to-[#4338CA] text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Sparkles className="w-4 h-4" /> Antoc AI Assistant
              </div>
              <button onClick={() => setAiOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-50 text-xs">
              {aiMessages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-xl px-3 py-2 whitespace-pre-line ${
                    m.role === 'user' ? 'bg-[#155DFC] text-white' : 'bg-white border border-slate-200 text-slate-800'
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={sendAi} className="p-2 bg-white border-t border-slate-200 flex gap-2">
              <input
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Ask AI or paste text to extract..."
                className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-blue-500"
              />
              <button type="submit" className="p-2 rounded-lg bg-[#5B4DF7] text-white hover:bg-indigo-700">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
        <button
          onClick={() => setAiOpen((o) => !o)}
          className="hover:scale-105 transition shadow-xl rounded-xl"
          title="Antoc AI Assistant"
        >
          <AntocLogo size={46} rounded="rounded-xl" />
        </button>
      </div>
    </div>
  );
}
