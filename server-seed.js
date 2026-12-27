import bcrypt from 'bcryptjs';
import { get, run } from './db.js';
import { INTEGRATION_CATALOG } from './integrationsCatalog.js';

export async function seedIfEmpty() {
  const existing = await get('SELECT COUNT(*) AS cnt FROM staff');
  if (existing && Number(existing.cnt) > 0) return;

  console.log('[Seed] Populating Antoc AI CRM demo dataset...');
  const passHash = bcrypt.hashSync('antoc123', 8);

  const allPerms = JSON.stringify({
    dashboard: true, leads: true, deals: true, lost_leads: true, properties: true,
    projects: true, whatsapp: true, contact_book: true, reports: true, attendance: true,
    call_reports: true, visit_reports: true, integration: true, staff: true, brochure: true,
    website: true, building_management: true, post_sale: true, settings: true, profile: true,
    discovery_calls: true, ai_agent: true, full_staff_access: true, custom_lead_access: false,
  });
  const staffPerms = JSON.stringify({
    edit_remarks: true, delete_remarks: false, delete_leads: false, bulk_broadcast: true,
    download_leads: true, bulk_actions: true, building_inventory: true,
  });
  const notifPrefs = JSON.stringify({
    follow_up: true, site_visit: true, property: true, lead_assigned: true,
    duplicate_lead: true, lead_sale: true, general: true,
  });

  // 1. Staff Hierarchy
  const s1 = await run(
    `INSERT INTO staff (name, email, phone, role, status, password_hash, supervisor_id, page_permissions_json, notification_prefs_json, staff_permissions_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['Keval', 'keval@antoc.ai', '7048136875', 'Owner', 'Active', passHash, null, allPerms, notifPrefs, staffPerms]
  );
  const kevalId = s1.lastInsertRowid;

  const teamData = [
    ['Sonalika', 'sonalika@antoc.ai', '9825011101', 'Sales', 'Active', kevalId],
    ['Shailesh', 'shailesh@antoc.ai', '9825011102', 'Sales', 'Active', kevalId],
    ['Abhiraj', 'abhiraj@antoc.ai', '9825011103', 'Sales', 'Active', kevalId],
    ['Prince', 'prince@antoc.ai', '9825011104', 'Sales Calls', 'Active', kevalId],
    ['Harvi', 'harvi@antoc.ai', '9825011105', 'Tech', 'Active', kevalId],
    ['Ved', 'ved@antoc.ai', '9825011106', 'Staff', 'Inactive', kevalId],
  ];
  const staffIds = { Keval: kevalId };
  for (const [name, email, phone, role, status, sup] of teamData) {
    const r = await run(
      `INSERT INTO staff (name, email, phone, role, status, password_hash, supervisor_id, page_permissions_json, notification_prefs_json, staff_permissions_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, phone, role, status, passHash, sup, allPerms, notifPrefs, staffPerms]
    );
    staffIds[name] = r.lastInsertRowid;
  }
  await run(
    `INSERT INTO staff (name, email, phone, role, status, password_hash, supervisor_id, page_permissions_json, notification_prefs_json, staff_permissions_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['Devang', 'devang@antoc.ai', '9825011107', 'Developer', 'Active', passHash, staffIds.Abhiraj, allPerms, notifPrefs, staffPerms]
  );

  // 2. Business Settings + Website CMS
  const leadStatuses = [
    { key: 'Fresh Lead', slug: 'fresh_lead', fixed: true, color: '#2563EB' },
    { key: 'Contacted', slug: 'contacted', fixed: false, color: '#4F46E5' },
    { key: 'Qualified Lead', slug: 'qualified_lead', fixed: false, color: '#6366F1' },
    { key: 'Visit Booked', slug: 'visit_booked', fixed: false, color: '#0EA5E9' },
    { key: 'Visit Completed', slug: 'visit_completed', fixed: false, color: '#06B6D4' },
    { key: 'Under Negotiation', slug: 'under_negotiation', fixed: false, color: '#8B5CF6' },
    { key: 'Cold Leads', slug: 'cold_leads', fixed: false, color: '#64748B' },
    { key: 'Others', slug: 'others', fixed: false, color: '#94A3B8' },
    { key: 'Sales', slug: 'sales', fixed: true, color: '#16A34A' },
    { key: 'Rejected', slug: 'rejected', fixed: true, color: '#DC2626' },
  ];
  const remarkStatuses = ['Follow Up', 'Site Visit', 'Site Visit Done', 'Not Answered', 'Call Received', 'Share Brochure', 'Not Interested', 'Other'];
  const remarkMessages = {
    'Follow Up': ['Call back tomorrow morning', 'Share brochure & floor plan on WhatsApp', 'Budget discussion pending'],
    'Site Visit': ['Site visit scheduled at 11 AM', 'Family visit confirmed for weekend'],
    'Site Visit Done': ['Liked sample flat, reviewing payment plan', 'Wants corner unit on higher floor'],
    'Not Answered': ['Ringing, no response — retry evening', 'Switched off'],
    'Other': ['Lead manually created by admin', 'Inquiry received via website'],
  };
  const autoAssignRules = {
    Meta: { enabled: true, staffIds: [staffIds.Keval, staffIds.Sonalika] },
    '99Acres': { enabled: true, staffIds: [staffIds.Shailesh, staffIds.Abhiraj] },
    'Housing.com': { enabled: false, staffIds: [staffIds.Keval] },
    MagicBricks: { enabled: true, staffIds: [staffIds.Sonalika] },
    IndiaMART: { enabled: false, staffIds: [] },
    OLX: { enabled: false, staffIds: [] },
    JustDial: { enabled: false, staffIds: [] },
    MyGate: { enabled: false, staffIds: [] },
  };
  const websiteConfig = {
    brandName: 'Antoc Realty',
    brandColor: '#6e59f1',
    seoTitle: 'Antoc Realty — Luxury Residences & Verified Properties',
    logoText: 'Antoc Realty',
    heroText: 'Find a Property That Feels Right',
    heroSubtext: 'Explore verified properties and receive trusted guidance at every step of your real estate journey.',
    heroImage: '/images/hero-tower.svg',
    aboutTitle: 'We curate residences that read like architecture, not inventory.',
    aboutText: 'From RERA-verified luxury towers in Ahmedabad & Gandhinagar to high-yield commercial offices, Antoc Realty delivers transparent documentation, guided site visits, and zero-leakage advisory.',
    aboutImage: '/images/about-villa.svg',
    featuredPropertyIds: [1, 2, 3],
    featuredProjectIds: [1],
    exploreCategories: [
      { title: 'Residential Flats', subtitle: '2, 3 & 4 BHK sky residences', count: '140+ Listings' },
      { title: 'Luxury Bungalows', subtitle: 'Gated community villas', count: '35+ Listings' },
      { title: 'Commercial Offices', subtitle: 'Grade-A corporate spaces', count: '52+ Listings' },
      { title: 'Pre-Launch Projects', subtitle: 'Early-bird RERA investments', count: '18+ Projects' },
    ],
    testimonials: [
      { name: 'Rishi Kapdalya', role: 'Homebuyer • Satellite', quote: 'Booked our 3 BHK flat in under 10 days. Every floor plan and RERA document was shared instantly on WhatsApp.' },
      { name: 'Priya Mehta', role: 'Investor • SG Highway', quote: 'Transparent pricing, real-time unit availability matrix, and super responsive site visit coordination.' },
      { name: 'Dhaval Patel', role: 'Commercial Client • Prahlad Nagar', quote: 'Antoc Realty found our 1,800 sq ft corporate office within budget in 48 hours.' },
    ],
    numbers: [
      { label: 'Verified Properties', value: '500+' },
      { label: 'Happy Families', value: '1,250+' },
      { label: 'RERA Projects', value: '42' },
      { label: 'Years of Trust', value: '12+' },
    ],
    faqs: [
      { q: 'Are all listed properties RERA verified?', a: 'Yes, every project and builder inventory unit on Antoc Realty undergoes strict RERA and title verification.' },
      { q: 'How do I schedule a guided site visit?', a: 'Click Book Site Visit on any listing or submit the inquiry form—our advisor confirms your slot within 10 minutes on WhatsApp.' },
      { q: 'Do you assist with home loans and post-sale documentation?', a: 'Yes, our Post-Sale desk handles allotment letters, milestone receipts, bank loan coordination, and possession handover.' },
    ],
    whatsappNumber: '917048136875',
    callNumber: '917048136875',
    slug: 'antoc-ai-keval',
  };

  await run(
    `INSERT INTO business_settings (id, business_name, owner_phone, city, plan_name, billing_cycle, next_payment, plan_amount,
      order_wise_status, auto_assign_enabled, lead_statuses_json, remark_statuses_json, remark_messages_json,
      auto_assign_rules_json, whatsapp_profile_json, whatsapp_credits, website_config_json, custom_domain, website_published)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?, ?, ?, ?, 3188.20, ?, ?, 1)`,
    [
      'Antoc Demo', '7048136875', 'Ahmedabad', 'Pro Monthly', 'monthly', '2026-04-01', 800,
      JSON.stringify(leadStatuses), JSON.stringify(remarkStatuses), JSON.stringify(remarkMessages),
      JSON.stringify(autoAssignRules),
      JSON.stringify({ displayName: 'AntocAIKeval163', phone: '+91 70481 36875', status: 'Connected', since: '29 Apr 2026', quality: 'High' }),
      JSON.stringify(websiteConfig), 'keval.passdn.com',
    ]
  );

  // 3. Projects
  const proj1 = await run(
    `INSERT INTO projects (code, title, project_type, rera_number, starting_price, description, master_plan_size, status, possession_date,
      images_json, brochure_url, address, google_maps_link, youtube_url, amenities_json, nearby_locations_json, unit_plans_json, view_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'PROJ_2FC59C49',
      'Airway 22 At Prime Location',
      'Mixed Use',
      'ACD1253678',
      5000000,
      'Airway Heights is a premium 22-storey residential & retail landmark designed for modern urban living in Ahmedabad with panoramic skyline views.',
      '4.2 Acres',
      'Pre Launch',
      '2028-12-31',
      JSON.stringify([
        '/images/project-aerial.svg',
        '/images/prop-interior.svg',
        '/images/hero-tower.svg',
      ]),
      '/sample-brochure.pdf',
      'Near Prime Circle, Opposite 11 Tower, Ambawadi, Ahmedabad',
      'https://maps.google.com/?q=Ambawadi,Ahmedabad',
      'https://www.youtube.com/watch?v=K6Mb-3lMwMY',
      JSON.stringify(['Swimming Pool', 'Gym/Fitness Center', "Children's Play Area", 'Garden/Park', 'Clubhouse', '24/7 Security', 'Elevator', 'CCTV Surveillance', 'Power Backup', 'Parking', 'Solar Panels', 'Jogging Track']),
      JSON.stringify([
        { name: 'BRTS Prime Circle', distance: '0.4 km' },
        { name: 'IIM Ahmedabad', distance: '1.8 km' },
        { name: 'CIMS Hospital', distance: '3.2 km' },
      ]),
      JSON.stringify([
        { title: '2 BHK Smart Residence', description: '1240 sq.ft super built-up with balcony & modular kitchen', specs: [{ label: 'Carpet Area', value: '860 sq.ft' }, { label: 'Balconies', value: '2' }] },
        { title: '3 BHK Sky Suite', description: '1850 sq.ft corner unit with servant room', specs: [{ label: 'Carpet Area', value: '1290 sq.ft' }, { label: 'Parking', value: '2 Covered' }] },
      ]),
      142,
    ]
  );

  // 4. Properties
  const props = [
    ['Airway 1', 'Owner', 'Umesh Patel', '9876543211', 'Sell', 'Ready to Move', 'Residential', 'Flat', 'Semi-furnished', '2 BHK', 'A', 'A-402', 'Beautiful 2 BHK flat with sunlit balcony near BRTS.', 'Ahmedabad', 'Active', 'Ambawadi', 1240, 'Near Prime Circle', 'East', '1 Covered', 'All', 6500000, ['/images/prop-flat.svg', '/images/prop-interior.svg', '/images/about-villa.svg'], ['owner_name', 'owner_phone']],
    ['3 BHK Lavish at Infocity', 'Owner', 'Umesh', '9876543212', 'Sell', 'Under Construction', 'Residential', 'Flat', 'Unfurnished', '3 BHK', 'A', '1201', 'Wake Up Above the City — 12th Floor Premium Living at Infocity.', 'Gandhinagar', 'Active', 'Infocity', 1850, 'Infocity Gate 2', 'North-East', '2 Covered', 'Family', 12000000, ['/images/hero-tower.svg', '/images/prop-interior.svg'], ['wing', 'unit_number']],
    ['5 BHK Bungalow', 'Broker', 'Rajesh Shah', '9876543213', 'Sell', 'Ready to Move', 'Residential', 'Bungalow', 'Semi-furnished', '5 BHK', '', 'B-12', 'Spacious luxury independent bungalow with private lawn.', 'Gandhinagar', 'Active', 'Infocity', 3600, 'Near GH-0 Circle', 'East', '3 Open', 'Family', 28500000, ['/images/about-villa.svg', '/images/prop-interior.svg'], []],
    ['Abhishree Complex', 'Owner', 'Keval Bhai', '9876543214', 'Rent', 'Ready to Move', 'Commercial', 'Office Space', 'Semi-furnished', 'Office', 'A', '404', 'NEAR BRTS ABD — furnished corporate office space.', 'Ahmedabad', 'Active', 'Satellite', 1350, 'Starbazar, Satellite', 'North', '1 Covered', 'All', 60000, ['/images/prop-office.svg'], []],
    ['2 BHK in Satellite', 'Owner', 'Meera Desai', '9876543215', 'Sell', 'Ready to Move', 'Residential', 'Flat', 'Semi-furnished', '2 BHK', 'B', '703', 'Ready possession 2 BHK near Jodhpur Cross Road.', 'Ahmedabad', 'Active', 'Satellite', 1100, 'Jodhpur BRTS', 'West', '1 Covered', 'All', 6500000, ['/images/prop-flat.svg'], []],
  ];
  for (const p of props) {
    await run(
      `INSERT INTO properties (title, property_by, owner_name, owner_phone, listing_type, construction_status, category, property_type, furnishing, bhk, wing, unit_number, description, city, availability_status, area_name, area_sqft, landmark, facing, parking, allowed_occupancy, price, images_json, locked_fields_json, lock_history_json, added_by, view_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Antoc Demo', 14)`,
      [...p.slice(0, 22), JSON.stringify(p[22]), JSON.stringify(p[23]), JSON.stringify([{ field: p[23][0] || 'owner_phone', action: 'Locked', by: 'Keval', at: '2026-12-10 10:15' }])]
    );
  }

  // 5. Buildings + Units + Post-Sale Milestones
  const b1 = await run(
    `INSERT INTO buildings (name, address, description, latitude, longitude, cover_image, status, building_type, wings_json)
     VALUES (?, ?, ?, ?, ?, ?, 'Active', 'Residential', ?)`,
    [
      'Sunshine Residency',
      'Bopal-Ambli Ring Road, Ahmedabad',
      'Premium 10-storey twin-wing residential complex with landscaped podium.',
      '23.0225', '72.5714',
      '/images/project-aerial.svg',
      JSON.stringify([
        { code: 'A', name: 'Wing A', floors: 5, flatsPerFloor: 6, configuration: '2 BHK' },
        { code: 'B', name: 'Wing B', floors: 5, flatsPerFloor: 6, configuration: '3 BHK' },
      ]),
    ]
  );
  const b1Id = b1.lastInsertRowid;
  let bookedUnitId = null;
  for (const wing of [{ code: 'A', name: 'Wing A', config: '2 BHK', area: 1240 }, { code: 'B', name: 'Wing B', config: '3 BHK', area: 1680 }]) {
    for (let f = 1; f <= 5; f++) {
      for (let u = 1; u <= 6; u++) {
        const unitNo = `${wing.code}-${f}0${u}`;
        let status = 'Available';
        let holdAmt = 0, holdDate = '', holdRem = '', bookDate = '', bookRem = '', agVal = 0, cName = '', cPhone = '';
        if (wing.code === 'B' && f === 1 && u === 1) {
          status = 'Hold';
          holdAmt = 50000;
          holdDate = '2026-12-12';
          holdRem = 'Token received, loan approval in progress';
          cName = 'Sanjana Sharma';
          cPhone = '9312314452';
        } else if (wing.code === 'A' && f === 1 && u === 2) {
          status = 'Booked';
          bookDate = '2026-12-08';
          bookRem = 'Allotment letter signed';
          agVal = 8500000;
          cName = 'Rishi Kapdalya';
          cPhone = '9342526367';
        } else if (wing.code === 'B' && f === 2 && u === 3) {
          status = 'Booked';
          bookDate = '2026-12-05';
          bookRem = 'Booking confirmed with 10% downpayment';
          agVal = 12500000;
          cName = 'Samir Patel';
          cPhone = '8758729274';
        }
        const ur = await run(
          `INSERT INTO building_units (building_id, wing_code, wing_name, floor_no, unit_number, configuration, area_sqft, status, hold_amount, hold_date, hold_remark, booking_date, booking_remark, agreement_value, customer_name, customer_phone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [b1Id, wing.code, wing.name, f, unitNo, wing.config, wing.area, status, holdAmt, holdDate, holdRem, bookDate, bookRem, agVal, cName, cPhone]
        );
        if (status === 'Booked' && !bookedUnitId) bookedUnitId = ur.lastInsertRowid;
      }
    }
  }

  // Post-Sale Milestones for booked units
  const bookedRows = [
    [bookedUnitId || 2, 'Sunshine Residency', 'A-102', 'Rishi Kapdalya', '9342526367', 8500000, 'Booking Token (10%)', '2026-12-10', 850000, 850000, 'Paid', 'RTGS', 'RCPT-1042', '2026-12-08'],
    [bookedUnitId || 2, 'Sunshine Residency', 'A-102', 'Rishi Kapdalya', '9342526367', 8500000, 'Agreement & Allotment (20%)', '2027-01-15', 1700000, 0, 'Pending', '', '', ''],
    [bookedUnitId || 2, 'Sunshine Residency', 'A-102', 'Rishi Kapdalya', '9342526367', 8500000, 'Plinth & 5th Slab Completion (40%)', '2027-06-30', 3400000, 0, 'Pending', '', '', ''],
    [bookedUnitId || 2, 'Sunshine Residency', 'A-102', 'Rishi Kapdalya', '9342526367', 8500000, 'Final Possession Handover (30%)', '2028-03-31', 2550000, 0, 'Pending', '', '', ''],
  ];
  for (const m of bookedRows) {
    await run(
      `INSERT INTO post_sale_milestones (unit_id, building_name, unit_number, customer_name, customer_phone, agreement_value, title, due_date, amount, paid_amount, status, payment_mode, receipt_no, paid_at, checklist_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...m, JSON.stringify({ kyc: true, agreement: m[10] === 'Paid', loanSanction: false, possessionLetter: false })]
    );
  }

  // 6. Leads + Remarks + History
  const leadsSeed = [
    ['LEAD_M2M2KXL8', 'Sanjana', '9312314452', '', 'sanjana@gmail.com', 'High', 'Visit Booked', 'Reference', 'Reference', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Keval, staffIds.Keval, 'Buy', 'Ready to Move', 'Residential', 'Bungalow', '3 BHK', 'Semi-furnished', 'Ahmedabad', ['Ambawadi', 'Satellite'], 1400, 2200, 8000000, 15000000, 'Corner unit preferred', 'Do visit tomorrow', 1, 0, 0, 0, '', 0, ''],
    ['LEAD_KFXD680Z', 'Axay', '6351865566', '', 'axay@gmail.com', 'High', 'Follow Up', 'Facebook', 'Meta', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Sonalika, staffIds.Keval, 'Buy', 'Ready to Move', 'Residential', 'Flat', '2 BHK', 'Semi-furnished', 'Ahmedabad', ['Ambawadi', 'Amraiwadi'], 1100, 1500, 5000000, 8000000, 'Near metro station', 'Visited 5 BHK Bungalow', 2, 1, 2, 0, '', 0, ''],
    ['LEAD_T6FBWBD9', 'Rajesh', '9373242954', '', 'rajesh@gmail.com', 'High', 'Contacted', 'Walk-in', 'Walk-in', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Keval, null, 'Buy', 'Ready to Move', 'Residential', 'Flat', '2 BHK', 'Semi-furnished', 'Ahmedabad', ['Amraiwadi'], 1000, 1400, 4500000, 7500000, 'Ready possession only', 'kal site visit', 0, 0, 0, 0, '', 0, ''],
    ['LEAD_ANT9901A', 'Antoc Official', '6351865567', '', 'devang@passdn.com', 'Low', 'Qualified Lead', 'Chat', 'WhatsApp Chatbot', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Keval, staffIds.Keval, 'Buy', 'Ready to Move', 'Residential', 'Flat', '2 BHK', 'Semi-furnished', 'Ahmedabad', ['Satellite', 'Ambawadi'], 1100, 1600, 5500000, 9000000, 'Share brochure on WhatsApp', 'details share karo wtsp pr', 1, 0, 2, 1, '', 0, ''],
    ['LEAD_NEEL7069', 'Neel', '7069167002', '', 'neel@gmail.com', 'Medium', 'Fresh Lead', 'Chat', 'Chat', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Shailesh, null, 'Buy', 'Ready to Move', 'Residential', 'Flat', '2 BHK', 'Semi-furnished', 'Ahmedabad', ['Bopal'], 1100, 1450, 5000000, 6500000, 'Needs 2 BHK in Bopal budget 60L', 'New inquiry via chat', 0, 0, 0, 0, '', 0, ''],
    ['LEAD_RISHI001', 'Rishi Kapdalya', '9342526367', '', 'rishi@gmail.com', 'Medium', 'Sales', 'OLX', 'OLX', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Keval, null, 'Buy', 'Ready to Move', 'Residential', 'Flat', '2 BHK', 'Semi-furnished', 'Ahmedabad', ['Ambawadi'], 1200, 1400, 7000000, 9000000, 'Closed deal Unit A-102', 'Booked Unit A-102', 2, 1, 0, 0, '', 8500000, '2026-12-08'],
    ['LEAD_SAMIR002', 'Samir', '8758729274', '', 'samir@gmail.com', 'High', 'Sales', '99Acres', '99Acres', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Sonalika, null, 'Buy', 'Under Construction', 'Residential', 'Flat', '3 BHK', 'Unfurnished', 'Ahmedabad', ['Bopal', 'Satellite'], 1500, 1900, 10000000, 14000000, 'Pre-launch project booked', 'Agreement finalized', 3, 2, 1, 0, '', 12500000, '2026-12-05'],
    ['LEAD_KEVAL003', 'Keval Sondarva', '8160869109', '', 'keval.s@gmail.com', 'Medium', 'Under Negotiation', 'MagicBricks', 'MagicBricks', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Abhiraj, null, 'Buy', 'Ready to Move', 'Residential', 'Flat', '2 BHK', 'Semi-furnished', 'Ahmedabad', ['Ambawadi'], 1150, 1400, 6000000, 7500000, 'Negotiating 2L discount', 'Price offer sent', 1, 1, 1, 0, '', 0, ''],
    ['LEAD_RATAN004', 'Ratan Raj', '9316419478', '', 'ratan@gmail.com', 'High', 'Visit Completed', 'Housing.com', 'Housing.com', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Shailesh, null, 'Buy', 'Ready to Move', 'Residential', 'Flat', '3 BHK', 'Furnished', 'Ahmedabad', ['SG Highway', 'Satellite'], 1600, 2100, 9500000, 13000000, 'Looking for highrise above 10th floor', 'Liked 12th floor Infocity flat', 1, 1, 0, 0, '', 0, ''],
    ['LEAD_ROSHAN05', 'Roshan Raj', '9452512441', '', 'roshan@gmail.com', 'Low', 'Rejected', 'Facebook', 'Meta', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Sonalika, null, 'Buy', 'Ready to Move', 'Residential', 'Flat', '2 BHK', 'Unfurnished', 'Ahmedabad', ['Gota'], 1000, 1200, 4000000, 5000000, 'Budget mismatch', 'Client went with competitor', 0, 0, 0, 0, 'Not Interested', 0, '2026-12-03'],
    ['LEAD_KUNAL006', 'Kunal', '9913969101', '', 'kunal@gmail.com', 'Medium', 'Cold Leads', 'Website', 'Website', proj1.lastInsertRowid, 'Airway 22 At Prime Location', staffIds.Abhiraj, null, 'Rent', 'Ready to Move', 'Commercial', 'Office Space', 'Office', 'Semi-furnished', 'Ahmedabad', ['Satellite'], 1200, 1800, 40000, 70000, 'Not looking near highway', 'Will decide next month', 0, 0, 0, 0, '', 0, ''],
  ];

  const leadIds = {};
  for (const l of leadsSeed) {
    const lr = await run(
      `INSERT INTO leads (code, name, phone, alt_phone, email, priority, stage, source, primary_source, project_id, project_name,
        assigned_staff_id, secondary_staff_id, listing_type, construction_type, property_type, specific_property_type, bhk, furnishing, city,
        areas_json, min_area, max_area, min_price, max_price, additional_requirements, latest_remark, site_visit_count, site_visit_completed,
        reengaged_count, is_duplicate, rejection_reason, deal_value, closed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...l.slice(0, 20), JSON.stringify(l[20]), ...l.slice(21)]
    );
    leadIds[l[1]] = lr.lastInsertRowid;
    await run(
      `INSERT INTO lead_remarks (lead_id, remark_status, message, scheduled_at, assigned_staff_id, created_by_name, target_type, target_title, status_from, status_to, is_done)
       VALUES (?, ?, ?, ?, ?, ?, 'Project', ?, 'Fresh Lead', ?, 0)`,
      [lr.lastInsertRowid, l[6] === 'Visit Booked' ? 'Site Visit' : 'Follow Up', l[26], '2026-12-16 11:00', l[11], 'Keval', l[10], l[6]]
    );
    await run(
      `INSERT INTO lead_history (lead_id, event_type, description, actor_name) VALUES (?, 'Lead Created', ?, 'Keval')`,
      [lr.lastInsertRowid, `Lead created from ${l[7]} and assigned`]
    );
  }

  // 7. Contacts
  const contactsSeed = [
    ['Tekwaniproperties', '9725988644', 'ashish@tekwani.in', 'Broker'],
    ['Dhaval Patel Real Estate', '9925023001', 'dhaval@patelrealty.in', 'Broker'],
    ['Umesh Patel', '9876543211', 'umesh@gmail.com', 'Owner'],
    ['Rishi Kapdalya', '9342526367', 'rishi@gmail.com', 'Buyer'],
    ['Sanjana Sharma', '9312314452', 'sanjana@gmail.com', 'Buyer'],
    ['Ruchi Rajput', '9512030107', 'ruchi@gmail.com', 'Broker'],
    ['MNC Infra Capitals', '7011856362', 'desk@mncinfra.com', 'Buyer'],
    ['Meera Desai', '9876543215', 'meera@gmail.com', 'Owner'],
  ];
  for (const c of contactsSeed) {
    await run(`INSERT INTO contacts (name, phone, email, contact_type, tags_json) VALUES (?, ?, ?, ?, '["Ahmedabad"]')`, c);
  }

  // 8. Call Logs & Visit Logs & Attendance & Discovery Calls
  const callsSeed = [
    [leadIds['Axay'], 'Axay', '6351865566', 'Outgoing', 'Answered', 64, staffIds.Shailesh, 'Shailesh', 'Fresh Lead', 'Contacted', 1, 'Discussed 2 BHK budget and Satellite options'],
    [leadIds['Sanjana'], 'Sanjana', '9312314452', 'Outgoing', 'Answered', 195, staffIds.Keval, 'Keval', 'Qualified Lead', 'Visit Booked', 1, 'Confirmed weekend site visit at Airway 22'],
    [leadIds['Prince'], 'Prince Patel', '9974204663', 'Incoming', 'Answered', 340, staffIds.Keval, 'Keval', 'Contacted', 'Qualified Lead', 1, 'Asked for RERA certificate and brochure'],
    [leadIds['Neel'], 'Neel', '7069167002', 'Outgoing', 'Missed', 0, staffIds.Sonalika, 'Sonalika', 'Fresh Lead', 'Fresh Lead', 0, 'No answer, sent WhatsApp welcome'],
    [leadIds['Ratan Raj'], 'Ratan Raj', '9316419478', 'Outgoing', 'Answered', 142, staffIds.Abhiraj, 'Abhiraj', 'Visit Booked', 'Visit Completed', 1, 'Site visit feedback positive'],
  ];
  for (const cl of callsSeed) {
    await run(
      `INSERT INTO call_logs (lead_id, lead_name, phone, direction, status, duration_seconds, staff_id, staff_name, before_stage, after_stage, is_conversation, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      cl
    );
  }

  await run(
    `INSERT INTO visit_logs (lead_id, lead_name, phone, visited_by_id, visited_by_name, assigned_to_name, visit_date, message, target_type, project_names_json, property_titles_json, next_stage)
     VALUES (?, 'Axay', '6351865566', ?, 'Keval', 'Sonalika', '2026-12-14 11:30', 'Liked sample flat & clubhouse', 'Property', '["Airway 22 At Prime Location"]', '["Airway 1"]', 'Visit Completed')`,
    [leadIds['Axay'], staffIds.Keval]
  );
  await run(
    `INSERT INTO visit_logs (lead_id, lead_name, phone, visited_by_id, visited_by_name, assigned_to_name, visit_date, message, target_type, project_names_json, property_titles_json, next_stage)
     VALUES (?, 'Ratan Raj', '9316419478', ?, 'Shailesh', 'Shailesh', '2026-12-13 16:00', 'Checked 12th floor view at Infocity', 'Property', '[]', '["3 BHK Lavish at Infocity"]', 'Visit Completed')`,
    [leadIds['Ratan Raj'], staffIds.Shailesh]
  );

  for (const [sname, sid, st, ci, co] of [
    ['Keval', kevalId, 'Present', '09:30 AM', '06:45 PM'],
    ['Sonalika', staffIds.Sonalika, 'Present', '09:42 AM', '06:30 PM'],
    ['Shailesh', staffIds.Shailesh, 'On Site Visit', '10:05 AM', ''],
    ['Abhiraj', staffIds.Abhiraj, 'Present', '09:50 AM', ''],
  ]) {
    await run(
      `INSERT INTO attendance_logs (staff_id, staff_name, date_str, check_in, check_out, status, location_note)
       VALUES (?, ?, '2026-12-15', ?, ?, ?, 'Ahmedabad HQ')`,
      [sid, sname, ci, co, st]
    );
  }

  await run(
    `INSERT INTO discovery_calls (lead_name, phone, scheduled_at, agent_type, status, duration_seconds, outcome, transcript_summary)
     VALUES ('Neel', '7069167002', '2026-12-15 11:00', 'Antoc AI Voice Agent', 'Completed', 112, 'Qualified', 'Buyer confirmed 2 BHK requirement in Bopal under 65 Lakh, ready to visit Saturday.')`
  );
  await run(
    `INSERT INTO discovery_calls (lead_name, phone, scheduled_at, agent_type, status, duration_seconds, outcome, transcript_summary)
     VALUES ('Sanjana', '9312314452', '2026-12-15 14:30', 'Antoc AI Voice Agent', 'Completed', 148, 'Visit Booked', 'Confirmed site visit for Airway 22 and requested digital brochure on WhatsApp.')`
  );

  // 9. WhatsApp Templates, Chats, Broadcasts, Automations, Transactions
  const templatesSeed = [
    ['welcome_onboard', 'Utility', 'en', '', 'Thanks for joining us! We\'re excited to have you onboard. Start managing your leads, properties, and deals smarter with ANTOC.', 'Antoc AI CRM', [{ type: 'QUICK_REPLY', text: 'Get Started' }], 'Approved'],
    ['template_enquiry', 'Marketing', 'en', '', 'Hi {{1}}, Thank you for your enquiry on Antoc CRM! Our property advisor will connect with you shortly.', 'Reply STOP to opt out', [{ type: 'QUICK_REPLY', text: 'Book Demo' }, { type: 'PHONE_NUMBER', text: 'Call Now' }], 'Approved'],
    ['smart_realtor_yes', 'Marketing', 'en', 'Hello Smart Realtors', 'Still managing leads manually? With Antoc AI CRM you can send bulk messages safely, share property mini-sites, and automate follow-ups.', 'PassdnTechnologies', [{ type: 'QUICK_REPLY', text: 'YES' }, { type: 'QUICK_REPLY', text: 'NO' }], 'Approved'],
    ['chat_flow_', 'Marketing', 'en', '', 'Hey {{1}}, We got something for you. Are you looking for 2 BHK or 3 BHK Real Estate in Ahmedabad?', '', [{ type: 'QUICK_REPLY', text: 'Yes' }, { type: 'QUICK_REPLY', text: 'No' }], 'Approved'],
    ['site_visit_reminder', 'Utility', 'en', 'Site Visit Reminder', 'Hi {{1}}, reminder for your scheduled site visit at {{2}} today. Reply YES to confirm.', '', [{ type: 'QUICK_REPLY', text: 'Confirm Visit' }, { type: 'QUICK_REPLY', text: 'Reschedule' }], 'Approved'],
  ];
  for (const t of templatesSeed) {
    await run(
      `INSERT INTO whatsapp_templates (name, category, language, header_text, body_text, footer_text, buttons_json, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [t[0], t[1], t[2], t[3], t[4], t[5], JSON.stringify(t[6]), t[7]]
    );
  }

  const chat1 = await run(
    `INSERT INTO whatsapp_chats (lead_id, contact_name, phone, status, unread_count, last_message)
     VALUES (?, 'Tekwaniproperties', '9725988644', 'Open', 1, 'Commercial Property for Rent - Silver Star Complex 1300 sq ft')`,
    [null]
  );
  await run(`INSERT INTO whatsapp_messages (chat_id, sender, body, message_type) VALUES (?, 'customer', 'Commercial Property for Rent - Location: 401/C Silver Star Complex, Gota Chandlodiya, Ahmedabad. Size: 1300 sq ft, Rent Rs 27/sqft.', 'text')`, [chat1.lastInsertRowid]);
  await run(`INSERT INTO whatsapp_messages (chat_id, sender, body, message_type) VALUES (?, 'agent', 'Thanks Ashish ji! Received the Silver Star Complex details and added to our Properties inventory.', 'text')`, [chat1.lastInsertRowid]);

  const chat2 = await run(
    `INSERT INTO whatsapp_chats (lead_id, contact_name, phone, status, unread_count, last_message)
     VALUES (?, 'Sanjana', '9312314452', 'Open', 0, 'Confirmed for tomorrow 11 AM site visit!')`,
    [leadIds['Sanjana']]
  );
  await run(`INSERT INTO whatsapp_messages (chat_id, sender, body, message_type, template_name) VALUES (?, 'agent', 'Hi Sanjana, your site visit for Airway 22 At Prime Location is scheduled for tomorrow at 11:00 AM.', 'template', 'site_visit_reminder')`, [chat2.lastInsertRowid]);
  await run(`INSERT INTO whatsapp_messages (chat_id, sender, body, message_type) VALUES (?, 'customer', 'Confirmed for tomorrow 11 AM site visit!', 'text')`, [chat2.lastInsertRowid]);

  await run(
    `INSERT INTO whatsapp_broadcasts (name, template_name, recipients_count, sent_count, failed_count, status)
     VALUES ('Pre-Launch Airway 22 VIP Invite', 'smart_realtor_yes', 420, 398, 22, 'Completed')`
  );
  await run(
    `INSERT INTO whatsapp_broadcasts (name, template_name, recipients_count, sent_count, failed_count, status)
     VALUES ('Weekend Site Visit Drive', 'template_enquiry', 180, 174, 6, 'Completed')`
  );

  const sampleFlow = {
    nodes: [
      { id: 'n1', type: 'set_buttons', label: 'Set Buttons', text: 'Are you looking for property?', buttons: ['Yes', 'No'], x: 140, y: 180 },
      { id: 'n2', type: 'set_buttons', label: 'Set Buttons', text: 'Great! Are you looking for 2 BHK or 3 BHK?', buttons: ['2 BHK', '3 BHK'], x: 420, y: 120 },
      { id: 'n3', type: 'send_message', label: 'Send Message', text: 'No problem. If you change your mind later, just message us and we will help you find a property.', x: 420, y: 310 },
      { id: 'n4', type: 'send_message', label: 'Send Message', text: 'Got it, you are looking for a 2 BHK property. Our team will share verified 2 BHK options with you shortly.', x: 700, y: 60 },
      { id: 'n5', type: 'send_message', label: 'Send Message', text: 'Great, you are looking for a 3 BHK property. Our team will share 3 BHK options with you shortly.', x: 700, y: 210 },
      { id: 'n6', type: 'end_flow', label: 'End Flow', text: 'Flow complete', x: 960, y: 140 },
    ],
    edges: [
      { from: 'n1', to: 'n2', condition: 'Yes' },
      { from: 'n1', to: 'n3', condition: 'No' },
      { from: 'n2', to: 'n4', condition: '2 BHK' },
      { from: 'n2', to: 'n5', condition: '3 BHK' },
      { from: 'n4', to: 'n6' },
      { from: 'n5', to: 'n6' },
    ],
  };

  await run(
    `INSERT INTO whatsapp_automations (name, category, trigger_type, trigger_config_json, flow_json, runs_mode, runs_count, done_count, is_active)
     VALUES ('Property Qualification Flow', 'Incoming', 'keyword_match', ?, ?, 'Every time', 48, 39, 1)`,
    [JSON.stringify({ mode: 'keywords', matchType: 'any', keywords: ['price', 'location', 'bhk', 'flat'] }), JSON.stringify(sampleFlow)]
  );
  await run(
    `INSERT INTO whatsapp_automations (name, category, trigger_type, trigger_config_json, flow_json, runs_mode, runs_count, done_count, is_active)
     VALUES ('Welcome New Lead', 'Lead added', 'new_lead', ?, '{}', 'Every time', 112, 110, 1)`,
    [JSON.stringify({ sources: ['Meta', 'Website', '99Acres', 'Manual Entry'], fallbackTemplate: 'template_enquiry', byCampaign: true })]
  );
  await run(
    `INSERT INTO whatsapp_automations (name, category, trigger_type, trigger_config_json, flow_json, runs_mode, runs_count, done_count, is_active)
     VALUES ('Contacted - Stage nurture', 'Stage nurture', 'stage_enter', ?, '{}', 'Every time', 24, 19, 1)`,
    [JSON.stringify({ stage: 'Contacted', onEnterTemplate: 'welcome_onboard', steps: [{ scheduleType: 'Relative', days: 1, hours: 0, template: 'chat_flow_' }, { scheduleType: 'Relative', days: 2, hours: 0, template: 'template_enquiry' }] })]
  );
  await run(
    `INSERT INTO whatsapp_automations (name, category, trigger_type, trigger_config_json, flow_json, runs_mode, runs_count, done_count, is_active)
     VALUES ('Site Visit Reminder (30 min before)', 'Reminder', 'reminder', ?, '{}', 'Every time', 18, 18, 1)`,
    [JSON.stringify({ offset: 'Site visit before 30 min', leadTemplate: 'site_visit_reminder', notifyStaff: true, staffTemplate: 'site_visit_reminder' })]
  );

  await run(`INSERT INTO whatsapp_transactions (description, amount, tx_type, balance_after) VALUES ('Wallet Top-up via Razorpay', 5000.00, 'credit', 5000.00)`);
  await run(`INSERT INTO whatsapp_transactions (description, amount, tx_type, balance_after) VALUES ('Pre-Launch Airway 22 Broadcast (398 msgs)', 1811.80, 'debit', 3188.20)`);

  // 10. Integrations (Omnichannel: Core -> India Real Estate -> India B2B -> Global Real Estate -> Global CRMs & Lead Tools)
  for (const item of INTEGRATION_CATALOG) {
    await run(
      `INSERT INTO integrations (platform_key, name, category, description, is_connected, webhook_token, config_json, total_leads, new_leads, contacted_leads, converted_leads)
       VALUES (?, ?, ?, ?, ?, ?, '{}', ?, ?, ?, ?)`,
      [item.key, item.name, item.category, item.description, item.connected, item.token, ...item.stats]
    );
  }

  // 11. Brochures + Tracked Links
  const br1 = await run(
    `INSERT INTO brochures (slug, name, description, file_url, thumbnail_url, lock_name, action_call, action_whatsapp, action_custom_url, custom_url, custom_url_text, total_views, total_shares, total_stay_seconds)
     VALUES ('airway-22-brochure', 'Airway 22 Luxury Brochure', 'Complete floor plans, amenities & RERA specifications for Airway 22.', '/sample-brochure.pdf', '/images/project-aerial.svg', 0, 1, 1, 1, '/site', 'Visit Project Micro-Site', 221, 596, 1845)`
  );
  const br2 = await run(
    `INSERT INTO brochures (slug, name, description, file_url, thumbnail_url, lock_name, action_call, action_whatsapp, action_custom_url, custom_url, custom_url_text, total_views, total_shares, total_stay_seconds)
     VALUES ('antoc-ai-crm-overview', 'Antoc AI CRM Feature Overview', 'Product deck showcasing Real Estate Lead Automation, Building Inventory & WhatsApp Suite.', '/sample-brochure.pdf', '', 0, 1, 1, 0, '', 'Book Demo', 87, 407, 640)`
  );
  await run(
    `INSERT INTO brochure_links (brochure_id, token, recipient_name, recipient_phone, views_count, stay_seconds, sent_by, last_open_at)
     VALUES (?, 'br_sanjana_01', 'Sanjana Sharma', '9312314452', 3, 95, 'Keval', '2026-12-14 17:12')`,
    [br1.lastInsertRowid]
  );
  await run(
    `INSERT INTO brochure_links (brochure_id, token, recipient_name, recipient_phone, views_count, stay_seconds, sent_by, last_open_at)
     VALUES (?, 'br_rishi_02', 'Rishi Kapdalya', '9342526367', 2, 65, 'Sonalika', '2026-12-13 12:48')`,
    [br1.lastInsertRowid]
  );
  await run(
    `INSERT INTO brochure_links (brochure_id, token, recipient_name, recipient_phone, views_count, stay_seconds, sent_by, last_open_at)
     VALUES (?, 'br_neel_03', 'Neel Patel', '7069167002', 0, 0, 'Keval', '')`,
    [br2.lastInsertRowid]
  );

  // 12. Website Submissions & Public Forms
  await run(
    `INSERT INTO website_submissions (name, phone, email, property_interest, message, source_page, synced_lead_id)
     VALUES ('Vikram Patel', '9736643510', 'vikram@gmail.com', 'Airway 22 At Prime Location', 'Please share 3 BHK price sheet and floor plan.', 'Home Hero Form', ?)`,
    [leadIds['Ratan Raj']]
  );
  await run(
    `INSERT INTO public_forms (slug, title, description, fields_json, submissions_count, is_active)
     VALUES ('site-visit-booking', 'Schedule a VIP Site Visit', 'Capture buyer preferences directly into Antoc AI CRM.', ?, 18, 1)`,
    [JSON.stringify(['Full Name', 'Phone Number', 'Alternate Mobile', 'Listing Type', 'Construction Type', 'Property Type', 'City & Areas', 'Min/Max Area', 'Min/Max Price', 'Additional Requirements'])]
  );

  console.log('[Seed] Done seeding Antoc AI CRM.');
}
