import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, UserCheck, UserPlus, UserX, Building2, CheckCircle2, Calendar, MapPin,
  Copy, PhoneCall, Clock, Printer, Plus, SlidersHorizontal, Info, BarChart2, Phone
} from 'lucide-react';
import Layout from '../components/Layout';
import { PipelineFunnelStrip, SankeyFlowCard } from '../components/Charts';
import { api, formatDuration } from '../lib/api';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [staffId, setStaffId] = useState('all');
  const [range, setRange] = useState('all');
  const [metricTab, setMetricTab] = useState('leads'); // 'leads' | 'properties' | 'locations' | 'calls'
  const [showQuickDrawer, setShowQuickDrawer] = useState(false);

  const load = async () => {
    const res = await api(`/dashboard?staffId=${staffId}&range=${range}`);
    setData(res);
  };

  useEffect(() => {
    load();
  }, [staffId, range]);

  if (!data) {
    return (
      <Layout title="Dashboard">
        <div className="py-20 text-center text-slate-400 text-sm">Loading dashboard metrics...</div>
      </Layout>
    );
  }

  const { kpis, callSummary, pipeline, sources, locations, propertiesBreakdown, quickBuckets, staffList } = data;

  const KpiCard = ({ label, value, icon: Icon, color = 'text-blue-600', bg = 'bg-blue-50', tip, onClick }) => (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl border border-slate-200/90 p-4 hover:shadow-xs transition relative ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className={`w-7 h-7 rounded-lg ${bg} ${color} flex items-center justify-center`}>
          <Icon className="w-4 h-4" />
        </div>
        <span title={tip || label} className="text-slate-400 hover:text-slate-600">
          <Info className="w-3.5 h-3.5" />
        </span>
      </div>
      <div className="text-2xl font-bold text-slate-900 tracking-tight">{Number(value || 0).toLocaleString('en-IN')}</div>
      <div className="text-xs text-slate-500 mt-0.5 font-medium">{label}</div>
    </div>
  );

  return (
    <Layout title="Dashboard">
      <div className="space-y-6">
        {/* Top Bar matching 1080p video */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Business Overview</h2>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <select
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg outline-none min-w-[130px]"
            >
              <option value="all">All Staff</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg outline-none min-w-[120px]"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
            </select>
            <button
              onClick={() => setShowQuickDrawer(true)}
              className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
              title="Quick Actions & Print"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Leads Management */}
        <section>
          <h3 className="text-xs font-semibold text-slate-700 mb-2.5">Leads Management</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <KpiCard label="Current Leads" value={kpis.currentLeads} icon={UserCheck} color="text-cyan-600" bg="bg-cyan-50" tip="Active open leads in pipeline" onClick={() => navigate('/dashboard/realestate-leads')} />
            <KpiCard label="Deals" value={kpis.salesLeads} icon={UserPlus} color="text-emerald-600" bg="bg-emerald-50" tip="Leads converted to Sales" onClick={() => navigate('/dashboard/deals')} />
            <KpiCard label="Lost Leads" value={kpis.rejectedLeads} icon={UserX} color="text-rose-600" bg="bg-rose-50" tip="Rejected / lost leads" onClick={() => navigate('/dashboard/lost-leads')} />
            <KpiCard label="All Leads" value={kpis.allLeads} icon={Users} color="text-indigo-600" bg="bg-indigo-50" tip="Total leads across all stages" onClick={() => navigate('/dashboard/realestate-leads')} />
          </div>
        </section>

        {/* Sales Pipeline Chevron Strip */}
        <section className="bg-white rounded-xl border border-slate-200/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#155DFC] flex items-center justify-center">
                <BarChart2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Sales Pipeline</h3>
                <p className="text-xs text-slate-500">Status overview across all stages</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> {kpis.allLeads} leads
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700">
                <span className="w-1.5 h-1.5 rounded-full bg-[#155DFC]" /> {pipeline.length} stages
              </span>
            </div>
          </div>
          <PipelineFunnelStrip pipeline={pipeline} onStageClick={(st) => navigate(`/dashboard/realestate-leads?stage=${encodeURIComponent(st)}`)} />
        </section>

        {/* Overview Row (Scheduled Follow-ups, Site Visits, Duplicate Leads) */}
        <section>
          <h3 className="text-xs font-semibold text-slate-700 mb-2.5">Overview</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <KpiCard label="Scheduled Follow-ups" value={kpis.scheduledFollowups} icon={Calendar} color="text-blue-600" bg="bg-blue-50" />
            <KpiCard label="Scheduled Site Visits" value={kpis.scheduledSiteVisits} icon={MapPin} color="text-indigo-600" bg="bg-indigo-50" onClick={() => navigate('/dashboard/visit-reporting')} />
            <KpiCard label="Duplicate Leads" value={kpis.duplicateLeads} icon={Copy} color="text-purple-600" bg="bg-purple-50" />
          </div>
        </section>

        {/* Quick Site Visits & Follow Ups Table (Exact layout from 1080p video) */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-700">Quick Site Visits &amp; Follow Ups</h3>
          <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Period</th>
                  <th className="px-5 py-3 text-right">
                    <span className="inline-flex items-center gap-1">Follow Up <Info className="w-3 h-3" /></span>
                  </th>
                  <th className="px-5 py-3 text-right">
                    <span className="inline-flex items-center gap-1">Site Visit <Info className="w-3 h-3" /></span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quickBuckets.map((b) => (
                  <tr key={b.period} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-800">{b.period}</td>
                    <td className="px-5 py-3 text-right">
                      <button onClick={() => navigate('/dashboard/realestate-leads')} className="font-semibold text-[#155DFC] hover:underline">
                        {b.followUps}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button onClick={() => navigate('/dashboard/visit-reporting')} className="font-semibold text-[#155DFC] hover:underline">
                        {b.siteVisits}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Properties, Team & Activities Overview */}
        <section>
          <h3 className="text-xs font-semibold text-slate-700 mb-2.5">Properties, Team &amp; Engagement</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
            <KpiCard label="Total Properties" value={kpis.totalProperties} icon={Building2} color="text-indigo-600" bg="bg-indigo-50" onClick={() => navigate('/dashboard/properties')} />
            <KpiCard label="Active Properties" value={kpis.activeProperties} icon={CheckCircle2} color="text-emerald-600" bg="bg-emerald-50" onClick={() => navigate('/dashboard/properties')} />
            <KpiCard label="All Staff Members" value={kpis.allStaff} icon={Users} color="text-slate-700" bg="bg-slate-100" onClick={() => navigate('/dashboard/staff')} />
            <KpiCard label="Active Staff" value={kpis.activeStaff} icon={Users} color="text-emerald-600" bg="bg-emerald-50" onClick={() => navigate('/dashboard/staff')} />
            <KpiCard label="Conversation Calls" value={kpis.totalConversationCalls} icon={PhoneCall} color="text-purple-600" bg="bg-purple-50" onClick={() => navigate('/dashboard/call-reporting')} />
            <KpiCard label="Total Site Visits" value={kpis.totalSiteVisits} icon={MapPin} color="text-teal-600" bg="bg-teal-50" onClick={() => navigate('/dashboard/visit-reporting')} />
            <KpiCard label="Site Visits Done" value={kpis.totalSiteVisitsDone} icon={CheckCircle2} color="text-emerald-600" bg="bg-emerald-50" onClick={() => navigate('/dashboard/visit-reporting')} />
          </div>
        </section>

        {/* Metrics Tabbed Section (Leads / Properties / Locations / Calls) */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-700">Metrics</h3>
          <div className="bg-white rounded-xl border border-slate-200/90 p-5">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3 mb-4">
              {[
                { key: 'leads', label: 'Leads', icon: Users },
                { key: 'properties', label: 'Properties', icon: Building2 },
                { key: 'locations', label: 'Locations', icon: MapPin },
                { key: 'calls', label: 'Calls', icon: Phone },
              ].map((t) => {
                const Icon = t.icon;
                const active = metricTab === t.key;
                return (
                  <button
                    key={t.key}
                    onClick={() => setMetricTab(t.key)}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      active ? 'bg-blue-50 text-[#155DFC]' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {t.label}
                  </button>
                );
              })}
            </div>

            {metricTab === 'leads' && (
              <div className="grid lg:grid-cols-2 gap-6 items-start">
                <div className="p-4 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-500 font-medium">Total Leads</span>
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                  <div className="text-3xl font-bold text-slate-900 mb-3">{kpis.allLeads}</div>
                  <div className="space-y-1.5 max-h-52 overflow-y-auto pr-2">
                    {sources.map((s) => (
                      <div key={s.name} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50">
                        <span className="font-medium text-slate-700">{s.name}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-800">{s.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-800">Lead Flow</span>
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                  <SankeyFlowCard total={kpis.allLeads} current={kpis.currentLeads} rejected={kpis.rejectedLeads} sales={kpis.salesLeads} />
                </div>
              </div>
            )}

            {metricTab === 'calls' && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="text-xs text-slate-500">Total Conversation Calls</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{kpis.totalConversationCalls}</div>
                    <div className="text-[11px] text-slate-400">Answered + Dialed calls</div>
                  </div>
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="text-xs text-slate-500">Total Call Duration</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{formatDuration(kpis.totalCallDurationSeconds)}</div>
                    <div className="text-[11px] text-slate-400">All calls combined</div>
                  </div>
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="text-xs text-slate-500">Avg Conversation Duration</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{formatDuration(kpis.avgCallDurationSeconds)}</div>
                    <div className="text-[11px] text-slate-400">Per call average</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-blue-50 text-blue-800 flex justify-between"><span>Total Call Logs</span><b>{callSummary.totalLogs}</b></div>
                  <div className="p-3 rounded-lg bg-emerald-50 text-emerald-800 flex justify-between"><span>Incoming Calls</span><b>{callSummary.incoming}</b></div>
                  <div className="p-3 rounded-lg bg-amber-50 text-amber-800 flex justify-between"><span>Missed Calls</span><b>{callSummary.missed}</b></div>
                  <div className="p-3 rounded-lg bg-red-50 text-red-800 flex justify-between"><span>Not Answered</span><b>{callSummary.rejected}</b></div>
                </div>
              </div>
            )}

            {metricTab === 'properties' && (
              <div className="grid sm:grid-cols-3 gap-4">
                {propertiesBreakdown.map((p) => (
                  <div key={p.name} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">{p.name}</span>
                    <span className="text-xl font-bold text-[#155DFC]">{p.count}</span>
                  </div>
                ))}
              </div>
            )}

            {metricTab === 'locations' && (
              <div className="grid sm:grid-cols-3 gap-4">
                {locations.map((l) => (
                  <div key={l.name} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">{l.name}</span>
                    <span className="text-xl font-bold text-[#4F46E5]">{l.count} leads</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Quick Actions Slide-Over Drawer */}
      {showQuickDrawer && (
        <div className="fixed inset-0 z-50 bg-black/30 flex justify-end" onClick={() => setShowQuickDrawer(false)}>
          <div className="w-80 bg-white h-full shadow-2xl p-5 flex flex-col justify-between" onClick={(e) => e.stopPropagation()}>
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900">Quick Actions</h3>
                <button onClick={() => setShowQuickDrawer(false)} className="text-xs text-slate-400">Close</button>
              </div>
              <div className="mt-4 space-y-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase">Quick Followups</div>
                {quickBuckets.map((b) => (
                  <div key={b.period} className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 text-xs">
                    <span className="font-medium">{b.period}</span>
                    <span className="w-6 h-6 rounded-full bg-[#155DFC] text-white font-bold flex items-center justify-center">{b.followUps}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Quick Add &amp; Export</div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => navigate('/dashboard/realestate-leads')} className="py-2 rounded-lg bg-[#155DFC] text-white text-xs font-semibold flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" /> Lead</button>
                <button onClick={() => navigate('/dashboard/properties')} className="py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" /> Property</button>
                <button onClick={() => navigate('/dashboard/visit-reporting')} className="py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1"><Clock className="w-3.5 h-3.5" /> Visit Done</button>
                <button onClick={() => { setShowQuickDrawer(false); window.print(); }} className="py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1"><Printer className="w-3.5 h-3.5" /> Print</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
