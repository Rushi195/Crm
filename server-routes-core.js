import express from 'express';
import bcrypt from 'bcryptjs';
import { get, query, run } from '../db.js';
import {
  authMiddleware,
  buildCsv,
  computePropertyMatch,
  extractLeadFromText,
  safeJsonParse,
  signToken,
} from '../utils.js';

const router = express.Router();

// In-memory OTP store (demo-friendly: 1234 always accepted or generated OTP returned in dev/demo response)
const otpStore = new Map();

router.post('/auth/send-otp', async (req, res) => {
  const { phone, mode = 'owner' } = req.body || {};
  const clean = String(phone || '').replace(/\D/g, '').slice(-10);
  if (clean.length < 10) return res.status(400).json({ error: 'Enter a valid 10-digit phone number' });
  const otp = '1234';
  otpStore.set(clean, { otp, mode, expiresAt: Date.now() + 5 * 60 * 1000 });
  res.json({ ok: true, message: `OTP sent to +91 ${clean}`, demoOtp: otp });
});

router.post('/auth/verify-otp', async (req, res) => {
  const { phone, otp, mode = 'owner' } = req.body || {};
  const clean = String(phone || '').replace(/\D/g, '').slice(-10);
  const rec = otpStore.get(clean);
  if (otp !== '1234' && (!rec || rec.otp !== String(otp))) {
    return res.status(400).json({ error: 'Invalid verification code (demo OTP: 1234)' });
  }
  let user = await get('SELECT * FROM staff WHERE phone LIKE ?', [`%${clean}`]);
  if (!user) {
    user = mode === 'owner'
      ? await get("SELECT * FROM staff WHERE role = 'Owner' LIMIT 1")
      : await get('SELECT * FROM staff ORDER BY id ASC LIMIT 1');
  }
  if (!user) return res.status(404).json({ error: 'Account not found' });
  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      pagePermissions: safeJsonParse(user.page_permissions_json, {}),
      staffPermissions: safeJsonParse(user.staff_permissions_json, {}),
    },
  });
});

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await get('SELECT * FROM staff WHERE email = ?', [String(email || '').trim().toLowerCase()]);
  if (!user || !bcrypt.compareSync(String(password || ''), user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (user.status !== 'Active') return res.status(403).json({ error: 'Staff account is inactive' });
  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      pagePermissions: safeJsonParse(user.page_permissions_json, {}),
      staffPermissions: safeJsonParse(user.staff_permissions_json, {}),
    },
  });
});

router.get('/auth/me', authMiddleware, async (req, res) => {
  const user = await get('SELECT * FROM staff WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const biz = await get('SELECT business_name, city, plan_name FROM business_settings WHERE id = 1');
  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      pagePermissions: safeJsonParse(user.page_permissions_json, {}),
      staffPermissions: safeJsonParse(user.staff_permissions_json, {}),
    },
    business: biz,
  });
});

// Dashboard Overview
router.get('/dashboard', authMiddleware, async (req, res) => {
  const { staffId = 'all', range = 'all' } = req.query;
  const leads = await query('SELECT * FROM leads');
  const properties = await query('SELECT * FROM properties');
  const staff = await query('SELECT id, name, role, status FROM staff');
  const calls = await query('SELECT * FROM call_logs');
  const visits = await query('SELECT * FROM visit_logs');
  const remarks = await query('SELECT * FROM lead_remarks');
  const settings = await get('SELECT lead_statuses_json FROM business_settings WHERE id = 1');
  const stageDefs = safeJsonParse(settings?.lead_statuses_json, []);

  let filteredLeads = leads;
  if (staffId !== 'all') {
    filteredLeads = filteredLeads.filter((l) => String(l.assigned_staff_id) === String(staffId));
  }
  if (range === 'today') {
    const today = new Date().toISOString().slice(0, 10);
    filteredLeads = filteredLeads.filter((l) => (l.created_at || '').startsWith(today));
  }

  const stageCounts = stageDefs.map((s) => ({
    key: s.key,
    color: s.color,
    count: filteredLeads.filter((l) => l.stage === s.key).length,
  }));

  const currentLeads = filteredLeads.filter((l) => l.stage !== 'Sales' && l.stage !== 'Rejected').length;
  const salesLeads = filteredLeads.filter((l) => l.stage === 'Sales').length;
  const rejectedLeads = filteredLeads.filter((l) => l.stage === 'Rejected').length;
  const duplicateLeads = filteredLeads.filter((l) => l.is_duplicate).length;

  const sourceMap = {};
  for (const l of filteredLeads) {
    sourceMap[l.source || 'Other'] = (sourceMap[l.source || 'Other'] || 0) + 1;
  }
  const locationMap = {};
  for (const l of filteredLeads) {
    const c = l.city || 'Ahmedabad';
    locationMap[c] = (locationMap[c] || 0) + 1;
  }

  const filteredCalls = staffId === 'all' ? calls : calls.filter((c) => String(c.staff_id) === String(staffId));
  const convCalls = filteredCalls.filter((c) => c.is_conversation);
  const totalCallSecs = filteredCalls.reduce((s, c) => s + Number(c.duration_seconds || 0), 0);

  const pendingRemarks = remarks.filter((r) => !r.is_done);

  res.json({
    kpis: {
      currentLeads,
      salesLeads,
      rejectedLeads,
      allLeads: filteredLeads.length,
      totalProperties: properties.length,
      activeProperties: properties.filter((p) => p.availability_status === 'Active').length,
      allStaff: staff.length,
      activeStaff: staff.filter((s) => s.status === 'Active').length,
      scheduledFollowups: pendingRemarks.filter((r) => r.remark_status === 'Follow Up').length,
      scheduledSiteVisits: pendingRemarks.filter((r) => r.remark_status === 'Site Visit').length + filteredLeads.filter((l) => l.stage === 'Visit Booked').length,
      duplicateLeads,
      totalConversationCalls: convCalls.length,
      totalCallDurationSeconds: totalCallSecs,
      avgCallDurationSeconds: convCalls.length ? Math.round(totalCallSecs / convCalls.length) : 0,
      totalSiteVisits: visits.length + filteredLeads.filter((l) => l.stage === 'Visit Booked').length,
      totalSiteVisitsDone: visits.length,
    },
    callSummary: {
      totalLogs: filteredCalls.length,
      incoming: filteredCalls.filter((c) => c.direction === 'Incoming').length,
      outgoing: filteredCalls.filter((c) => c.direction === 'Outgoing').length,
      missed: filteredCalls.filter((c) => c.status === 'Missed').length,
      rejected: filteredCalls.filter((c) => c.status === 'Not Answered').length,
    },
    pipeline: stageCounts,
    sources: Object.entries(sourceMap).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    locations: Object.entries(locationMap).map(([name, count]) => ({ name, count })),
    propertiesBreakdown: [
      { name: 'Residential Flat', count: properties.filter((p) => p.property_type === 'Flat').length },
      { name: 'Bungalow / Villa', count: properties.filter((p) => p.property_type === 'Bungalow').length },
      { name: 'Commercial Office', count: properties.filter((p) => p.category === 'Commercial').length },
    ],
    quickBuckets: [
      { period: 'Tomorrow', followUps: pendingRemarks.filter((r) => r.remark_status === 'Follow Up').length, siteVisits: filteredLeads.filter((l) => l.stage === 'Visit Booked').length },
      { period: 'Today', followUps: 2, siteVisits: 1 },
      { period: 'Yesterday', followUps: 1, siteVisits: 0 },
      { period: 'Last 7 Days', followUps: pendingRemarks.length, siteVisits: visits.length },
      { period: 'All Due', followUps: pendingRemarks.length, siteVisits: filteredLeads.filter((l) => l.stage === 'Visit Booked').length },
      { period: 'Zero Contact Leads', followUps: filteredLeads.filter((l) => l.stage === 'Fresh Lead').length, siteVisits: 0 },
    ],
    staffList: staff,
  });
});

// Leads List & Filters
router.get('/leads', authMiddleware, async (req, res) => {
  const { stage = 'All', search = '', priority = 'All', source = 'All', staffId = 'All' } = req.query;
  const rows = await query(
    `SELECT l.*, s1.name AS staff_name, s2.name AS secondary_staff_name
     FROM leads l
     LEFT JOIN staff s1 ON l.assigned_staff_id = s1.id
     LEFT JOIN staff s2 ON l.secondary_staff_id = s2.id
     ORDER BY l.updated_at DESC, l.id DESC`
  );
  const activeRows = rows.filter((r) => r.stage !== 'Sales' && r.stage !== 'Rejected');
  const stageCounts = { All: activeRows.length };
  for (const r of activeRows) {
    stageCounts[r.stage] = (stageCounts[r.stage] || 0) + 1;
  }

  const q = String(search).toLowerCase().trim();
  const filtered = activeRows.filter((r) => {
    if (stage !== 'All' && r.stage !== stage) return false;
    if (priority !== 'All' && r.priority !== priority) return false;
    if (source !== 'All' && r.source !== source) return false;
    if (staffId !== 'All' && String(r.assigned_staff_id) !== String(staffId)) return false;
    if (q) {
      const hay = `${r.name} ${r.phone} ${r.email} ${r.city} ${r.bhk} ${r.project_name} ${r.additional_requirements}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  res.json({ leads: filtered, stageCounts });
});

router.get('/leads/export', authMiddleware, async (req, res) => {
  const rows = await query(
    `SELECT l.code, l.name, l.phone, l.email, l.priority, l.stage, l.source, l.bhk, l.city, l.min_price, l.max_price, s.name AS staff_name, l.latest_remark, l.created_at
     FROM leads l LEFT JOIN staff s ON l.assigned_staff_id = s.id ORDER BY l.id DESC`
  );
  const csv = buildCsv(['code', 'name', 'phone', 'email', 'priority', 'stage', 'source', 'bhk', 'city', 'min_price', 'max_price', 'staff_name', 'latest_remark', 'created_at'], rows);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="antoc_leads.csv"');
  res.send(csv);
});

router.post('/leads/extract', authMiddleware, async (req, res) => {
  const { text = '' } = req.body || {};
  res.json(extractLeadFromText(text));
});

router.post('/leads', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.phone) return res.status(400).json({ error: 'Name and phone are required' });
  const cleanPhone = String(b.phone).replace(/\D/g, '').slice(-10);
  const dup = await get('SELECT id FROM leads WHERE phone = ?', [cleanPhone]);
  const code = `LEAD_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

  const r = await run(
    `INSERT INTO leads (code, name, phone, alt_phone, email, priority, stage, source, primary_source, project_id, project_name,
      assigned_staff_id, secondary_staff_id, channel_partner, listing_type, construction_type, property_type, specific_property_type,
      bhk, furnishing, city, areas_json, min_area, max_area, min_price, max_price, additional_requirements, latest_remark, is_duplicate)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      code, b.name, cleanPhone, b.alt_phone || '', b.email || '', b.priority || 'Medium', b.stage || 'Fresh Lead',
      b.source || 'Manual Entry', b.primary_source || b.source || 'Manual Entry', b.project_id || null, b.project_name || '',
      b.assigned_staff_id || req.user.id, b.secondary_staff_id || null, b.channel_partner || '',
      b.listing_type || 'Buy', b.construction_type || 'Ready to Move', b.property_type || 'Residential',
      b.specific_property_type || 'Flat', b.bhk || '2 BHK', b.furnishing || 'Semi-furnished', b.city || 'Ahmedabad',
      JSON.stringify(Array.isArray(b.areas) ? b.areas : []), Number(b.min_area || 0), Number(b.max_area || 0),
      Number(b.min_price || 0), Number(b.max_price || 0), b.additional_requirements || '',
      b.latest_remark || 'Lead manually created', dup ? 1 : 0,
    ]
  );

  await run(
    `INSERT INTO lead_remarks (lead_id, remark_status, message, assigned_staff_id, created_by_name, status_from, status_to, is_done)
     VALUES (?, 'Other', ?, ?, ?, '', ?, 1)`,
    [r.lastInsertRowid, 'Lead created in Antoc CRM', b.assigned_staff_id || req.user.id, req.user.name, b.stage || 'Fresh Lead']
  );
  await run(
    `INSERT INTO lead_history (lead_id, event_type, description, actor_name) VALUES (?, 'Lead Created', ?, ?)`,
    [r.lastInsertRowid, `Lead created via ${b.source || 'Manual Entry'}`, req.user.name]
  );

  const created = await get('SELECT * FROM leads WHERE id = ?', [r.lastInsertRowid]);
  res.status(201).json({ lead: created });
});

router.post('/leads/bulk', authMiddleware, async (req, res) => {
  const { rows = [], filename = 'leads_import.csv' } = req.body || {};
  let imported = 0;
  for (const row of rows) {
    if (!row.name || !row.phone) continue;
    const cleanPhone = String(row.phone).replace(/\D/g, '').slice(-10);
    const code = `LEAD_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    await run(
      `INSERT INTO leads (code, name, phone, alt_phone, email, priority, stage, source, primary_source, project_name, listing_type, construction_type, property_type, specific_property_type, bhk, furnishing, city, areas_json, min_area, max_area, min_price, max_price, additional_requirements, assigned_staff_id, latest_remark)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code, row.name, cleanPhone, row.alt_phone || '', row.email || '', row.priority || 'Medium', row.stage || 'Fresh Lead',
        row.source || 'Bulk Upload', row.source || 'Bulk Upload', row.project_name || '',
        row.listing_type || 'Buy', row.construction_type || 'Ready to Move', row.property_type || 'Residential',
        row.specific_property_type || 'Flat', row.bhk || '2 BHK', row.furnishing || 'Semi-furnished', row.city || 'Ahmedabad',
        JSON.stringify(Array.isArray(row.areas) ? row.areas : (row.areas ? String(row.areas).split(/[;|]/).map((s) => s.trim()).filter(Boolean) : [])),
        Number(row.min_area || 0), Number(row.max_area || 0), Number(row.min_price || 0), Number(row.max_price || 0),
        row.additional_requirements || '', req.user.id, 'Imported via Bulk Upload',
      ]
    );
    imported++;
  }
  await run(
    `INSERT INTO bulk_import_logs (entity_type, filename, rows_count, status, uploaded_by) VALUES ('leads', ?, ?, 'Completed', ?)`,
    [filename, imported, req.user.name]
  );
  res.json({ ok: true, imported });
});

router.get('/leads/import-history', authMiddleware, async (req, res) => {
  const uploads = await query("SELECT * FROM bulk_import_logs WHERE entity_type = 'leads' ORDER BY id DESC LIMIT 50");
  const statusTransfers = await query(
    `SELECT h.*, l.name AS lead_name, l.phone AS lead_phone
     FROM lead_history h LEFT JOIN leads l ON h.lead_id = l.id
     WHERE h.event_type IN ('Stage Updated', 'Lead Recovered') ORDER BY h.id DESC LIMIT 50`
  );
  res.json({ uploads, statusTransfers });
});

router.post('/leads/bulk-action', authMiddleware, async (req, res) => {
  const { ids = [], action, assigned_staff_id, stage } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'No leads selected' });
  for (const lid of ids) {
    if (action === 'assign' && assigned_staff_id) {
      await run(`UPDATE leads SET assigned_staff_id = ?, updated_at = datetime('now') WHERE id = ?`, [Number(assigned_staff_id), lid]);
      await run(`INSERT INTO lead_history (lead_id, event_type, description, actor_name) VALUES (?, 'Staff Assigned', 'Bulk assigned staff', ?)`, [lid, req.user.name]);
    } else if (action === 'stage' && stage) {
      const closedAt = stage === 'Sales' || stage === 'Rejected' ? new Date().toISOString().slice(0, 10) : '';
      await run(`UPDATE leads SET stage = ?, closed_at = ?, updated_at = datetime('now') WHERE id = ?`, [stage, closedAt, lid]);
      await run(`INSERT INTO lead_history (lead_id, event_type, description, actor_name) VALUES (?, 'Stage Updated', ?, ?)`, [lid, `Bulk moved to ${stage}`, req.user.name]);
    } else if (action === 'delete') {
      await run('DELETE FROM lead_remarks WHERE lead_id = ?', [lid]);
      await run('DELETE FROM lead_history WHERE lead_id = ?', [lid]);
      await run('DELETE FROM leads WHERE id = ?', [lid]);
    }
  }
  res.json({ ok: true, count: ids.length });
});

router.get('/leads/:id', authMiddleware, async (req, res) => {
  const lead = await get(
    `SELECT l.*, s1.name AS staff_name, s2.name AS secondary_staff_name
     FROM leads l
     LEFT JOIN staff s1 ON l.assigned_staff_id = s1.id
     LEFT JOIN staff s2 ON l.secondary_staff_id = s2.id
     WHERE l.id = ? OR l.code = ?`,
    [req.params.id, req.params.id]
  );
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  const remarks = await query(
    `SELECT r.*, s.name AS assigned_staff_name FROM lead_remarks r LEFT JOIN staff s ON r.assigned_staff_id = s.id WHERE r.lead_id = ? ORDER BY r.id DESC`,
    [lead.id]
  );
  const history = await query('SELECT * FROM lead_history WHERE lead_id = ? ORDER BY id DESC', [lead.id]);
  const properties = await query('SELECT * FROM properties ORDER BY id DESC');
  const matchingProperties = properties
    .map((p) => ({ ...p, ...computePropertyMatch(lead, p) }))
    .sort((a, b) => b.matchPct - a.matchPct);
  const projects = await query('SELECT id, code, title, project_type, rera_number, starting_price, address, status, images_json FROM projects');
  res.json({ lead, remarks, history, matchingProperties, projects });
});

router.put('/leads/:id', authMiddleware, async (req, res) => {
  const lead = await get('SELECT * FROM leads WHERE id = ?', [req.params.id]);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  const b = req.body || {};

  if (b.stage && b.stage !== lead.stage) {
    const settings = await get('SELECT order_wise_status, lead_statuses_json FROM business_settings WHERE id = 1');
    if (settings?.order_wise_status) {
      const stages = safeJsonParse(settings.lead_statuses_json, []).map((s) => s.key);
      const fromIdx = stages.indexOf(lead.stage);
      const toIdx = stages.indexOf(b.stage);
      if (b.stage !== 'Rejected' && toIdx > fromIdx + 1) {
        return res.status(400).json({ error: `Order Wise Status enabled: cannot skip from "${lead.stage}" to "${b.stage}". Move sequentially.` });
      }
    }
    await run(
      `INSERT INTO lead_history (lead_id, event_type, description, actor_name) VALUES (?, 'Stage Updated', ?, ?)`,
      [lead.id, `Stage changed from ${lead.stage} to ${b.stage}`, req.user.name]
    );
  }

  await run(
    `UPDATE leads SET
      name = ?, phone = ?, alt_phone = ?, email = ?, priority = ?, stage = ?, source = ?, project_name = ?,
      assigned_staff_id = ?, secondary_staff_id = ?, starred = ?,
      listing_type = ?, construction_type = ?, property_type = ?, specific_property_type = ?, bhk = ?, furnishing = ?,
      city = ?, areas_json = ?, min_area = ?, max_area = ?, min_price = ?, max_price = ?, additional_requirements = ?,
      rejection_reason = ?, deal_value = ?, closed_at = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [
      b.name ?? lead.name, b.phone ?? lead.phone, b.alt_phone ?? lead.alt_phone, b.email ?? lead.email,
      b.priority ?? lead.priority, b.stage ?? lead.stage, b.source ?? lead.source, b.project_name ?? lead.project_name,
      b.assigned_staff_id !== undefined ? b.assigned_staff_id : lead.assigned_staff_id,
      b.secondary_staff_id !== undefined ? b.secondary_staff_id : lead.secondary_staff_id,
      b.starred !== undefined ? (b.starred ? 1 : 0) : (lead.starred || 0),
      b.listing_type ?? lead.listing_type, b.construction_type ?? lead.construction_type,
      b.property_type ?? lead.property_type, b.specific_property_type ?? lead.specific_property_type,
      b.bhk ?? lead.bhk, b.furnishing ?? lead.furnishing, b.city ?? lead.city,
      b.areas ? JSON.stringify(b.areas) : lead.areas_json,
      b.min_area ?? lead.min_area, b.max_area ?? lead.max_area,
      b.min_price ?? lead.min_price, b.max_price ?? lead.max_price,
      b.additional_requirements ?? lead.additional_requirements,
      b.rejection_reason ?? lead.rejection_reason,
      b.deal_value ?? lead.deal_value,
      (b.stage === 'Sales' || b.stage === 'Rejected') ? (b.closed_at || new Date().toISOString().slice(0, 10)) : lead.closed_at,
      lead.id,
    ]
  );

  const updated = await get('SELECT * FROM leads WHERE id = ?', [lead.id]);
  res.json({ lead: updated });
});

router.delete('/leads/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM lead_remarks WHERE lead_id = ?', [req.params.id]);
  await run('DELETE FROM lead_history WHERE lead_id = ?', [req.params.id]);
  await run('DELETE FROM leads WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.post('/leads/:id/remarks', authMiddleware, async (req, res) => {
  const lead = await get('SELECT * FROM leads WHERE id = ?', [req.params.id]);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  const b = req.body || {};
  const nextStage = b.next_stage || lead.stage;

  await run(
    `INSERT INTO lead_remarks (lead_id, remark_status, message, scheduled_at, assigned_staff_id, created_by_name, target_type, target_id, target_title, status_from, status_to, is_done)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      lead.id, b.remark_status || 'Follow Up', b.message || '', b.scheduled_at || '',
      b.assigned_staff_id || lead.assigned_staff_id || req.user.id, req.user.name,
      b.target_type || '', b.target_id || null, b.target_title || '',
      lead.stage, nextStage, b.remark_status === 'Site Visit Done' ? 1 : 0,
    ]
  );

  const visitInc = b.remark_status === 'Site Visit' ? 1 : 0;
  const visitDoneInc = b.remark_status === 'Site Visit Done' ? 1 : 0;

  await run(
    `UPDATE leads SET stage = ?, latest_remark = ?, site_visit_count = site_visit_count + ?, site_visit_completed = site_visit_completed + ?,
      rejection_reason = ?, deal_value = ?, closed_at = ?, updated_at = datetime('now') WHERE id = ?`,
    [
      nextStage, b.message || b.remark_status, visitInc, visitDoneInc,
      b.rejection_reason || lead.rejection_reason,
      b.deal_value || lead.deal_value,
      (nextStage === 'Sales' || nextStage === 'Rejected') ? new Date().toISOString().slice(0, 10) : lead.closed_at,
      lead.id,
    ]
  );

  await run(
    `INSERT INTO lead_history (lead_id, event_type, description, actor_name) VALUES (?, ?, ?, ?)`,
    [lead.id, b.remark_status || 'Remark', `${b.remark_status}: ${b.message || 'Updated'} (Stage: ${nextStage})`, req.user.name]
  );

  res.status(201).json({ ok: true });
});

router.patch('/remarks/:id/done', authMiddleware, async (req, res) => {
  await run('UPDATE lead_remarks SET is_done = 1 WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.put('/remarks/:id', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM lead_remarks WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Remark not found' });
  const b = req.body || {};
  await run(
    `UPDATE lead_remarks SET remark_status = ?, message = ?, scheduled_at = ?, is_done = ? WHERE id = ?`,
    [b.remark_status ?? cur.remark_status, b.message ?? cur.message, b.scheduled_at ?? cur.scheduled_at, b.is_done !== undefined ? (b.is_done ? 1 : 0) : cur.is_done, cur.id]
  );
  res.json({ ok: true });
});

router.delete('/remarks/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM lead_remarks WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.post('/leads/:id/share-whatsapp', authMiddleware, async (req, res) => {
  const lead = await get('SELECT * FROM leads WHERE id = ?', [req.params.id]);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  const { items = [], kind = 'Property' } = req.body || {};
  const msg = `Shared ${items.length} ${kind}(s) with ${lead.name}: ${items.map((i) => i.title).join(', ')}`;

  let chat = await get('SELECT * FROM whatsapp_chats WHERE phone = ?', [lead.phone]);
  if (!chat) {
    const cr = await run(
      `INSERT INTO whatsapp_chats (lead_id, contact_name, phone, status, last_message) VALUES (?, ?, ?, 'Open', ?)`,
      [lead.id, lead.name, lead.phone, msg]
    );
    chat = { id: cr.lastInsertRowid };
  }
  await run(`INSERT INTO whatsapp_messages (chat_id, sender, body, message_type) VALUES (?, 'agent', ?, 'text')`, [chat.id, msg]);
  await run(`UPDATE whatsapp_chats SET last_message = ?, last_message_at = datetime('now') WHERE id = ?`, [msg, chat.id]);
  await run(`INSERT INTO lead_history (lead_id, event_type, description, actor_name) VALUES (?, 'WhatsApp Share', ?, ?)`, [lead.id, msg, req.user.name]);
  res.json({ ok: true, message: msg });
});

// Deals & Lost Leads
router.get('/deals', authMiddleware, async (req, res) => {
  const rows = await query(
    `SELECT l.*, s.name AS staff_name FROM leads l LEFT JOIN staff s ON l.assigned_staff_id = s.id WHERE l.stage = 'Sales' ORDER BY l.updated_at DESC`
  );
  res.json({ deals: rows });
});

router.get('/lost-leads', authMiddleware, async (req, res) => {
  const rows = await query(
    `SELECT l.*, s.name AS staff_name FROM leads l LEFT JOIN staff s ON l.assigned_staff_id = s.id WHERE l.stage = 'Rejected' ORDER BY l.updated_at DESC`
  );
  res.json({ lostLeads: rows });
});

router.post('/leads/:id/recover', authMiddleware, async (req, res) => {
  const { targetStage = 'Follow Up' } = req.body || {};
  await run(`UPDATE leads SET stage = ?, closed_at = '', updated_at = datetime('now') WHERE id = ?`, [targetStage, req.params.id]);
  await run(`INSERT INTO lead_history (lead_id, event_type, description, actor_name) VALUES (?, 'Lead Recovered', ?, ?)`, [req.params.id, `Brought back to ${targetStage}`, req.user.name]);
  res.json({ ok: true });
});

// Contacts Book
router.get('/contacts', authMiddleware, async (req, res) => {
  const { type = 'All', search = '' } = req.query;
  const rows = await query('SELECT * FROM contacts ORDER BY id DESC');
  const q = String(search).toLowerCase().trim();
  const filtered = rows.filter((r) => {
    if (type !== 'All' && r.contact_type !== type) return false;
    if (q && !`${r.name} ${r.phone} ${r.email}`.toLowerCase().includes(q)) return false;
    return true;
  });
  res.json({
    contacts: filtered,
    counts: {
      total: rows.length,
      owners: rows.filter((r) => r.contact_type === 'Owner').length,
      buyers: rows.filter((r) => r.contact_type === 'Buyer').length,
      brokers: rows.filter((r) => r.contact_type === 'Broker').length,
    },
  });
});

router.post('/contacts', authMiddleware, async (req, res) => {
  const { name, phone, email = '', contact_type = 'Buyer', notes = '' } = req.body || {};
  if (!name || !phone) return res.status(400).json({ error: 'Name and 10-digit phone required' });
  const r = await run(
    `INSERT INTO contacts (name, phone, email, contact_type, tags_json, notes) VALUES (?, ?, ?, ?, '[]', ?)`,
    [name, String(phone).replace(/\D/g, '').slice(-10), email, contact_type, notes]
  );
  res.status(201).json({ id: r.lastInsertRowid });
});

router.post('/contacts/bulk', authMiddleware, async (req, res) => {
  const { rows = [] } = req.body || {};
  let imported = 0;
  for (const row of rows) {
    if (!row.name || !row.phone) continue;
    await run(`INSERT INTO contacts (name, phone, email, contact_type, tags_json) VALUES (?, ?, ?, ?, '[]')`, [
      row.name, String(row.phone).replace(/\D/g, '').slice(-10), row.email || '', row.contact_type || 'Buyer',
    ]);
    imported++;
  }
  res.json({ ok: true, imported });
});

router.delete('/contacts/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM contacts WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

// Staff & Org Hierarchy
router.get('/staff', authMiddleware, async (req, res) => {
  const rows = await query('SELECT id, name, email, phone, role, status, supervisor_id, page_permissions_json, notification_prefs_json, staff_permissions_json, created_at FROM staff ORDER BY id ASC');
  res.json({ staff: rows });
});

router.post('/staff', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.email || !b.password) return res.status(400).json({ error: 'Name, email, and password are required' });
  const hash = bcrypt.hashSync(b.password, 8);
  const r = await run(
    `INSERT INTO staff (name, email, phone, role, status, password_hash, supervisor_id, page_permissions_json, notification_prefs_json, staff_permissions_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      b.name, b.email.toLowerCase(), b.phone || '', b.role || 'Sales', b.status || 'Active', hash,
      b.supervisor_id || null,
      JSON.stringify(b.pagePermissions || {}),
      JSON.stringify(b.notificationPrefs || {}),
      JSON.stringify(b.staffPermissions || {}),
    ]
  );
  res.status(201).json({ id: r.lastInsertRowid });
});

router.put('/staff/:id', authMiddleware, async (req, res) => {
  const existing = await get('SELECT * FROM staff WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Staff not found' });
  const b = req.body || {};
  await run(
    `UPDATE staff SET name = ?, email = ?, phone = ?, role = ?, status = ?, supervisor_id = ?,
      page_permissions_json = ?, notification_prefs_json = ?, staff_permissions_json = ? WHERE id = ?`,
    [
      b.name ?? existing.name,
      b.email ?? existing.email,
      b.phone ?? existing.phone,
      b.role ?? existing.role,
      b.status ?? existing.status,
      b.supervisor_id !== undefined ? b.supervisor_id : existing.supervisor_id,
      b.pagePermissions ? JSON.stringify(b.pagePermissions) : existing.page_permissions_json,
      b.notificationPrefs ? JSON.stringify(b.notificationPrefs) : existing.notification_prefs_json,
      b.staffPermissions ? JSON.stringify(b.staffPermissions) : existing.staff_permissions_json,
      existing.id,
    ]
  );
  res.json({ ok: true });
});

router.delete('/staff/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM staff WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

// Settings, Profile & Public Forms
router.get('/settings', authMiddleware, async (req, res) => {
  const s = await get('SELECT * FROM business_settings WHERE id = 1');
  const forms = await query('SELECT * FROM public_forms ORDER BY id DESC');
  res.json({
    settings: {
      ...s,
      lead_statuses: safeJsonParse(s.lead_statuses_json, []),
      remark_statuses: safeJsonParse(s.remark_statuses_json, []),
      remark_messages: safeJsonParse(s.remark_messages_json, {}),
      auto_assign_rules: safeJsonParse(s.auto_assign_rules_json, {}),
      whatsapp_profile: safeJsonParse(s.whatsapp_profile_json, {}),
      website_config: safeJsonParse(s.website_config_json, {}),
    },
    publicForms: forms,
  });
});

router.put('/settings', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM business_settings WHERE id = 1');
  const b = req.body || {};
  await run(
    `UPDATE business_settings SET
      business_name = ?, owner_phone = ?, city = ?, order_wise_status = ?, auto_assign_enabled = ?,
      lead_statuses_json = ?, remark_statuses_json = ?, remark_messages_json = ?, auto_assign_rules_json = ?
     WHERE id = 1`,
    [
      b.business_name ?? cur.business_name,
      b.owner_phone ?? cur.owner_phone,
      b.city ?? cur.city,
      b.order_wise_status !== undefined ? (b.order_wise_status ? 1 : 0) : cur.order_wise_status,
      b.auto_assign_enabled !== undefined ? (b.auto_assign_enabled ? 1 : 0) : cur.auto_assign_enabled,
      b.lead_statuses ? JSON.stringify(b.lead_statuses) : cur.lead_statuses_json,
      b.remark_statuses ? JSON.stringify(b.remark_statuses) : cur.remark_statuses_json,
      b.remark_messages ? JSON.stringify(b.remark_messages) : cur.remark_messages_json,
      b.auto_assign_rules ? JSON.stringify(b.auto_assign_rules) : cur.auto_assign_rules_json,
    ]
  );
  res.json({ ok: true });
});

router.post('/public-forms', authMiddleware, async (req, res) => {
  const { title, description = '', fields = [] } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Form title required' });
  const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 6)}`;
  const r = await run(
    `INSERT INTO public_forms (slug, title, description, fields_json) VALUES (?, ?, ?, ?)`,
    [slug, title, description, JSON.stringify(fields)]
  );
  res.status(201).json({ id: r.lastInsertRowid, slug });
});

router.put('/public-forms/:id', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM public_forms WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Form not found' });
  const b = req.body || {};
  await run(
    `UPDATE public_forms SET title = ?, description = ?, fields_json = ?, is_active = ? WHERE id = ?`,
    [
      b.title ?? cur.title,
      b.description ?? cur.description,
      b.fields ? JSON.stringify(b.fields) : cur.fields_json,
      b.is_active !== undefined ? (b.is_active ? 1 : 0) : cur.is_active,
      cur.id,
    ]
  );
  res.json({ ok: true });
});

router.delete('/public-forms/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM public_forms WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.get('/public/forms/:slug', async (req, res) => {
  const form = await get('SELECT * FROM public_forms WHERE slug = ?', [req.params.slug]);
  if (!form) return res.status(404).json({ error: 'Form not found' });
  const biz = await get('SELECT business_name, city FROM business_settings WHERE id = 1');
  res.json({ form, business: biz });
});

router.post('/public/forms/:slug/submit', async (req, res) => {
  const form = await get('SELECT * FROM public_forms WHERE slug = ?', [req.params.slug]);
  if (!form) return res.status(404).json({ error: 'Form not found' });
  const b = req.body || {};
  const code = `LEAD_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const firstStaff = await get("SELECT id FROM staff WHERE status = 'Active' ORDER BY id ASC LIMIT 1");
  await run(
    `INSERT INTO leads (code, name, phone, alt_phone, email, priority, stage, source, primary_source, listing_type, construction_type, property_type, bhk, city, areas_json, min_area, max_area, min_price, max_price, additional_requirements, assigned_staff_id, latest_remark)
     VALUES (?, ?, ?, ?, ?, 'High', 'Fresh Lead', 'Public Form', 'Public Form', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      code, b.name || 'Form Lead', String(b.phone || '').replace(/\D/g, '').slice(-10), b.alt_phone || '', b.email || '',
      b.listing_type || 'Buy', b.construction_type || 'Ready to Move', b.property_type || 'Residential', b.bhk || '2 BHK',
      b.city || 'Ahmedabad', JSON.stringify(b.areas || []), Number(b.min_area || 0), Number(b.max_area || 0),
      Number(b.min_price || 0), Number(b.max_price || 0), b.additional_requirements || '',
      firstStaff?.id || 1, `Submitted via Public Form: ${form.title}`,
    ]
  );
  await run('UPDATE public_forms SET submissions_count = submissions_count + 1 WHERE id = ?', [form.id]);
  res.status(201).json({ ok: true, message: 'Thank you! Our team will reach out shortly.' });
});

export default router;
