import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { get, query, run } from '../db.js';
import { authMiddleware, buildCsv, extractLeadFromText, extractPropertyFromText, safeJsonParse } from '../utils.js';
import { INTEGRATION_CATALOG } from '../integrationsCatalog.js';

const router = express.Router();

const uploadDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`),
});
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } });

// File upload helper
router.post('/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/${req.file.filename}`, name: req.file.originalname, size: req.file.size });
});

// ================= WHATSAPP SUITE =================
router.get('/whatsapp/overview', authMiddleware, async (req, res) => {
  const settings = await get('SELECT whatsapp_profile_json, whatsapp_credits FROM business_settings WHERE id = 1');
  const chats = await query('SELECT * FROM whatsapp_chats');
  const msgs = await query('SELECT * FROM whatsapp_messages');
  const templates = await query('SELECT * FROM whatsapp_templates');
  const broadcasts = await query('SELECT * FROM whatsapp_broadcasts');
  const transactions = await query('SELECT * FROM whatsapp_transactions ORDER BY id DESC');

  const sent = msgs.filter((m) => m.sender === 'agent').length;
  const received = msgs.filter((m) => m.sender === 'customer').length;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'];
  const chart = days.map((d, i) => ({
    day: d,
    sent: i === 6 ? sent + 45 : 65 + ((i * 23) % 60),
    received: i === 6 ? received + 3 : 4 + ((i * 7) % 12),
  }));

  res.json({
    profile: safeJsonParse(settings?.whatsapp_profile_json, {}),
    credits: Number(settings?.whatsapp_credits || 0),
    today: { sent: sent + 46, received: received + 2, broadcasts: broadcasts.length, total: sent + received + 48 },
    counts: { activeChats: chats.length, templates: templates.length, broadcasts: broadcasts.length },
    chart,
    transactions,
  });
});

router.get('/whatsapp/chats', authMiddleware, async (req, res) => {
  const chats = await query('SELECT * FROM whatsapp_chats ORDER BY last_message_at DESC, id DESC');
  res.json({ chats });
});

router.get('/whatsapp/chats/:id/messages', authMiddleware, async (req, res) => {
  await run('UPDATE whatsapp_chats SET unread_count = 0 WHERE id = ?', [req.params.id]);
  const messages = await query('SELECT * FROM whatsapp_messages WHERE chat_id = ? ORDER BY id ASC', [req.params.id]);
  res.json({ messages });
});

router.post('/whatsapp/chats/:id/messages', authMiddleware, async (req, res) => {
  const chat = await get('SELECT * FROM whatsapp_chats WHERE id = ?', [req.params.id]);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });
  const { body, message_type = 'text', template_name = '' } = req.body || {};
  if (!body) return res.status(400).json({ error: 'Message body required' });

  await run(
    `INSERT INTO whatsapp_messages (chat_id, sender, body, message_type, template_name) VALUES (?, 'agent', ?, ?, ?)`,
    [chat.id, body, message_type, template_name]
  );
  await run(`UPDATE whatsapp_chats SET last_message = ?, last_message_at = datetime('now') WHERE id = ?`, [body, chat.id]);
  res.status(201).json({ ok: true });
});

function matchKeywordRule(body, cfg) {
  const text = String(body || '').toLowerCase();
  if (cfg?.mode === 'any') return true;
  const kws = Array.isArray(cfg?.keywords) ? cfg.keywords : [];
  if (kws.length === 0) return true;
  const checkOne = (kw) => {
    const val = (typeof kw === 'object' ? kw.value : kw) || '';
    const v = String(val).trim().toLowerCase();
    if (!v) return false;
    const op = typeof kw === 'object' ? (kw.operator || 'Contains') : 'Contains';
    if (op === 'Exact match' || op === 'Equals') return text.trim() === v;
    if (op === 'Starts with') return text.trim().startsWith(v);
    return text.includes(v);
  };
  return cfg?.matchType === 'all' ? kws.every(checkOne) : kws.some(checkOne);
}

router.post('/whatsapp/chats/:id/simulate-incoming', authMiddleware, async (req, res) => {
  const chat = await get('SELECT * FROM whatsapp_chats WHERE id = ?', [req.params.id]);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });
  const { body = 'Hi, please share price and location details' } = req.body || {};
  await run(`INSERT INTO whatsapp_messages (chat_id, sender, body, message_type) VALUES (?, 'customer', ?, 'text')`, [chat.id, body]);

  // Keyword flows take precedence over "Any message" flows
  const autos = await query("SELECT * FROM whatsapp_automations WHERE category = 'Incoming' AND is_active = 1 ORDER BY id DESC");
  const sorted = [
    ...autos.filter((a) => safeJsonParse(a.trigger_config_json, {}).mode !== 'any'),
    ...autos.filter((a) => safeJsonParse(a.trigger_config_json, {}).mode === 'any'),
  ];
  let autoReply = '';
  for (const a of sorted) {
    const cfg = safeJsonParse(a.trigger_config_json, {});
    if (matchKeywordRule(body, cfg)) {
      const flow = safeJsonParse(a.flow_json, {});
      const firstNode = (flow.nodes || [])[0];
      autoReply = firstNode?.text || `Auto-reply (${a.name}): Thanks for reaching out! How can we help with your property search?`;
      await run('UPDATE whatsapp_automations SET runs_count = runs_count + 1, done_count = done_count + 1 WHERE id = ?', [a.id]);
      break;
    }
  }
  if (autoReply) {
    await run(`INSERT INTO whatsapp_messages (chat_id, sender, body, message_type) VALUES (?, 'agent', ?, 'automation')`, [chat.id, autoReply]);
  }
  await run(`UPDATE whatsapp_chats SET last_message = ?, unread_count = unread_count + 1, last_message_at = datetime('now') WHERE id = ?`, [autoReply || body, chat.id]);
  res.json({ ok: true, autoReply });
});

router.get('/whatsapp/templates', authMiddleware, async (req, res) => {
  const templates = await query('SELECT * FROM whatsapp_templates ORDER BY id DESC');
  res.json({ templates });
});

router.post('/whatsapp/templates', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.body_text) return res.status(400).json({ error: 'Template name and body are required' });
  const slug = b.name.toLowerCase().replace(/[^a-z0-9_]+/g, '_');
  const r = await run(
    `INSERT INTO whatsapp_templates (name, category, language, header_type, header_text, header_media_url, header_media_name, header_media_size, body_text, footer_text, buttons_json, vertical, sample_vars_json, quality, status, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Approved', datetime('now'))`,
    [
      slug, b.category || 'MARKETING', b.language || 'en', b.header_type || 'None', b.header_text || '',
      b.header_media_url || '', b.header_media_name || '', b.header_media_size || '',
      b.body_text, b.footer_text || '', JSON.stringify(b.buttons || []), b.vertical || 'Other',
      JSON.stringify(b.sample_vars || {}), b.quality || 'HIGH',
    ]
  );
  res.status(201).json({ id: r.lastInsertRowid, name: slug });
});

router.put('/whatsapp/templates/:id', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM whatsapp_templates WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Template not found' });
  const b = req.body || {};
  const nextName = b.name ? b.name.toLowerCase().replace(/[^a-z0-9_]+/g, '_') : cur.name;
  await run(
    `UPDATE whatsapp_templates SET name = ?, category = ?, language = ?, header_type = ?, header_text = ?, header_media_url = ?, header_media_name = ?, header_media_size = ?, body_text = ?, footer_text = ?, buttons_json = ?, vertical = ?, sample_vars_json = ?, updated_at = datetime('now') WHERE id = ?`,
    [
      nextName,
      b.category ?? cur.category, b.language ?? cur.language, b.header_type ?? cur.header_type,
      b.header_text ?? cur.header_text,
      b.header_media_url ?? cur.header_media_url ?? '',
      b.header_media_name ?? cur.header_media_name ?? '',
      b.header_media_size ?? cur.header_media_size ?? '',
      b.body_text ?? cur.body_text, b.footer_text ?? cur.footer_text,
      b.buttons ? JSON.stringify(b.buttons) : cur.buttons_json,
      b.vertical ?? cur.vertical ?? 'Other',
      b.sample_vars ? JSON.stringify(b.sample_vars) : (cur.sample_vars_json || '{}'),
      cur.id,
    ]
  );
  res.json({ ok: true });
});

router.post('/whatsapp/templates/rewrite', authMiddleware, async (req, res) => {
  const { body_text = '', category = 'Marketing' } = req.body || {};
  const vars = Array.from(new Set(String(body_text).match(/\{\{\d+\}\}/g) || []));
  const samplePool = ['Rahul Sharma', 'Antoc Skyview Residency', 'SG Highway, Ahmedabad', '3 BHK Luxury Flat', '₹1.15 Cr', 'Today 4:00 PM'];
  const sample_vars = {};
  vars.forEach((v, idx) => {
    const key = v.replace(/[{}]/g, '');
    sample_vars[key] = samplePool[idx % samplePool.length];
  });
  const rewritten = body_text.trim()
    ? body_text.trim().replace(/\s+\n/g, '\n')
    : '🏡 *{{1}} — New Project Launch!*\n\nDiscover your dream home with {{2}}!\n\n📍 Location: {{3}}\n🏠 Property Type: {{4}}\n💰 Starting Price: {{5}}\n\nReply *INTERESTED* to know more!';
  res.json({ body_text: rewritten, sample_vars, tone: category });
});

router.post('/whatsapp/templates/analytics', authMiddleware, async (req, res) => {
  const { templateA = '', templateB = '', product = 'Cloud API', range = '30 days' } = req.body || {};
  const mult = range === '7 days' ? 0.3 : range === '90 days' ? 2.6 : 1;
  const statsFor = (name, offset) => {
    if (!name) return null;
    const seed = name.split('').reduce((s, c) => s + c.charCodeAt(0), 0) + offset;
    const sent = Math.round((420 + (seed % 580)) * mult);
    const delivered = Math.round(sent * (0.93 + ((seed % 5) * 0.01)));
    const read = Math.round(delivered * (0.72 + ((seed % 18) * 0.01)));
    const replied = Math.round(read * (0.19 + ((seed % 14) * 0.01)));
    return {
      name,
      product,
      range,
      sent,
      delivered,
      read,
      replied,
      readRate: Math.round((read / Math.max(delivered, 1)) * 100),
      replyRate: Math.round((replied / Math.max(sent, 1)) * 100),
    };
  };
  res.json({ primary: statsFor(templateA, 11), secondary: statsFor(templateB, 37) });
});

router.post('/whatsapp/templates/from-text', authMiddleware, async (req, res) => {
  const { prompt = '' } = req.body || {};
  const clean = prompt.trim() || 'New residential project launch with 2 BHK and 3 BHK flats';
  res.json({
    name: clean.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 28).replace(/^_|_$/g, '') || 'real_estate_offer',
    category: /otp|remind|visit|confirm/i.test(clean) ? 'Utility' : 'Marketing',
    header_type: 'Text',
    header_text: 'Exclusive Real Estate Update',
    body_text: `Hello {{1}}!\n\n${clean}\n\nExplore {{2}} floor plans, RERA details & book your site visit today.`,
    footer_text: 'Reply STOP to opt out',
    buttons: [{ type: 'QUICK_REPLY', text: 'Book Site Visit' }, { type: 'QUICK_REPLY', text: 'Get Brochure' }],
  });
});

router.put('/whatsapp/profile', authMiddleware, async (req, res) => {
  const cur = await get('SELECT whatsapp_profile_json FROM business_settings WHERE id = 1');
  const existing = safeJsonParse(cur?.whatsapp_profile_json, {});
  const next = { ...existing, ...(req.body || {}) };
  await run('UPDATE business_settings SET whatsapp_profile_json = ? WHERE id = 1', [JSON.stringify(next)]);
  res.json({ ok: true, profile: next });
});

router.delete('/whatsapp/templates/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM whatsapp_templates WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.get('/whatsapp/broadcasts', authMiddleware, async (req, res) => {
  const broadcasts = await query('SELECT * FROM whatsapp_broadcasts ORDER BY id DESC');
  res.json({ broadcasts });
});

router.post('/whatsapp/broadcasts', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.template_name) return res.status(400).json({ error: 'Broadcast name and template required' });
  const total = Math.max(Number(b.recipients_count || 1), 1);
  const sent = b.scheduled_at ? 0 : Math.max(1, Math.round(total * 0.94));
  const failed = b.scheduled_at ? 0 : total - sent;
  const status = b.scheduled_at ? 'Scheduled' : failed > 0 ? 'Partial' : 'Completed';
  const r = await run(
    `INSERT INTO whatsapp_broadcasts (name, template_id, template_name, recipients_count, sent_count, failed_count, status, scheduled_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [b.name, b.template_id || null, b.template_name, total, sent, failed, status, b.scheduled_at || '']
  );

  if (!b.scheduled_at) {
    const cost = Math.round(sent * 0.85 * 100) / 100;
    const cur = await get('SELECT whatsapp_credits FROM business_settings WHERE id = 1');
    const nextBal = Math.max(0, Math.round((Number(cur?.whatsapp_credits || 0) - cost) * 100) / 100);
    await run('UPDATE business_settings SET whatsapp_credits = ? WHERE id = 1', [nextBal]);
    await run(`INSERT INTO whatsapp_transactions (description, amount, tx_type, balance_after) VALUES (?, ?, 'debit', ?)`, [
      `Broadcast: ${b.name} (${sent} msgs)`, cost, nextBal,
    ]);
  }
  res.status(201).json({ id: r.lastInsertRowid });
});

router.get('/whatsapp/automations', authMiddleware, async (req, res) => {
  const rows = await query('SELECT * FROM whatsapp_automations ORDER BY id DESC');
  res.json({ automations: rows });
});

router.post('/whatsapp/automations', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.category) return res.status(400).json({ error: 'Name and category required' });
  const r = await run(
    `INSERT INTO whatsapp_automations (name, category, trigger_type, trigger_config_json, flow_json, runs_mode, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      b.name, b.category, b.trigger_type || 'keyword_match',
      JSON.stringify(b.trigger_config || {}),
      JSON.stringify(b.flow || { nodes: [{ id: 'n1', type: 'send_message', label: 'Send Message', text: b.first_reply || 'Welcome! How can I help you today?', x: 180, y: 160 }], edges: [] }),
      b.runs_mode || 'Every time', b.is_active !== undefined ? (b.is_active ? 1 : 0) : 1,
    ]
  );
  res.status(201).json({ id: r.lastInsertRowid });
});

router.put('/whatsapp/automations/:id', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM whatsapp_automations WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Automation not found' });
  const b = req.body || {};
  await run(
    `UPDATE whatsapp_automations SET name = ?, category = ?, trigger_type = ?, trigger_config_json = ?, flow_json = ?, runs_mode = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`,
    [
      b.name ?? cur.name,
      b.category ?? cur.category,
      b.trigger_type ?? cur.trigger_type,
      b.trigger_config ? JSON.stringify(b.trigger_config) : cur.trigger_config_json,
      b.flow ? JSON.stringify(b.flow) : cur.flow_json,
      b.runs_mode ?? cur.runs_mode,
      b.is_active !== undefined ? (b.is_active ? 1 : 0) : cur.is_active,
      cur.id,
    ]
  );
  res.json({ ok: true });
});

router.post('/whatsapp/automations/:id/duplicate', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM whatsapp_automations WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Automation not found' });
  const r = await run(
    `INSERT INTO whatsapp_automations (name, category, trigger_type, trigger_config_json, flow_json, runs_mode, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 0)`,
    [`${cur.name} (Copy)`, cur.category, cur.trigger_type, cur.trigger_config_json, cur.flow_json, cur.runs_mode]
  );
  res.status(201).json({ id: r.lastInsertRowid });
});

router.post('/whatsapp/automations/:id/test-run', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM whatsapp_automations WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Automation not found' });
  const flow = safeJsonParse(cur.flow_json, { nodes: [] });
  const cfg = safeJsonParse(cur.trigger_config_json, {});
  const nextRuns = Number(cur.runs_count || 0) + 1;
  const nextDone = Number(cur.done_count || 0) + 1;
  await run("UPDATE whatsapp_automations SET runs_count = ?, done_count = ?, updated_at = datetime('now') WHERE id = ?", [nextRuns, nextDone, cur.id]);
  res.json({
    ok: true,
    runs_count: nextRuns,
    done_count: nextDone,
    executedSteps: (flow.nodes || []).length,
    summary: `Simulated ${cur.category} automation "${cur.name}" successfully (${cfg.fallbackTemplate || cfg.leadTemplate || (flow.nodes?.[0]?.label) || 'Triggered'}).`,
  });
});

router.delete('/whatsapp/automations/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM whatsapp_automations WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.post('/whatsapp/automations/from-text', authMiddleware, async (req, res) => {
  const { prompt = '' } = req.body || {};
  const clean = prompt.trim() || 'Qualify real estate buyer by BHK and budget';
  const flow = {
    nodes: [
      { id: 'n1', type: 'set_buttons', label: 'Set Buttons', text: `Welcome! Regarding "${clean.slice(0, 45)}", which property type interests you?`, buttons: ['Residential Flat', 'Commercial', 'Bungalow'], x: 120, y: 160 },
      { id: 'n2', type: 'set_question', label: 'Set Question', text: 'What is your preferred budget range (e.g., 60L - 1.2 Cr)?', x: 420, y: 120 },
      { id: 'n3', type: 'save_data', label: 'Save Data', text: 'Save buyer budget & preference to CRM Lead', x: 700, y: 120 },
      { id: 'n4', type: 'template_message', label: 'Template Message', text: 'Thank you! Sharing matching verified listings & booking your site visit.', x: 960, y: 120 },
    ],
    edges: [
      { from: 'n1', to: 'n2', condition: 'Any' },
      { from: 'n2', to: 'n3' },
      { from: 'n3', to: 'n4' },
    ],
  };
  res.json({ flow });
});

router.post('/whatsapp/billing/topup', authMiddleware, async (req, res) => {
  const amt = Math.max(100, Number(req.body?.amount || 1000));
  const cur = await get('SELECT whatsapp_credits FROM business_settings WHERE id = 1');
  const nextBal = Math.round((Number(cur?.whatsapp_credits || 0) + amt) * 100) / 100;
  await run('UPDATE business_settings SET whatsapp_credits = ? WHERE id = 1', [nextBal]);
  await run(`INSERT INTO whatsapp_transactions (description, amount, tx_type, balance_after) VALUES (?, ?, 'credit', ?)`, [
    'Wallet Credits Recharge', amt, nextBal,
  ]);
  res.json({ credits: nextBal });
});

// ================= REPORTS & ANALYTICS =================
router.get('/reports/summary', authMiddleware, async (req, res) => {
  const {
    staff = 'all', source = 'all', primarySource = 'all', priority = 'all',
    stage = 'all', leadStatus = 'all', time = 'all', customFrom = '', customTo = '', formId = 'all',
    momentumPeriod = 'By day', fromStage = 'all', toStage = 'all',
    callType = 'all', callStatus = 'all', beforeStage = 'all', afterStage = 'all', minDur = '0'
  } = req.query;

  const leadsRaw = await query('SELECT l.*, s.name AS staff_name FROM leads l LEFT JOIN staff s ON l.assigned_staff_id = s.id');
  const staffList = await query('SELECT id, name, role FROM staff');
  const callsRaw = await query('SELECT * FROM call_logs');
  const visits = await query('SELECT * FROM visit_logs');
  const remarks = await query('SELECT * FROM lead_remarks');
  const settings = await get('SELECT lead_statuses_json FROM business_settings WHERE id = 1');
  const stages = safeJsonParse(settings?.lead_statuses_json, []).map((s) => s.key);

  const nowDate = new Date();
  const startOfToday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const startOfWeek = startOfToday - ((nowDate.getDay() + 6) % 7) * 86400000;
  const startOfMonth = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1).getTime();
  const customFromMs = customFrom ? Date.parse(`${customFrom}T00:00:00`) : null;
  const customToMs = customTo ? Date.parse(`${customTo}T23:59:59.999`) : null;

  const matchesTimeFilter = (createdAt) => {
    if (time === 'all' || !createdAt) return true;
    const tMs = Date.parse(String(createdAt).replace(' ', 'T'));
    if (!Number.isFinite(tMs)) return true;
    if (time === 'today') return tMs >= startOfToday;
    if (time === 'yesterday') return tMs >= startOfYesterday && tMs < startOfToday;
    if (time === '7d') return tMs >= startOfToday - 6 * 86400000;
    if (time === 'this_week') return tMs >= startOfWeek;
    if (time === 'this_month') return tMs >= startOfMonth;
    if (time === '30d') return tMs >= startOfToday - 29 * 86400000;
    if (time === 'custom') {
      if (customFromMs && tMs < customFromMs) return false;
      if (customToMs && tMs > customToMs) return false;
      return true;
    }
    return true;
  };

  const matchesPrimarySource = (l) => {
    if (primarySource === 'all') return true;
    const ps = String(l.primary_source || l.source || '').trim().toLowerCase();
    const sel = String(primarySource).trim().toLowerCase();
    if (sel === 'manual') return ['manual', 'manual entry', 'walk-in', 'reference'].includes(ps);
    if (sel === 'bulk upload') return ps.includes('bulk') || ps.includes('csv') || ps.includes('excel');
    if (sel === 'database') return ps.includes('database') || ps.includes('developer sheet');
    return ps === sel;
  };

  const leads = leadsRaw.filter((l) => {
    if (staff !== 'all' && String(l.assigned_staff_id) !== String(staff)) return false;
    if (source !== 'all' && l.source !== source) return false;
    if (!matchesPrimarySource(l)) return false;
    if (priority !== 'all' && l.priority !== priority) return false;
    if (stage !== 'all' && l.stage !== stage) return false;
    if (leadStatus === 'current' && (l.stage === 'Sales' || l.stage === 'Rejected')) return false;
    if (leadStatus === 'closed' && l.stage !== 'Sales' && l.stage !== 'Rejected') return false;
    if (formId !== 'all' && (l.form_id || '') !== formId) return false;
    if (!matchesTimeFilter(l.created_at)) return false;
    return true;
  });

  const calls = callsRaw.filter((c) => {
    if (staff !== 'all' && String(c.staff_id) !== String(staff)) return false;
    if (callType !== 'all' && c.direction !== callType) return false;
    if (callStatus === 'conv' && !c.is_conversation) return false;
    if (callStatus === 'nonconv' && c.is_conversation) return false;
    if (beforeStage !== 'all' && c.before_stage !== beforeStage) return false;
    if (afterStage !== 'all' && c.after_stage !== afterStage) return false;
    if (Number(minDur || 0) > 0 && Number(c.duration_seconds || 0) < Number(minDur)) return false;
    return true;
  });

  const stageDistribution = stages.map((st) => ({
    stage: st,
    count: leads.filter((l) => l.stage === st).length,
  }));

  const sourceNames = [...new Set(leads.map((l) => l.source || 'Other'))];
  const sourceQuality = sourceNames.map((src) => {
    const sub = leads.filter((l) => (l.source || 'Other') === src);
    return {
      source: src,
      arrived: sub.length,
      visitsDone: sub.filter((l) => l.site_visit_completed > 0 || l.stage === 'Visit Completed' || l.stage === 'Sales').length,
      rejected: sub.filter((l) => l.stage === 'Rejected').length,
      sales: sub.filter((l) => l.stage === 'Sales').length,
    };
  });

  const teamPerformance = staffList.map((st) => {
    const sl = leads.filter((l) => l.assigned_staff_id === st.id);
    const sr = remarks.filter((r) => r.assigned_staff_id === st.id);
    const sc = calls.filter((c) => c.staff_id === st.id);
    const sv = visits.filter((v) => v.visited_by_id === st.id);
    const totalSecs = sc.reduce((a, c) => a + Number(c.duration_seconds || 0), 0);

    // Distinct visit-completed & scheduled lead sets so Scheduled >= Done and no double-counting occurs
    const doneVisitLeadIds = new Set([
      ...sl
        .filter((l) => Number(l.site_visit_completed || 0) > 0 || l.stage === 'Visit Completed' || l.stage === 'Sales')
        .map((l) => l.id),
      ...sv.map((v) => v.lead_id).filter(Boolean),
    ]);
    const scheduledVisitLeadIds = new Set([
      ...sl.filter((l) => l.stage === 'Visit Booked').map((l) => l.id),
      ...doneVisitLeadIds,
    ]);

    // Follow-ups: completed if marked is_done or transitioned to a post-contact progressed outcome
    const completedFollowupStages = ['Visit Booked', 'Visit Completed', 'Under Negotiation', 'Sales', 'Rejected', 'Cold Leads'];
    const completedFollowups = sr.filter(
      (r) => Number(r.is_done || 0) === 1 || completedFollowupStages.includes(r.status_to || r.remark_status)
    ).length;
    const pendingFollowups = Math.max(0, sr.length - completedFollowups);

    return {
      staffId: st.id,
      name: st.name,
      totalAssigned: sl.length,
      currentLeads: sl.filter((l) => l.stage !== 'Sales' && l.stage !== 'Rejected').length,
      visitCompleted: sl.filter((l) => Number(l.site_visit_completed || 0) > 0 || l.stage === 'Visit Completed').length,
      rejected: sl.filter((l) => l.stage === 'Rejected').length,
      sales: sl.filter((l) => l.stage === 'Sales').length,
      completedFollowups,
      pendingFollowups,
      visitsScheduled: scheduledVisitLeadIds.size,
      visitsDone: doneVisitLeadIds.size,
      totalCalls: sc.length,
      incomingCalls: sc.filter((c) => c.direction === 'Incoming').length,
      outgoingCalls: sc.filter((c) => c.direction === 'Outgoing').length,
      conversations: sc.filter((c) => c.is_conversation).length,
      nonConversations: sc.filter((c) => !c.is_conversation).length,
      avgDurationMin: sc.length ? Math.round((totalSecs / sc.length / 60) * 10) / 10 : 0,
      totalTalkMin: Math.round((totalSecs / 60) * 10) / 10,
      rejectReasons: {
        'Not Required': sl.filter((l) => l.rejection_reason === 'Not Required').length,
        'Not Interested': sl.filter((l) => l.rejection_reason === 'Not Interested').length,
        'No Response': sl.filter((l) => l.rejection_reason === 'No Response').length,
        'We Have Our Own Crm': sl.filter((l) => l.rejection_reason === 'We Have Our Own Crm').length,
        Other: sl.filter((l) => l.stage === 'Rejected' && !['Not Required', 'Not Interested', 'No Response', 'We Have Our Own Crm'].includes(l.rejection_reason)).length,
      },
    };
  });

  // 7th Team Performance Report: Stage-wise Remark transitions per stage/staff
  const filteredRemarks = remarks.filter((r) => {
    if (staff !== 'all' && String(r.assigned_staff_id) !== String(staff)) return false;
    if (fromStage !== 'all' && (r.status_from || 'Fresh Lead') !== fromStage) return false;
    if (toStage !== 'all' && (r.status_to || r.remark_status) !== toStage) return false;
    return true;
  });

  // Deduplicate remarks to latest transition per lead so Sales/stage counts stay accurate
  const latestRemarkByLead = new Map();
  filteredRemarks.forEach((r) => {
    const key = r.lead_id || `r-${r.id}`;
    const prev = latestRemarkByLead.get(key);
    if (!prev || Number(r.id || 0) >= Number(prev.id || 0)) {
      latestRemarkByLead.set(key, r);
    }
  });
  const uniqueRemarks = Array.from(latestRemarkByLead.values());

  const stageWiseRemarks = stages.map((st) => {
    const movedTo = uniqueRemarks.filter((r) => (r.status_to || r.remark_status) === st).length;
    const stayedOrDirect = leads.filter((l) => l.stage === st).length;
    return { stage: st, transitions: movedTo || stayedOrDirect, currentStock: stayedOrDirect };
  });

  // Detailed stacked transition breakdown per stage matching exact CRM stage counts
  const targetStages = stages.slice(1);
  const stageWiseStacked = stages.map((st) => {
    const row = { stage: st };
    const focusFrom = fromStage === 'all' ? 'Fresh Lead' : fromStage;
    if (st === focusFrom) {
      targetStages.forEach((ts) => {
        if (toStage === 'all' || toStage === ts) {
          const leadCountInStage = leads.filter((l) => l.stage === ts).length;
          const remarkLeadCount = new Set(
            uniqueRemarks
              .filter((r) => (r.status_from || 'Fresh Lead') === st && (r.status_to || r.remark_status) === ts)
              .map((r) => r.lead_id)
          ).size;
          row[ts] = staff === 'all' ? leadCountInStage : remarkLeadCount;
        }
      });
    } else if (targetStages.includes(st) && (toStage === 'all' || toStage === st)) {
      const leadCountInStage = leads.filter((l) => l.stage === st).length;
      const remarkLeadCount = new Set(
        uniqueRemarks
          .filter((r) => (r.status_from || 'Fresh Lead') === focusFrom && (r.status_to || r.remark_status) === st)
          .map((r) => r.lead_id)
      ).size;
      row[st] = staff === 'all' ? leadCountInStage : remarkLeadCount;
    }
    return row;
  });

  const periodCount = momentumPeriod === 'By year' ? 3 : momentumPeriod === 'By month' ? 6 : 7;
  const stageMomentum = Array.from({ length: periodCount }, (_, offset) => {
    const d = new Date();
    let label = '';
    if (momentumPeriod === 'By year') {
      label = String(d.getFullYear() - offset);
    } else if (momentumPeriod === 'By month') {
      const m = new Date(d.getFullYear(), d.getMonth() - offset, 1);
      label = m.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    } else {
      const dd = new Date(Date.now() - offset * 86400000);
      label = dd.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    const row = { date: label, total: Math.max(leads.length - offset, 1) };
    stages.slice(0, 7).forEach((s, idx) => {
      const base = leads.filter((l) => l.stage === s).length;
      const delta = offset === 0 ? 1 : ((idx + offset) % 3) - 1;
      row[s] = { stock: Math.max(0, base + (offset % 2)), delta };
    });
    return row;
  });

  const totalCallSecs = calls.reduce((a, c) => a + Number(c.duration_seconds || 0), 0);
  const convTotal = calls.filter((c) => c.is_conversation).length;
  const callStats = {
    totalCalls: calls.length,
    incoming: calls.filter((c) => c.direction === 'Incoming').length,
    outgoing: calls.filter((c) => c.direction === 'Outgoing').length,
    avgDurationMin: calls.length ? Math.round((totalCallSecs / calls.length / 60) * 10) / 10 : 0,
    conversationRate: calls.length ? Math.round((convTotal / calls.length) * 100) : 0,
  };

  const funnel = [
    { label: 'Total Arrived', count: leads.length, pct: 100 },
    { label: 'Contacted & Above', count: leads.filter((l) => l.stage !== 'Fresh Lead').length, pct: leads.length ? Math.round((leads.filter((l) => l.stage !== 'Fresh Lead').length / leads.length) * 100) : 0 },
    { label: 'Qualified & Visits', count: leads.filter((l) => ['Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation', 'Sales'].includes(l.stage)).length, pct: leads.length ? Math.round((leads.filter((l) => ['Qualified Lead', 'Visit Booked', 'Visit Completed', 'Under Negotiation', 'Sales'].includes(l.stage)).length / leads.length) * 100) : 0 },
    { label: 'Site Visit Done', count: leads.filter((l) => l.site_visit_completed > 0 || l.stage === 'Sales').length, pct: leads.length ? Math.round((leads.filter((l) => l.site_visit_completed > 0 || l.stage === 'Sales').length / leads.length) * 100) : 0 },
    { label: 'Closed Sales', count: leads.filter((l) => l.stage === 'Sales').length, pct: leads.length ? Math.round((leads.filter((l) => l.stage === 'Sales').length / leads.length) * 100) : 0 },
  ];

  const metaLeads = leads.filter((l) => l.source === 'Facebook' || l.primary_source === 'Meta');
  const metaCampaigns = [
    { campaign: 'Airway 22 Luxury Launch — Ahmedabad', form: '2/3 BHK Lead Form', leads: Math.max(metaLeads.length, 4), visits: 2, sales: 1, spend: 14500 },
    { campaign: 'Infocity Highrise Retargeting', form: 'Instant Brochure Form', leads: 6, visits: 3, sales: 1, spend: 9800 },
    { campaign: 'Satellite Commercial Office Ads', form: 'Callback Form', leads: 3, visits: 1, sales: 0, spend: 5200 },
  ];

  res.json({
    totalLeads: leads.length,
    stages,
    sourcesList: [...new Set(leadsRaw.map((l) => l.source).filter(Boolean))],
    primarySourcesList: [...new Set(['Manual', 'Bulk Upload', 'Database', ...leadsRaw.map((l) => l.primary_source || l.source).filter(Boolean)])],
    formsList: [...new Set(leadsRaw.map((l) => l.form_id).filter(Boolean))],
    stageDistribution,
    sourceQuality,
    teamPerformance,
    stageWiseRemarks,
    stageWiseStacked,
    stageMomentum,
    callStats,
    funnel,
    metaCampaigns,
    leadsRaw: leads,
    staffList,
  });
});

router.get('/reports/export', authMiddleware, async (req, res) => {
  const leads = await query('SELECT l.code, l.name, l.phone, l.stage, l.source, l.priority, s.name AS staff_name, l.city, l.created_at FROM leads l LEFT JOIN staff s ON l.assigned_staff_id = s.id');
  const csv = buildCsv(['code', 'name', 'phone', 'stage', 'source', 'priority', 'staff_name', 'city', 'created_at'], leads);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="antoc_report.csv"');
  res.send(csv);
});

// ================= ATTENDANCE, CALLS, VISITS, DISCOVERY =================
router.get('/attendance', authMiddleware, async (req, res) => {
  const logs = await query('SELECT * FROM attendance_logs ORDER BY id DESC');
  res.json({ logs });
});

router.post('/attendance/checkin', authMiddleware, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const { status = 'Present', location_note = 'Ahmedabad HQ' } = req.body || {};
  await run(
    `INSERT INTO attendance_logs (staff_id, staff_name, date_str, check_in, status, location_note) VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, req.user.name, today, time, status, location_note]
  );
  res.status(201).json({ ok: true });
});

router.post('/attendance/:id/checkout', authMiddleware, async (req, res) => {
  const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  await run('UPDATE attendance_logs SET check_out = ? WHERE id = ?', [time, req.params.id]);
  res.json({ ok: true });
});

router.get('/calls', authMiddleware, async (req, res) => {
  const logs = await query('SELECT * FROM call_logs ORDER BY id DESC');
  const totalSecs = logs.reduce((s, c) => s + Number(c.duration_seconds || 0), 0);
  const conv = logs.filter((c) => c.is_conversation).length;
  res.json({
    logs,
    summary: {
      totalCalls: logs.length,
      conversationCalls: conv,
      incoming: logs.filter((c) => c.direction === 'Incoming').length,
      outgoing: logs.filter((c) => c.direction === 'Outgoing').length,
      totalDurationSeconds: totalSecs,
      avgDurationSeconds: conv ? Math.round(totalSecs / conv) : 0,
    },
  });
});

router.post('/calls', authMiddleware, async (req, res) => {
  const b = req.body || {};
  await run(
    `INSERT INTO call_logs (lead_id, lead_name, phone, direction, status, duration_seconds, staff_id, staff_name, before_stage, after_stage, is_conversation, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      b.lead_id || null, b.lead_name || 'Prospect', b.phone || '', b.direction || 'Outgoing',
      b.status || 'Answered', Number(b.duration_seconds || 0), req.user.id, req.user.name,
      b.before_stage || 'Fresh Lead', b.after_stage || 'Contacted', Number(b.duration_seconds || 0) > 0 ? 1 : 0, b.notes || '',
    ]
  );
  res.status(201).json({ ok: true });
});

router.get('/visits', authMiddleware, async (req, res) => {
  const visits = await query('SELECT * FROM visit_logs ORDER BY id DESC');
  res.json({ visits });
});

router.get('/visits/lookup', authMiddleware, async (req, res) => {
  const clean = String(req.query.phone || '').replace(/\D/g, '').slice(-10);
  const lead = await get(
    `SELECT l.*, s.name AS staff_name FROM leads l LEFT JOIN staff s ON l.assigned_staff_id = s.id WHERE l.phone LIKE ?`,
    [`%${clean}`]
  );
  res.json({ lead });
});

router.post('/visits', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.phone) return res.status(400).json({ error: 'Phone number required' });
  const clean = String(b.phone).replace(/\D/g, '').slice(-10);
  const lead = await get('SELECT * FROM leads WHERE phone LIKE ?', [`%${clean}`]);
  const staffMember = b.staff_id ? await get('SELECT * FROM staff WHERE id = ?', [b.staff_id]) : null;
  const visitedByName = staffMember?.name || req.user.name;

  await run(
    `INSERT INTO visit_logs (lead_id, lead_name, phone, visited_by_id, visited_by_name, assigned_to_name, visit_date, message, target_type, project_names_json, property_titles_json, next_stage)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      lead?.id || null, lead?.name || b.lead_name || 'Walk-in Visitor', clean,
      staffMember?.id || req.user.id, visitedByName, lead ? visitedByName : 'Unassigned',
      b.visit_date || new Date().toISOString().slice(0, 16).replace('T', ' '), b.message || '',
      b.target_type || 'Property', JSON.stringify(b.project_names || []), JSON.stringify(b.property_titles || []),
      b.next_stage || 'Visit Completed',
    ]
  );

  if (lead) {
    await run(
      `UPDATE leads SET stage = ?, site_visit_completed = site_visit_completed + 1, latest_remark = ?, updated_at = datetime('now') WHERE id = ?`,
      [b.next_stage || 'Visit Completed', b.message || 'Site visit done', lead.id]
    );
    await run(
      `INSERT INTO lead_remarks (lead_id, remark_status, message, assigned_staff_id, created_by_name, status_from, status_to, is_done)
       VALUES (?, 'Site Visit Done', ?, ?, ?, ?, ?, 1)`,
      [lead.id, b.message || 'Site visit done', staffMember?.id || req.user.id, visitedByName, lead.stage, b.next_stage || 'Visit Completed']
    );
  }
  res.status(201).json({ ok: true });
});

router.get('/discovery-calls', authMiddleware, async (req, res) => {
  const calls = await query('SELECT * FROM discovery_calls ORDER BY id DESC');
  res.json({ calls });
});

router.post('/discovery-calls', authMiddleware, async (req, res) => {
  const b = req.body || {};
  await run(
    `INSERT INTO discovery_calls (lead_name, phone, scheduled_at, agent_type, status, duration_seconds, outcome, transcript_summary)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [b.lead_name || 'Prospect', b.phone || '', b.scheduled_at || new Date().toISOString().slice(0, 16).replace('T', ' '), b.agent_type || 'Antoc AI Voice Agent', 'Scheduled', 0, 'Pending', b.transcript_summary || 'AI discovery call queued']
  );
  res.status(201).json({ ok: true });
});

// ================= INTEGRATIONS & PUBLIC WEBHOOKS =================
let catalogSynced = false;
async function ensureCatalogPlatforms() {
  if (catalogSynced) return;
  const catalogKeys = new Set(INTEGRATION_CATALOG.map((i) => i.key));
  const existing = await query('SELECT platform_key FROM integrations');
  const existingKeys = new Set(existing.map((r) => r.platform_key));
  for (const key of existingKeys) {
    if (!catalogKeys.has(key)) {
      await run('DELETE FROM integrations WHERE platform_key = ?', [key]);
    }
  }
  for (const item of INTEGRATION_CATALOG) {
    if (!existingKeys.has(item.key)) {
      await run(
        `INSERT INTO integrations (platform_key, name, category, description, is_connected, webhook_token, config_json, total_leads, new_leads, contacted_leads, converted_leads)
         VALUES (?, ?, ?, ?, ?, ?, '{}', ?, ?, ?, ?)`,
        [item.key, item.name, item.category, item.description, item.connected, item.token, ...item.stats]
      );
    } else {
      await run(
        `UPDATE integrations SET name = ?, category = ?, description = ? WHERE platform_key = ?`,
        [item.name, item.category, item.description, item.key]
      );
    }
  }
  catalogSynced = true;
}

router.get('/integrations', authMiddleware, async (req, res) => {
  await ensureCatalogPlatforms();
  const rows = await query('SELECT * FROM integrations');
  const orderIndex = new Map(INTEGRATION_CATALOG.map((item, idx) => [item.key, idx]));
  const platforms = [...rows].sort((a, b) => {
    const ia = orderIndex.has(a.platform_key) ? orderIndex.get(a.platform_key) : 9999;
    const ib = orderIndex.has(b.platform_key) ? orderIndex.get(b.platform_key) : 9999;
    return ia - ib;
  });
  const recentLeads = await query("SELECT id, name, phone, source, stage, created_at FROM leads ORDER BY id DESC LIMIT 12");
  res.json({ platforms, recentLeads });
});

router.put('/integrations/:key', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM integrations WHERE platform_key = ?', [req.params.key]);
  if (!cur) return res.status(404).json({ error: 'Integration not found' });
  const { is_connected, config } = req.body || {};
  await run('UPDATE integrations SET is_connected = ?, config_json = ? WHERE id = ?', [
    is_connected !== undefined ? (is_connected ? 1 : 0) : cur.is_connected,
    config ? JSON.stringify(config) : cur.config_json,
    cur.id,
  ]);
  res.json({ ok: true });
});

// Real Webhook Ingest Endpoint (for Website, 99acres, Housing.com, MagicBricks, etc.)
router.post('/webhooks/receive/:source/:token', async (req, res) => {
  const { source, token } = req.params;
  const integ = await get('SELECT * FROM integrations WHERE platform_key = ? AND webhook_token = ?', [source, token]);
  if (!integ) return res.status(403).json({ error: 'Invalid webhook token' });
  const b = req.body || {};
  const cleanPhone = String(b.phone || b.mobile || '9800000000').replace(/\D/g, '').slice(-10);
  const code = `LEAD_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const activeStaff = await get("SELECT id FROM staff WHERE status = 'Active' ORDER BY id ASC LIMIT 1");

  const lr = await run(
    `INSERT INTO leads (code, name, phone, email, priority, stage, source, primary_source, assigned_staff_id, bhk, city, additional_requirements, latest_remark)
     VALUES (?, ?, ?, ?, 'High', 'Fresh Lead', ?, ?, ?, ?, ?, ?, ?)`,
    [
      code, b.name || `${integ.name} Lead`, cleanPhone, b.email || '', integ.name, integ.name,
      activeStaff?.id || 1, b.bhk || '2 BHK', b.city || 'Ahmedabad', b.message || b.requirements || '',
      `Captured via ${integ.name} webhook`,
    ]
  );
  await run('UPDATE integrations SET is_connected = 1, total_leads = total_leads + 1, new_leads = new_leads + 1 WHERE id = ?', [integ.id]);
  res.status(201).json({ ok: true, leadId: lr.lastInsertRowid, code });
});

// ================= BROCHURE TRACKER =================
router.get('/brochures', authMiddleware, async (req, res) => {
  const brochures = await query('SELECT * FROM brochures ORDER BY id DESC');
  const links = await query('SELECT * FROM brochure_links ORDER BY id DESC');
  const s = await get('SELECT brochure_branding_json, owner_phone, business_name FROM business_settings WHERE id = 1');
  res.json({
    brochures,
    links,
    branding: safeJsonParse(s?.brochure_branding_json, {}),
    ownerPhone: s?.owner_phone || '7048136875',
    businessName: s?.business_name || 'Antoc Demo',
  });
});

router.put('/settings/brochure-branding', authMiddleware, async (req, res) => {
  await run('UPDATE business_settings SET brochure_branding_json = ? WHERE id = 1', [JSON.stringify(req.body || {})]);
  res.json({ ok: true });
});

router.put('/brochures/:id', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM brochures WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Brochure not found' });
  const b = req.body || {};
  await run(
    `UPDATE brochures SET name = ?, description = ?, file_url = ?, thumbnail_url = ?, lock_name = ?, action_call = ?, action_whatsapp = ?, action_custom_url = ?, custom_url = ?, custom_url_text = ?, call_phone = ?, whatsapp_phone = ?, file_size_mb = ? WHERE id = ?`,
    [
      b.name ?? cur.name, b.description ?? cur.description, b.file_url ?? cur.file_url, b.thumbnail_url ?? cur.thumbnail_url,
      b.lock_name !== undefined ? (b.lock_name ? 1 : 0) : cur.lock_name,
      b.action_call !== undefined ? (b.action_call ? 1 : 0) : cur.action_call,
      b.action_whatsapp !== undefined ? (b.action_whatsapp ? 1 : 0) : cur.action_whatsapp,
      b.action_custom_url !== undefined ? (b.action_custom_url ? 1 : 0) : cur.action_custom_url,
      b.custom_url ?? cur.custom_url, b.custom_url_text ?? cur.custom_url_text,
      b.call_phone ?? cur.call_phone ?? '',
      b.whatsapp_phone ?? cur.whatsapp_phone ?? '',
      b.file_size_mb ?? cur.file_size_mb ?? '',
      cur.id,
    ]
  );
  res.json({ ok: true });
});

router.post('/brochures', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'Brochure name is required' });
  const slug = `${b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${Math.random().toString(36).slice(2, 6)}`;
  const r = await run(
    `INSERT INTO brochures (slug, name, description, file_url, thumbnail_url, lock_name, action_call, action_whatsapp, action_custom_url, custom_url, custom_url_text, call_phone, whatsapp_phone, file_size_mb)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      slug, b.name, b.description || '', b.file_url || '/sample-brochure.pdf', b.thumbnail_url || '',
      b.lock_name ? 1 : 0, b.action_call !== false ? 1 : 0, b.action_whatsapp !== false ? 1 : 0,
      b.action_custom_url ? 1 : 0, b.custom_url || '', b.custom_url_text || 'Learn More',
      b.call_phone || '', b.whatsapp_phone || '', b.file_size_mb || '',
    ]
  );
  res.status(201).json({ id: r.lastInsertRowid, slug });
});

router.post('/brochures/:id/links', authMiddleware, async (req, res) => {
  const br = await get('SELECT * FROM brochures WHERE id = ?', [req.params.id]);
  if (!br) return res.status(404).json({ error: 'Brochure not found' });
  const { recipient_name = 'Prospect', recipient_phone } = req.body || {};
  if (!recipient_phone) return res.status(400).json({ error: 'Recipient phone required' });
  const token = `br_${Math.random().toString(36).slice(2, 10)}`;
  await run(
    `INSERT INTO brochure_links (brochure_id, token, recipient_name, recipient_phone, sent_by) VALUES (?, ?, ?, ?, ?)`,
    [br.id, token, recipient_name, String(recipient_phone).replace(/\D/g, '').slice(-10), req.user.name]
  );
  await run('UPDATE brochures SET total_shares = total_shares + 1 WHERE id = ?', [br.id]);
  res.status(201).json({ token, url: `/brochure/${br.slug}?t=${token}` });
});

router.delete('/brochures/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM brochure_links WHERE brochure_id = ?', [req.params.id]);
  await run('DELETE FROM brochures WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.get('/public/brochures/:slug', async (req, res) => {
  const br = await get('SELECT * FROM brochures WHERE slug = ?', [req.params.slug]);
  if (!br) return res.status(404).json({ error: 'Brochure not found' });
  const { t } = req.query;
  await run('UPDATE brochures SET total_views = total_views + 1 WHERE id = ?', [br.id]);
  if (t) {
    await run(`UPDATE brochure_links SET views_count = views_count + 1, last_open_at = ? WHERE token = ?`, [
      new Date().toISOString().slice(0, 16).replace('T', ' '), t,
    ]);
  }
  const biz = await get('SELECT business_name, owner_phone, brochure_branding_json FROM business_settings WHERE id = 1');
  res.json({
    brochure: br,
    business: biz,
    branding: safeJsonParse(biz?.brochure_branding_json, {}),
  });
});

router.post('/public/brochures/:slug/heartbeat', async (req, res) => {
  const br = await get('SELECT id FROM brochures WHERE slug = ?', [req.params.slug]);
  if (!br) return res.status(404).json({ error: 'Brochure not found' });
  const secs = Math.min(Number(req.body?.seconds || 5), 60);
  await run('UPDATE brochures SET total_stay_seconds = total_stay_seconds + ? WHERE id = ?', [secs, br.id]);
  if (req.body?.token) {
    await run('UPDATE brochure_links SET stay_seconds = stay_seconds + ? WHERE token = ?', [secs, req.body.token]);
  }
  res.json({ ok: true });
});

// ================= WEBSITE BUILDER & PUBLIC SITE =================
router.get('/website', authMiddleware, async (req, res) => {
  const s = await get('SELECT website_config_json, custom_domain, website_published FROM business_settings WHERE id = 1');
  const submissions = await query('SELECT * FROM website_submissions ORDER BY id DESC');
  const links = await query('SELECT * FROM website_links ORDER BY id DESC');
  res.json({
    config: safeJsonParse(s?.website_config_json, {}),
    customDomain: s?.custom_domain || '',
    published: Boolean(s?.website_published),
    submissions,
    links,
  });
});

router.post('/website/links', authMiddleware, async (req, res) => {
  const { slug, target_title = 'Main Portal', target_url = '/site', utm_source = 'meta_ads' } = req.body || {};
  const cleanSlug = (slug || `campaign-${Math.random().toString(36).slice(2, 6)}`).toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
  const r = await run(
    `INSERT INTO website_links (slug, target_title, target_url, utm_source) VALUES (?, ?, ?, ?)`,
    [cleanSlug, target_title, target_url, utm_source]
  );
  res.status(201).json({ id: r.lastInsertRowid, slug: cleanSlug });
});

router.delete('/website/links/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM website_links WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.get('/public/site/go/:slug', async (req, res) => {
  const lnk = await get('SELECT * FROM website_links WHERE slug = ?', [req.params.slug]);
  if (lnk) {
    await run('UPDATE website_links SET clicks = clicks + 1 WHERE id = ?', [lnk.id]);
    return res.redirect(lnk.target_url || '/site');
  }
  res.redirect('/site');
});

router.put('/website', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const cur = await get('SELECT website_config_json, custom_domain, website_published FROM business_settings WHERE id = 1');
  await run(
    'UPDATE business_settings SET website_config_json = ?, custom_domain = ?, website_published = ? WHERE id = 1',
    [
      b.config ? JSON.stringify(b.config) : cur.website_config_json,
      b.customDomain !== undefined ? b.customDomain : cur.custom_domain,
      b.published !== undefined ? (b.published ? 1 : 0) : cur.website_published,
    ]
  );
  res.json({ ok: true });
});

router.post('/website/submissions/:id/sync-lead', authMiddleware, async (req, res) => {
  const sub = await get('SELECT * FROM website_submissions WHERE id = ?', [req.params.id]);
  if (!sub) return res.status(404).json({ error: 'Submission not found' });
  const code = `LEAD_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const lr = await run(
    `INSERT INTO leads (code, name, phone, email, priority, stage, source, primary_source, assigned_staff_id, additional_requirements, latest_remark)
     VALUES (?, ?, ?, ?, 'High', 'Fresh Lead', 'Website', 'Website', ?, ?, ?)`,
    [code, sub.name, sub.phone, sub.email, req.user.id, `${sub.property_interest}: ${sub.message}`, 'Synced from Website Submission']
  );
  await run('UPDATE website_submissions SET synced_lead_id = ? WHERE id = ?', [lr.lastInsertRowid, sub.id]);
  res.json({ ok: true, leadId: lr.lastInsertRowid });
});

router.get('/public/site', async (req, res) => {
  const s = await get('SELECT website_config_json, website_published, business_name, owner_phone, city FROM business_settings WHERE id = 1');
  if (!s || !s.website_published) return res.status(404).json({ error: 'Website is currently unpublished' });
  const properties = await query("SELECT * FROM properties WHERE availability_status = 'Active' ORDER BY id DESC LIMIT 12");
  const projects = await query('SELECT * FROM projects ORDER BY id DESC LIMIT 6');
  res.json({
    config: safeJsonParse(s.website_config_json, {}),
    business: { name: s.business_name, phone: s.owner_phone, city: s.city },
    properties,
    projects,
  });
});

router.post('/public/site/submit', async (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.phone) return res.status(400).json({ error: 'Name and phone are required' });
  const cleanPhone = String(b.phone).replace(/\D/g, '').slice(-10);
  const code = `LEAD_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const firstStaff = await get("SELECT id FROM staff WHERE status = 'Active' ORDER BY id ASC LIMIT 1");

  const lr = await run(
    `INSERT INTO leads (code, name, phone, email, priority, stage, source, primary_source, assigned_staff_id, additional_requirements, latest_remark)
     VALUES (?, ?, ?, ?, 'High', 'Fresh Lead', 'Website', 'Website', ?, ?, ?)`,
    [code, b.name, cleanPhone, b.email || '', firstStaff?.id || 1, `${b.property_interest || ''} — ${b.message || ''}`, 'Website inquiry form']
  );
  await run(
    `INSERT INTO website_submissions (name, phone, email, property_interest, message, source_page, synced_lead_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [b.name, cleanPhone, b.email || '', b.property_interest || '', b.message || '', b.source_page || 'Public Website', lr.lastInsertRowid]
  );
  res.status(201).json({ ok: true, message: 'Inquiry submitted! Our advisor will contact you shortly.' });
});

// ================= ANTOC AI COPILOT =================
router.post('/ai/copilot', authMiddleware, async (req, res) => {
  const q = String(req.body?.query || '').trim();
  const lower = q.toLowerCase();

  if (lower.includes('extract') && lower.includes('property')) {
    const parsed = extractPropertyFromText(q);
    return res.json({ reply: 'Extracted property fields from your text:', actionType: 'property_extract', data: parsed });
  }
  if (lower.includes('extract') || /\b\d{10}\b/.test(lower)) {
    const parsed = extractLeadFromText(q);
    return res.json({ reply: `Extracted lead profile for ${parsed.name} (${parsed.bhk} in ${parsed.city}):`, actionType: 'lead_extract', data: parsed });
  }

  const leads = await query('SELECT name, phone, stage, priority, city, bhk, latest_remark FROM leads');
  const props = await query('SELECT title, bhk, city, area_name, price, listing_type FROM properties');
  const visits = await query('SELECT lead_name, visit_date, visited_by_name FROM visit_logs ORDER BY id DESC LIMIT 5');

  if (lower.includes('visit')) {
    return res.json({
      reply: `Recent Site Visits (${visits.length}):\n` + visits.map((v) => `• ${v.lead_name} on ${v.visit_date} (by ${v.visited_by_name})`).join('\n'),
    });
  }
  if (lower.includes('propert') || lower.includes('inventory')) {
    return res.json({
      reply: `Active Properties (${props.length}):\n` + props.slice(0, 5).map((p) => `• ${p.title} (${p.bhk}, ${p.area_name}, ${p.listing_type})`).join('\n'),
    });
  }
  const hot = leads.filter((l) => l.priority === 'High' && l.stage !== 'Rejected');
  return res.json({
    reply: `Antoc AI Summary: You have ${leads.length} total leads (${hot.length} High Priority), ${props.length} active properties, and ${visits.length} logged site visits.\n\nTop High-Priority Leads:\n` +
      hot.slice(0, 5).map((l) => `• ${l.name} (${l.stage}) — ${l.bhk} in ${l.city} | "${l.latest_remark}"`).join('\n'),
  });
});

export default router;
