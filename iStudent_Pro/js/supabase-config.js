import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.3/+esm';

// Replace these with your actual Supabase URL and Anon Key
const supabaseUrl = 'https://dzthjqrbclpqtlxjfdik.supabase.co';
const supabaseKey = 'sb_publishable_hOEiuvBRCd5O3qx_H_1hRA_Hvpq9u3d';

export const supabase = createClient(supabaseUrl, supabaseKey);
