CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'Sales',
  status TEXT NOT NULL DEFAULT 'Active',
  password_hash TEXT NOT NULL,
  supervisor_id INTEGER,
  page_permissions_json TEXT NOT NULL DEFAULT '{}',
  notification_prefs_json TEXT NOT NULL DEFAULT '{}',
  staff_permissions_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS business_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  business_name TEXT NOT NULL DEFAULT 'Antoc Realty',
  owner_phone TEXT NOT NULL DEFAULT '7048136875',
  city TEXT NOT NULL DEFAULT 'Ahmedabad',
  plan_name TEXT NOT NULL DEFAULT 'Pro Monthly',
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  next_payment TEXT NOT NULL DEFAULT '2026-04-01',
  plan_amount INTEGER NOT NULL DEFAULT 800,
  order_wise_status INTEGER NOT NULL DEFAULT 0,
  auto_assign_enabled INTEGER NOT NULL DEFAULT 1,
  lead_statuses_json TEXT NOT NULL,
  remark_statuses_json TEXT NOT NULL,
  remark_messages_json TEXT NOT NULL,
  auto_assign_rules_json TEXT NOT NULL,
  whatsapp_profile_json TEXT NOT NULL,
  whatsapp_credits REAL NOT NULL DEFAULT 3188.20,
  website_config_json TEXT NOT NULL,
  custom_domain TEXT DEFAULT 'keval.passdn.com',
  website_published INTEGER NOT NULL DEFAULT 1,
  brochure_branding_json TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  alt_phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'Medium',
  stage TEXT NOT NULL DEFAULT 'Fresh Lead',
  source TEXT NOT NULL DEFAULT 'Manual Entry',
  primary_source TEXT NOT NULL DEFAULT 'Manual Entry',
  project_id INTEGER,
  project_name TEXT DEFAULT '',
  page_id TEXT DEFAULT '',
  form_id TEXT DEFAULT '',
  ad_id TEXT DEFAULT '',
  assigned_staff_id INTEGER,
  secondary_staff_id INTEGER,
  channel_partner TEXT DEFAULT '',
  listing_type TEXT DEFAULT 'Buy',
  construction_type TEXT DEFAULT 'Ready to Move',
  property_type TEXT DEFAULT 'Residential',
  specific_property_type TEXT DEFAULT 'Flat',
  bhk TEXT DEFAULT '2 BHK',
  furnishing TEXT DEFAULT 'Semi-furnished',
  city TEXT DEFAULT 'Ahmedabad',
  areas_json TEXT NOT NULL DEFAULT '[]',
  min_area INTEGER DEFAULT 0,
  max_area INTEGER DEFAULT 0,
  min_price INTEGER DEFAULT 0,
  max_price INTEGER DEFAULT 0,
  additional_requirements TEXT DEFAULT '',
  latest_remark TEXT DEFAULT '',
  site_visit_count INTEGER NOT NULL DEFAULT 0,
  site_visit_completed INTEGER NOT NULL DEFAULT 0,
  reengaged_count INTEGER NOT NULL DEFAULT 0,
  is_duplicate INTEGER NOT NULL DEFAULT 0,
  rejection_reason TEXT DEFAULT '',
  deal_value INTEGER DEFAULT 0,
  closed_at TEXT DEFAULT '',
  starred INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lead_remarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL,
  remark_status TEXT NOT NULL,
  message TEXT DEFAULT '',
  scheduled_at TEXT DEFAULT '',
  assigned_staff_id INTEGER,
  created_by_name TEXT NOT NULL,
  target_type TEXT DEFAULT '',
  target_id INTEGER,
  target_title TEXT DEFAULT '',
  status_from TEXT DEFAULT '',
  status_to TEXT DEFAULT '',
  is_done INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lead_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL,
  event_type TEXT NOT NULL,
  description TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS properties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  property_by TEXT NOT NULL DEFAULT 'Owner',
  owner_name TEXT DEFAULT '',
  owner_phone TEXT DEFAULT '',
  listing_type TEXT NOT NULL DEFAULT 'Sell',
  construction_status TEXT NOT NULL DEFAULT 'Ready to Move',
  category TEXT NOT NULL DEFAULT 'Residential',
  property_type TEXT NOT NULL DEFAULT 'Flat',
  furnishing TEXT NOT NULL DEFAULT 'Semi-furnished',
  bhk TEXT DEFAULT '2 BHK',
  wing TEXT DEFAULT '',
  unit_number TEXT DEFAULT '',
  description TEXT DEFAULT '',
  city TEXT DEFAULT 'Ahmedabad',
  availability_status TEXT NOT NULL DEFAULT 'Active',
  area_name TEXT DEFAULT '',
  area_sqft INTEGER DEFAULT 0,
  landmark TEXT DEFAULT '',
  facing TEXT DEFAULT '',
  parking TEXT DEFAULT '1 Covered',
  allowed_occupancy TEXT DEFAULT 'All',
  price INTEGER DEFAULT 0,
  images_json TEXT NOT NULL DEFAULT '[]',
  locked_fields_json TEXT NOT NULL DEFAULT '[]',
  lock_history_json TEXT NOT NULL DEFAULT '[]',
  added_by TEXT DEFAULT 'Antoc Demo',
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  project_type TEXT NOT NULL DEFAULT 'Residential',
  rera_number TEXT DEFAULT '',
  starting_price INTEGER DEFAULT 0,
  description TEXT DEFAULT '',
  master_plan_size TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pre Launch',
  possession_date TEXT DEFAULT '',
  images_json TEXT NOT NULL DEFAULT '[]',
  brochure_url TEXT DEFAULT '',
  address TEXT DEFAULT '',
  google_maps_link TEXT DEFAULT '',
  youtube_url TEXT DEFAULT '',
  amenities_json TEXT NOT NULL DEFAULT '[]',
  nearby_locations_json TEXT NOT NULL DEFAULT '[]',
  unit_plans_json TEXT NOT NULL DEFAULT '[]',
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS buildings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  address TEXT DEFAULT '',
  description TEXT DEFAULT '',
  latitude TEXT DEFAULT '',
  longitude TEXT DEFAULT '',
  cover_image TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',
  building_type TEXT NOT NULL DEFAULT 'Residential',
  wings_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS building_units (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  building_id INTEGER NOT NULL,
  wing_code TEXT NOT NULL,
  wing_name TEXT NOT NULL,
  floor_no INTEGER NOT NULL,
  unit_number TEXT NOT NULL,
  configuration TEXT NOT NULL DEFAULT '2 BHK',
  area_sqft INTEGER DEFAULT 1250,
  status TEXT NOT NULL DEFAULT 'Available',
  hold_amount INTEGER DEFAULT 0,
  hold_date TEXT DEFAULT '',
  hold_remark TEXT DEFAULT '',
  booking_date TEXT DEFAULT '',
  booking_remark TEXT DEFAULT '',
  agreement_value INTEGER DEFAULT 0,
  customer_name TEXT DEFAULT '',
  customer_phone TEXT DEFAULT '',
  lead_id INTEGER,
  remarks_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS post_sale_milestones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit_id INTEGER NOT NULL,
  building_name TEXT NOT NULL,
  unit_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  agreement_value INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  due_date TEXT NOT NULL,
  amount INTEGER NOT NULL DEFAULT 0,
  paid_amount INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending',
  payment_mode TEXT DEFAULT '',
  receipt_no TEXT DEFAULT '',
  paid_at TEXT DEFAULT '',
  checklist_json TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  contact_type TEXT NOT NULL DEFAULT 'Buyer',
  tags_json TEXT NOT NULL DEFAULT '[]',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS call_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER,
  lead_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'Outgoing',
  status TEXT NOT NULL DEFAULT 'Answered',
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  staff_id INTEGER,
  staff_name TEXT NOT NULL,
  before_stage TEXT DEFAULT 'Fresh Lead',
  after_stage TEXT DEFAULT 'Contacted',
  is_conversation INTEGER NOT NULL DEFAULT 1,
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS visit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER,
  lead_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  visited_by_id INTEGER,
  visited_by_name TEXT NOT NULL,
  assigned_to_name TEXT DEFAULT '',
  visit_date TEXT NOT NULL,
  message TEXT DEFAULT '',
  target_type TEXT DEFAULT 'Property',
  project_names_json TEXT NOT NULL DEFAULT '[]',
  property_titles_json TEXT NOT NULL DEFAULT '[]',
  next_stage TEXT DEFAULT 'Visit Completed',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  staff_name TEXT NOT NULL,
  date_str TEXT NOT NULL,
  check_in TEXT DEFAULT '',
  check_out TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Present',
  location_note TEXT DEFAULT 'Office HQ',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS discovery_calls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,
  agent_type TEXT NOT NULL DEFAULT 'Antoc AI Voice Agent',
  status TEXT NOT NULL DEFAULT 'Completed',
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  outcome TEXT DEFAULT 'Qualified',
  transcript_summary TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_chats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER,
  contact_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open',
  unread_count INTEGER NOT NULL DEFAULT 0,
  last_message TEXT DEFAULT '',
  last_message_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id INTEGER NOT NULL,
  sender TEXT NOT NULL,
  body TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text',
  template_name TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL DEFAULT 'Marketing',
  language TEXT NOT NULL DEFAULT 'en',
  header_text TEXT DEFAULT '',
  body_text TEXT NOT NULL,
  footer_text TEXT DEFAULT '',
  buttons_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'Approved',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_broadcasts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  template_id INTEGER,
  template_name TEXT NOT NULL,
  recipients_count INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Completed',
  scheduled_at TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_automations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  trigger_type TEXT NOT NULL,
  trigger_config_json TEXT NOT NULL DEFAULT '{}',
  flow_json TEXT NOT NULL DEFAULT '{}',
  runs_mode TEXT NOT NULL DEFAULT 'Every time',
  runs_count INTEGER NOT NULL DEFAULT 0,
  done_count INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  description TEXT NOT NULL,
  amount REAL NOT NULL,
  tx_type TEXT NOT NULL DEFAULT 'debit',
  balance_after REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS integrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  platform_key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Portal',
  description TEXT NOT NULL,
  is_connected INTEGER NOT NULL DEFAULT 0,
  webhook_token TEXT NOT NULL,
  config_json TEXT NOT NULL DEFAULT '{}',
  total_leads INTEGER NOT NULL DEFAULT 0,
  new_leads INTEGER NOT NULL DEFAULT 0,
  contacted_leads INTEGER NOT NULL DEFAULT 0,
  converted_leads INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS brochures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  file_url TEXT NOT NULL,
  thumbnail_url TEXT DEFAULT '',
  lock_name INTEGER NOT NULL DEFAULT 0,
  action_call INTEGER NOT NULL DEFAULT 1,
  action_whatsapp INTEGER NOT NULL DEFAULT 1,
  action_custom_url INTEGER NOT NULL DEFAULT 0,
  custom_url TEXT DEFAULT '',
  custom_url_text TEXT DEFAULT 'Learn More',
  total_views INTEGER NOT NULL DEFAULT 0,
  total_shares INTEGER NOT NULL DEFAULT 0,
  total_stay_seconds INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS brochure_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brochure_id INTEGER NOT NULL,
  token TEXT UNIQUE NOT NULL,
  recipient_name TEXT DEFAULT 'Prospect',
  recipient_phone TEXT NOT NULL,
  views_count INTEGER NOT NULL DEFAULT 0,
  stay_seconds INTEGER NOT NULL DEFAULT 0,
  sent_by TEXT DEFAULT 'Keval',
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_open_at TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS website_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  property_interest TEXT DEFAULT '',
  message TEXT DEFAULT '',
  source_page TEXT DEFAULT 'Home',
  synced_lead_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS public_forms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  fields_json TEXT NOT NULL DEFAULT '[]',
  submissions_count INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS website_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  target_title TEXT NOT NULL,
  target_url TEXT NOT NULL,
  utm_source TEXT DEFAULT 'direct',
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bulk_import_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL DEFAULT 'leads',
  filename TEXT NOT NULL,
  rows_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Completed',
  uploaded_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
