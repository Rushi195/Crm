import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, LayoutGrid, Layers, Gauge, Users, TrendingUp, Grid, Filter, LineChart,
  FileText, Download, ChevronRight, SlidersHorizontal, PhoneCall, Calendar, PieChart, AlertCircle, BarChart3
} from 'lucide-react';
import Layout from '../components/Layout';
import { DonutChart, GroupedBarChart, StackedBarChart } from '../components/Charts';
import { api, downloadTextFile } from '../lib/api';

const REPORT_MENU = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid, sub: 'Executive CRM snapshot across leads, properties & calls' },
  { key: 'stage', label: 'Stage Analysis', icon: Layers, sub: 'Current lead distribution across all pipeline stages' },
  { key: 'source', label: 'Source Quality', icon: Gauge, sub: 'Compare arrived, site visits, lost, and sales by lead source.' },
  { key: 'team', label: 'Team Performance', icon: Users, hasArrow: true, sub: 'All-time team snapshot — leads, follow-ups, site visits, calls and rejections. Open a card for the full filtered report.' },
  { key: 'momentum', label: 'Stage Momentum', icon: TrendingUp, sub: 'Track day, month, or year stage movement, net changes, and lead history.' },
  { key: 'xy', label: 'X-Y Analysis', icon: Grid, hasArrow: true, sub: 'Cross-tabulate any two CRM lead dimensions dynamically.' },
  { key: 'funnel', label: 'Lead Funnel', icon: Filter, hasArrow: true, sub: 'Stage-to-stage conversion funnel and drop-off analysis.' },
  { key: 'meta', label: 'Meta Analysis', icon: LineChart, sub: 'Meta (Facebook & Instagram) campaign, form & CPL performance.' },
];

const TEAM_SUB_META = {
  performance: { title: 'Performance', sub: 'Current leads, site visits, rejected and sales per staff', icon: BarChart3 },
  distribution: { title: 'Lead Distribution', sub: 'Share of total leads assigned to each staff member', icon: PieChart },
  followups: { title: 'Follow-up Performance', sub: 'Completed vs pending follow-ups per staff', icon: Calendar },
  visits: { title: 'Site Visits: Scheduled vs Done', sub: 'Site visits scheduled vs completed per staff', icon: Users },
  reject: { title: 'Reject Reasons', sub: 'Why leads were rejected, broken down by staff', icon: AlertCircle },
  calls: { title: 'Call Report', sub: 'Incoming and outgoing calls, conversations and duration per staff', icon: PhoneCall },
  remark: { title: 'Stage-wise Remark', sub: 'How leads move from each stage (e.g. Fresh Lead → Not Connected / Connected) per staff', icon: Layers },
};

const STAGE_STACK_SERIES = [
  { key: 'Contacted', label: 'Contacted', color: '#7C3AED' },
  { key: 'Qualified Lead', label: 'Qualified Lead', color: '#10B981' },
  { key: 'Visit Booked', label: 'Visit Booked', color: '#F59E0B' },
  { key: 'Visit Completed', label: 'Visit Completed', color: '#F43F5E' },
  { key: 'Under Negotiation', label: 'Under Negotiation', color: '#14B8A6' },
  { key: 'Cold Leads', label: 'Cold Leads', color: '#FB7185' },
  { key: 'Others', label: 'Others', color: '#6366F1' },
  { key: 'Sales', label: 'Sales', color: '#2563EB' },
  { key: 'Rejected', label: 'Rejected', color: '#64748B' },
];

function MiniCardPreview({ kind }) {
  const barStyle = { border: '1px solid rgba(15, 23, 42, 0.22)', borderBottom: 'none' };
  if (kind === 'distribution') {
    return (
      <div className="h-28 flex items-center justify-center">
        <svg viewBox="0 0 100 100" className="w-24 h-24">
          <circle cx="50" cy="50" r="30" fill="none" stroke="#2563EB" strokeWidth="18" strokeDasharray="72 120" strokeDashoffset="0" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#10B981" strokeWidth="18" strokeDasharray="58 130" strokeDashoffset="-74" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#7C3AED" strokeWidth="18" strokeDasharray="44 145" strokeDashoffset="-134" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#F59E0B" strokeWidth="18" strokeDasharray="16 175" strokeDashoffset="-180" />
          <circle cx="50" cy="50" r="21" fill="white" stroke="rgba(15,23,42,0.12)" strokeWidth="1" />
          <circle cx="50" cy="50" r="39" fill="none" stroke="rgba(15,23,42,0.12)" strokeWidth="1" />
        </svg>
      </div>
    );
  }
  if (kind === 'followups') {
    return (
      <div className="h-28 flex items-end justify-center gap-4 px-6 pb-2">
        <div className="flex items-end gap-1.5">
          <div style={{ ...barStyle, height: 78 }} className="w-4 bg-[#10B981] rounded-t-[5px]" />
          <div style={{ ...barStyle, height: 28 }} className="w-4 bg-[#F59E0B] rounded-t-[5px]" />
        </div>
        <div className="flex items-end gap-1.5">
          <div style={{ ...barStyle, height: 50 }} className="w-4 bg-[#10B981] rounded-t-[5px]" />
          <div style={{ ...barStyle, height: 18 }} className="w-4 bg-[#F59E0B] rounded-t-[5px]" />
        </div>
      </div>
    );
  }
  if (kind === 'visits') {
    return (
      <div className="h-28 flex items-end justify-center gap-6 px-6 pb-2">
        <div style={{ ...barStyle, height: 82 }} className="w-5 bg-[#14B8A6] rounded-t-[5px]" />
        <div style={{ ...barStyle, height: 34 }} className="w-5 bg-[#2563EB] rounded-t-[5px]" />
      </div>
    );
  }
  if (kind === 'reject') {
    return (
      <div className="h-28 flex items-end justify-center pb-2">
        <div style={{ border: '1px solid rgba(15, 23, 42, 0.22)', borderBottom: 'none' }} className="w-7 h-24 rounded-t-[5px] overflow-hidden flex flex-col">
          <div className="h-3 bg-[#64748B]" />
          <div className="h-4 bg-[#14B8A6]" />
          <div className="h-4 bg-[#7C3AED]" />
          <div className="h-5 bg-[#2563EB]" />
          <div className="flex-1 bg-[#F43F5E]" />
        </div>
      </div>
    );
  }
  if (kind === 'calls') {
    return (
      <div className="h-28 flex items-end justify-center gap-2.5 px-4 pb-2">
        {[18, 12, 9, 5].map((h, i) => (
          <div key={i} className="flex items-end gap-1">
            <div style={{ ...barStyle, height: Math.max(8, h * 1.1) }} className="w-3 bg-[#10B981] rounded-t-[4px]" />
            <div style={{ ...barStyle, height: h * 4.2 }} className="w-3 bg-[#2563EB] rounded-t-[4px]" />
          </div>
        ))}
      </div>
    );
  }
  if (kind === 'remark') {
    return (
      <div className="h-28 flex items-end justify-center gap-3 px-6 pb-2">
        <div style={{ border: '1px solid rgba(15, 23, 42, 0.22)', borderBottom: 'none' }} className="w-6 h-22 rounded-t-[5px] overflow-hidden flex flex-col">
          <div className="h-4 bg-[#64748B]" />
          <div className="h-3 bg-[#F43F5E]" />
          <div className="flex-1 bg-[#7C3AED]" />
        </div>
        <div style={{ ...barStyle, height: 64 }} className="w-6 bg-[#7C3AED] rounded-t-[5px]" />
        <div style={{ ...barStyle, height: 18 }} className="w-6 bg-[#64748B] rounded-t-[5px]" />
      </div>
    );
  }
  return (
    <div className="h-28 flex items-end justify-center gap-3 px-4 pb-2">
      <div className="flex items-end gap-1">
        <div style={{ ...barStyle, height: 78 }} className="w-3 bg-[#2563EB] rounded-t-[4px]" />
        <div style={{ ...barStyle, height: 32 }} className="w-3 bg-[#F43F5E] rounded-t-[4px]" />
        <div style={{ ...barStyle, height: 22 }} className="w-3 bg-[#10B981] rounded-t-[4px]" />
      </div>
      <div className="flex items-end gap-1">
        <div style={{ ...barStyle, height: 54 }} className="w-3 bg-[#2563EB] rounded-t-[4px]" />
        <div style={{ ...barStyle, height: 14 }} className="w-3 bg-[#F43F5E] rounded-t-[4px]" />
      </div>
    </div>
  );
}

const MOMENTUM_HEADER_BG = [
  'bg-blue-100/80 text-blue-800',
  'bg-emerald-100/80 text-emerald-800',
  'bg-amber-100/80 text-amber-800',
  'bg-violet-100/80 text-violet-800',
  'bg-rose-100/80 text-rose-800',
  'bg-teal-100/80 text-teal-800',
  'bg-sky-100/80 text-sky-800',
];

const MOMENTUM_COL_BG = [
  'bg-blue-50/45',
  'bg-emerald-50/45',
  'bg-amber-50/45',
  'bg-violet-50/45',
  'bg-rose-50/45',
  'bg-teal-50/45',
  'bg-sky-50/45',
];

const TIME_OPTIONS = [
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['7d', 'Last 7 Days'],
  ['this_week', 'This Week'],
  ['this_month', 'This Month'],
  ['all', 'All Time'],
  ['custom', 'Custom Range'],
];

function LabeledSelect({ label, value, onChange, children }) {
  return (
    <div className="flex flex-col gap-1 min-w-[105px] flex-1 basis-0">
      <label className="text-[11px] font-semibold text-slate-700 truncate">{label}</label>
      <select
        value={value}
        onChange={onChange}
        className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white text-xs font-medium text-slate-800 shadow-2xs outline-none focus:border-[#155DFC]"
      >
        {children}
      </select>
    </div>
  );
}

export default function ReportsPage() {
  const [tab, setTab] = useState('team');
  const [teamSub, setTeamSub] = useState('all');
  const [xyMode, setXyMode] = useState('hub'); // 'hub' | 'matrix' | 'heatmap'
  const [funnelMode, setFunnelMode] = useState('hub'); // 'hub' | 'stages' | 'conversion'
  const [data, setData] = useState(null);

  const [timeFilter, setTimeFilter] = useState('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [primarySource, setPrimarySource] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [staffFilter, setStaffFilter] = useState('all');
  const [leadStatusFilter, setLeadStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [formIdFilter, setFormIdFilter] = useState('all');
  const [momentumPeriod, setMomentumPeriod] = useState('By year');
  const [fromStage, setFromStage] = useState('Fresh Lead');
  const [toStage, setToStage] = useState('all');
  const [callType, setCallType] = useState('all');
  const [callStatus, setCallStatus] = useState('all');
  const [beforeStage, setBeforeStage] = useState('all');
  const [afterStage, setAfterStage] = useState('all');
  const [minDur, setMinDur] = useState('0');
  const [hiddenReasons, setHiddenReasons] = useState([]);
  const [xyX, setXyX] = useState('source');
  const [xyY, setXyY] = useState('stage');

  const load = async () => {
    const q = new URLSearchParams({
      time: timeFilter, customFrom, customTo, primarySource, source: sourceFilter, staff: staffFilter,
      leadStatus: leadStatusFilter, priority: priorityFilter, stage: stageFilter,
      formId: formIdFilter, momentumPeriod, fromStage, toStage,
      callType, callStatus, beforeStage, afterStage, minDur,
    }).toString();
    const res = await api(`/reports/summary?${q}`);
    setData(res);
  };

  useEffect(() => {
    load();
  }, [timeFilter, customFrom, customTo, primarySource, sourceFilter, staffFilter, leadStatusFilter, priorityFilter, stageFilter, formIdFilter, momentumPeriod, fromStage, toStage, callType, callStatus, beforeStage, afterStage, minDur]);

  const resetFilters = () => {
    setTimeFilter('all'); setCustomFrom(''); setCustomTo(''); setPrimarySource('all'); setSourceFilter('all');
    setStaffFilter('all'); setLeadStatusFilter('all'); setPriorityFilter('all');
    setStageFilter('all'); setFormIdFilter('all'); setFromStage('Fresh Lead'); setToStage('all');
    setCallType('all'); setCallStatus('all'); setBeforeStage('all'); setAfterStage('all'); setMinDur('0');
  };

  const exportExcel = async () => {
    const csv = await api('/reports/export');
    downloadTextFile('antoc_report.csv', csv);
  };

  if (!data) return <Layout title="Reports"><div className="py-20 text-center text-sm text-slate-400">Loading analytics...</div></Layout>;

  const rejectSeriesAll = [
    { key: 'notRequired', label: 'Not Required', color: '#F43F5E' },
    { key: 'notInterested', label: 'Not Interested', color: '#7C3AED' },
    { key: 'noResponse', label: 'No Response', color: '#14B8A6' },
    { key: 'ownCrm', label: 'We Have Our Own Crm', color: '#2563EB' },
    { key: 'other', label: 'Other', color: '#64748B' },
  ];
  const perfActiveStaff = data.teamPerformance.filter((t) => t.totalAssigned > 0 || t.visitCompleted > 0 || t.sales > 0 || t.rejected > 0);
  const followupActiveStaff = data.teamPerformance.filter((t) => t.completedFollowups > 0 || t.pendingFollowups > 0);
  const visitsActiveStaff = data.teamPerformance.filter((t) => t.visitsScheduled > 0 || t.visitsDone > 0);
  const callActiveStaff = [...data.teamPerformance]
    .filter((t) => t.totalCalls > 0)
    .sort((a, b) => b.totalCalls - a.totalCalls);
  const rejectChartAllRows = data.teamPerformance.map((t) => ({
    name: t.name,
    notRequired: t.rejectReasons['Not Required'],
    notInterested: t.rejectReasons['Not Interested'],
    noResponse: t.rejectReasons['No Response'],
    ownCrm: t.rejectReasons['We Have Our Own Crm'] || 0,
    other: t.rejectReasons.Other,
  }));
  const rejectChartActive = rejectChartAllRows.filter(
    (r) => (r.notRequired + r.notInterested + r.noResponse + r.ownCrm + r.other) > 0
  );
  const rejectChartData = rejectChartActive.length > 0 ? rejectChartActive : perfActiveStaff.map((t) => ({
    name: t.name,
    notRequired: 0,
    notInterested: 0,
    noResponse: 0,
    ownCrm: 0,
    other: 0,
  }));

  const xVals = [...new Set(data.leadsRaw.map((l) => l[xyX] || 'Unknown'))];
  const yVals = [...new Set(data.leadsRaw.map((l) => l[xyY] || 'Unknown'))];

  const toggleReason = (key) => {
    setHiddenReasons((prev) => prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]);
  };

  const activeFilterCount = [
    timeFilter !== 'all', primarySource !== 'all', sourceFilter !== 'all', staffFilter !== 'all',
    leadStatusFilter !== 'all', priorityFilter !== 'all', stageFilter !== 'all', formIdFilter !== 'all',
  ].filter(Boolean).length;

  // Dynamic Header Resolution — sub-features show their own exact name & subtitle
  const currentMenuMeta = REPORT_MENU.find((m) => m.key === tab) || REPORT_MENU[0];
  let headerTitle = currentMenuMeta.label;
  let headerSub = currentMenuMeta.sub;
  let HeaderIcon = currentMenuMeta.icon;
  let backHandler = null;
  let backLabel = '';

  if (tab === 'team' && teamSub !== 'all' && TEAM_SUB_META[teamSub]) {
    headerTitle = TEAM_SUB_META[teamSub].title;
    headerSub = TEAM_SUB_META[teamSub].sub;
    HeaderIcon = TEAM_SUB_META[teamSub].icon;
    backHandler = () => setTeamSub('all');
    backLabel = 'All team reports';
  } else if (tab === 'xy' && xyMode !== 'hub') {
    headerTitle = xyMode === 'matrix' ? 'Custom Dimension Matrix' : 'Stage × Source Cross-Tab';
    headerSub = 'Dynamic 2-dimensional CRM lead breakdown';
    backHandler = () => setXyMode('hub');
    backLabel = 'All X-Y reports';
  } else if (tab === 'funnel' && funnelMode !== 'hub') {
    headerTitle = funnelMode === 'stages' ? 'Lead Conversion Funnel' : 'Stage-to-Stage Drop-off Rate';
    headerSub = 'Pipeline conversion performance across stages';
    backHandler = () => setFunnelMode('hub');
    backLabel = 'All funnel reports';
  } else if (tab !== 'overview' && !(tab === 'team' && teamSub === 'all')) {
    backHandler = () => { setTab('team'); setTeamSub('all'); };
    backLabel = 'Back to Reports Hub';
  }

  return (
    <Layout title="Reports">
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Reports Sub-Sidebar */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-2.5 h-fit space-y-1 no-print shadow-2xs">
          <Link to="/dashboard/realestate-dashboard" className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border-b border-slate-100 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Main Menu
          </Link>
          <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reports</div>
          {REPORT_MENU.map((m) => {
            const Icon = m.icon;
            const active = tab === m.key;
            return (
              <button
                key={m.key}
                onClick={() => { setTab(m.key); setTeamSub('all'); setXyMode('hub'); setFunnelMode('hub'); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition ${active ? 'bg-blue-50 text-[#155DFC]' : 'text-slate-700 hover:bg-slate-100'
                  }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{m.label}</span>
                </span>
                {m.hasArrow && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-70" />}
              </button>
            );
          })}
        </div>

        {/* Main Report Content */}
        <div className="lg:col-span-10 space-y-4">
          {/* Dynamic Sub-Feature Header + Visible Back Button + Exports (No How to Read Report) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {backHandler && (
                  <button
                    type="button"
                    onClick={backHandler}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#155DFC] hover:text-[#155DFC] shadow-2xs no-print"
                    title="Go Back"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                )}
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#155DFC] flex items-center justify-center shrink-0">
                  <HeaderIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-slate-900">{headerTitle}</h2>
                  <p className="text-xs text-slate-500">{headerSub}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs no-print">
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold hover:bg-slate-50 shadow-2xs">
                  <FileText className="w-3.5 h-3.5" /> Download PDF
                </button>
                <button type="button" onClick={exportExcel} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#155DFC] text-white font-semibold hover:bg-blue-700 shadow-2xs">
                  <Download className="w-3.5 h-3.5" /> Download Excel
                </button>
              </div>
            </div>

            {backHandler && (
              <div>
                <button
                  type="button"
                  onClick={backHandler}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:text-[#155DFC] hover:border-blue-300 shadow-2xs no-print"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {backLabel}
                </button>
              </div>
            )}

            {/* Labeled Top Filter Bar (Shown on Sub-Reports and Non-Overview Views, hidden for Stage Momentum / Calls / Remark which have custom bars) */}
            {(tab !== 'team' || teamSub !== 'all') && tab !== 'momentum' && !(tab === 'team' && teamSub === 'calls') && !(tab === 'team' && teamSub === 'remark') && (
              <div className="space-y-2.5 no-print">
                <div className="flex flex-wrap lg:flex-nowrap items-end gap-2">
                  <LabeledSelect label="Time" value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}>
                    {TIME_OPTIONS.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
                  </LabeledSelect>
                  <LabeledSelect label="Primary Source" value={primarySource} onChange={(e) => setPrimarySource(e.target.value)}>
                    <option value="all">All primary sources</option>
                    {[...new Set(['Manual', 'Bulk Upload', 'Database', ...(data.primarySourcesList || [])])].map((s) => <option key={s} value={s}>{s}</option>)}
                  </LabeledSelect>
                  <LabeledSelect label="Source" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
                    <option value="all">All sources</option>
                    {(data.sourcesList || []).map((s) => <option key={s} value={s}>{s}</option>)}
                  </LabeledSelect>
                  <LabeledSelect label="Staff" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)}>
                    <option value="all">All staff</option>
                    {data.staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </LabeledSelect>
                  <LabeledSelect label="Lead Status" value={leadStatusFilter} onChange={(e) => setLeadStatusFilter(e.target.value)}>
                    <option value="all">All Leads</option>
                    <option value="current">Current Leads</option>
                    <option value="closed">Closed (Sales/Rejected)</option>
                  </LabeledSelect>
                  {tab === 'source' ? (
                    <LabeledSelect label="Form ID" value={formIdFilter} onChange={(e) => setFormIdFilter(e.target.value)}>
                      <option value="all">All forms</option>
                      {(data.formsList || []).map((f) => <option key={f} value={f}>{f}</option>)}
                    </LabeledSelect>
                  ) : (
                    <LabeledSelect label="Priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
                      <option value="all">All priorities</option>
                      <option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option>
                    </LabeledSelect>
                  )}
                  <LabeledSelect label="Stage" value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
                    <option value="all">All stages</option>
                    {data.stages.map((st) => <option key={st} value={st}>{st}</option>)}
                  </LabeledSelect>
                  <button
                    type="button"
                    onClick={resetFilters}
                    title="Reset all filters"
                    className="relative px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shadow-2xs"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    {activeFilterCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#155DFC] text-white text-[9px] font-bold flex items-center justify-center">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                </div>

                {timeFilter === 'custom' && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-600">Custom Range:</span>
                    <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800" />
                    <span className="text-slate-400">to</span>
                    <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800" />
                  </div>
                )}

                <div className="flex justify-center">
                  <span className="px-4 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-800 shadow-2xs">
                    {data.totalLeads.toLocaleString('en-IN')} leads
                  </span>
                </div>
              </div>
            )}
          </div>

          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-4 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs"><div className="text-[11px] font-bold text-slate-400 uppercase">Total Leads</div><div className="text-2xl font-extrabold text-slate-900 mt-1">{data.totalLeads}</div></div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs"><div className="text-[11px] font-bold text-slate-400 uppercase">Closed Sales</div><div className="text-2xl font-extrabold text-emerald-600 mt-1">{data.funnel[4]?.count || 0}</div></div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs"><div className="text-[11px] font-bold text-slate-400 uppercase">Site Visits Done</div><div className="text-2xl font-extrabold text-[#155DFC] mt-1">{data.funnel[3]?.count || 0}</div></div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs"><div className="text-[11px] font-bold text-slate-400 uppercase">Active Sources</div><div className="text-2xl font-extrabold text-slate-900 mt-1">{data.sourceQuality.length}</div></div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
                <h3 className="font-bold text-sm text-slate-900 mb-3">Stage Distribution</h3>
                <GroupedBarChart
                  data={data.stageDistribution}
                  labelKey="stage"
                  legendPos="bottom"
                  angleLabels={true}
                  barWidthClass="w-7 sm:w-9"
                  series={[{ key: 'count', label: 'Leads', color: '#0B5FFF' }]}
                />
              </div>
            </div>
          )}

          {tab === 'stage' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
              <h3 className="font-bold text-sm text-slate-900 mb-2">Lead Stage Distribution</h3>
              <GroupedBarChart
                data={data.stageDistribution}
                labelKey="stage"
                height={300}
                legendPos="bottom"
                angleLabels={true}
                barWidthClass="w-7 sm:w-10"
                series={[{ key: 'count', label: 'Leads', color: '#0B5FFF' }]}
              />
            </div>
          )}

          {tab === 'source' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h3 className="font-bold text-sm text-slate-900">Source Quality</h3>
                <span className="text-xs text-slate-400">Grouped bars by source</span>
              </div>
              <GroupedBarChart
                data={data.sourceQuality}
                labelKey="source"
                height={300}
                angleLabels={true}
                showScrollbarTrack={true}
                barWidthClass="w-3.5 sm:w-4.5"
                series={[
                  { key: 'arrived', label: 'Arrived', color: '#0B5FFF' },
                  { key: 'visitsDone', label: 'Site Visits Done', color: '#4F46E5' },
                  { key: 'rejected', label: 'Rejected', color: '#DC2626' },
                  { key: 'sales', label: 'Sales', color: '#16A34A' },
                ]}
              />
            </div>
          )}

          {tab === 'team' && (
            <div className="space-y-4">
              {teamSub === 'all' ? (
                <div className="grid md:grid-cols-3 gap-4">
                  {[
                    ['performance', 'Performance', 'Current leads, site visits, rejected and sales per staff'],
                    ['distribution', 'Lead Distribution', 'Share of total leads assigned to each staff member'],
                    ['followups', 'Follow-up Performance', 'Completed vs pending follow-ups per staff'],
                    ['visits', 'Site Visits: Scheduled vs Done', 'Site visits scheduled vs completed per staff'],
                    ['reject', 'Reject Reasons by Staff', 'Why leads were rejected, broken down by staff'],
                    ['calls', 'Call Report', 'Incoming and outgoing calls, conversations and duration per staff'],
                    ['remark', 'Stage-wise Remark', 'How leads move from each stage (e.g. Fresh Lead → Contacted) per staff'],
                  ].map(([k, title, desc]) => (
                    <div key={k} onClick={() => setTeamSub(k)} className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-blue-400 hover:shadow-sm cursor-pointer transition flex flex-col justify-between space-y-3">
                      <MiniCardPreview kind={k} />
                      <div className="space-y-1">
                        <div className="font-bold text-sm text-slate-900">{title}</div>
                        <p className="text-xs text-slate-500">{desc}</p>
                      </div>
                      <div className="text-xs font-semibold text-[#155DFC] text-center pt-1">View report →</div>
                    </div>
                  ))}
                </div>
              ) : teamSub === 'performance' ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm text-slate-900">Performance</h3>
                    <span className="text-xs text-slate-400">Tooltip shows total leads assigned</span>
                  </div>
                  <GroupedBarChart
                    data={perfActiveStaff.length > 0 ? perfActiveStaff : data.teamPerformance}
                    labelKey="name"
                    height={300}
                    barWidthClass="w-4 sm:w-5"
                    series={[
                      { key: 'currentLeads', label: 'Current Leads', color: '#2563EB' },
                      { key: 'visitCompleted', label: 'Site Visit Completed', color: '#7C3AED' },
                      { key: 'rejected', label: 'Rejected', color: '#F43F5E' },
                      { key: 'sales', label: 'Sales', color: '#10B981' },
                    ]}
                  />
                </div>
              ) : teamSub === 'distribution' ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-sm text-slate-900">Lead Distribution</h3>
                    <span className="text-xs text-slate-400">Share of leads assigned</span>
                  </div>
                  <DonutChart data={data.teamPerformance.filter((t) => t.totalAssigned > 0).map((t) => ({ name: t.name, value: t.totalAssigned }))} />
                </div>
              ) : teamSub === 'followups' ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm text-slate-900">Follow-up Performance</h3>
                    <span className="text-xs text-slate-400">Completed vs pending</span>
                  </div>
                  <GroupedBarChart
                    data={followupActiveStaff.length > 0 ? followupActiveStaff : perfActiveStaff}
                    labelKey="name"
                    height={300}
                    barWidthClass="w-4 sm:w-5"
                    series={[
                      { key: 'completedFollowups', label: 'Completed Follow-ups', color: '#10B981' },
                      { key: 'pendingFollowups', label: 'Pending Follow-ups', color: '#F59E0B' },
                    ]}
                  />
                </div>
              ) : teamSub === 'visits' ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm text-slate-900">Site Visits: Scheduled vs Done</h3>
                    <span className="text-xs text-slate-400">Per staff</span>
                  </div>
                  <GroupedBarChart
                    data={visitsActiveStaff.length > 0 ? visitsActiveStaff : perfActiveStaff}
                    labelKey="name"
                    height={300}
                    barWidthClass="w-4 sm:w-5"
                    series={[
                      { key: 'visitsScheduled', label: 'Scheduled', color: '#14B8A6' },
                      { key: 'visitsDone', label: 'Done', color: '#2563EB' },
                    ]}
                  />
                </div>
              ) : teamSub === 'reject' ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-slate-900">Reject Reasons by Staff</h3>
                    <span className="text-[11px] text-slate-400">Click legend to hide a reason</span>
                  </div>
                  <StackedBarChart
                    data={rejectChartData}
                    labelKey="name"
                    height={300}
                    hiddenKeys={hiddenReasons}
                    onToggleKey={toggleReason}
                    series={rejectSeriesAll}
                  />
                </div>
              ) : teamSub === 'remark' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-end gap-2.5 no-print">
                    <LabeledSelect label="Time" value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}>
                      {TIME_OPTIONS.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
                    </LabeledSelect>
                    <LabeledSelect label="Staff" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)}>
                      <option value="all">All staff</option>
                      {data.staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </LabeledSelect>
                    <LabeledSelect label="Work on (from stage)" value={fromStage} onChange={(e) => setFromStage(e.target.value)}>
                      <option value="all">All stages</option>
                      {data.stages.map((st) => <option key={st} value={st}>{st}</option>)}
                    </LabeledSelect>
                    <LabeledSelect label="To stage" value={toStage} onChange={(e) => setToStage(e.target.value)}>
                      <option value="all">All stages</option>
                      {data.stages.map((st) => <option key={st} value={st}>{st}</option>)}
                    </LabeledSelect>
                    <button type="button" onClick={resetFilters} title="Reset filters" className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shadow-2xs">
                      <SlidersHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                  {timeFilter === 'custom' && (
                    <div className="flex flex-wrap items-center gap-2 text-xs no-print">
                      <span className="font-semibold text-slate-600">Custom Range:</span>
                      <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800" />
                      <span className="text-slate-400">to</span>
                      <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800" />
                    </div>
                  )}

                  <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                    <h3 className="font-bold text-sm text-slate-900">
                      {fromStage === 'all' ? 'All Stages' : fromStage}: how leads move stage by stage
                    </h3>
                    <StackedBarChart
                      data={data.stageWiseStacked || []}
                      labelKey="stage"
                      height={300}
                      showTotals={false}
                      barWidthClass="w-8 sm:w-12"
                      series={STAGE_STACK_SERIES}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Call Report Filters */}
                  <div className="flex flex-wrap lg:flex-nowrap items-end gap-2 no-print">
                    <LabeledSelect label="Time" value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}>
                      {TIME_OPTIONS.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
                    </LabeledSelect>
                    <LabeledSelect label="Call Type" value={callType} onChange={(e) => setCallType(e.target.value)}>
                      <option value="all">All calls</option><option value="Incoming">Incoming</option><option value="Outgoing">Outgoing</option>
                    </LabeledSelect>
                    <LabeledSelect label="Conversation" value={callStatus} onChange={(e) => setCallStatus(e.target.value)}>
                      <option value="all">All</option><option value="conv">Conversation</option><option value="nonconv">Non-conversation</option>
                    </LabeledSelect>
                    <LabeledSelect label="Duration" value={minDur} onChange={(e) => setMinDur(e.target.value)}>
                      <option value="0">Any duration</option><option value="30">&ge; 30 sec</option><option value="60">&ge; 1 min</option><option value="120">&ge; 2 min</option><option value="300">&ge; 5 min</option>
                    </LabeledSelect>
                    <LabeledSelect label="Staff" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)}>
                      <option value="all">All staff</option>
                      {data.staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </LabeledSelect>
                    <LabeledSelect label="Before Call Stage" value={beforeStage} onChange={(e) => setBeforeStage(e.target.value)}>
                      <option value="all">Select all</option>{data.stages.map((st) => <option key={st} value={st}>{st}</option>)}
                    </LabeledSelect>
                    <LabeledSelect label="After Call Stage" value={afterStage} onChange={(e) => setAfterStage(e.target.value)}>
                      <option value="all">Select all</option>{data.stages.map((st) => <option key={st} value={st}>{st}</option>)}
                    </LabeledSelect>
                  </div>
                  {timeFilter === 'custom' && (
                    <div className="flex flex-wrap items-center gap-2 text-xs no-print">
                      <span className="font-semibold text-slate-600">Custom Range:</span>
                      <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800" />
                      <span className="text-slate-400">to</span>
                      <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800" />
                    </div>
                  )}

                  {/* Call Report White KPI Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">TOTAL CALLS</div>
                      <div className="text-2xl font-extrabold text-slate-900 mt-1">{(data.callStats?.totalCalls || 0).toLocaleString('en-IN')}</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">INCOMING</div>
                      <div className="text-2xl font-extrabold text-slate-900 mt-1">{(data.callStats?.incoming || 0).toLocaleString('en-IN')}</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">OUTGOING</div>
                      <div className="text-2xl font-extrabold text-slate-900 mt-1">{(data.callStats?.outgoing || 0).toLocaleString('en-IN')}</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">AVG DURATION</div>
                      <div className="text-2xl font-extrabold text-slate-900 mt-1">{data.callStats?.avgDurationMin || 0} min</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">CONVERSATION RATE</div>
                      <div className="text-2xl font-extrabold text-slate-900 mt-1">{data.callStats?.conversationRate || 0}%</div>
                    </div>
                  </div>

                  {/* Calls per Staff Bar Chart */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-bold text-sm text-slate-900">Calls per Staff</h3>
                      <span className="text-xs text-slate-400">Incoming vs outgoing</span>
                    </div>
                    <GroupedBarChart
                      data={callActiveStaff.length > 0 ? callActiveStaff : data.teamPerformance}
                      labelKey="name"
                      height={290}
                      barWidthClass="w-4 sm:w-5"
                      series={[
                        { key: 'incomingCalls', label: 'Incoming', color: '#10B981' },
                        { key: 'outgoingCalls', label: 'Outgoing', color: '#2563EB' },
                      ]}
                    />
                  </div>

                  {/* Detailed Staff Calls Table */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="px-4 py-3">Staff</th><th className="px-4 py-3">Total Calls</th><th className="px-4 py-3">Incoming</th>
                          <th className="px-4 py-3">Outgoing</th><th className="px-4 py-3">Conversations</th><th className="px-4 py-3">Non-Conversations</th><th className="px-4 py-3">Avg Duration</th><th className="px-4 py-3">Total Talk Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(callActiveStaff.length > 0 ? callActiveStaff : data.teamPerformance).map((t) => (
                          <tr key={t.staffId} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-semibold text-slate-900">{t.name}</td>
                            <td className="px-4 py-3 font-bold text-slate-900">{t.totalCalls}</td>
                            <td className="px-4 py-3">{t.incomingCalls}</td>
                            <td className="px-4 py-3">{t.outgoingCalls}</td>
                            <td className="px-4 py-3">{t.conversations}</td>
                            <td className="px-4 py-3">{t.nonConversations}</td>
                            <td className="px-4 py-3">{t.avgDurationMin} min</td>
                            <td className="px-4 py-3 font-bold text-slate-900">{t.totalTalkMin} min</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'momentum' && (
            <div className="space-y-4">
              {/* Stage Momentum ONLY Filter Row: Time, Staff, Breakdown + Reset */}
              <div className="flex flex-wrap items-end justify-between gap-3 no-print">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-[160px]">
                    <LabeledSelect label="Time" value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}>
                      {TIME_OPTIONS.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
                    </LabeledSelect>
                  </div>
                  <div className="min-w-[160px]">
                    <LabeledSelect label="Staff" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)}>
                      <option value="all">All staff</option>
                      {data.staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </LabeledSelect>
                  </div>
                </div>

                <div className="flex items-end gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-slate-700">Breakdown</span>
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs">
                      {['By day', 'By month', 'By year'].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setMomentumPeriod(p)}
                          className={`px-3 py-1.5 rounded-lg font-semibold transition ${momentumPeriod === p ? 'bg-[#155DFC] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetFilters}
                    title="Reset filters"
                    className="relative px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shadow-2xs shrink-0"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    {(timeFilter !== 'all' || staffFilter !== 'all') && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#155DFC] text-white text-[9px] font-bold flex items-center justify-center">
                        {(timeFilter !== 'all' ? 1 : 0) + (staffFilter !== 'all' ? 1 : 0)}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {timeFilter === 'custom' && (
                <div className="flex flex-wrap items-center gap-2 text-xs no-print">
                  <span className="font-semibold text-slate-600">Custom Range:</span>
                  <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800" />
                  <span className="text-slate-400">to</span>
                  <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-800" />
                </div>
              )}

              {/* Exact Antoc Stage Momentum Table with Pleasant Tinted Background */}
              <div className="bg-gradient-to-br from-slate-50 via-blue-50/35 to-emerald-50/30 p-6 rounded-2xl border border-blue-100/90 shadow-2xs space-y-3">
                <div>
                  <div className="font-bold text-sm text-slate-900">Stage Momentum</div>
                  <div className="text-xs text-slate-600">Number = stock at period end. ▲ / ▼ = net movement into or out of the stage.</div>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white/80">
                  <table className="w-full text-left text-xs">
                    <thead className="uppercase text-[10px]">
                      <tr>
                        <th className="px-3.5 py-3 text-slate-600 bg-slate-100/90 font-bold whitespace-nowrap">Date</th>
                        {data.stages.slice(0, 7).map((s, idx) => (
                          <th key={s} className={`px-3.5 py-3 font-bold whitespace-nowrap ${MOMENTUM_HEADER_BG[idx % MOMENTUM_HEADER_BG.length]}`}>{s}</th>
                        ))}
                        <th className="px-3.5 py-3 text-indigo-800 bg-indigo-100/85 font-bold whitespace-nowrap">Total Leads</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {data.stageMomentum.map((row) => (
                        <tr key={row.date} className="hover:brightness-97 transition">
                          <td className="px-3.5 py-3 font-semibold text-slate-800 bg-slate-50/80 whitespace-nowrap">{row.date}</td>
                          {data.stages.slice(0, 7).map((s, idx) => {
                            const cell = row[s] || { stock: 0, delta: 0 };
                            return (
                              <td key={s} className={`px-3.5 py-3 whitespace-nowrap ${MOMENTUM_COL_BG[idx % MOMENTUM_COL_BG.length]}`}>
                                <span className="font-bold text-slate-900">{cell.stock}</span>{' '}
                                {cell.delta > 0 ? (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-100/90 text-emerald-800 text-[10px] font-semibold">
                                    ▲ {cell.delta}
                                  </span>
                                ) : cell.delta < 0 ? (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-rose-100/90 text-rose-700 text-[10px] font-semibold">
                                    ▼ {Math.abs(cell.delta)}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 text-[10px] font-semibold ml-1">—</span>
                                )}
                              </td>
                            );
                          })}
                          <td className="px-3.5 py-3 font-bold text-indigo-950 bg-indigo-50/75 whitespace-nowrap">{row.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'xy' && (
            xyMode === 'hub' ? (
              <div className="grid sm:grid-cols-2 gap-4">
                <div onClick={() => setXyMode('matrix')} className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-blue-400 cursor-pointer transition space-y-2">
                  <div className="font-bold text-sm text-slate-900">Custom Dimension Matrix</div>
                  <p className="text-xs text-slate-500">Pick any X and Y CRM attributes (Source, City, BHK, Priority, Staff, Stage) and inspect exact lead counts.</p>
                  <div className="text-xs font-semibold text-[#155DFC] pt-1">View report →</div>
                </div>
                <div onClick={() => { setXyX('source'); setXyY('stage'); setXyMode('heatmap'); }} className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-blue-400 cursor-pointer transition space-y-2">
                  <div className="font-bold text-sm text-slate-900">Stage × Source Cross-Tab</div>
                  <p className="text-xs text-slate-500">See how leads from each marketing source distribute across sales pipeline stages.</p>
                  <div className="text-xs font-semibold text-[#155DFC] pt-1">View report →</div>
                </div>
              </div>
            ) : (
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
                <div className="flex flex-wrap gap-4">
                  <div>
                    <label className="block font-semibold mb-1">Rows (X Dimension)</label>
                    <select value={xyX} onChange={(e) => setXyX(e.target.value)} className="p-2 border border-slate-200 rounded-xl bg-white">
                      <option value="source">Source</option><option value="city">City</option><option value="bhk">BHK</option><option value="priority">Priority</option><option value="staff_name">Staff</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Columns (Y Dimension)</label>
                    <select value={xyY} onChange={(e) => setXyY(e.target.value)} className="p-2 border border-slate-200 rounded-xl bg-white">
                      <option value="stage">Stage</option><option value="priority">Priority</option><option value="listing_type">Listing Type</option><option value="staff_name">Staff</option>
                    </select>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border border-slate-200">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="p-2.5 border">{xyX} \ {xyY}</th>
                        {yVals.map((y) => <th key={y} className="p-2.5 border">{y}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {xVals.map((x) => (
                        <tr key={x}>
                          <td className="p-2.5 border font-bold">{x}</td>
                          {yVals.map((y) => {
                            const cnt = data.leadsRaw.filter((l) => (l[xyX] || 'Unknown') === x && (l[xyY] || 'Unknown') === y).length;
                            return <td key={y} className="p-2.5 border text-center font-semibold">{cnt || '—'}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          )}

          {tab === 'funnel' && (
            funnelMode === 'hub' ? (
              <div className="grid sm:grid-cols-2 gap-4">
                <div onClick={() => setFunnelMode('stages')} className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-blue-400 cursor-pointer transition space-y-2">
                  <div className="font-bold text-sm text-slate-900">Lead Conversion Funnel</div>
                  <p className="text-xs text-slate-500">Visual stage progression from Total Arrived through Contacted, Visits, and Closed Sales.</p>
                  <div className="text-xs font-semibold text-[#155DFC] pt-1">View report →</div>
                </div>
                <div onClick={() => setFunnelMode('conversion')} className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-blue-400 cursor-pointer transition space-y-2">
                  <div className="font-bold text-sm text-slate-900">Stage-to-Stage Drop-off Rate</div>
                  <p className="text-xs text-slate-500">Compare funnel drop-off bars side-by-side with exact retention ratios.</p>
                  <div className="text-xs font-semibold text-[#155DFC] pt-1">View report →</div>
                </div>
              </div>
            ) : funnelMode === 'stages' ? (
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
                <h3 className="font-bold text-sm text-slate-900 mb-2">Lead Conversion Funnel</h3>
                {data.funnel.map((f, i) => (
                  <div key={f.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{i + 1}. {f.label}</span>
                      <span>{f.count} ({f.pct}%)</span>
                    </div>
                    <div className="h-6 bg-slate-100 rounded-lg overflow-hidden">
                      <div style={{ width: `${Math.max(4, f.pct)}%` }} className="h-full bg-gradient-to-r from-[#0B5FFF] to-[#4F46E5] rounded-lg transition-all" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
                <h3 className="font-bold text-sm text-slate-900 mb-3">Stage-to-Stage Funnel Counts</h3>
                <GroupedBarChart
                  data={data.funnel}
                  labelKey="label"
                  height={280}
                  barWidthClass="w-8 sm:w-10"
                  series={[{ key: 'count', label: 'Leads', color: '#0B5FFF' }]}
                />
              </div>
            )
          )}

          {tab === 'meta' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
              <h3 className="font-bold text-sm text-slate-900 mb-3">Meta (Facebook &amp; Instagram) Campaign Analysis</h3>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                  <tr><th className="px-3 py-2.5">Campaign</th><th className="px-3 py-2.5">Lead Form</th><th className="px-3 py-2.5">Leads</th><th className="px-3 py-2.5">Visits</th><th className="px-3 py-2.5">Sales</th><th className="px-3 py-2.5">Ad Spend</th><th className="px-3 py-2.5">CPL</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.metaCampaigns.map((c) => (
                    <tr key={c.campaign}>
                      <td className="px-3 py-3 font-semibold">{c.campaign}</td>
                      <td className="px-3 py-3">{c.form}</td>
                      <td className="px-3 py-3 font-bold text-[#155DFC]">{c.leads}</td>
                      <td className="px-3 py-3">{c.visits}</td>
                      <td className="px-3 py-3 font-bold text-emerald-600">{c.sales}</td>
                      <td className="px-3 py-3">₹{c.spend.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-3">₹{Math.round(c.spend / Math.max(1, c.leads))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
