# XClub LMS

LMS ekstrakurikuler berbasis React, Vite, dan Supabase. Supabase menyediakan authentication, PostgreSQL database, file storage, Edge Functions, serta Row Level Security untuk akses berbasis role.

## Setup lokal

```bash
npm install
cp .env.example .env.local
npm run dev
```

Isi `.env.local` dengan Project URL dan publishable/anon key dari **Supabase → Project Settings → API**. Jangan pernah memasukkan service-role key ke aplikasi frontend.

## Setup Supabase

1. Buka **SQL Editor** pada project Supabase.
2. Jalankan seluruh isi `supabase/migrations/202607070001_initial_lms.sql`.
3. Jalankan seluruh isi `supabase/migrations/202607070002_learning_portfolio.sql`.
4. Deploy Edge Function:

```bash
supabase functions deploy admin-users
```

5. Di **Authentication → Users**, buat satu user pertama secara manual.
6. Kembali ke SQL Editor dan jadikan user tersebut sebagai admin:

Use any name you want displayed inside the LMS. This query also creates the profile if the Auth user was added before the migration:

```sql
insert into public.profiles (id, role, name, email)
select id, 'admin', 'Anthony', email
from auth.users
where email = 'your-email@example.com'
on conflict (id) do update
set role = excluded.role,
    name = excluded.name,
    email = excluded.email;
```

Setelah login sebagai admin, semua akun berikutnya dibuat dari dashboard Admin. Registrasi publik tidak digunakan.

## Mock data

Di **Authentication → Users**, buat lima user berikut dengan password pilihan Anda dan aktifkan **Auto Confirm User**:

- `zaki.student@xclub.test`
- `anthony.student@xclub.test`
- `coach.demo@xclub.test`
- `counselor.demo@xclub.test`
- `parent.demo@xclub.test`

Setelah semua user tersedia, buka **SQL Editor** dan jalankan seluruh isi `supabase/seed.sql`. Script mengisi profil Zaki dan Anthony, akun role lain, relasi ekskul, assignment, submission, nilai, feedback, revisi, dan catatan BK. Script aman dijalankan ulang tanpa menggandakan data.

## Role access

- **Admin**: membuat dan menghapus akun, menentukan role, ekskul, serta hubungan orang tua-siswa.
- **Student**: melihat tugas, mengirim karya, dan melihat feedback serta nilai sendiri.
- **Coach/Pelatih**: membuat tugas dan menilai submission pada ekskul yang ditangani.
- **Counselor/Guru BK**: memonitor seluruh siswa dan membuat catatan internal.
- **Parent/Orang Tua**: hanya melihat progres anak yang terhubung.

File submission disimpan pada bucket private dan diberikan melalui signed URL. Aturan RLS pada database dan storage membatasi data berdasarkan akun yang sedang login.
