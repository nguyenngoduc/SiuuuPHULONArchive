BEGIN;

ALTER TABLE archive_auth.admin_users ADD COLUMN IF NOT EXISTS recovery_email text;

CREATE TABLE IF NOT EXISTS archive_auth.password_resets (
  user_id uuid PRIMARY KEY REFERENCES archive_auth.admin_users(id) ON DELETE CASCADE,
  session_version uuid NOT NULL,
  recovery_email text NOT NULL,
  code_hash text NOT NULL CHECK (code_hash ~ '^[a-f0-9]{64}$'),
  issued_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '15 minutes'
);

COMMIT;
