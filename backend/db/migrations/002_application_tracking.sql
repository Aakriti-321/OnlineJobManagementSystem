BEGIN;

CREATE TABLE IF NOT EXISTS saved_jobs (
    saved_id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id INTEGER NOT NULL REFERENCES jobs(job_id) ON DELETE CASCADE,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Existing duplicate pairs must be reviewed before this migration can succeed.
CREATE UNIQUE INDEX IF NOT EXISTS saved_jobs_user_job_unique ON saved_jobs(user_id, job_id);
CREATE UNIQUE INDEX IF NOT EXISTS applications_user_job_unique ON applications(user_id, job_id);

ALTER TABLE applications
    ADD COLUMN IF NOT EXISTS match_score INTEGER,
    ADD COLUMN IF NOT EXISTS match_components JSONB,
    ADD COLUMN IF NOT EXISTS scored_at TIMESTAMPTZ;
ALTER TABLE applications DROP CONSTRAINT IF EXISTS applications_status_check;
UPDATE applications SET status = CASE
    WHEN status IS NULL OR lower(trim(status)) = 'applied' THEN 'pending'
    WHEN lower(trim(status)) = 'approved' THEN 'accepted'
    ELSE lower(trim(status))
END
WHERE status IS NULL OR lower(trim(status)) IN ('applied', 'approved', 'pending', 'shortlisted', 'selected', 'rejected', 'accepted');
-- Unknown legacy statuses require review. The transaction rolls back if any remain.
ALTER TABLE applications ADD CONSTRAINT applications_status_check
    CHECK (status IN ('pending', 'shortlisted', 'selected', 'rejected', 'accepted'));
ALTER TABLE applications ALTER COLUMN status SET DEFAULT 'pending';

COMMIT;
