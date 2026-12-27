-- MySQL 8.0 / MariaDB Schema for Hostinger & Hostycare Cloud Platforms
CREATE TABLE IF NOT EXISTS staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) UNIQUE NOT NULL,
  phone VARCHAR(40),
  role VARCHAR(80) NOT NULL DEFAULT 'Sales',
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  password_hash VARCHAR(255) NOT NULL,
  supervisor_id INT NULL,
  page_permissions_json LONGTEXT NOT NULL,
  notification_prefs_json LONGTEXT NOT NULL,
  staff_permissions_json LONGTEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS business_settings (
  id INT PRIMARY KEY,
  business_name VARCHAR(190) NOT NULL DEFAULT 'Antoc Realty',
  owner_phone VARCHAR(40) NOT NULL DEFAULT '7048136875',
  city VARCHAR(120) NOT NULL DEFAULT 'Ahmedabad',
  plan_name VARCHAR(80) NOT NULL DEFAULT 'Pro Monthly',
  billing_cycle VARCHAR(30) NOT NULL DEFAULT 'monthly',
  next_payment VARCHAR(30) NOT NULL DEFAULT '2026-04-01',
  plan_amount INT NOT NULL DEFAULT 800,
  order_wise_status TINYINT(1) NOT NULL DEFAULT 0,
  auto_assign_enabled TINYINT(1) NOT NULL DEFAULT 1,
  lead_statuses_json LONGTEXT NOT NULL,
  remark_statuses_json LONGTEXT NOT NULL,
  remark_messages_json LONGTEXT NOT NULL,
  auto_assign_rules_json LONGTEXT NOT NULL,
  whatsapp_profile_json LONGTEXT NOT NULL,
  whatsapp_credits DECIMAL(12,2) NOT NULL DEFAULT 3188.20,
  website_config_json LONGTEXT NOT NULL,
  custom_domain VARCHAR(190) DEFAULT 'keval.passdn.com',
  website_published TINYINT(1) NOT NULL DEFAULT 1,
  brochure_branding_json LONGTEXT
);

CREATE TABLE IF NOT EXISTS leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(80) UNIQUE NOT NULL,
  name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  alt_phone VARCHAR(40) DEFAULT '',
  email VARCHAR(180) DEFAULT '',
  priority VARCHAR(30) NOT NULL DEFAULT 'Medium',
  stage VARCHAR(80) NOT NULL DEFAULT 'Fresh Lead',
  source VARCHAR(80) NOT NULL DEFAULT 'Manual Entry',
  primary_source VARCHAR(80) NOT NULL DEFAULT 'Manual Entry',
  project_id INT NULL,
  project_name VARCHAR(190) DEFAULT '',
  page_id VARCHAR(120) DEFAULT '',
  form_id VARCHAR(120) DEFAULT '',
  ad_id VARCHAR(120) DEFAULT '',
  assigned_staff_id INT NULL,
  secondary_staff_id INT NULL,
  channel_partner VARCHAR(150) DEFAULT '',
  listing_type VARCHAR(30) DEFAULT 'Buy',
  construction_type VARCHAR(60) DEFAULT 'Ready to Move',
  property_type VARCHAR(60) DEFAULT 'Residential',
  specific_property_type VARCHAR(80) DEFAULT 'Flat',
  bhk VARCHAR(30) DEFAULT '2 BHK',
  furnishing VARCHAR(40) DEFAULT 'Semi-furnished',
  city VARCHAR(100) DEFAULT 'Ahmedabad',
  areas_json TEXT NOT NULL,
  min_area INT DEFAULT 0,
  max_area INT DEFAULT 0,
  min_price BIGINT DEFAULT 0,
  max_price BIGINT DEFAULT 0,
  additional_requirements TEXT,
  latest_remark TEXT,
  site_visit_count INT NOT NULL DEFAULT 0,
  site_visit_completed INT NOT NULL DEFAULT 0,
  reengaged_count INT NOT NULL DEFAULT 0,
  is_duplicate TINYINT(1) NOT NULL DEFAULT 0,
  rejection_reason VARCHAR(190) DEFAULT '',
  deal_value BIGINT DEFAULT 0,
  closed_at VARCHAR(40) DEFAULT '',
  starred TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lead_remarks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_id INT NOT NULL,
  remark_status VARCHAR(80) NOT NULL,
  message TEXT,
  scheduled_at VARCHAR(50) DEFAULT '',
  assigned_staff_id INT NULL,
  created_by_name VARCHAR(120) NOT NULL,
  target_type VARCHAR(40) DEFAULT '',
  target_id INT NULL,
  target_title VARCHAR(190) DEFAULT '',
  status_from VARCHAR(80) DEFAULT '',
  status_to VARCHAR(80) DEFAULT '',
  is_done TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lead_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_id INT NOT NULL,
  event_type VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  actor_name VARCHAR(120) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS properties (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(190) NOT NULL,
  property_by VARCHAR(40) NOT NULL DEFAULT 'Owner',
  owner_name VARCHAR(150) DEFAULT '',
  owner_phone VARCHAR(40) DEFAULT '',
  listing_type VARCHAR(30) NOT NULL DEFAULT 'Sell',
  construction_status VARCHAR(50) NOT NULL DEFAULT 'Ready to Move',
  category VARCHAR(50) NOT NULL DEFAULT 'Residential',
  property_type VARCHAR(80) NOT NULL DEFAULT 'Flat',
  furnishing VARCHAR(40) NOT NULL DEFAULT 'Semi-furnished',
  bhk VARCHAR(30) DEFAULT '2 BHK',
  wing VARCHAR(40) DEFAULT '',
  unit_number VARCHAR(40) DEFAULT '',
  description TEXT,
  city VARCHAR(100) DEFAULT 'Ahmedabad',
  availability_status VARCHAR(40) NOT NULL DEFAULT 'Active',
  area_name VARCHAR(120) DEFAULT '',
  area_sqft INT DEFAULT 0,
  landmark VARCHAR(180) DEFAULT '',
  facing VARCHAR(60) DEFAULT '',
  parking VARCHAR(80) DEFAULT '1 Covered',
  allowed_occupancy VARCHAR(60) DEFAULT 'All',
  price BIGINT DEFAULT 0,
  images_json LONGTEXT NOT NULL,
  locked_fields_json TEXT NOT NULL,
  lock_history_json LONGTEXT NOT NULL,
  added_by VARCHAR(120) DEFAULT 'Antoc Demo',
  view_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(80) UNIQUE NOT NULL,
  title VARCHAR(190) NOT NULL,
  project_type VARCHAR(50) NOT NULL DEFAULT 'Residential',
  rera_number VARCHAR(120) DEFAULT '',
  starting_price BIGINT DEFAULT 0,
  description TEXT,
  master_plan_size VARCHAR(80) DEFAULT '',
  status VARCHAR(50) NOT NULL DEFAULT 'Pre Launch',
  possession_date VARCHAR(40) DEFAULT '',
  images_json LONGTEXT NOT NULL,
  brochure_url TEXT,
  address TEXT,
  google_maps_link TEXT,
  youtube_url TEXT,
  amenities_json TEXT NOT NULL,
  nearby_locations_json TEXT NOT NULL,
  unit_plans_json LONGTEXT NOT NULL,
  view_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS buildings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(190) NOT NULL,
  address TEXT,
  description TEXT,
  latitude VARCHAR(40) DEFAULT '',
  longitude VARCHAR(40) DEFAULT '',
  cover_image TEXT,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  building_type VARCHAR(50) NOT NULL DEFAULT 'Residential',
  wings_json LONGTEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS building_units (
  id INT AUTO_INCREMENT PRIMARY KEY,
  building_id INT NOT NULL,
  wing_code VARCHAR(20) NOT NULL,
  wing_name VARCHAR(80) NOT NULL,
  floor_no INT NOT NULL,
  unit_number VARCHAR(40) NOT NULL,
  configuration VARCHAR(40) NOT NULL DEFAULT '2 BHK',
  area_sqft INT DEFAULT 1250,
  status VARCHAR(30) NOT NULL DEFAULT 'Available',
  hold_amount BIGINT DEFAULT 0,
  hold_date VARCHAR(40) DEFAULT '',
  hold_remark TEXT,
  booking_date VARCHAR(40) DEFAULT '',
  booking_remark TEXT,
  agreement_value BIGINT DEFAULT 0,
  customer_name VARCHAR(150) DEFAULT '',
  customer_phone VARCHAR(40) DEFAULT '',
  lead_id INT NULL,
  remarks_json LONGTEXT,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS post_sale_milestones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  unit_id INT NOT NULL,
  building_name VARCHAR(190) NOT NULL,
  unit_number VARCHAR(40) NOT NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_phone VARCHAR(40) NOT NULL,
  agreement_value BIGINT NOT NULL DEFAULT 0,
  title VARCHAR(180) NOT NULL,
  due_date VARCHAR(40) NOT NULL,
  amount BIGINT NOT NULL DEFAULT 0,
  paid_amount BIGINT NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  payment_mode VARCHAR(60) DEFAULT '',
  receipt_no VARCHAR(80) DEFAULT '',
  paid_at VARCHAR(40) DEFAULT '',
  checklist_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  email VARCHAR(180) DEFAULT '',
  contact_type VARCHAR(40) NOT NULL DEFAULT 'Buyer',
  tags_json TEXT NOT NULL,
  notes TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS call_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_id INT NULL,
  lead_name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  direction VARCHAR(30) NOT NULL DEFAULT 'Outgoing',
  status VARCHAR(40) NOT NULL DEFAULT 'Answered',
  duration_seconds INT NOT NULL DEFAULT 0,
  staff_id INT NULL,
  staff_name VARCHAR(120) NOT NULL,
  before_stage VARCHAR(80) DEFAULT 'Fresh Lead',
  after_stage VARCHAR(80) DEFAULT 'Contacted',
  is_conversation TINYINT(1) NOT NULL DEFAULT 1,
  notes TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS visit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_id INT NULL,
  lead_name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  visited_by_id INT NULL,
  visited_by_name VARCHAR(120) NOT NULL,
  assigned_to_name VARCHAR(120) DEFAULT '',
  visit_date VARCHAR(50) NOT NULL,
  message TEXT,
  target_type VARCHAR(40) DEFAULT 'Property',
  project_names_json TEXT NOT NULL,
  property_titles_json TEXT NOT NULL,
  next_stage VARCHAR(80) DEFAULT 'Visit Completed',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staff_id INT NOT NULL,
  staff_name VARCHAR(120) NOT NULL,
  date_str VARCHAR(30) NOT NULL,
  check_in VARCHAR(40) DEFAULT '',
  check_out VARCHAR(40) DEFAULT '',
  status VARCHAR(40) NOT NULL DEFAULT 'Present',
  location_note VARCHAR(180) DEFAULT 'Office HQ',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS discovery_calls (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  scheduled_at VARCHAR(50) NOT NULL,
  agent_type VARCHAR(100) NOT NULL DEFAULT 'Antoc AI Voice Agent',
  status VARCHAR(40) NOT NULL DEFAULT 'Completed',
  duration_seconds INT NOT NULL DEFAULT 0,
  outcome VARCHAR(80) DEFAULT 'Qualified',
  transcript_summary TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS whatsapp_chats (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_id INT NULL,
  contact_name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Open',
  unread_count INT NOT NULL DEFAULT 0,
  last_message TEXT,
  last_message_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  chat_id INT NOT NULL,
  sender VARCHAR(30) NOT NULL,
  body TEXT NOT NULL,
  message_type VARCHAR(40) NOT NULL DEFAULT 'text',
  template_name VARCHAR(120) DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS whatsapp_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) UNIQUE NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'Marketing',
  language VARCHAR(20) NOT NULL DEFAULT 'en',
  header_text TEXT,
  body_text TEXT NOT NULL,
  footer_text TEXT,
  buttons_json TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Approved',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS whatsapp_broadcasts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  template_id INT NULL,
  template_name VARCHAR(140) NOT NULL,
  recipients_count INT NOT NULL DEFAULT 0,
  sent_count INT NOT NULL DEFAULT 0,
  failed_count INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'Completed',
  scheduled_at VARCHAR(50) DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS whatsapp_automations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  category VARCHAR(60) NOT NULL,
  trigger_type VARCHAR(80) NOT NULL,
  trigger_config_json LONGTEXT NOT NULL,
  flow_json LONGTEXT NOT NULL,
  runs_mode VARCHAR(40) NOT NULL DEFAULT 'Every time',
  runs_count INT NOT NULL DEFAULT 0,
  done_count INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS whatsapp_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  description VARCHAR(190) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  tx_type VARCHAR(20) NOT NULL DEFAULT 'debit',
  balance_after DECIMAL(12,2) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS integrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  platform_key VARCHAR(80) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'Portal',
  description TEXT NOT NULL,
  is_connected TINYINT(1) NOT NULL DEFAULT 0,
  webhook_token VARCHAR(120) NOT NULL,
  config_json LONGTEXT NOT NULL,
  total_leads INT NOT NULL DEFAULT 0,
  new_leads INT NOT NULL DEFAULT 0,
  contacted_leads INT NOT NULL DEFAULT 0,
  converted_leads INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS brochures (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  name VARCHAR(190) NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  thumbnail_url TEXT,
  lock_name TINYINT(1) NOT NULL DEFAULT 0,
  action_call TINYINT(1) NOT NULL DEFAULT 1,
  action_whatsapp TINYINT(1) NOT NULL DEFAULT 1,
  action_custom_url TINYINT(1) NOT NULL DEFAULT 0,
  custom_url TEXT,
  custom_url_text VARCHAR(120) DEFAULT 'Learn More',
  total_views INT NOT NULL DEFAULT 0,
  total_shares INT NOT NULL DEFAULT 0,
  total_stay_seconds INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS brochure_links (
  id INT AUTO_INCREMENT PRIMARY KEY,
  brochure_id INT NOT NULL,
  token VARCHAR(120) UNIQUE NOT NULL,
  recipient_name VARCHAR(150) DEFAULT 'Prospect',
  recipient_phone VARCHAR(40) NOT NULL,
  views_count INT NOT NULL DEFAULT 0,
  stay_seconds INT NOT NULL DEFAULT 0,
  sent_by VARCHAR(120) DEFAULT 'Keval',
  sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_open_at VARCHAR(50) DEFAULT ''
);

CREATE TABLE IF NOT EXISTS website_submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  email VARCHAR(180) DEFAULT '',
  property_interest VARCHAR(190) DEFAULT '',
  message TEXT,
  source_page VARCHAR(100) DEFAULT 'Home',
  synced_lead_id INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public_forms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  title VARCHAR(190) NOT NULL,
  description TEXT,
  fields_json LONGTEXT NOT NULL,
  submissions_count INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS website_links (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  target_title VARCHAR(190) NOT NULL,
  target_url TEXT NOT NULL,
  utm_source VARCHAR(80) DEFAULT 'direct',
  clicks INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bulk_import_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entity_type VARCHAR(40) NOT NULL DEFAULT 'leads',
  filename VARCHAR(190) NOT NULL,
  rows_count INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'Completed',
  uploaded_by VARCHAR(120) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
