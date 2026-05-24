
-- Create storage bucket for complaint attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('attachments', 'attachments', true);

-- Allow anyone to upload
CREATE POLICY "Anyone can upload attachments"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'attachments');

-- Allow anyone to view
CREATE POLICY "Anyone can view attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'attachments');

-- Allow anyone to delete
CREATE POLICY "Anyone can delete attachments"
ON storage.objects FOR DELETE
USING (bucket_id = 'attachments');
