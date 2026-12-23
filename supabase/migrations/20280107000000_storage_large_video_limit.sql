-- Ensure course lesson & demo video buckets permit compressed HD files up to 2 GB
-- Safe idempotent update if buckets already exist in Supabase Storage.

UPDATE storage.buckets
SET file_size_limit = 2147483648
WHERE id IN ('community-uploads', 'media')
  AND (file_size_limit IS NULL OR file_size_limit < 2147483648);
