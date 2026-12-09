
-- Phase 2.1: Secure child authentication

CREATE TABLE public.child_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    child_id uuid NOT NULL
        REFERENCES public.child_profiles(id) ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX child_sessions_child_idx
ON public.child_sessions(child_id);

CREATE TABLE public.child_pin_attempts (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    child_id uuid NOT NULL
        REFERENCES public.child_profiles(id) ON DELETE CASCADE,
    attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX child_pin_attempts_lookup_idx
ON public.child_pin_attempts(child_id, attempted_at);

ALTER TABLE public.child_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.child_pin_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.child_sessions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.child_pin_attempts FROM PUBLIC, anon, authenticated;

-- Verify a child's PIN.
-- Only an authenticated parent who owns the family can do this.

CREATE OR REPLACE FUNCTION public.verify_child_pin(
    p_child_id uuid,
    p_pin text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_hash text;
    v_token text;
    v_attempts integer;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_pin IS NULL OR p_pin !~ '^[0-9]{6}$' THEN
        RAISE EXCEPTION 'Invalid child credentials';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(p_child_id::text, 0)
    );

    SELECT c.pin_hash
    INTO v_hash
    FROM public.child_profiles c
    JOIN public.families f ON f.id = c.family_id
    WHERE c.id = p_child_id
      AND f.created_by = auth.uid();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid child credentials';
    END IF;

    SELECT count(*)::integer
    INTO v_attempts
    FROM public.child_pin_attempts
    WHERE child_id = p_child_id
      AND attempted_at > now() - interval '15 minutes';

    IF v_attempts >= 5 THEN
        RAISE EXCEPTION 'Too many PIN attempts. Try again later.';
    END IF;

    INSERT INTO public.child_pin_attempts(child_id)
    VALUES (p_child_id);

    IF extensions.crypt(p_pin, v_hash) <> v_hash THEN
        RAISE EXCEPTION 'Invalid child credentials';
    END IF;

    DELETE FROM public.child_pin_attempts
    WHERE child_id = p_child_id;

    DELETE FROM public.child_sessions
    WHERE child_id = p_child_id
       OR expires_at < now();

    v_token := pg_catalog.encode(
        extensions.gen_random_bytes(32),
        'hex'
    );

    INSERT INTO public.child_sessions(
        child_id,
        token_hash,
        expires_at
    )
    VALUES (
        p_child_id,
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

REVOKE ALL ON FUNCTION public.verify_child_pin(uuid,text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.verify_child_pin(uuid,text)
TO authenticated;


-- Resolve an independent child session.
-- The raw token is never stored in the database.

CREATE OR REPLACE FUNCTION public.get_child_session(
    p_token text
)
RETURNS TABLE(
    child_id uuid,
    display_name text,
    avatar text,
    family_name text,
    expires_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT
        c.id,
        c.display_name,
        c.avatar,
        f.name,
        s.expires_at
    FROM public.child_sessions s
    JOIN public.child_profiles c ON c.id = s.child_id
    JOIN public.families f ON f.id = c.family_id
    WHERE s.token_hash = pg_catalog.encode(
        extensions.digest(
            pg_catalog.convert_to(p_token, 'UTF8'),
            'sha256'
        ),
        'hex'
    )
    AND s.expires_at > now()
    AND p_token IS NOT NULL;
$function$;

REVOKE ALL ON FUNCTION public.get_child_session(text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_child_session(text)
TO anon, authenticated;


-- Revoke a child session on logout.

CREATE OR REPLACE FUNCTION public.end_child_session(
    p_token text
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO ''
AS $function$
    DELETE FROM public.child_sessions
    WHERE token_hash = pg_catalog.encode(
        extensions.digest(
            pg_catalog.convert_to(p_token, 'UTF8'),
            'sha256'
        ),
        'hex'
    );
$function$;

REVOKE ALL ON FUNCTION public.end_child_session(text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.end_child_session(text)
TO anon, authenticated;
