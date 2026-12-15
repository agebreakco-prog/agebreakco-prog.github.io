-- Phase 1 schema; Phase 2-3 tables (ads_snapshots, ai_citation_sweeps, contacts) hang off firms.id
CREATE TABLE firms (
  id BIGSERIAL PRIMARY KEY, domain TEXT NOT NULL UNIQUE, name TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE audit_runs (
  id BIGSERIAL PRIMARY KEY, firm_id BIGINT NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  job_id UUID NOT NULL UNIQUE, origin TEXT NOT NULL CHECK (origin IN ('inbound','batch')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','completed','failed')),
  performance SMALLINT, accessibility SMALLINT, best_practices SMALLINT, seo SMALLINT,
  lcp_ms INT, tbt_ms INT, cls NUMERIC(5,3), axe_violation_count INT, axe_violations JSONB,
  vendor_flags JSONB, report_slug TEXT UNIQUE, pdf_path TEXT, error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), completed_at TIMESTAMPTZ
);
CREATE INDEX audit_runs_cache_idx ON audit_runs (firm_id, completed_at DESC) WHERE status = 'completed';
CREATE TABLE inbound_leads (
  id BIGSERIAL PRIMARY KEY, firm_id BIGINT REFERENCES firms(id), domain TEXT NOT NULL, email TEXT, phone TEXT,
  source TEXT NOT NULL, sms_consent BOOLEAN NOT NULL DEFAULT false, audit_run_id BIGINT REFERENCES audit_runs(id),
  ai_reply TEXT, dossier_md TEXT, received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 7-day cache rule: batch jobs reuse a completed run newer than 7 days; inbound always forces a fresh scan
CREATE VIEW fresh_audits AS
  SELECT DISTINCT ON (firm_id) * FROM audit_runs
  WHERE status = 'completed' AND completed_at > now() - interval '7 days'
  ORDER BY firm_id, completed_at DESC;
