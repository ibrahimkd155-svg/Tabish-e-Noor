-- Tabish-e-Noor safe, repeatable schema migration. No existing rows are deleted.
BEGIN;

ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS manager_morning text,
  ADD COLUMN IF NOT EXISTS manager_afternoon text;

-- Ensure the branch slots exist without overwriting existing branch records.
INSERT INTO public.branches (name, sort_order, is_active)
SELECT '{"fa":"شعبه دوم","ps":"دوهمه څانګه","en":"Branch Two"}'::jsonb, 2, true
WHERE NOT EXISTS (SELECT 1 FROM public.branches WHERE sort_order = 2);

INSERT INTO public.branches (name, sort_order, is_active)
SELECT '{"fa":"شعبه سوم","ps":"درېیمه څانګه","en":"Branch Three"}'::jsonb, 3, true
WHERE NOT EXISTS (SELECT 1 FROM public.branches WHERE sort_order = 3);

-- The live news table is public.announcements (plural).
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS branch_id uuid;
ALTER TABLE public.gallery ADD COLUMN IF NOT EXISTS branch_id uuid;

-- Assign legacy unassigned content to Branch One only.
DO $$
DECLARE first_branch uuid;
BEGIN
  SELECT id INTO first_branch FROM public.branches WHERE sort_order = 1 LIMIT 1;
  IF first_branch IS NULL THEN
    RAISE EXCEPTION 'Branch One (sort_order = 1) was not found.';
  END IF;
  UPDATE public.announcements SET branch_id = first_branch WHERE branch_id IS NULL;
  UPDATE public.gallery SET branch_id = first_branch WHERE branch_id IS NULL;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.announcements'::regclass AND conname='announcements_branch_id_fkey') THEN
    ALTER TABLE public.announcements ADD CONSTRAINT announcements_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.gallery'::regclass AND conname='gallery_branch_id_fkey') THEN
    ALTER TABLE public.gallery ADD CONSTRAINT gallery_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS announcements_branch_created_idx ON public.announcements(branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS gallery_branch_created_idx ON public.gallery(branch_id, created_at DESC);

COMMIT;
