
CREATE TABLE public.admin_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  objection_id uuid NOT NULL REFERENCES public.objections(id) ON DELETE CASCADE,
  answer_text text NOT NULL,
  answered_by text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read admin_answers" ON public.admin_answers FOR SELECT TO public USING (true);
CREATE POLICY "Anyone can insert admin_answers" ON public.admin_answers FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Anyone can update admin_answers" ON public.admin_answers FOR UPDATE TO public USING (true);
CREATE POLICY "Anyone can delete admin_answers" ON public.admin_answers FOR DELETE TO public USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_answers;
