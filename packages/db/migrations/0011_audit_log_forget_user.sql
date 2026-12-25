-- ADR-0046. After an account is purged its raw id (and its e-mail, if staff typed it in a note) may stay in no
-- column of audit_log. Additive only: three functions, and the audit_log trigger calls a new function. No row is read
-- or changed here. consents keep append_only_except_user_null of migration 0002.

-- The one allowed result for an account: its id leaves actor_id, the unkeyed hash of migration 0006 leaves actor_hash
-- (anyone who knows the id can compute it; the keyed hash of the application stays), and the id and the e-mail become
-- '[silindi]' in subject_id, reason and diff. Every other column and character stays. The e-mail is matched as a whole
-- address and only when it is one: users.email with a plain word must not open the rest of the trail. A line break before
-- the address is \n in the text form of diff.
CREATE FUNCTION audit_log_without_user(entry audit_log, uid uuid, mail text) RETURNS audit_log
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  pattern text := uid::text || coalesce(
    '|(?:(?<=\\[bfnrt])|(?<![[:alnum:]._%+-]))'
    || regexp_replace(substring(mail from '^[^@[:space:]]+@[^@[:space:]]+$'), '([][\\.^$*+?(){}|])', '\\\1', 'g')
    || '(?![[:alnum:]_]|\.[[:alnum:]])', '');
BEGIN
  entry.actor_id := nullif(entry.actor_id, uid);
  entry.actor_hash := nullif(entry.actor_hash, encode(sha256(convert_to(uid::text, 'UTF8')), 'hex'));
  entry.subject_id := regexp_replace(entry.subject_id, pattern, '[silindi]', 'gi');
  entry.reason := regexp_replace(entry.reason, pattern, '[silindi]', 'gi');
  entry.diff := regexp_replace(entry.diff::text, pattern, '[silindi]', 'gi')::jsonb;
  RETURN entry;
END;
$$;--> statement-breakpoint

-- Append only. Two updates pass: actor_id becomes NULL and nothing else changes (the foreign key action, as before), or
-- the row becomes exactly audit_log_without_user() for the account named in kazuist.forget_user. Naming an account grants
-- nothing by itself: it must be marked deleted, and the whole row is compared.
CREATE FUNCTION audit_log_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  expected audit_log := OLD;
  account record;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    expected.actor_id := NULL;
    IF NEW IS NOT DISTINCT FROM expected THEN
      RETURN NEW;
    END IF;
    SELECT u.id, u.email INTO account FROM users u
      WHERE u.id = nullif(current_setting('kazuist.forget_user', true), '')::uuid AND u.deleted_at IS NOT NULL;
    IF FOUND AND NEW IS NOT DISTINCT FROM audit_log_without_user(OLD, account.id, account.email) THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION '% is append only (% blocked)', TG_TABLE_NAME, TG_OP USING ERRCODE = 'restrict_violation';
END;
$$;--> statement-breakpoint
CREATE OR REPLACE TRIGGER audit_log_append_only BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION audit_log_append_only();--> statement-breakpoint

-- Called by account.purge (apps/worker-node/src/account/purge.ts) while the users row still has its e-mail. Returns the
-- number of rows changed. Alerts of billing name the account only in diff, so every row is looked at.
CREATE FUNCTION audit_log_forget_user(uid uuid) RETURNS integer LANGUAGE plpgsql AS $$
DECLARE
  mail text;
  changed integer;
BEGIN
  SELECT u.email INTO mail FROM users u WHERE u.id = uid AND u.deleted_at IS NOT NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'account is not marked deleted' USING ERRCODE = 'restrict_violation';
  END IF;
  PERFORM set_config('kazuist.forget_user', uid::text, true);
  UPDATE audit_log a
    SET (actor_id, actor_hash, subject_id, reason, diff) =
        (SELECT n.actor_id, n.actor_hash, n.subject_id, n.reason, n.diff FROM audit_log_without_user(a, uid, mail) n)
    WHERE a IS DISTINCT FROM audit_log_without_user(a, uid, mail);
  GET DIAGNOSTICS changed = ROW_COUNT;
  PERFORM set_config('kazuist.forget_user', '', true);
  RETURN changed;
END;
$$;
