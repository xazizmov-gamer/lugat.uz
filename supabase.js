// Supabase > Project Settings > API bo'limidan oling
const SUPABASE_URL = 'https://ijzdcumjzfveuifcufhu.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_rilCCLOdviQMO0SfASAn5A_zsz0_Ox9';

// Telefon raqam email ko'rinishiga o'tkaziladi (SMS xizmatisiz kirish uchun)
const PHONE_EMAIL_DOMAIN = 'gmail.com';

const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const phoneToEmail = digits => `${digits}@${PHONE_EMAIL_DOMAIN}`;
