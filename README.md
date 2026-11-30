# Kas Tahlilan (Next.js + Supabase)

## 1. Siapkan Supabase
1. Buat project di https://supabase.com
2. Buka **SQL Editor > New query**, tempel isi `supabase/schema.sql`, klik **Run**
3. Buka **Project Settings > API**, salin **Project URL** dan **service_role key**

## 2. Uji lokal
1. Salin `.env.example` menjadi `.env.local`, isi semua nilainya
2. `npm install` lalu `npm run dev`, buka http://localhost:3000

## 3. Deploy ke Vercel
1. Upload ke GitHub, impor di Vercel
2. Sebelum Deploy, isi **Environment Variables** (5 variabel di `.env.example`)
3. Deploy

service_role key hanya dipakai di server (folder `app/api`), jangan diberi awalan NEXT_PUBLIC_.
