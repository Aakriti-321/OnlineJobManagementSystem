# Backend

The API uses the existing PostgreSQL database configured in `backend/.env`.
Do not expose or commit that file.

## Jobseeker migration

The additive migration for Module 1 is `db/migrations/001_jobseeker_module.sql`.
It adds the missing user profile/preference fields and job deadline, expands
application statuses while preserving the existing `accepted` value, and adds
lookup indexes. It does not drop tables or delete rows.

Apply it from the `backend` directory with:

```sh
psql -d Onlinejobportal -f .\db\migrations\001_jobseeker_module.sql
```

Check your database migration history before applying it.

## Application tracking and saved jobs

Apply `db/migrations/002_application_tracking.sql` after the jobseeker migration
and the base portal schema. It adds score columns and a unique user and job
index for saved jobs. It also normalizes known application status values.
The migration rolls back if duplicate pairs or unknown statuses need review.
It never deletes rows.

```powershell
psql -d Onlinejobportal -f .\db\migrations\002_application_tracking.sql
```

The API stores a score when a seeker applies and refreshes it when the company
reviews applicants. Saved jobs are always queried using the authenticated user ID.

## Role flow verification

The integration script creates and removes its own schema and temporary files
on a local PostgreSQL instance. Set `TEST_DATABASE_URL` to a local test database
with permission to create schemas, then run:

```powershell
node scripts/verify-role-flow.mjs
```

## Run and test

```sh
npm run dev
npm test
```

Jobseeker CVs are limited to PDF files up to 2 MB. They are stored under
`uploads/resumes` and are not served as public static files. Use the
authenticated `/api/user/resume/:id` endpoint to download an authorized CV.
