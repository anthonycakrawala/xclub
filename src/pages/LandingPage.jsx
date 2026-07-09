import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  BriefcaseBusiness,
  CheckCircle2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  Menu,
  Route,
  School,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { Logo } from '../components/layout/Logo.jsx';

const problems = [
  ['Siswa', 'Ikut ekskul bertahun-tahun, tapi tetap bingung menentukan jurusan kuliah saat mendekati kelulusan.'],
  ['Guru Pembina', 'Diminta membuka bidang baru yang diminati siswa, tanpa modul, kurikulum, atau pelatihan siap pakai.'],
  ['Pelatih / Mentor', 'Mengajar dengan standar masing-masing, sehingga mutu pembelajaran naik turun antar kelas.'],
  ['Guru BK', 'Diminta membimbing arah karier siswa, tanpa rekam jejak minat dan karya yang terdokumentasi.'],
];

const pillars = [
  [UsersRound, 'People', 'Mentor profesional lintas industri dan dukungan digital untuk guru BK di sekolah.'],
  [Route, 'Process', 'Aktivasi ekskul digital tanpa proses jadwal, ruang, dan administrasi yang berat.'],
  [Bot, 'Technology', 'AI Learning Assistant dan Portfolio Builder membantu siswa belajar serta merapikan karya.'],
  [LineChart, 'Information', 'Dashboard sekolah, BK, dan orang tua menampilkan progres siswa secara real-time.'],
];

const programs = [
  ['Youth Research Club', 'Metode riset, critical thinking, teknik penulisan ilmiah, dan bimbingan kompetisi.', 'Riset, akademik, STEM, ilmu sosial.', '#ef5f8e'],
  ['Entrepreneur Club', 'Business Model Canvas, branding, pemasaran, dan dasar startup.', 'Bisnis, manajemen, ekonomi, industri kreatif.', '#08abc3'],
  ['Media & Content Creator Club', 'Jurnalistik, copywriting, komunikasi publik, dan digital storytelling.', 'Komunikasi, jurnalistik, media penyiaran digital.', '#ff6d67'],
  ['Technology & AI Club', 'Literasi AI, dasar pemrograman, data analytics, dan tren teknologi.', 'Informatika, sistem informasi, computer science.', '#58a9e8'],
  ['Sustainability Club', 'Konservasi lingkungan, ESG, target SDGs, dan circular economy.', 'Ilmu lingkungan, teknik lingkungan, tata kota.', '#79c47d'],
  ['Trade & Economics Club', 'Perdagangan internasional, logistik, supply chain, dan ekonomi global.', 'Perdagangan internasional, logistik, ekonomi makro.', '#9d82ff'],
];

const features = [
  [Bot, 'AI Learning Assistant', 'Pengajar lini pertama yang siap membantu siswa memahami materi dan tugas kapan saja.'],
  [FileText, 'Portfolio Builder', 'Setiap proyek otomatis tersusun menjadi portofolio digital untuk kebutuhan akademik.'],
  [LayoutDashboard, 'Multi-Dashboard', 'Sekolah, guru BK, dan orang tua melihat minat serta keterlibatan siswa dari satu tempat.'],
];

function PathwayMap() {
  const routes = [
    ['#9d82ff', 'RISET', 'M130,270 C260,270 320,72 560,72', 72],
    ['#ef5f8e', 'BISNIS', 'M130,270 C260,270 320,152 560,152', 152],
    ['#ff6d67', 'MEDIA', 'M130,270 C240,270 320,228 560,228', 228],
    ['#08abc3', 'TEKNOLOGI', 'M130,270 C240,270 320,304 560,304', 304],
    ['#79c47d', 'LINGKUNGAN', 'M130,270 C260,270 320,388 560,388', 388],
    ['#58a9e8', 'PERDAGANGAN', 'M130,270 C260,270 320,468 560,468', 468],
  ];

  return (
    <div className="landing-map" aria-hidden="true">
      <svg viewBox="0 0 640 540" xmlns="http://www.w3.org/2000/svg">
        {routes.map(([color, label, path, y]) => (
          <g key={label}>
            <path d={path} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
            <circle cx="560" cy={y} r="7" fill={color} />
            <text x="582" y={y + 5}>{label}</text>
          </g>
        ))}
        <circle cx="130" cy="270" r="18" fill="#08abc3" stroke="#ffffff" strokeWidth="6" />
        <text className="hub-text" x="130" y="225" textAnchor="middle">SEKOLAHMU</text>
      </svg>
    </div>
  );
}

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function submitDemo(event) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <main className="landing-page">
      <nav className="landing-nav">
        <a href="/" aria-label="XClub beranda"><Logo compact /></a>
        <div className="landing-nav-links">
          <a href="#masalah">Mengapa XClub</a>
          <a href="#program">Program</a>
          <a href="#cara-kerja">Cara Kerja</a>
          <a href="#sekolah">Sekolah</a>
        </div>
        <div className="landing-nav-actions">
          <a className="landing-login" href="/login">Login LMS</a>
          <button className="landing-menu" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label="Buka menu">
            <Menu size={18} />
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <div className="landing-mobile-menu">
          <a href="#masalah" onClick={() => setMenuOpen(false)}>Mengapa XClub</a>
          <a href="#program" onClick={() => setMenuOpen(false)}>Program</a>
          <a href="#cara-kerja" onClick={() => setMenuOpen(false)}>Cara Kerja</a>
          <a href="#sekolah" onClick={() => setMenuOpen(false)}>Sekolah</a>
          <a href="/login">Login LMS</a>
        </div>
      ) : null}

      <header className="landing-hero" id="top">
        <div className="landing-hero-copy">
          <p className="landing-eyebrow">Platform ekstrakurikuler digital untuk sekolah</p>
          <h1>Setiap siswa butuh peta, bukan cuma jadwal ekskul.</h1>
          <p>
            XClub mengubah kegiatan sekolah menjadi jalur eksplorasi digital yang menghubungkan minat siswa dengan jurusan kuliah,
            karier masa depan, dan portofolio karya yang rapi.
          </p>
          <div className="landing-hero-actions">
            <a className="landing-primary" href="/login">Masuk ke LMS <ArrowRight size={16} /></a>
            <a className="landing-secondary" href="#program">Lihat Program XPathway</a>
          </div>
          <div className="landing-stats">
            <div><strong>Rp75rb</strong><span>per siswa / tahun</span></div>
            <div><strong>6 Jalur</strong><span>program siap jalan</span></div>
            <div><strong>24/7</strong><span>AI learning assistant</span></div>
          </div>
        </div>
        <PathwayMap />
      </header>

      <section className="landing-section landing-paper" id="masalah">
        <div className="landing-wrap">
          <div className="landing-heading">
            <p className="landing-eyebrow">Masalah yang selama ini dibiarkan</p>
            <h2>Ekskul jalan terus. Tapi nyambungnya ke mana?</h2>
            <p>Kegiatan ekstrakurikuler sering berjalan terpisah dari rencana jangka panjang siswa.</p>
          </div>
          <div className="landing-problem-grid">
            {problems.map(([title, text]) => (
              <article className="landing-problem-card" key={title}>
                <strong>{title}</strong>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <div className="landing-root-cause">
            <strong>Akar masalahnya satu:</strong> belum ada sistem digital yang merekam minat, mendampingi guru, dan menghubungkan
            aktivitas siswa dengan jurusan serta profesi masa depan.
          </div>
        </div>
      </section>

      <section className="landing-section landing-ink">
        <div className="landing-wrap">
          <div className="landing-heading">
            <p className="landing-eyebrow">Bagaimana XClub menjawab</p>
            <h2>Satu platform, empat pilar transformasi</h2>
          </div>
          <div className="landing-pillar-grid">
            {pillars.map(([Icon, title, text], index) => (
              <article className="landing-pillar-card" key={title}>
                <Icon size={34} />
                <span>Pilar {String(index + 1).padStart(2, '0')}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section landing-paper" id="cara-kerja">
        <div className="landing-wrap">
          <div className="landing-heading">
            <p className="landing-eyebrow">Cara kerja</p>
            <h2>Dari berlangganan sampai portofolio siap pakai</h2>
          </div>
          <div className="landing-steps">
            {['Sekolah berlangganan', 'Aktivasi massal akun', 'Siswa akses XPathway', 'Portofolio diterbitkan'].map((step, index) => (
              <article className="landing-step" key={step}>
                <span>{index + 1}</span>
                <h3>{step}</h3>
                <p>{index === 0 ? 'Lisensi tahunan diaktifkan untuk institusi.' : index === 1 ? 'Akun siswa disiapkan sekaligus.' : index === 2 ? 'Siswa belajar mandiri sesuai jalur minat.' : 'Karya siswa tersusun menjadi portofolio digital.'}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section landing-soft" id="program">
        <div className="landing-wrap">
          <div className="landing-heading">
            <p className="landing-eyebrow">Program XPathway - Batch 1</p>
            <h2>Enam jalur eksplorasi, satu peta besar menuju masa depan</h2>
          </div>
          <div className="landing-program-grid">
            {programs.map(([title, curriculum, major, color]) => (
              <article className="landing-program-card" key={title}>
                <div className="landing-program-title">
                  <span style={{ background: color }} />
                  <h3>{title}</h3>
                </div>
                <p><strong>Kurikulum</strong>{curriculum}</p>
                <p><strong>Eksplorasi jurusan</strong>{major}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section landing-ink">
        <div className="landing-wrap">
          <div className="landing-heading">
            <p className="landing-eyebrow">Di dalam platform</p>
            <h2>Teknologi yang bekerja, bukan cuma dipajang</h2>
          </div>
          <div className="landing-feature-grid">
            {features.map(([Icon, title, text]) => (
              <article className="landing-feature-card" key={title}>
                <Icon size={38} />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section landing-paper" id="sekolah">
        <div className="landing-wrap landing-school-grid">
          <div>
            <p className="landing-eyebrow">Untuk sekolah, yayasan, dan MGBK</p>
            <h2>Ekskul modern, tanpa menambah beban anggaran</h2>
            <div className="landing-check-list">
              {[
                'Satu lisensi mencakup seluruh jalur XPathway.',
                'Mendukung pembelajaran berbasis proyek sesuai Kurikulum Merdeka.',
                'Dashboard BK terintegrasi untuk data minat dan rekam jejak siswa.',
                'Cocok untuk SMP, SMA, SMK, Madrasah, dan Sekolah Internasional.',
              ].map((item) => (
                <div key={item}><CheckCircle2 size={20} /><span>{item}</span></div>
              ))}
            </div>
          </div>
          <aside className="landing-price-card">
            <School size={34} />
            <p>Harga transparan</p>
            <strong>Rp75.000<span> / siswa / tahun</span></strong>
            <small>Satu lisensi institusi, langsung aktif untuk seluruh siswa.</small>
          </aside>
        </div>
      </section>

      <section className="landing-section landing-cta" id="kontak">
        <div className="landing-wrap landing-cta-grid">
          <div>
            <p className="landing-eyebrow">Mulai dari sini</p>
            <h2>Jadwalkan demo XClub untuk sekolah Anda</h2>
            <div className="landing-cta-points">
              <span><Sparkles size={16} />Demo gratis sekitar 30 menit</span>
              <span><GraduationCap size={16} />Cocok untuk yayasan, kepala sekolah, dan tim BK</span>
              <span><BriefcaseBusiness size={16} />Tanpa komitmen di awal percakapan</span>
            </div>
          </div>
          <form className="landing-demo-form" onSubmit={submitDemo}>
            {submitted ? (
              <div className="landing-form-success">
                <BarChart3 size={34} />
                <h3>Permintaan terkirim</h3>
                <p>Tim XClub akan menghubungi dalam 1-2 hari kerja.</p>
              </div>
            ) : (
              <>
                <input required placeholder="Nama lengkap" />
                <input required placeholder="Nama sekolah / yayasan" />
                <input required placeholder="Email atau nomor WhatsApp" />
                <select defaultValue="200-500 siswa">
                  <option>Kurang dari 200 siswa</option>
                  <option>200-500 siswa</option>
                  <option>500-1000 siswa</option>
                  <option>Lebih dari 1000 siswa</option>
                </select>
                <button type="submit">Kirim Permintaan Demo</button>
              </>
            )}
          </form>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-wrap">
          <Logo />
          <span>© 2026 XClub. Dirancang untuk SMP, SMA, SMK, Madrasah, dan Sekolah Internasional.</span>
        </div>
      </footer>
    </main>
  );
}
