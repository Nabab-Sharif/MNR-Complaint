
-- Create function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Units table
CREATE TABLE public.units (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read units" ON public.units FOR SELECT USING (true);
CREATE POLICY "Anyone can insert units" ON public.units FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update units" ON public.units FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete units" ON public.units FOR DELETE USING (true);

CREATE TRIGGER update_units_updated_at BEFORE UPDATE ON public.units
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Departments table
CREATE TABLE public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read departments" ON public.departments FOR SELECT USING (true);
CREATE POLICY "Anyone can insert departments" ON public.departments FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update departments" ON public.departments FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete departments" ON public.departments FOR DELETE USING (true);

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Employees table
CREATE TABLE public.employees (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read employees" ON public.employees FOR SELECT USING (true);
CREATE POLICY "Anyone can insert employees" ON public.employees FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update employees" ON public.employees FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete employees" ON public.employees FOR DELETE USING (true);

CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON public.employees
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Objections table
CREATE TABLE public.objections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_db_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL,
  employee_name TEXT NOT NULL,
  unit_name TEXT NOT NULL,
  department_name TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'মাঝারি',
  attachment TEXT,
  status TEXT NOT NULL DEFAULT 'মুলতুবি' CHECK (status IN ('মুলতুবি', 'গ্রহণ করা হয়েছে', 'প্রত্যাখ্যান')),
  admin_comment TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.objections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read objections" ON public.objections FOR SELECT USING (true);
CREATE POLICY "Anyone can insert objections" ON public.objections FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update objections" ON public.objections FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete objections" ON public.objections FOR DELETE USING (true);

CREATE TRIGGER update_objections_updated_at BEFORE UPDATE ON public.objections
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Form fields config table
CREATE TABLE public.form_fields (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  field_key TEXT NOT NULL UNIQUE,
  field_label TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.form_fields ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read form_fields" ON public.form_fields FOR SELECT USING (true);
CREATE POLICY "Anyone can insert form_fields" ON public.form_fields FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update form_fields" ON public.form_fields FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete form_fields" ON public.form_fields FOR DELETE USING (true);

-- Insert default form fields
INSERT INTO public.form_fields (field_key, field_label, enabled) VALUES
  ('employeeId', 'কর্মীর আইডি', true),
  ('unit', 'ইউনিট / অফিস', true),
  ('department', 'বিভাগ', true),
  ('description', 'অভিযোগ / সমস্যা বর্ণনা', true),
  ('priority', 'অগ্রাধিকার', true),
  ('attachment', 'সংযুক্তি', true);

-- Admin config table
CREATE TABLE public.admin_config (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL
);

ALTER TABLE public.admin_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read admin_config" ON public.admin_config FOR SELECT USING (true);
CREATE POLICY "Anyone can manage admin_config" ON public.admin_config FOR ALL USING (true);

INSERT INTO public.admin_config (key, value) VALUES ('adminPhone', '01838047391');

-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.units;
ALTER PUBLICATION supabase_realtime ADD TABLE public.departments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.employees;
ALTER PUBLICATION supabase_realtime ADD TABLE public.objections;
ALTER PUBLICATION supabase_realtime ADD TABLE public.form_fields;
