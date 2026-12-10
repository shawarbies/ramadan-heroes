
-- =============================================
-- RAMADAN HEROES
-- Migration 0003: Child Tasks and Progress
-- =============================================

-- 1. Task catalogue
CREATE TABLE IF NOT EXISTS public.child_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_key TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    icon TEXT NOT NULL DEFAULT '⭐',
    points INTEGER NOT NULL CHECK (points > 0),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Child task completion history
CREATE TABLE IF NOT EXISTS public.child_task_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    child_id UUID NOT NULL
        REFERENCES public.child_profiles(id) ON DELETE CASCADE,
    task_id UUID NOT NULL
        REFERENCES public.child_tasks(id) ON DELETE RESTRICT,
    completed_on DATE NOT NULL,
    points_awarded INTEGER NOT NULL CHECK (points_awarded > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT one_completion_per_child_task_day
        UNIQUE (child_id, task_id, completed_on)
);

CREATE INDEX IF NOT EXISTS child_task_completions_child_date_idx
ON public.child_task_completions (child_id, completed_on);

-- 3. Seed the initial task catalogue
INSERT INTO public.child_tasks
    (task_key, category, title, description, icon, points, sort_order)
VALUES
    ('fajr', 'prayers', 'Fajr Prayer', 'Perform the Fajr prayer.', '🌅', 10, 1),
    ('dhuhr', 'prayers', 'Dhuhr Prayer', 'Perform the Dhuhr prayer.', '☀️', 10, 2),
    ('asr', 'prayers', 'Asr Prayer', 'Perform the Asr prayer.', '🌤️', 10, 3),
    ('maghrib', 'prayers', 'Maghrib Prayer', 'Perform the Maghrib prayer.', '🌇', 10, 4),
    ('isha', 'prayers', 'Isha Prayer', 'Perform the Isha prayer.', '🌙', 10, 5),

    ('read_quran', 'quran', 'Read Quran', 'Spend some time reading the Quran.', '📖', 20, 1),
    ('memorize_verse', 'quran', 'Memorize a Verse', 'Learn a new Quran verse.', '✨', 20, 2),

    ('morning_azkar', 'dua_azkar', 'Morning Azkar', 'Read your morning Azkar.', '🌞', 10, 1),
    ('evening_azkar', 'dua_azkar', 'Evening Azkar', 'Read your evening Azkar.', '🌙', 10, 2),
    ('daily_dua', 'dua_azkar', 'Daily Dua', 'Learn or recite a daily Dua.', '🤲', 10, 3),

    ('help_parents', 'good_deeds', 'Help My Parents', 'Do something helpful for your parents.', '❤️', 20, 1),
    ('kindness', 'good_deeds', 'Show Kindness', 'Do something kind for someone.', '💝', 20, 2),
    ('charity', 'good_deeds', 'Give Charity', 'Give charity or help someone in need.', '🎁', 20, 3)

ON CONFLICT (task_key) DO NOTHING;

-- 4. Protect the tables from direct client writes/reads.
ALTER TABLE public.child_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.child_task_completions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.child_tasks FROM anon, authenticated;
REVOKE ALL ON public.child_task_completions FROM anon, authenticated;

-- 5. Secure task completion.
-- The child identity is derived from the session token,
-- never from a child ID supplied by the browser.

CREATE OR REPLACE FUNCTION public.complete_child_task(
    p_token TEXT,
    p_task_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    points_awarded INTEGER,
    total_stars BIGINT,
    completed_today BIGINT,
    total_today BIGINT,
    message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_child_id UUID;
    v_task_points INTEGER;
    v_inserted_id UUID;
    v_today DATE;
BEGIN
    IF p_token IS NULL OR p_task_id IS NULL THEN
        RAISE EXCEPTION 'Invalid request.';
    END IF;

    -- Use Cairo local date for the child's daily progress.
    v_today := (
        pg_catalog.now() AT TIME ZONE 'Africa/Cairo'
    )::DATE;

    -- Validate the child session and derive the child identity.
    SELECT s.child_id
    INTO v_child_id
    FROM public.child_sessions s
    WHERE s.token_hash = pg_catalog.encode(
        extensions.digest(
            pg_catalog.convert_to(p_token, 'UTF8'),
            'sha256'
        ),
        'hex'
    )
    AND s.expires_at > pg_catalog.now();

    IF v_child_id IS NULL THEN
        RAISE EXCEPTION 'Invalid or expired child session.';
    END IF;

    -- Find the active task and its official point value.
    SELECT t.points
    INTO v_task_points
    FROM public.child_tasks t
    WHERE t.id = p_task_id
      AND t.is_active = TRUE;

    IF v_task_points IS NULL THEN
        RAISE EXCEPTION 'Task not found or inactive.';
    END IF;

    -- The unique constraint prevents duplicate daily rewards.
    INSERT INTO public.child_task_completions (
        child_id,
        task_id,
        completed_on,
        points_awarded
    )
    VALUES (
        v_child_id,
        p_task_id,
        v_today,
        v_task_points
    )
    ON CONFLICT (child_id, task_id, completed_on)
    DO NOTHING
    RETURNING id INTO v_inserted_id;

    RETURN QUERY
    SELECT
        (v_inserted_id IS NOT NULL),
        CASE WHEN v_inserted_id IS NOT NULL
             THEN v_task_points ELSE 0 END,
        COALESCE((
            SELECT SUM(c.points_awarded)::BIGINT
            FROM public.child_task_completions c
            WHERE c.child_id = v_child_id
        ), 0),
        (
            SELECT COUNT(*)::BIGINT
            FROM public.child_task_completions c
            WHERE c.child_id = v_child_id
              AND c.completed_on = v_today
        ),
        (
            SELECT COUNT(*)::BIGINT
            FROM public.child_tasks t
            WHERE t.is_active = TRUE
        ),
        CASE WHEN v_inserted_id IS NOT NULL
             THEN 'Task completed successfully!'
             ELSE 'This task has already been completed today.'
        END;
END;
$function$;

-- 6. Securely retrieve the task dashboard for the current child.
CREATE OR REPLACE FUNCTION public.get_child_task_dashboard(
    p_token TEXT
)
RETURNS TABLE (
    task_id UUID,
    task_key TEXT,
    category TEXT,
    title TEXT,
    description TEXT,
    icon TEXT,
    points INTEGER,
    completed BOOLEAN,
    total_stars BIGINT,
    completed_today BIGINT,
    total_today BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_child_id UUID;
    v_today DATE;
BEGIN
    IF p_token IS NULL THEN
        RAISE EXCEPTION 'Invalid request.';
    END IF;

    v_today := (
        pg_catalog.now() AT TIME ZONE 'Africa/Cairo'
    )::DATE;

    SELECT s.child_id
    INTO v_child_id
    FROM public.child_sessions s
    WHERE s.token_hash = pg_catalog.encode(
        extensions.digest(
            pg_catalog.convert_to(p_token, 'UTF8'),
            'sha256'
        ),
        'hex'
    )
    AND s.expires_at > pg_catalog.now();

    IF v_child_id IS NULL THEN
        RAISE EXCEPTION 'Invalid or expired child session.';
    END IF;

    RETURN QUERY
    SELECT
        t.id,
        t.task_key,
        t.category,
        t.title,
        t.description,
        t.icon,
        t.points,
        (c.id IS NOT NULL),
        COALESCE((
            SELECT SUM(all_time.points_awarded)::BIGINT
            FROM public.child_task_completions all_time
            WHERE all_time.child_id = v_child_id
        ), 0),
        (
            SELECT COUNT(*)::BIGINT
            FROM public.child_task_completions today
            WHERE today.child_id = v_child_id
              AND today.completed_on = v_today
        ),
        (
            SELECT COUNT(*)::BIGINT
            FROM public.child_tasks active
            WHERE active.is_active = TRUE
        )
    FROM public.child_tasks t
    LEFT JOIN public.child_task_completions c
        ON c.task_id = t.id
       AND c.child_id = v_child_id
       AND c.completed_on = v_today
    WHERE t.is_active = TRUE
    ORDER BY t.category, t.sort_order;
END;
$function$;

-- 7. Allow the client to call the secure functions.
GRANT EXECUTE ON FUNCTION public.complete_child_task(TEXT, UUID)
TO anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_child_task_dashboard(TEXT)
TO anon, authenticated;
