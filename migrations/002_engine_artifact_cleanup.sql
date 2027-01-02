-- Additive. No foreign key to projects: cleanup must survive permanent project deletion.
-- No knowledge-base or authentication tables are touched.
CREATE TABLE IF NOT EXISTS public.engine_artifact_cleanup (
  project_id uuid NOT NULL,
  domain text NOT NULL CHECK (domain IN ('house','landscape','interior')),
  model_id uuid NOT NULL,
  requested_by uuid NOT NULL,
  storage text NOT NULL DEFAULT 'unknown' CHECK (storage IN ('local','object','unknown')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, domain, model_id)
);
CREATE INDEX IF NOT EXISTS engine_cleanup_requester_idx ON public.engine_artifact_cleanup(requested_by);
