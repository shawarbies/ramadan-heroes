
-- =========================================================
-- Migration 0004: Child usernames and independent login
-- =========================================================

-- 1. Add username column
ALTER TABLE public.child_profiles
ADD COLUMN IF NOT EXISTS username text;

-- 2. Backfill existing children with unique usernames
-- Existing children receive a username based on their name
-- plus a unique suffix derived from their UUID.
WITH normalized AS (
    SELECT
        id,
        COALESCE(
            NULLIF(
                trim(
                    BOTH '_' FROM regexp_replace(
                        lower(trim(display_name)),
                        '[^a-z0-9]+',
                        '_',
                        'g'
                    )
                ),
                ''
            ),
            'hero'
        ) AS base
    FROM public.child_profiles
    WHERE username IS NULL
)
UPDATE public.child_profiles AS c
SET username =
    (CASE
        WHEN char_length(n.base) < 3 THEN 'hero'
        ELSE left(n.base, 11)
    END)
    || '_'
    || left(replace(c.id::text, '-', ''), 8)
FROM normalized AS n
WHERE c.id = n.id;

-- 3. Enforce username rules and uniqueness
ALTER TABLE public.child_profiles
ALTER COLUMN username SET NOT NULL;

ALTER TABLE public.child_profiles
ADD CONSTRAINT child_profiles_username_format_check
CHECK (username ~ '^[a-z0-9_]{3,20}$');

CREATE UNIQUE INDEX IF NOT EXISTS child_profiles_username_lower_uidx
ON public.child_profiles (lower(username));

-- =========================================================
-- 4. Username availability check
-- =========================================================

CREATE OR REPLACE FUNCTION public.is_child_username_available(
    p_username text
)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT
        CASE
            WHEN p_username IS NULL
              OR lower(trim(p_username)) !~ '^[a-z0-9_]{3,20}$'
            THEN false
            ELSE NOT EXISTS (
                SELECT 1
                FROM public.child_profiles c
                WHERE lower(c.username) = lower(trim(p_username))
            )
        END;
$function$;

REVOKE ALL ON FUNCTION public.is_child_username_available(text)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_child_username_available(text)
TO anon, authenticated;

-- =========================================================
-- 5. Update parent_add_child to accept a username
-- =========================================================

CREATE OR REPLACE FUNCTION public.parent_add_child(
    p_family_id uuid,
    p_display_name text,
    p_birth_year integer,
    p_avatar text,
    p_pin text,
    p_username text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    child_id uuid;
    v_username text;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.families
        WHERE id = p_family_id
          AND created_by = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Family access denied';
    END IF;

    IF p_display_name IS NULL
       OR char_length(trim(p_display_name)) NOT BETWEEN 1 AND 40 THEN
        RAISE EXCEPTION 'Invalid child name';
    END IF;

    v_username := lower(trim(p_username));

    IF v_username IS NULL
       OR v_username !~ '^[a-z0-9_]{3,20}$' THEN
        RAISE EXCEPTION 'Username must contain 3-20 letters, numbers or underscores';
    END IF;

    IF p_pin IS NULL OR p_pin !~ '^[0-9]{6}$' THEN
        RAISE EXCEPTION 'PIN must be six digits';
    END IF;

    IF p_birth_year IS NOT NULL
       AND p_birth_year NOT BETWEEN 2000 AND extract(year FROM now())::int THEN
        RAISE EXCEPTION 'Invalid birth year';
    END IF;

    INSERT INTO public.child_profiles (
        family_id,
        display_name,
        username,
        birth_year,
        avatar,
        pin_hash
    )
    VALUES (
        p_family_id,
        trim(p_display_name),
        v_username,
        p_birth_year,
        coalesce(nullif(p_avatar, ''), '🌟'),
        extensions.crypt(
            p_pin,
            extensions.gen_salt('bf', 12)
        )
    )
    RETURNING id INTO child_id;

    RETURN child_id;

EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'This username is already taken. Please choose another one.';
END;
$function$;

REVOKE ALL ON FUNCTION public.parent_add_child(
    uuid, text, integer, text, text, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.parent_add_child(
    uuid, text, integer, text, text, text
) TO authenticated;

-- =========================================================
-- 6. Independent child login: username + PIN
-- =========================================================

CREATE OR REPLACE FUNCTION public.verify_child_login(
    p_username text,
    p_pin text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_child_id uuid;
    v_hash text;
    v_token text;
    v_attempts integer;
BEGIN
    IF p_username IS NULL
       OR lower(trim(p_username)) !~ '^[a-z0-9_]{3,20}$' THEN
        RETURN NULL;
    END IF;

    IF p_pin IS NULL OR p_pin !~ '^[0-9]{6}$' THEN
        RETURN NULL;
    END IF;

    SELECT c.id, c.pin_hash
    INTO v_child_id, v_hash
    FROM public.child_profiles c
    WHERE lower(c.username) = lower(trim(p_username));

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(v_child_id::text, 0)
    );

    SELECT count(*)::integer
    INTO v_attempts
    FROM public.child_pin_attempts
    WHERE child_id = v_child_id
      AND attempted_at > now() - interval '15 minutes';

    IF v_attempts >= 5 THEN
        RETURN NULL;
    END IF;

    INSERT INTO public.child_pin_attempts(child_id)
    VALUES (v_child_id);

    IF extensions.crypt(p_pin, v_hash) <> v_hash THEN
        RETURN NULL;
    END IF;

    DELETE FROM public.child_pin_attempts
    WHERE child_id = v_child_id;

    DELETE FROM public.child_sessions
    WHERE child_id = v_child_id
       OR expires_at < now();

    v_token := pg_catalog.encode(
        extensions.gen_random_bytes(32),
        'hex'
    );

    INSERT INTO public.child_sessions (
        child_id,
        token_hash,
        expires_at
    )
    VALUES (
        v_child_id,
        pg_catalog.encode(
            extensions.digest(
                pg_catalog.convert_to(v_token, 'UTF8'),
                'sha256'
            ),
            'hex'
        ),
        now() + interval '12 hours'
    );

    RETURN v_token;
END;
$function$;

REVOKE ALL ON FUNCTION public.verify_child_login(text, text)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.verify_child_login(text, text)
TO anon, authenticated;
