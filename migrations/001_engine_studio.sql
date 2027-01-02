-- Additive, safe to rerun. Apply to your development database before opening the new workspace.
CREATE TABLE IF NOT EXISTS engine_studio_streams (
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  domain text NOT NULL CHECK (domain IN ('house','landscape','interior')),
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  state jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, domain)
);
