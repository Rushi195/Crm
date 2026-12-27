import React, { useEffect, useState } from 'react';
import { IndianRupee, CheckCircle2, Receipt, X } from 'lucide-react';
import Layout from '../components/Layout';
import { api, formatINR, parseJson } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function PostSalePage() {
  const { notify } = useAuth();
  const [milestones, setMilestones] = useState([]);
  const [payModal, setPayModal] = useState(null);
  const [payMode, setPayMode] = useState('RTGS / NEFT');

  const load = async () => {
    const res = await api('/post-sale');
    setMilestones(res.milestones || []);
  };

  useEffect(() => {
    load();
  }, []);

  const recordPayment = async (e) => {
    e.preventDefault();
    const res = await api(`/post-sale/${payModal.id}/pay`, {
      method: 'POST',
      body: { amount: payModal.amount, payment_mode: payMode },
    });
    notify(`Payment recorded! Receipt: ${res.receipt}`);
    setPayModal(null);
    load();
  };

  const toggleCheck = async (unitId, currentChecklist, key) => {
    const next = { ...currentChecklist, [key]: !currentChecklist[key] };
    await api(`/post-sale/unit/${unitId}/checklist`, { method: 'PUT', body: { checklist: next } });
    notify('Possession checklist updated');
    load();
  };

  const grouped = milestones.reduce((acc, m) => {
    if (!acc[m.unit_id]) {
      acc[m.unit_id] = {
        unit_id: m.unit_id,
        building_name: m.building_name,
        unit_number: m.unit_number,
        customer_name: m.customer_name,
        customer_phone: m.customer_phone,
        agreement_value: m.agreement_value,
        checklist: parseJson(m.checklist_json, {}),
        items: [],
      };
    }
    acc[m.unit_id].items.push(m);
    return acc;
  }, {});

  const unitGroups = Object.values(grouped);

  return (
    <Layout title="Post-Sale">
      <div className="space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900">Post-Sale & Payment Milestones</h2>
            <p className="text-xs text-slate-500">Track booked units, installment schedules, receipts, and possession handover</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">{unitGroups.length} Booked Unit(s)</span>
        </div>

        {unitGroups.map((g) => {
          const totalPaid = g.items.reduce((s, m) => s + Number(m.paid_amount || 0), 0);
          const pending = Math.max(0, Number(g.agreement_value) - totalPaid);
          return (
            <div key={g.unit_id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-base text-slate-900">{g.building_name} — Unit {g.unit_number}</div>
                  <div className="text-slate-600">Buyer: <b>{g.customer_name}</b> (+91-{g.customer_phone})</div>
                </div>
                <div className="flex gap-4">
                  <div><span className="text-slate-400 block">Agreement Value</span><b className="text-sm">{formatINR(g.agreement_value)}</b></div>
                  <div><span className="text-slate-400 block">Paid</span><b className="text-sm text-emerald-600">{formatINR(totalPaid)}</b></div>
                  <div><span className="text-slate-400 block">Balance</span><b className="text-sm text-amber-600">{formatINR(pending)}</b></div>
                </div>
              </div>

              <div className="p-4 space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-500 uppercase text-[11px] border-b border-slate-100">
                      <tr>
                        <th className="py-2">Milestone</th>
                        <th className="py-2">Due Date</th>
                        <th className="py-2">Amount</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">Receipt</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {g.items.map((m) => (
                        <tr key={m.id}>
                          <td className="py-2.5 font-semibold text-slate-900">{m.title}</td>
                          <td className="py-2.5 text-slate-600">{m.due_date}</td>
                          <td className="py-2.5 font-semibold">{formatINR(m.amount)}</td>
                          <td className="py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${m.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {m.status}
                            </span>
                          </td>
                          <td className="py-2.5 text-slate-600">{m.receipt_no ? `${m.receipt_no} (${m.payment_mode})` : '—'}</td>
                          <td className="py-2.5 text-right">
                            {m.status !== 'Paid' ? (
                              <button onClick={() => setPayModal(m)} className="px-2.5 py-1 rounded bg-[#2563EB] text-white font-semibold inline-flex items-center gap-1">
                                <IndianRupee className="w-3 h-3" /> Record Payment
                              </button>
                            ) : (
                              <span className="text-emerald-600 font-semibold inline-flex items-center gap-1"><Receipt className="w-3 h-3" /> Paid {m.paid_at}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-bold text-slate-700">Possession Checklist:</span>
                  {[
                    ['kyc', 'KYC Verified'],
                    ['agreement', 'Agreement Signed'],
                    ['loanSanction', 'Bank Loan Sanction'],
                    ['possessionLetter', 'Possession Handover'],
                  ].map(([k, label]) => (
                    <label key={k} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                      <input type="checkbox" checked={Boolean(g.checklist[k])} onChange={() => toggleCheck(g.unit_id, g.checklist, k)} />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {payModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setPayModal(null)}>
          <form onSubmit={recordPayment} className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm">Record Payment Receipt</h3>
              <button type="button" onClick={() => setPayModal(null)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div><span className="text-slate-400">Milestone:</span> <b>{payModal.title}</b></div>
            <div><span className="text-slate-400">Amount Due:</span> <b className="text-blue-600">{formatINR(payModal.amount)}</b></div>
            <div>
              <label className="block font-semibold mb-1">Payment Mode</label>
              <select value={payMode} onChange={(e) => setPayMode(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                <option>RTGS / NEFT</option><option>Cheque</option><option>UPI</option><option>Home Loan Disbursement</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModal(null)} className="px-3 py-1.5 border rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Confirm Receipt</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
