BEGIN;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS gender VARCHAR(30),
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS education TEXT,
  ADD COLUMN IF NOT EXISTS skills TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS experience VARCHAR(100),
  ADD COLUMN IF NOT EXISTS preferred_job_type VARCHAR(100),
  ADD COLUMN IF NOT EXISTS preferred_category_id INTEGER;

ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS deadline DATE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_preferred_category_id_fkey'
      AND conrelid = 'users'::regclass
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT users_preferred_category_id_fkey
      FOREIGN KEY (preferred_category_id)
      REFERENCES categories(category_id)
      ON DELETE SET NULL;
  END IF;
END
$$;

ALTER TABLE applications
  DROP CONSTRAINT IF EXISTS applications_status_check;

ALTER TABLE applications
  ADD CONSTRAINT applications_status_check
  CHECK (status IN ('pending', 'shortlisted', 'selected', 'rejected', 'accepted'));

CREATE INDEX IF NOT EXISTS applications_user_status_idx
  ON applications(user_id, status);

CREATE INDEX IF NOT EXISTS jobs_status_deadline_idx
  ON jobs(status, deadline);

COMMIT;
