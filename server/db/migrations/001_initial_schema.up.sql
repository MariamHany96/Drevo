-- Drevo schema for PostgreSQL. Flags are SMALLINT 0/1 because the API layer reads them that way.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE platform_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  totp_secret TEXT,
  active SMALLINT NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_admin_users_email ON admin_users (lower(email));

CREATE TABLE students (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  gender TEXT CHECK (gender IS NULL OR gender IN ('male','female')),
  area TEXT,
  area_ar TEXT,
  transmission TEXT DEFAULT 'automatic',
  goals_json JSONB NOT NULL DEFAULT '[]',
  id_verified SMALLINT NOT NULL DEFAULT 0 CHECK (id_verified IN (0,1)),
  onboarded SMALLINT NOT NULL DEFAULT 0 CHECK (onboarded IN (0,1)),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE training_centers (
  id TEXT PRIMARY KEY,
  org_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  logo_url TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  contact_person_name TEXT NOT NULL,
  contact_person_phone TEXT NOT NULL,
  location_area TEXT NOT NULL,
  location_area_ar TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  address_ar TEXT NOT NULL DEFAULT '',
  coordinates_json JSONB NOT NULL DEFAULT '{}',
  points_json JSONB NOT NULL DEFAULT '[]',
  service_areas_json JSONB NOT NULL DEFAULT '[]',
  services_offered_json JSONB NOT NULL DEFAULT '[]',
  transmissions_offered_json JSONB NOT NULL DEFAULT '["automatic"]',
  declared_instructors_count INTEGER NOT NULL DEFAULT 1,
  base_price_egp INTEGER NOT NULL DEFAULT 3000 CHECK (base_price_egp >= 0),
  commission_rate DOUBLE PRECISION NOT NULL DEFAULT 0.15 CHECK (commission_rate >= 0 AND commission_rate <= 1),
  customer_price_egp INTEGER NOT NULL DEFAULT 3450 CHECK (customer_price_egp >= 0),
  package_pricing_json JSONB NOT NULL DEFAULT '{}',
  agreement_terms TEXT DEFAULT '',
  documents_json JSONB NOT NULL DEFAULT '{}',
  session_duration_minutes INTEGER NOT NULL DEFAULT 120 CHECK (session_duration_minutes BETWEEN 30 AND 360),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','active','suspended','rejected','docs_requested')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE center_users (
  id TEXT PRIMARY KEY,
  center_id TEXT NOT NULL REFERENCES training_centers(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('center_admin','center_staff')),
  active SMALLINT NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_center_users_username ON center_users (lower(username));
CREATE INDEX idx_center_users_center ON center_users (center_id);

CREATE TABLE instructors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT 'male' CHECK (gender IN ('male','female')),
  avatar TEXT NOT NULL DEFAULT '',
  rating DOUBLE PRECISION NOT NULL DEFAULT 0,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  phone TEXT NOT NULL,
  vehicle_model TEXT NOT NULL,
  vehicle_year INTEGER NOT NULL,
  transmission TEXT NOT NULL CHECK (transmission IN ('automatic','manual','both')),
  location_area TEXT NOT NULL,
  location_area_ar TEXT NOT NULL,
  hourly_rate_egp INTEGER NOT NULL CHECK (hourly_rate_egp >= 0),
  bio TEXT NOT NULL DEFAULT '',
  bio_ar TEXT NOT NULL DEFAULT '',
  verified SMALLINT NOT NULL DEFAULT 0 CHECK (verified IN (0,1)),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended','rejected','docs_requested','deleted')),
  badges_json JSONB NOT NULL DEFAULT '[]',
  national_id TEXT NOT NULL,
  license_number TEXT NOT NULL,
  rokhsa_expiry TEXT NOT NULL DEFAULT '',
  criminal_record_checked SMALLINT NOT NULL DEFAULT 0 CHECK (criminal_record_checked IN (0,1)),
  completed_lessons INTEGER NOT NULL DEFAULT 0,
  pass_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
  match_score INTEGER NOT NULL DEFAULT 0,
  cancellation_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
  penalty_fines_total_egp INTEGER NOT NULL DEFAULT 0,
  rejection_count_30d INTEGER NOT NULL DEFAULT 0,
  available_slots_json JSONB NOT NULL DEFAULT '[]',
  working_hours_json JSONB NOT NULL DEFAULT '[]',
  qualifications_json JSONB NOT NULL DEFAULT '[]',
  video_reels_json JSONB NOT NULL DEFAULT '[]',
  gallery_photos_json JSONB NOT NULL DEFAULT '[]',
  points_json JSONB NOT NULL DEFAULT '[]',
  provider_type TEXT NOT NULL DEFAULT 'independent' CHECK (provider_type IN ('independent','center_driver')),
  center_id TEXT REFERENCES training_centers(id) ON DELETE RESTRICT,
  experience_years INTEGER NOT NULL DEFAULT 0 CHECK (experience_years BETWEEN 0 AND 70),
  session_duration_minutes INTEGER NOT NULL DEFAULT 120 CHECK (session_duration_minutes BETWEEN 30 AND 360),
  address TEXT NOT NULL DEFAULT '',
  address_ar TEXT NOT NULL DEFAULT '',
  lat DOUBLE PRECISION CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
  lng DOUBLE PRECISION CHECK (lng IS NULL OR lng BETWEEN -180 AND 180),
  admin_notes TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (provider_type <> 'center_driver' OR center_id IS NOT NULL)
);
CREATE UNIQUE INDEX uq_instructors_phone ON instructors (phone);
CREATE UNIQUE INDEX uq_instructors_national_id ON instructors (national_id) WHERE national_id <> '';
CREATE UNIQUE INDEX uq_instructors_license ON instructors (upper(license_number)) WHERE license_number <> '';
CREATE INDEX idx_instructors_center ON instructors (center_id);
CREATE INDEX idx_instructors_visible ON instructors (status, verified, provider_type);

-- Sign-in. Tokens and one-time codes are stored only as hashes.
CREATE TABLE auth_sessions (
  token_hash TEXT PRIMARY KEY,
  subject_type TEXT NOT NULL CHECK (subject_type IN ('student','instructor','admin','center_user','phone')),
  subject_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_auth_sessions_subject ON auth_sessions (subject_type, subject_id);
CREATE INDEX idx_auth_sessions_expiry ON auth_sessions (expires_at);

CREATE TABLE otp_challenges (
  id TEXT PRIMARY KEY,
  phone TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  consumed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_otp_phone ON otp_challenges (phone, created_at DESC);

CREATE TABLE packages (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  hours INTEGER NOT NULL CHECK (hours > 0),
  price_egp INTEGER NOT NULL CHECK (price_egp > 0),
  region TEXT NOT NULL DEFAULT 'all',
  region_ar TEXT NOT NULL DEFAULT 'كل المناطق',
  description TEXT,
  description_ar TEXT,
  features_json JSONB NOT NULL DEFAULT '[]',
  features_ar_json JSONB NOT NULL DEFAULT '[]',
  target_lessons INTEGER NOT NULL CHECK (target_lessons > 0),
  is_recommended SMALLINT NOT NULL DEFAULT 0 CHECK (is_recommended IN (0,1)),
  active SMALLINT NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE center_packages (
  id TEXT PRIMARY KEY,
  center_id TEXT NOT NULL REFERENCES training_centers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  description_ar TEXT NOT NULL DEFAULT '',
  session_duration_minutes INTEGER NOT NULL DEFAULT 120 CHECK (session_duration_minutes BETWEEN 30 AND 360),
  sessions_count INTEGER NOT NULL DEFAULT 5 CHECK (sessions_count BETWEEN 1 AND 100),
  price_egp INTEGER NOT NULL CHECK (price_egp > 0),
  learn_items_json JSONB NOT NULL DEFAULT '[]',
  transmission TEXT NOT NULL DEFAULT 'both' CHECK (transmission IN ('automatic','manual','both')),
  active SMALLINT NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_center_packages_center ON center_packages (center_id, active, sort_order);

CREATE TABLE instructor_package_assignments (
  id TEXT PRIMARY KEY,
  center_id TEXT NOT NULL REFERENCES training_centers(id) ON DELETE CASCADE,
  instructor_id TEXT NOT NULL REFERENCES instructors(id) ON DELETE CASCADE,
  package_id TEXT NOT NULL REFERENCES center_packages(id) ON DELETE CASCADE,
  enabled SMALLINT NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
  custom_title TEXT,
  custom_title_ar TEXT,
  custom_session_duration_minutes INTEGER,
  custom_sessions_count INTEGER,
  custom_price_egp INTEGER CHECK (custom_price_egp IS NULL OR custom_price_egp > 0),
  custom_learn_items_json JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (instructor_id, package_id)
);
CREATE INDEX idx_ipa_center ON instructor_package_assignments (center_id, instructor_id);
CREATE INDEX idx_ipa_package ON instructor_package_assignments (package_id);

CREATE TABLE center_booking_requests (
  id TEXT PRIMARY KEY,
  provider_type TEXT NOT NULL DEFAULT 'training_center' CHECK (provider_type IN ('training_center','independent')),
  center_id TEXT REFERENCES training_centers(id) ON DELETE RESTRICT,
  center_name TEXT NOT NULL,
  center_name_ar TEXT NOT NULL,
  center_logo TEXT DEFAULT '',
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  student_name TEXT NOT NULL,
  student_phone TEXT NOT NULL DEFAULT '',
  package_id TEXT,
  package_title TEXT NOT NULL,
  package_title_ar TEXT NOT NULL,
  amount_egp INTEGER NOT NULL DEFAULT 0 CHECK (amount_egp >= 0),
  service_type TEXT NOT NULL,
  transmission TEXT NOT NULL DEFAULT 'automatic',
  location_area TEXT NOT NULL,
  location_area_ar TEXT NOT NULL,
  preferred_date TEXT NOT NULL,
  preferred_time TEXT NOT NULL,
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN
    ('pending','accepted','awaiting_driver_selection','driver_proposed','confirmed','completed','rejected','cancelled','claimed_by_other')),
  proposed_drivers_json JSONB NOT NULL DEFAULT '[]',
  selected_driver_id TEXT REFERENCES instructors(id) ON DELETE RESTRICT,
  selected_driver_name TEXT,
  selected_slot_json JSONB,
  selected_point_json JSONB NOT NULL DEFAULT '{}',
  rejection_reason TEXT,
  cancelled_by TEXT,
  assigned_session_id TEXT,
  package_pass_id TEXT,
  broadcast_group_id TEXT,
  broadcast_total_targets INTEGER NOT NULL DEFAULT 1,
  claimed_by_request_id TEXT,
  total_sessions INTEGER NOT NULL DEFAULT 5 CHECK (total_sessions > 0),
  completed_sessions INTEGER NOT NULL DEFAULT 0 CHECK (completed_sessions >= 0 AND completed_sessions <= total_sessions),
  session_duration_minutes INTEGER NOT NULL DEFAULT 120,
  sla_deadline_at TIMESTAMPTZ,
  whatsapp_escalated_at TIMESTAMPTZ,
  whatsapp_status TEXT NOT NULL DEFAULT 'pending',
  whatsapp_target_phone TEXT,
  whatsapp_message_preview TEXT,
  whatsapp_link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (provider_type <> 'training_center' OR center_id IS NOT NULL)
);
CREATE INDEX idx_requests_center ON center_booking_requests (center_id, status);
CREATE INDEX idx_requests_student ON center_booking_requests (student_id, created_at DESC);
CREATE INDEX idx_requests_group ON center_booking_requests (broadcast_group_id);
CREATE INDEX idx_requests_driver ON center_booking_requests (selected_driver_id);
CREATE INDEX idx_requests_sla ON center_booking_requests (sla_deadline_at) WHERE status = 'pending' AND whatsapp_escalated_at IS NULL;

CREATE TABLE package_passes (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  request_id TEXT REFERENCES center_booking_requests(id) ON DELETE SET NULL,
  package_id TEXT NOT NULL,
  package_title TEXT NOT NULL,
  package_title_ar TEXT NOT NULL,
  instructor_id TEXT NOT NULL REFERENCES instructors(id) ON DELETE RESTRICT,
  instructor_name TEXT NOT NULL,
  instructor_name_ar TEXT NOT NULL,
  instructor_avatar TEXT NOT NULL DEFAULT '',
  instructor_phone TEXT NOT NULL DEFAULT '',
  total_hours DOUBLE PRECISION NOT NULL CHECK (total_hours > 0),
  total_sessions INTEGER NOT NULL CHECK (total_sessions > 0),
  completed_sessions INTEGER NOT NULL DEFAULT 0,
  remaining_sessions INTEGER NOT NULL,
  total_paid_egp INTEGER NOT NULL CHECK (total_paid_egp > 0),
  booking_strategy TEXT NOT NULL DEFAULT 'rolling_session' CHECK (booking_strategy IN ('rolling_session','lock_all_sessions')),
  sessions_json JSONB NOT NULL DEFAULT '[]',
  active_session_index INTEGER NOT NULL DEFAULT 0,
  -- Platform's share of each lesson, fixed when the package is sold.
  commission_fraction DOUBLE PRECISION NOT NULL DEFAULT 0.15 CHECK (commission_fraction >= 0 AND commission_fraction < 1),
  session_duration_minutes INTEGER NOT NULL DEFAULT 120,
  status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment','active','completed','cancelled','refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  activated_at TIMESTAMPTZ,
  CHECK (completed_sessions >= 0 AND remaining_sessions >= 0 AND completed_sessions + remaining_sessions <= total_sessions)
);
CREATE INDEX idx_passes_student ON package_passes (student_id, status, created_at DESC);
CREATE INDEX idx_passes_instructor ON package_passes (instructor_id, status);

CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT,
  reference_code TEXT NOT NULL,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  student_name TEXT NOT NULL,
  package_pass_id TEXT REFERENCES package_passes(id) ON DELETE RESTRICT,
  package_id TEXT NOT NULL,
  package_title TEXT NOT NULL,
  instructor_id TEXT NOT NULL REFERENCES instructors(id) ON DELETE RESTRICT,
  instructor_name TEXT NOT NULL,
  amount_egp INTEGER NOT NULL CHECK (amount_egp > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('instapay','paymob_card','vodafone_cash','fawry')),
  gateway_status TEXT NOT NULL CHECK (gateway_status IN
    ('pending','pending_gateway','awaiting_fawry_cash','awaiting_review','paid','verified_in_escrow','failed','expired','refunded')),
  gateway_mode TEXT NOT NULL,
  gateway_order_id TEXT,
  gateway_provider TEXT,
  gateway_transaction_id TEXT,
  instapay_reference TEXT,
  instapay_ipa TEXT,
  card_last4 TEXT,
  fawry_code TEXT,
  escrow_ledger_hash TEXT NOT NULL DEFAULT '',
  -- First-lesson choice made at checkout, used when the payment is confirmed.
  order_json JSONB NOT NULL DEFAULT '{}',
  reviewed_by TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_payments_idempotency ON payments (student_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX uq_payments_instapay ON payments (upper(instapay_reference)) WHERE instapay_reference IS NOT NULL AND gateway_status <> 'failed';
CREATE UNIQUE INDEX uq_payments_pass ON payments (package_pass_id) WHERE package_pass_id IS NOT NULL;
CREATE INDEX idx_payments_student ON payments (student_id, created_at DESC);
CREATE INDEX idx_payments_order ON payments (gateway_order_id);
CREATE INDEX idx_payments_open ON payments (expires_at) WHERE gateway_status IN ('pending','pending_gateway','awaiting_fawry_cash');

-- One row per provider notification: the primary key makes repeats harmless.
CREATE TABLE payment_events (
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  payment_id TEXT REFERENCES payments(id) ON DELETE RESTRICT,
  outcome TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, event_id)
);

-- A lesson. `date` and `time_slot` are display text; starts_at/ends_at are the truth.
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  package_pass_id TEXT REFERENCES package_passes(id) ON DELETE RESTRICT,
  session_number INTEGER CHECK (session_number IS NULL OR session_number > 0),
  request_id TEXT REFERENCES center_booking_requests(id) ON DELETE SET NULL,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  student_name TEXT NOT NULL,
  student_phone TEXT,
  instructor_id TEXT NOT NULL REFERENCES instructors(id) ON DELETE RESTRICT,
  instructor_name TEXT NOT NULL,
  instructor_avatar TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  duration_minutes INTEGER NOT NULL DEFAULT 120 CHECK (duration_minutes BETWEEN 30 AND 360),
  status TEXT NOT NULL CHECK (status IN
    ('held','requested','confirmed','reschedule_requested','in_progress','completed','cancelled','no_show','expired')),
  hold_expires_at TIMESTAMPTZ,
  pickup_location TEXT NOT NULL,
  pickup_location_ar TEXT NOT NULL,
  pickup_lat DOUBLE PRECISION,
  pickup_lng DOUBLE PRECISION,
  selected_point_json JSONB NOT NULL DEFAULT '{}',
  transmission TEXT NOT NULL,
  gross_egp INTEGER NOT NULL DEFAULT 0 CHECK (gross_egp >= 0),
  commission_egp INTEGER NOT NULL DEFAULT 0 CHECK (commission_egp >= 0),
  earnings_egp INTEGER NOT NULL DEFAULT 0 CHECK (earnings_egp >= 0),
  settled_at TIMESTAMPTZ,
  student_proximity_meters INTEGER,
  instructor_proximity_meters INTEGER,
  gps_verified SMALLINT NOT NULL DEFAULT 0 CHECK (gps_verified IN (0,1)),
  gps_dispute_reason TEXT,
  feedback_score INTEGER CHECK (feedback_score IS NULL OR feedback_score BETWEEN 1 AND 5),
  instructor_notes TEXT,
  reschedule_requested_by TEXT,
  reschedule_new_date TEXT,
  reschedule_new_time TEXT,
  reschedule_starts_at TIMESTAMPTZ,
  reschedule_ends_at TIMESTAMPTZ,
  reschedule_status TEXT NOT NULL DEFAULT 'none',
  cancellation_reason TEXT,
  -- 1 when a late cancellation used up the credit.
  credit_forfeited SMALLINT NOT NULL DEFAULT 0 CHECK (credit_forfeited IN (0,1)),
  curriculum_milestones_json JSONB NOT NULL DEFAULT '[]',
  provider_type TEXT NOT NULL DEFAULT 'independent' CHECK (provider_type IN ('independent','training_center')),
  center_id TEXT REFERENCES training_centers(id) ON DELETE RESTRICT,
  center_name TEXT,
  student_lat DOUBLE PRECISION,
  student_lng DOUBLE PRECISION,
  student_location_updated_at TIMESTAMPTZ,
  live_location_sharing SMALLINT NOT NULL DEFAULT 0 CHECK (live_location_sharing IN (0,1)),
  reminder_24h_at TIMESTAMPTZ,
  reminder_2h_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (gross_egp = commission_egp + earnings_egp),
  CONSTRAINT sessions_time_order CHECK (ends_at IS NULL OR ends_at > starts_at),
  CONSTRAINT sessions_active_need_times CHECK (
    status IN ('completed','cancelled','no_show','expired') OR (starts_at IS NOT NULL AND ends_at IS NOT NULL)),
  -- The rule that makes a double booking impossible, whatever the application does.
  CONSTRAINT sessions_no_instructor_overlap EXCLUDE USING gist (
    instructor_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (status IN ('held','requested','confirmed','reschedule_requested','in_progress')),
  CONSTRAINT sessions_no_student_overlap EXCLUDE USING gist (
    student_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (status IN ('held','requested','confirmed','reschedule_requested','in_progress'))
);
CREATE UNIQUE INDEX uq_sessions_credit ON sessions (package_pass_id, session_number)
  WHERE (status NOT IN ('cancelled','expired') OR credit_forfeited = 1) AND package_pass_id IS NOT NULL;
CREATE INDEX idx_sessions_instructor ON sessions (instructor_id, starts_at);
CREATE INDEX idx_sessions_student ON sessions (student_id, starts_at);
CREATE INDEX idx_sessions_center ON sessions (center_id, starts_at);
CREATE INDEX idx_sessions_request ON sessions (request_id);
CREATE INDEX idx_sessions_holds ON sessions (hold_expires_at) WHERE status IN ('held','requested');

CREATE TABLE lesson_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor_type TEXT NOT NULL,
  actor_id TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_lesson_events_session ON lesson_events (session_id, id);

CREATE TABLE blocked_schedule_slots (
  slot_key TEXT PRIMARY KEY,
  instructor_id TEXT NOT NULL REFERENCES instructors(id) ON DELETE CASCADE,
  date_string TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  reason TEXT,
  blocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);
CREATE INDEX idx_blocked_instructor ON blocked_schedule_slots (instructor_id, starts_at);

-- Money history: rows can be added, never changed or removed.
CREATE TABLE escrow_ledger (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  package_pass_id TEXT NOT NULL REFERENCES package_passes(id) ON DELETE RESTRICT,
  payment_id TEXT REFERENCES payments(id) ON DELETE RESTRICT,
  session_id TEXT REFERENCES sessions(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  student_name TEXT NOT NULL,
  instructor_id TEXT NOT NULL REFERENCES instructors(id) ON DELETE RESTRICT,
  instructor_name TEXT NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN
    ('ESCROW_HOLD','SESSION_CREDIT_MINT','SESSION_RESERVED','SESSION_CONFIRMED','SESSION_SETTLED','PENALTY_REFUND')),
  amount_egp INTEGER NOT NULL CHECK (amount_egp >= 0),
  session_number INTEGER,
  status TEXT NOT NULL CHECK (status IN ('pending','held_in_escrow','settled','refunded')),
  hash TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_ar TEXT NOT NULL
);
CREATE INDEX idx_ledger_pass ON escrow_ledger (package_pass_id, timestamp);
CREATE UNIQUE INDEX uq_ledger_deposit ON escrow_ledger (payment_id) WHERE entry_type = 'ESCROW_HOLD' AND payment_id IS NOT NULL;
CREATE UNIQUE INDEX uq_ledger_settlement ON escrow_ledger (session_id) WHERE entry_type = 'SESSION_SETTLED' AND session_id IS NOT NULL;

CREATE FUNCTION forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Rows in % are append-only', TG_TABLE_NAME USING ERRCODE = '42501';
END $$;
CREATE TRIGGER escrow_ledger_append_only BEFORE UPDATE OR DELETE ON escrow_ledger
  FOR EACH ROW EXECUTE FUNCTION forbid_change();

CREATE TABLE refunds (
  id TEXT PRIMARY KEY,
  payment_id TEXT REFERENCES payments(id) ON DELETE RESTRICT,
  package_pass_id TEXT NOT NULL REFERENCES package_passes(id) ON DELETE RESTRICT,
  session_id TEXT REFERENCES sessions(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  amount_egp INTEGER NOT NULL CHECK (amount_egp > 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','paid','rejected')),
  provider_reference TEXT,
  handled_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  handled_at TIMESTAMPTZ
);
CREATE INDEX idx_refunds_status ON refunds (status, created_at);

CREATE TABLE instructor_bank_accounts (
  instructor_id TEXT PRIMARY KEY REFERENCES instructors(id) ON DELETE CASCADE,
  bank_name TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  iban TEXT NOT NULL,
  instapay_ipa TEXT,
  is_verified SMALLINT NOT NULL DEFAULT 0 CHECK (is_verified IN (0,1)),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE bank_transfers (
  id TEXT PRIMARY KEY,
  instructor_id TEXT NOT NULL REFERENCES instructors(id) ON DELETE RESTRICT,
  amount_egp INTEGER NOT NULL CHECK (amount_egp > 0),
  bank_name TEXT NOT NULL,
  account_number_masked TEXT NOT NULL,
  iban TEXT NOT NULL,
  instapay_ipa TEXT,
  reference_number TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','completed','rejected')),
  handled_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
CREATE INDEX idx_transfers_instructor ON bank_transfers (instructor_id, created_at DESC);
CREATE INDEX idx_transfers_status ON bank_transfers (status, created_at);

CREATE TABLE instructor_ratings (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE REFERENCES sessions(id) ON DELETE CASCADE,
  session_number INTEGER,
  package_pass_id TEXT REFERENCES package_passes(id) ON DELETE CASCADE,
  instructor_id TEXT NOT NULL REFERENCES instructors(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  tags_json JSONB NOT NULL DEFAULT '[]',
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_ratings_instructor ON instructor_ratings (instructor_id, created_at DESC);

CREATE TABLE booking_messages (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('student','instructor','center_driver','center_manager','admin','system')),
  sender_id TEXT,
  sender_name TEXT NOT NULL,
  message_text TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text',
  meeting_point_name TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  status TEXT NOT NULL DEFAULT 'delivered',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_messages_booking ON booking_messages (booking_id, created_at);

CREATE TABLE rejections (
  id TEXT PRIMARY KEY,
  instructor_id TEXT NOT NULL REFERENCES instructors(id) ON DELETE RESTRICT,
  instructor_name TEXT NOT NULL,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  student_name TEXT NOT NULL,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE RESTRICT,
  reason_category TEXT NOT NULL,
  reason_description TEXT NOT NULL,
  reason_description_ar TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  penalty_applied_egp INTEGER NOT NULL DEFAULT 0 CHECK (penalty_applied_egp >= 0),
  student_compensation_egp INTEGER NOT NULL DEFAULT 0 CHECK (student_compensation_egp >= 0),
  proof_document_url TEXT,
  admin_reviewed SMALLINT NOT NULL DEFAULT 0 CHECK (admin_reviewed IN (0,1)),
  reallocated_instructor_name TEXT
);
CREATE INDEX idx_rejections_instructor ON rejections (instructor_id, timestamp DESC);

CREATE TABLE disputes (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE RESTRICT,
  student_name TEXT NOT NULL,
  instructor_name TEXT NOT NULL,
  lesson_date TEXT NOT NULL,
  dispute_reason TEXT NOT NULL,
  dispute_reason_ar TEXT NOT NULL,
  gps_proximity_distance_meters INTEGER NOT NULL DEFAULT 0,
  allowed_distance_meters INTEGER NOT NULL DEFAULT 50,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','resolved_refunded','resolved_dismissed')),
  evidence_summary TEXT NOT NULL,
  evidence_summary_ar TEXT NOT NULL,
  amount_egp INTEGER NOT NULL DEFAULT 0 CHECK (amount_egp >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE emergency_sos_dispatches (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  student_name TEXT NOT NULL,
  student_phone TEXT NOT NULL,
  instructor_id TEXT,
  instructor_name TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  accuracy_meters DOUBLE PRECISION,
  location_address TEXT NOT NULL DEFAULT '',
  location_address_ar TEXT NOT NULL DEFAULT '',
  emergency_type TEXT NOT NULL DEFAULT 'safety_panic',
  status TEXT NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded','resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_sos_created ON emergency_sos_dispatches (status, created_at DESC);

CREATE TABLE partner_notifications (
  id TEXT PRIMARY KEY,
  recipient_role TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  request_id TEXT,
  booking_id TEXT,
  event_type TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  message_en TEXT NOT NULL,
  message_ar TEXT NOT NULL,
  is_read SMALLINT NOT NULL DEFAULT 0 CHECK (is_read IN (0,1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_recipient ON partner_notifications (recipient_role, recipient_id, created_at DESC);

-- Outbox: push and SMS are written with the booking, then sent and retried by the worker.
CREATE TABLE notification_outbox (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  channel TEXT NOT NULL CHECK (channel IN ('push','sms')),
  payload_json JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_outbox_due ON notification_outbox (next_attempt_at) WHERE status = 'pending';

CREATE TABLE fcm_device_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student','instructor')),
  platform TEXT NOT NULL CHECK (platform IN ('android','ios','web')),
  token TEXT NOT NULL UNIQUE,
  device_name TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  is_active SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_device_tokens_user ON fcm_device_tokens (user_id, role, is_active);

CREATE TABLE sms_outbound_logs (
  id TEXT PRIMARY KEY,
  phone_masked TEXT NOT NULL,
  purpose TEXT NOT NULL,
  provider TEXT NOT NULL,
  delivery_mode TEXT NOT NULL,
  gateway_message_id TEXT,
  status TEXT NOT NULL DEFAULT 'sent',
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE whatsapp_outbound_logs (
  id TEXT PRIMARY KEY,
  request_id TEXT,
  center_id TEXT REFERENCES training_centers(id) ON DELETE CASCADE,
  center_name TEXT,
  contact_person_name TEXT,
  phone TEXT NOT NULL,
  message_preview TEXT NOT NULL,
  whatsapp_link TEXT NOT NULL,
  provider TEXT NOT NULL,
  delivery_mode TEXT NOT NULL,
  gateway_message_id TEXT,
  status TEXT NOT NULL DEFAULT 'logged_sandbox',
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_whatsapp_center ON whatsapp_outbound_logs (center_id, created_at DESC);

CREATE TABLE audit_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_type TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details_json JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_target ON audit_log (target_type, target_id, id);
CREATE TRIGGER audit_log_append_only BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION forbid_change();

CREATE TABLE user_reports (
  id TEXT PRIMARY KEY,
  reporter_type TEXT NOT NULL,
  reporter_id TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reports_status ON user_reports (status, created_at DESC);

-- Kept from the previous database so no historical rows are lost. Not used by the API.
CREATE TABLE legacy_records (
  source_table TEXT NOT NULL,
  source_id TEXT NOT NULL,
  record_json JSONB NOT NULL,
  note TEXT,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (source_table, source_id)
);
