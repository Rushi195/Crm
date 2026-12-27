import express from 'express';
import { get, query, run } from '../db.js';
import { authMiddleware, computePropertyMatch, extractPropertyFromText, safeJsonParse } from '../utils.js';

const router = express.Router();

// Properties
router.get('/properties', authMiddleware, async (req, res) => {
  const { search = '', listing_type = 'All', category = 'All', furnishing = 'All' } = req.query;
  const rows = await query('SELECT * FROM properties ORDER BY id DESC');
  const q = String(search).toLowerCase().trim();
  const filtered = rows.filter((p) => {
    if (listing_type !== 'All' && p.listing_type !== listing_type) return false;
    if (category !== 'All' && p.category !== category) return false;
    if (furnishing !== 'All' && p.furnishing !== furnishing) return false;
    if (q && !`${p.title} ${p.area_name} ${p.city} ${p.bhk} ${p.owner_name}`.toLowerCase().includes(q)) return false;
    return true;
  });
  res.json({ properties: filtered });
});

router.post('/properties/extract', authMiddleware, async (req, res) => {
  res.json(extractPropertyFromText(req.body?.text || ''));
});

router.post('/properties/bulk', authMiddleware, async (req, res) => {
  const { rows = [], filename = 'properties_import.csv' } = req.body || {};
  let imported = 0;
  for (const row of rows) {
    if (!row.title) continue;
    await run(
      `INSERT INTO properties (title, property_by, owner_name, owner_phone, listing_type, construction_status, category, property_type,
        furnishing, bhk, wing, unit_number, description, city, availability_status, area_name, area_sqft, landmark, facing, parking, price, images_json, added_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        row.title, row.property_by || 'Owner', row.owner_name || '', row.owner_phone || '',
        row.listing_type || 'Sell', row.construction_status || 'Ready to Move', row.category || 'Residential',
        row.property_type || 'Flat', row.furnishing || 'Semi-furnished', row.bhk || '2 BHK',
        row.wing || '', row.unit_number || '', row.description || '', row.city || 'Ahmedabad',
        row.availability_status || 'Active', row.area_name || '', Number(row.area_sqft || 0),
        row.landmark || '', row.facing || '', row.parking || '1 Covered', Number(row.price || 0),
        JSON.stringify(['/images/prop-flat.svg']),
        req.user.name,
      ]
    );
    imported++;
  }
  await run(
    `INSERT INTO bulk_import_logs (entity_type, filename, rows_count, status, uploaded_by) VALUES ('properties', ?, ?, 'Completed', ?)`,
    [filename, imported, req.user.name]
  );
  res.json({ ok: true, imported });
});

router.get('/properties/import-history', authMiddleware, async (req, res) => {
  const uploads = await query("SELECT * FROM bulk_import_logs WHERE entity_type = 'properties' ORDER BY id DESC LIMIT 50");
  res.json({ uploads });
});

router.post('/properties', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.title) return res.status(400).json({ error: 'Property Title/Name is required' });
  const r = await run(
    `INSERT INTO properties (title, property_by, owner_name, owner_phone, listing_type, construction_status, category, property_type,
      furnishing, bhk, wing, unit_number, description, city, availability_status, area_name, area_sqft, landmark, facing, parking,
      allowed_occupancy, price, images_json, locked_fields_json, lock_history_json, added_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      b.title, b.property_by || 'Owner', b.owner_name || '', b.owner_phone || '',
      b.listing_type || 'Sell', b.construction_status || 'Ready to Move', b.category || 'Residential',
      b.property_type || 'Flat', b.furnishing || 'Semi-furnished', b.bhk || '2 BHK',
      b.wing || '', b.unit_number || '', b.description || '', b.city || 'Ahmedabad',
      b.availability_status || 'Active', b.area_name || '', Number(b.area_sqft || 0),
      b.landmark || '', b.facing || '', b.parking || '1 Covered', b.allowed_occupancy || 'All',
      Number(b.price || 0), JSON.stringify(b.images || ['/images/prop-flat.svg']),
      JSON.stringify(b.locked_fields || []), JSON.stringify([]), req.user.name,
    ]
  );
  res.status(201).json({ id: r.lastInsertRowid });
});

router.put('/properties/:id', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM properties WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Property not found' });
  const b = req.body || {};
  await run(
    `UPDATE properties SET title = ?, property_by = ?, owner_name = ?, owner_phone = ?, listing_type = ?,
      construction_status = ?, category = ?, property_type = ?, furnishing = ?, bhk = ?, wing = ?, unit_number = ?,
      description = ?, city = ?, availability_status = ?, area_name = ?, area_sqft = ?, landmark = ?, facing = ?,
      parking = ?, allowed_occupancy = ?, price = ?, images_json = ? WHERE id = ?`,
    [
      b.title ?? cur.title, b.property_by ?? cur.property_by, b.owner_name ?? cur.owner_name,
      b.owner_phone ?? cur.owner_phone, b.listing_type ?? cur.listing_type,
      b.construction_status ?? cur.construction_status, b.category ?? cur.category,
      b.property_type ?? cur.property_type, b.furnishing ?? cur.furnishing, b.bhk ?? cur.bhk,
      b.wing ?? cur.wing, b.unit_number ?? cur.unit_number, b.description ?? cur.description,
      b.city ?? cur.city, b.availability_status ?? cur.availability_status, b.area_name ?? cur.area_name,
      Number(b.area_sqft ?? cur.area_sqft), b.landmark ?? cur.landmark, b.facing ?? cur.facing,
      b.parking ?? cur.parking, b.allowed_occupancy ?? cur.allowed_occupancy, Number(b.price ?? cur.price),
      b.images ? JSON.stringify(b.images) : cur.images_json, cur.id,
    ]
  );
  res.json({ ok: true });
});

router.post('/properties/:id/toggle-lock', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM properties WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Property not found' });
  const { field } = req.body || {};
  const locked = safeJsonParse(cur.locked_fields_json, []);
  const history = safeJsonParse(cur.lock_history_json, []);
  const isLocked = locked.includes(field);
  const nextLocked = isLocked ? locked.filter((f) => f !== field) : [...locked, field];
  history.unshift({
    field,
    action: isLocked ? 'Unlocked' : 'Locked',
    by: req.user.name,
    at: new Date().toISOString().slice(0, 16).replace('T', ' '),
  });
  await run('UPDATE properties SET locked_fields_json = ?, lock_history_json = ? WHERE id = ?', [
    JSON.stringify(nextLocked), JSON.stringify(history.slice(0, 50)), cur.id,
  ]);
  res.json({ lockedFields: nextLocked, lockHistory: history });
});

router.get('/properties/:id/matching-leads', authMiddleware, async (req, res) => {
  const prop = await get('SELECT * FROM properties WHERE id = ?', [req.params.id]);
  if (!prop) return res.status(404).json({ error: 'Property not found' });
  const leads = await query(
    `SELECT l.*, s.name AS staff_name FROM leads l LEFT JOIN staff s ON l.assigned_staff_id = s.id WHERE l.stage NOT IN ('Sales', 'Rejected')`
  );
  const matches = leads
    .map((l) => ({ ...l, ...computePropertyMatch(l, prop) }))
    .sort((a, b) => b.matchPct - a.matchPct);
  res.json({ matches });
});

router.delete('/properties/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM properties WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.post('/buildings/units/:unitId/remarks', authMiddleware, async (req, res) => {
  const unit = await get('SELECT * FROM building_units WHERE id = ?', [req.params.unitId]);
  if (!unit) return res.status(404).json({ error: 'Unit not found' });
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Remark text required' });
  const remarks = safeJsonParse(unit.remarks_json, []);
  remarks.unshift({
    id: `UR_${Date.now()}`,
    text,
    by: req.user.name,
    date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  });
  await run('UPDATE building_units SET remarks_json = ? WHERE id = ?', [JSON.stringify(remarks), unit.id]);
  res.status(201).json({ remarks });
});

router.get('/public/buildings/:id', async (req, res) => {
  const building = await get('SELECT * FROM buildings WHERE id = ?', [req.params.id]);
  if (!building) return res.status(404).json({ error: 'Building not found' });
  const units = await query('SELECT id, wing_code, wing_name, floor_no, unit_number, configuration, area_sqft, status FROM building_units WHERE building_id = ? ORDER BY wing_code, floor_no, id', [building.id]);
  res.json({ building, units });
});

router.get('/public/properties/:id', async (req, res) => {
  const prop = await get('SELECT * FROM properties WHERE id = ?', [req.params.id]);
  if (!prop) return res.status(404).json({ error: 'Property not found' });
  await run('UPDATE properties SET view_count = view_count + 1 WHERE id = ?', [prop.id]);
  const biz = await get('SELECT business_name, owner_phone, city FROM business_settings WHERE id = 1');
  res.json({ property: prop, business: biz });
});

// Projects
router.get('/projects', authMiddleware, async (req, res) => {
  const { search = '', type = 'All', status = 'All' } = req.query;
  const rows = await query('SELECT * FROM projects ORDER BY id DESC');
  const q = String(search).toLowerCase().trim();
  const filtered = rows.filter((p) => {
    if (type !== 'All' && p.project_type !== type) return false;
    if (status !== 'All' && p.status !== status) return false;
    if (q && !`${p.title} ${p.rera_number} ${p.address}`.toLowerCase().includes(q)) return false;
    return true;
  });
  res.json({ projects: filtered });
});

router.post('/projects', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.title) return res.status(400).json({ error: 'Project Title is required' });
  const code = `PROJ_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const r = await run(
    `INSERT INTO projects (code, title, project_type, rera_number, starting_price, description, master_plan_size, status,
      possession_date, images_json, brochure_url, address, google_maps_link, youtube_url, amenities_json, nearby_locations_json, unit_plans_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      code, b.title, b.project_type || 'Residential', b.rera_number || '', Number(b.starting_price || 0),
      b.description || '', b.master_plan_size || '', b.status || 'Pre Launch', b.possession_date || '',
      JSON.stringify(b.images || ['/images/project-aerial.svg']),
      b.brochure_url || '', b.address || '', b.google_maps_link || '', b.youtube_url || '',
      JSON.stringify(b.amenities || []), JSON.stringify(b.nearby_locations || []), JSON.stringify(b.unit_plans || []),
    ]
  );
  res.status(201).json({ id: r.lastInsertRowid, code });
});

router.put('/projects/:id', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Project not found' });
  const b = req.body || {};
  await run(
    `UPDATE projects SET title = ?, project_type = ?, rera_number = ?, starting_price = ?, description = ?, master_plan_size = ?,
      status = ?, possession_date = ?, images_json = ?, brochure_url = ?, address = ?, google_maps_link = ?, youtube_url = ?,
      amenities_json = ?, nearby_locations_json = ?, unit_plans_json = ? WHERE id = ?`,
    [
      b.title ?? cur.title, b.project_type ?? cur.project_type, b.rera_number ?? cur.rera_number,
      Number(b.starting_price ?? cur.starting_price), b.description ?? cur.description,
      b.master_plan_size ?? cur.master_plan_size, b.status ?? cur.status, b.possession_date ?? cur.possession_date,
      b.images ? JSON.stringify(b.images) : cur.images_json, b.brochure_url ?? cur.brochure_url,
      b.address ?? cur.address, b.google_maps_link ?? cur.google_maps_link, b.youtube_url ?? cur.youtube_url,
      b.amenities ? JSON.stringify(b.amenities) : cur.amenities_json,
      b.nearby_locations ? JSON.stringify(b.nearby_locations) : cur.nearby_locations_json,
      b.unit_plans ? JSON.stringify(b.unit_plans) : cur.unit_plans_json, cur.id,
    ]
  );
  res.json({ ok: true });
});

router.delete('/projects/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM projects WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.get('/public/projects/:id', async (req, res) => {
  const project = await get('SELECT * FROM projects WHERE id = ? OR code = ?', [req.params.id, req.params.id]);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  await run('UPDATE projects SET view_count = view_count + 1 WHERE id = ?', [project.id]);
  const biz = await get('SELECT business_name, owner_phone, city FROM business_settings WHERE id = 1');
  res.json({ project, business: biz });
});

// Building Management & Unit Inventory
router.get('/buildings', authMiddleware, async (req, res) => {
  const buildings = await query('SELECT * FROM buildings ORDER BY id DESC');
  const units = await query('SELECT * FROM building_units');
  const enriched = buildings.map((b) => {
    const bu = units.filter((u) => u.building_id === b.id);
    const wingsParsed = safeJsonParse(b.wings_json, []);
    const wingCodes = new Set(bu.map((u) => u.wing_code));
    const configs = [...new Set(bu.map((u) => u.configuration).filter(Boolean))];
    const maxFloors = bu.reduce((m, u) => Math.max(m, Number(u.floor_no || 0)), 0) || wingsParsed.reduce((m, w) => Math.max(m, Number(w.floors || 0)), 0);
    const perFloorCounts = {};
    for (const u of bu) {
      const k = `${u.wing_code}_${u.floor_no}`;
      perFloorCounts[k] = (perFloorCounts[k] || 0) + 1;
    }
    const maxPerFloor = Math.max(0, ...Object.values(perFloorCounts)) || wingsParsed.reduce((m, w) => Math.max(m, Number(w.flatsPerFloor || 0)), 0);
    return {
      ...b,
      totalUnits: bu.length,
      available: bu.filter((u) => u.status === 'Available').length,
      hold: bu.filter((u) => u.status === 'Hold').length,
      booked: bu.filter((u) => u.status === 'Booked').length,
      wingCount: wingCodes.size || wingsParsed.length,
      configs,
      maxFloors,
      maxPerFloor,
    };
  });
  res.json({ buildings: enriched });
});

router.post('/buildings', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'Building name is required' });
  const wings = Array.isArray(b.wings) && b.wings.length
    ? b.wings
    : [{ code: 'A', name: 'Wing A', floors: 5, flatsPerFloor: 4, configuration: '2 BHK', area_sqft: 1250 }];

  const br = await run(
    `INSERT INTO buildings (name, address, description, latitude, longitude, cover_image, status, building_type, wings_json)
     VALUES (?, ?, ?, ?, ?, ?, 'Active', ?, ?)`,
    [
      b.name, b.address || '', b.description || '', b.latitude || '', b.longitude || '',
      b.cover_image || '/images/project-aerial.svg',
      b.building_type || 'Residential', JSON.stringify(wings),
    ]
  );
  const buildingId = br.lastInsertRowid;

  for (const w of wings) {
    const code = String(w.code || 'A').trim().toUpperCase();
    const wName = w.name || `Wing ${code}`;
    const defaultArea = Number(w.area_sqft || 1250);
    if (w.layoutMode === 'custom' && Array.isArray(w.customFloors) && w.customFloors.length) {
      for (const cf of w.customFloors) {
        const fNo = Number(cf.floorNo || 1);
        const perFloor = Math.min(Number(cf.flats || 1), 25);
        for (let u = 1; u <= perFloor; u++) {
          const unitNo = `${code}-${fNo}${String(u).padStart(2, '0')}`;
          await run(
            `INSERT INTO building_units (building_id, wing_code, wing_name, floor_no, unit_number, configuration, area_sqft, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Available')`,
            [buildingId, code, wName, fNo, unitNo, cf.configuration || w.configuration || '2 BHK', Number(cf.area_sqft || defaultArea)]
          );
        }
      }
    } else {
      const floors = Math.min(Number(w.floors || 1), 30);
      const perFloor = Math.min(Number(w.flatsPerFloor || 1), 25);
      for (let f = 1; f <= floors; f++) {
        for (let u = 1; u <= perFloor; u++) {
          const unitNo = `${code}-${f}${String(u).padStart(2, '0')}`;
          await run(
            `INSERT INTO building_units (building_id, wing_code, wing_name, floor_no, unit_number, configuration, area_sqft, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Available')`,
            [buildingId, code, wName, f, unitNo, w.configuration || '2 BHK', defaultArea]
          );
        }
      }
    }
  }
  res.status(201).json({ id: buildingId });
});

router.put('/buildings/:id', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM buildings WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Building not found' });
  const b = req.body || {};
  await run(
    `UPDATE buildings SET name = ?, address = ?, description = ?, latitude = ?, longitude = ?, cover_image = ?, status = ?, building_type = ? WHERE id = ?`,
    [
      b.name ?? cur.name,
      b.address ?? cur.address,
      b.description ?? cur.description,
      b.latitude ?? cur.latitude,
      b.longitude ?? cur.longitude,
      b.cover_image ?? cur.cover_image,
      b.status ?? cur.status,
      b.building_type ?? cur.building_type,
      cur.id,
    ]
  );
  res.json({ ok: true });
});

router.post('/buildings/:id/wings', authMiddleware, async (req, res) => {
  const cur = await get('SELECT * FROM buildings WHERE id = ?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Building not found' });
  const b = req.body || {};
  const code = String(b.code || 'C').trim().toUpperCase();
  const wName = b.name || `Wing ${code}`;
  const floors = Math.min(Math.max(1, Number(b.floors || 1)), 30);
  const perFloor = Math.min(Math.max(1, Number(b.flatsPerFloor || 4)), 25);
  const config = b.configuration || '2 BHK';
  const area = Number(b.area_sqft || 1250);

  const existingUnits = await query('SELECT unit_number FROM building_units WHERE building_id = ? AND wing_code = ?', [cur.id, code]);
  const existingSet = new Set(existingUnits.map((u) => u.unit_number));
  let added = 0;

  for (let f = 1; f <= floors; f++) {
    for (let u = 1; u <= perFloor; u++) {
      const unitNo = `${code}-${f}${String(u).padStart(2, '0')}`;
      if (!existingSet.has(unitNo)) {
        await run(
          `INSERT INTO building_units (building_id, wing_code, wing_name, floor_no, unit_number, configuration, area_sqft, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'Available')`,
          [cur.id, code, wName, f, unitNo, config, area]
        );
        added++;
      }
    }
  }

  const wings = safeJsonParse(cur.wings_json, []);
  const idx = wings.findIndex((w) => String(w.code).toUpperCase() === code);
  const wingMeta = { code, name: wName, floors, flatsPerFloor: perFloor, configuration: config, area_sqft: area };
  if (idx >= 0) wings[idx] = wingMeta;
  else wings.push(wingMeta);
  await run('UPDATE buildings SET wings_json = ? WHERE id = ?', [JSON.stringify(wings), cur.id]);
  res.status(201).json({ ok: true, added });
});

router.get('/buildings/:id', authMiddleware, async (req, res) => {
  const building = await get('SELECT * FROM buildings WHERE id = ?', [req.params.id]);
  if (!building) return res.status(404).json({ error: 'Building not found' });
  const units = await query('SELECT * FROM building_units WHERE building_id = ? ORDER BY wing_code, floor_no, id', [building.id]);
  res.json({ building, units });
});

router.put('/buildings/units/:unitId', authMiddleware, async (req, res) => {
  const unit = await get('SELECT * FROM building_units WHERE id = ?', [req.params.unitId]);
  if (!unit) return res.status(404).json({ error: 'Unit not found' });
  const b = req.body || {};
  const nextStatus = b.status || unit.status;

  await run(
    `UPDATE building_units SET status = ?, configuration = ?, area_sqft = ?, hold_amount = ?, hold_date = ?, hold_remark = ?, booking_date = ?, booking_remark = ?,
      agreement_value = ?, customer_name = ?, customer_phone = ?, lead_id = ?, updated_at = datetime('now') WHERE id = ?`,
    [
      nextStatus,
      b.configuration ?? unit.configuration,
      Number(b.area_sqft ?? unit.area_sqft),
      Number(b.hold_amount ?? unit.hold_amount),
      b.hold_date ?? unit.hold_date,
      b.hold_remark ?? unit.hold_remark,
      b.booking_date ?? unit.booking_date,
      b.booking_remark ?? unit.booking_remark,
      Number(b.agreement_value ?? unit.agreement_value),
      b.customer_name ?? unit.customer_name,
      b.customer_phone ?? unit.customer_phone,
      b.lead_id !== undefined ? b.lead_id : unit.lead_id,
      unit.id,
    ]
  );

  // Sync with Post-Sale Milestones when Booked
  if (nextStatus === 'Booked') {
    const existingMs = await get('SELECT COUNT(*) AS cnt FROM post_sale_milestones WHERE unit_id = ?', [unit.id]);
    if (!existingMs || Number(existingMs.cnt) === 0) {
      const building = await get('SELECT name FROM buildings WHERE id = ?', [unit.building_id]);
      const agVal = Number(b.agreement_value || 7500000);
      const custName = b.customer_name || 'Buyer';
      const custPhone = b.customer_phone || '9000000000';
      const schedules = [
        ['Booking Token (10%)', 0.1, 'Paid'],
        ['Agreement & Allotment (20%)', 0.2, 'Pending'],
        ['Slab Completion (40%)', 0.4, 'Pending'],
        ['Possession Handover (30%)', 0.3, 'Pending'],
      ];
      for (const [title, ratio, st] of schedules) {
        const amt = Math.round(agVal * ratio);
        await run(
          `INSERT INTO post_sale_milestones (unit_id, building_name, unit_number, customer_name, customer_phone, agreement_value, title, due_date, amount, paid_amount, status, payment_mode, receipt_no, paid_at, checklist_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            unit.id, building?.name || 'Building', unit.unit_number, custName, custPhone, agVal,
            title, '2027-02-15', amt, st === 'Paid' ? amt : 0, st, st === 'Paid' ? 'Bank Transfer' : '',
            st === 'Paid' ? `RCPT-${Math.floor(1000 + Math.random() * 9000)}` : '',
            st === 'Paid' ? new Date().toISOString().slice(0, 10) : '',
            JSON.stringify({ kyc: true, agreement: st === 'Paid', loanSanction: false, possessionLetter: false }),
          ]
        );
      }
    }
  }

  res.json({ ok: true });
});

router.post('/buildings/units/:unitId/remarks', authMiddleware, async (req, res) => {
  const unit = await get('SELECT * FROM building_units WHERE id = ?', [req.params.unitId]);
  if (!unit) return res.status(404).json({ error: 'Unit not found' });
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Remark text required' });
  const remarks = safeJsonParse(unit.remarks_json, []);
  remarks.unshift({
    id: `UR_${Date.now()}`,
    text,
    by: req.user.name,
    date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  });
  await run('UPDATE building_units SET remarks_json = ? WHERE id = ?', [JSON.stringify(remarks), unit.id]);
  res.status(201).json({ remarks });
});

router.get('/public/buildings/:id', async (req, res) => {
  const building = await get('SELECT * FROM buildings WHERE id = ?', [req.params.id]);
  if (!building) return res.status(404).json({ error: 'Building not found' });
  const units = await query('SELECT id, wing_code, wing_name, floor_no, unit_number, configuration, area_sqft, status FROM building_units WHERE building_id = ? ORDER BY wing_code, floor_no, id', [building.id]);
  res.json({ building, units });
});

router.delete('/buildings/:id', authMiddleware, async (req, res) => {
  await run('DELETE FROM building_units WHERE building_id = ?', [req.params.id]);
  await run('DELETE FROM buildings WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

// Post-Sale
router.get('/post-sale', authMiddleware, async (req, res) => {
  const milestones = await query('SELECT * FROM post_sale_milestones ORDER BY unit_id, id');
  res.json({ milestones });
});

router.post('/post-sale/:id/pay', authMiddleware, async (req, res) => {
  const ms = await get('SELECT * FROM post_sale_milestones WHERE id = ?', [req.params.id]);
  if (!ms) return res.status(404).json({ error: 'Milestone not found' });
  const { amount, payment_mode = 'NEFT/RTGS' } = req.body || {};
  const paid = Math.min(Number(amount || ms.amount), ms.amount);
  const receipt = `RCPT-${Math.floor(1000 + Math.random() * 9000)}`;
  await run(
    `UPDATE post_sale_milestones SET paid_amount = ?, status = 'Paid', payment_mode = ?, receipt_no = ?, paid_at = ? WHERE id = ?`,
    [paid, payment_mode, receipt, new Date().toISOString().slice(0, 10), ms.id]
  );
  res.json({ ok: true, receipt });
});

router.put('/post-sale/unit/:unitId/checklist', authMiddleware, async (req, res) => {
  const { checklist = {} } = req.body || {};
  await run('UPDATE post_sale_milestones SET checklist_json = ? WHERE unit_id = ?', [JSON.stringify(checklist), req.params.unitId]);
  res.json({ ok: true });
});

router.post('/buildings/units/:unitId/remarks', authMiddleware, async (req, res) => {
  const unit = await get('SELECT * FROM building_units WHERE id = ?', [req.params.unitId]);
  if (!unit) return res.status(404).json({ error: 'Unit not found' });
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Remark text required' });
  const remarks = safeJsonParse(unit.remarks_json, []);
  remarks.unshift({
    id: `UR_${Date.now()}`,
    text,
    by: req.user.name,
    date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  });
  await run('UPDATE building_units SET remarks_json = ? WHERE id = ?', [JSON.stringify(remarks), unit.id]);
  res.status(201).json({ remarks });
});

router.get('/public/buildings/:id', async (req, res) => {
  const building = await get('SELECT * FROM buildings WHERE id = ?', [req.params.id]);
  if (!building) return res.status(404).json({ error: 'Building not found' });
  const units = await query('SELECT id, wing_code, wing_name, floor_no, unit_number, configuration, area_sqft, status FROM building_units WHERE building_id = ? ORDER BY wing_code, floor_no, id', [building.id]);
  res.json({ building, units });
});

export default router;
