CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  blood_group TEXT,
  photo_url TEXT,
  voice_codeword TEXT,
  home_location GEOGRAPHY(POINT),
  emergency_contacts TEXT[], -- JSON array of contact IDs
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_email ON users(email);

-- Trusted Circle (Emergency Contacts)
CREATE TABLE IF NOT EXISTS trusted_circle (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  contact_email TEXT,
  relation TEXT,
  priority INT DEFAULT 1,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_circle_user ON trusted_circle(user_id);

-- Active Trips
CREATE TABLE IF NOT EXISTS trips (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  start_loc GEOGRAPHY(POINT),
  end_loc GEOGRAPHY(POINT),
  status TEXT DEFAULT 'active',
  safety_score INT,
  started_at TIMESTAMPTZ DEFAULT now(),
  eta TIMESTAMPTZ,
  arrived_at TIMESTAMPTZ
);

CREATE INDEX idx_trips_user ON trips(user_id);
CREATE INDEX idx_trips_status ON trips(status);

-- SOS Events (Emergency Alerts)
CREATE TABLE IF NOT EXISTS sos_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  trip_id UUID REFERENCES trips(id),
  location GEOGRAPHY(POINT),
  trigger_type TEXT DEFAULT 'button', -- button, voice, auto_detect
  status TEXT DEFAULT 'active', -- active, resolved, false_alarm
  ai_summary TEXT,
  severity_level INT DEFAULT 5, -- 1-5 scale
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  resolved_by_user BOOLEAN DEFAULT false
);

CREATE INDEX idx_sos_user ON sos_events(user_id);
CREATE INDEX idx_sos_status ON sos_events(status);
CREATE INDEX idx_sos_created ON sos_events(created_at DESC);

-- Evidence (Photos, Audio, Video)
CREATE TABLE IF NOT EXISTS evidence (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sos_event_id UUID REFERENCES sos_events(id) ON DELETE CASCADE,
  type TEXT, -- image, audio, video
  media_url TEXT,
  sha256_hash TEXT UNIQUE,
  filesize_kb INT,
  captured_at TIMESTAMPTZ DEFAULT now(),
  geo GEOGRAPHY(POINT),
  metadata JSONB
);

CREATE INDEX idx_evidence_sos ON evidence(sos_event_id);
CREATE INDEX idx_evidence_hash ON evidence(sha256_hash);

-- Police Stations
CREATE TABLE IF NOT EXISTS police_stations (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  location GEOGRAPHY(POINT),
  jurisdiction TEXT,
  email TEXT,
  website TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_police_location ON police_stations USING GIST(location);

-- Community Reports (Crowd-sourced Danger Reports)
CREATE TABLE IF NOT EXISTS community_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  location GEOGRAPHY(POINT),
  category TEXT, -- harassment, unsafe_area, accident, etc
  description TEXT,
  risk_weight FLOAT DEFAULT 1,
  ai_verified BOOLEAN DEFAULT false,
  upvotes INT DEFAULT 0,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_community_location ON community_reports USING GIST(location);
CREATE INDEX idx_community_created ON community_reports(created_at DESC);

-- Notifications Log
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES trusted_circle(id),
  sos_event_id UUID REFERENCES sos_events(id),
  type TEXT, -- sms, email, push
  status TEXT DEFAULT 'pending', -- pending, sent, failed
  message TEXT,
  sent_at TIMESTAMPTZ,
  failed_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_status ON notifications(status);

-- Audit Log
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
  action TEXT,
  resource_type TEXT,
  resource_id UUID,
  old_value JSONB,
  new_value JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_audit_user ON audit_log(user_id);
CREATE INDEX idx_audit_action ON audit_log(action);

-- Seed sample police stations
INSERT INTO police_stations (name, phone, location, jurisdiction, email) VALUES
('Central Police Station', '+911234500001', ST_GeogFromText('POINT(77.5946 12.9716)'), 'Central', 'central@police.gov'),
('North Police Station', '+911234500002', ST_GeogFromText('POINT(77.6100 12.9900)'), 'North', 'north@police.gov'),
('South Police Station', '+911234500003', ST_GeogFromText('POINT(77.5800 12.9500)'), 'South', 'south@police.gov'),
('East Police Station', '+911234500004', ST_GeogFromText('POINT(77.6400 12.9600)'), 'East', 'east@police.gov'),
('West Police Station', '+911234500005', ST_GeogFromText('POINT(77.5700 12.9750)'), 'West', 'west@police.gov')
ON CONFLICT DO NOTHING;

-- Views for analytics
CREATE OR REPLACE VIEW sos_statistics AS
SELECT
  DATE(created_at) as incident_date,
  status,
  COUNT(*) as total_incidents,
  AVG(severity_level) as avg_severity,
  MAX(severity_level) as max_severity
FROM sos_events
GROUP BY DATE(created_at), status
ORDER BY incident_date DESC;

-- Grant permissions
GRANT CONNECT ON DATABASE sheild_db TO sheild;
GRANT USAGE ON SCHEMA public TO sheild;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sheild;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO sheild;
