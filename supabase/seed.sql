do $$
declare
  zaki_id uuid;
  anthony_id uuid;
  coach_id uuid;
  counselor_id uuid;
  demo_parent_id uuid;
begin
  select id into zaki_id from auth.users where lower(email) = 'zaki.student@xclub.test';
  select id into anthony_id from auth.users where lower(email) = 'anthony.student@xclub.test';
  select id into coach_id from auth.users where lower(email) = 'coach.demo@xclub.test';
  select id into counselor_id from auth.users where lower(email) = 'counselor.demo@xclub.test';
  select id into demo_parent_id from auth.users where lower(email) = 'parent.demo@xclub.test';

  if zaki_id is null or anthony_id is null or coach_id is null or counselor_id is null or demo_parent_id is null then
    raise exception 'Create all five demo users in Authentication > Users before running supabase/seed.sql';
  end if;

  insert into public.profiles (id, role, name, email, class_name, school, title) values
    (zaki_id, 'student', 'Zaki', 'zaki.student@xclub.test', 'XI IPA 1', 'SMA Cakrawala Nusantara', null),
    (anthony_id, 'student', 'Anthony', 'anthony.student@xclub.test', 'XI IPA 2', 'SMA Cakrawala Nusantara', null),
    (coach_id, 'coach', 'Kak Rania', 'coach.demo@xclub.test', null, null, 'Lead Mentor XPathway'),
    (counselor_id, 'counselor', 'Bu Maya', 'counselor.demo@xclub.test', null, null, 'Guru BK'),
    (demo_parent_id, 'parent', 'Orang Tua Anthony', 'parent.demo@xclub.test', null, null, null)
  on conflict (id) do update set
    role = excluded.role,
    name = excluded.name,
    email = excluded.email,
    class_name = excluded.class_name,
    school = excluded.school,
    title = excluded.title;

  update public.profiles set
    portfolio_headline = 'Student Researcher & Technology Explorer',
    portfolio_bio = 'Saya senang mengubah masalah di sekitar sekolah menjadi project riset dan solusi teknologi sederhana.',
    portfolio_skills = array['Research', 'Critical Thinking', 'UI Prototyping'],
    portfolio_goal = 'Membangun portfolio teknologi dan riset untuk persiapan kuliah.'
  where id = zaki_id;

  update public.profiles set
    portfolio_headline = 'Digital Storyteller & Young Entrepreneur',
    portfolio_bio = 'Saya mengembangkan kemampuan komunikasi, storytelling, dan kewirausahaan melalui project nyata.',
    portfolio_skills = array['Copywriting', 'Public Speaking', 'Business Model Canvas'],
    portfolio_goal = 'Mempersiapkan portfolio untuk program komunikasi dan bisnis.'
  where id = anthony_id;

  delete from public.profile_pathways
  where profile_id in (zaki_id, anthony_id, coach_id);

  insert into public.profile_pathways (profile_id, pathway_id) values
    (zaki_id, 'technology'),
    (zaki_id, 'research'),
    (anthony_id, 'media'),
    (anthony_id, 'entrepreneur'),
    (coach_id, 'technology'),
    (coach_id, 'research'),
    (coach_id, 'media'),
    (coach_id, 'entrepreneur');

  delete from public.parent_students where parent_id = demo_parent_id;
  insert into public.parent_students (parent_id, student_id)
  values (demo_parent_id, anthony_id)
  on conflict (parent_id, student_id) do nothing;

  insert into public.assignments (id, pathway_id, title, description, due_date, max_score, attachment_name, created_by) values
    ('10000000-0000-4000-8000-000000000001', 'technology', 'Mini App Ideation Canvas', 'Rancang ide aplikasi yang menyelesaikan masalah siswa.', current_date + 7, 100, 'Mini app canvas.pdf', coach_id),
    ('10000000-0000-4000-8000-000000000002', 'research', 'Proposal Riset Sekolah', 'Tulis latar belakang, rumusan masalah, dan tujuan riset.', current_date + 10, 100, 'Template proposal.docx', coach_id),
    ('10000000-0000-4000-8000-000000000003', 'media', 'Artikel Digital Storytelling', 'Tulis artikel tentang kegiatan sekolah yang berdampak.', current_date + 5, 100, 'Rubrik artikel.pdf', coach_id),
    ('10000000-0000-4000-8000-000000000004', 'entrepreneur', 'Business Model Canvas', 'Susun BMC untuk produk sederhana buatan siswa.', current_date + 12, 100, 'BMC template.pdf', coach_id),
    ('10000000-0000-4000-8000-000000000005', 'technology', 'Prototype Landing Page', 'Buat prototype landing page responsif.', current_date + 16, 100, null, coach_id),
    ('10000000-0000-4000-8000-000000000006', 'media', 'Storyboard Video Ekskul', 'Buat storyboard video promosi ekskul.', current_date + 18, 100, null, coach_id)
  on conflict (id) do update set
    pathway_id = excluded.pathway_id,
    title = excluded.title,
    description = excluded.description,
    due_date = excluded.due_date,
    max_score = excluded.max_score,
    attachment_name = excluded.attachment_name,
    created_by = excluded.created_by;

  insert into public.learning_modules (
    id, pathway_id, title, description, module_order, duration_minutes, video_url, trainer_notes, challenge_prompt, published, created_by
  ) values
    ('40000000-0000-4000-8000-000000000001', 'technology', 'Design Thinking untuk Mini App', 'Pelajari cara memahami masalah pengguna sebelum menentukan fitur aplikasi.', 1, 25, 'https://www.youtube.com/results?search_query=design+thinking+for+students', 'Mulai dari observasi. Hindari langsung memilih teknologi sebelum masalah pengguna jelas.', 'Wawancarai dua siswa dan buat problem statement serta tiga ide solusi.', true, coach_id),
    ('40000000-0000-4000-8000-000000000002', 'technology', 'Prototype dan User Flow', 'Ubah ide solusi menjadi alur pengguna dan prototype sederhana.', 2, 35, 'https://www.youtube.com/results?search_query=figma+prototype+beginner', 'Prototype tidak harus indah. Prioritaskan alur yang dapat diuji oleh pengguna.', 'Buat user flow lima langkah dan prototype tiga layar.', true, coach_id),
    ('40000000-0000-4000-8000-000000000003', 'research', 'Merumuskan Pertanyaan Riset', 'Belajar membedakan topik, masalah, dan pertanyaan penelitian.', 1, 30, 'https://www.youtube.com/results?search_query=research+question+for+students', 'Pertanyaan riset yang baik harus spesifik, dapat dijawab, dan relevan dengan konteks sekolah.', 'Ubah satu masalah sekolah menjadi tiga alternatif pertanyaan riset.', true, coach_id),
    ('40000000-0000-4000-8000-000000000004', 'media', 'Digital Storytelling', 'Susun cerita digital dengan pembuka, konflik, bukti, dan penutup yang kuat.', 1, 28, 'https://www.youtube.com/results?search_query=digital+storytelling+students', 'Gunakan satu pesan utama dan bukti konkret. Hindari memasukkan terlalu banyak ide.', 'Buat outline artikel enam bagian tentang dampak satu kegiatan ekskul.', true, coach_id),
    ('40000000-0000-4000-8000-000000000005', 'entrepreneur', 'Value Proposition', 'Kenali pelanggan, masalah utama, dan alasan mereka memilih solusi kamu.', 1, 32, 'https://www.youtube.com/results?search_query=value+proposition+canvas+beginner', 'Validasi asumsi dengan calon pengguna sebelum menyusun Business Model Canvas lengkap.', 'Wawancarai tiga calon pelanggan dan rangkum pain, gain, serta jobs mereka.', true, coach_id)
  on conflict (id) do update set
    title = excluded.title,
    description = excluded.description,
    module_order = excluded.module_order,
    duration_minutes = excluded.duration_minutes,
    video_url = excluded.video_url,
    trainer_notes = excluded.trainer_notes,
    challenge_prompt = excluded.challenge_prompt,
    published = excluded.published,
    created_by = excluded.created_by;

  insert into public.module_progress (module_id, student_id, status, completed_at) values
    ('40000000-0000-4000-8000-000000000001', zaki_id, 'completed', now() - interval '5 days'),
    ('40000000-0000-4000-8000-000000000003', zaki_id, 'in_progress', null),
    ('40000000-0000-4000-8000-000000000004', anthony_id, 'completed', now() - interval '3 days'),
    ('40000000-0000-4000-8000-000000000005', anthony_id, 'in_progress', null)
  on conflict (module_id, student_id) do update set
    status = excluded.status,
    completed_at = excluded.completed_at,
    updated_at = now();

  insert into public.submissions (
    id, assignment_id, student_id, submitted_at, status, note, link, feedback, score, reviewed_by, reviewed_at
  ) values
    ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', zaki_id, now() - interval '3 days', 'graded', 'Prototype mini app untuk jadwal belajar.', 'https://example.com/zaki-mini-app', 'Alur pengguna jelas dan solusi relevan.', 92, coach_id, now() - interval '2 days'),
    ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', zaki_id, now() - interval '1 day', 'submitted', 'Proposal awal mengenai kebiasaan belajar siswa.', 'https://example.com/zaki-research', null, null, null, null),
    ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', anthony_id, now() - interval '4 days', 'needs_revision', 'Draft artikel kegiatan technology club.', 'https://example.com/anthony-article', 'Tambahkan kutipan narasumber dan perkuat bagian penutup.', null, coach_id, now() - interval '2 days'),
    ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', anthony_id, now() - interval '5 days', 'graded', 'BMC produk merchandise sekolah.', 'https://example.com/anthony-bmc', 'Segmentasi pelanggan dan value proposition sudah kuat.', 88, coach_id, now() - interval '3 days')
  on conflict (assignment_id, student_id) do update set
    submitted_at = excluded.submitted_at,
    status = excluded.status,
    note = excluded.note,
    link = excluded.link,
    feedback = excluded.feedback,
    score = excluded.score,
    reviewed_by = excluded.reviewed_by,
    reviewed_at = excluded.reviewed_at;

  insert into public.counselor_notes (id, student_id, created_by, text) values
    ('30000000-0000-4000-8000-000000000001', zaki_id, counselor_id, 'Zaki menunjukkan minat kuat pada teknologi dan riset.'),
    ('30000000-0000-4000-8000-000000000002', anthony_id, counselor_id, 'Anthony berkembang baik pada komunikasi dan kewirausahaan.')
  on conflict (id) do update set
    student_id = excluded.student_id,
    created_by = excluded.created_by,
    text = excluded.text;

  raise notice 'XClub mock data created successfully';
end $$;
