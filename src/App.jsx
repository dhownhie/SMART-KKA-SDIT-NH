import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  BookOpen, ClipboardList, GraduationCap, LayoutDashboard, LogOut,
  Menu, Plus, Upload, Users, FileText, Clock3, CheckCircle2, AlertCircle,
  ChevronRight, X, Monitor, ShieldCheck
} from 'lucide-react';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const demoMaterials = [
  { id: 'm1', title: 'Pengenalan Berpikir Komputasional', description: 'Mengenal dekomposisi, pola, abstraksi, dan algoritma.', class_name: 'Kelas 5', created_at: new Date().toISOString() },
  { id: 'm2', title: 'Dasar Pemrograman Scratch', description: 'Mengenal area kerja dan blok perintah Scratch.', class_name: 'Kelas 5', created_at: new Date().toISOString() }
];
const demoTasks = [
  { id: 't1', title: 'Latihan Algoritma Sehari-hari', description: 'Tuliskan langkah-langkah membuat teh secara berurutan.', class_name: 'Kelas 5', due_date: '', created_at: new Date().toISOString() }
];
const demoExams = [
  { id: 'e1', title: 'Latihan Harian KKA', description: 'Latihan berpikir komputasional', class_name: 'Kelas 5', duration: 30, questions: [
    { question: 'Memecah masalah besar menjadi bagian kecil disebut ...', options: ['Abstraksi', 'Dekomposisi', 'Algoritma', 'Pola'], answer: 1 },
    { question: 'Urutan langkah logis untuk menyelesaikan masalah disebut ...', options: ['Algoritma', 'Pola', 'Data', 'Jaringan'], answer: 0 }
  ] }
];

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState('siswa');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [materials, setMaterials] = useState(demoMaterials);
  const [tasks, setTasks] = useState(demoTasks);
  const [exams, setExams] = useState(demoExams);
  const [submissions, setSubmissions] = useState([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [modal, setModal] = useState('');
  const [notice, setNotice] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskClass, setTaskClass] = useState('Kelas 5');
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialDesc, setMaterialDesc] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [examDuration, setExamDuration] = useState(30);
  const [examQuestions, setExamQuestions] = useState([{ question: '', options: ['', '', '', ''], answer: 0 }]);
  const [activeExam, setActiveExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [examIndex, setExamIndex] = useState(0);
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('Kelas 5');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user || !supabase) { setProfile(null); return; }
    supabase.from('profiles').select('*').eq('id', session.user.id).single()
      .then(({ data }) => { if (data) { setProfile(data); setRole(data.role); } });
  }, [session]);

  useEffect(() => {
    if (!session || !supabase) return;
    refreshData();
  }, [session]);

  async function refreshData() {
    const [m, t, e, s] = await Promise.all([
      supabase.from('materials').select('*').order('created_at', { ascending: false }),
      supabase.from('assignments').select('*').order('created_at', { ascending: false }),
      supabase.from('exams').select('*, questions(*)').order('created_at', { ascending: false }),
      supabase.from('submissions').select('*, assignments(title)').order('created_at', { ascending: false })
    ]);
    if (!m.error) setMaterials(m.data);
    if (!t.error) setTasks(t.data);
    if (!e.error) setExams((e.data || []).map(x => ({ ...x, questions: (x.questions || []).sort((a,b) => a.order_no-b.order_no) })));
    if (!s.error) setSubmissions(s.data);
  }

  async function login(event) {
    event.preventDefault(); setLoading(true); setLoginError('');
    if (!supabase) { setLoginError('Aplikasi belum terhubung ke Supabase. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY terlebih dahulu.'); setLoading(false); return; }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setLoginError(error.message);
    setLoading(false);
  }

  async function logout() { if (supabase) await supabase.auth.signOut(); setSession(null); setProfile(null); setTab('dashboard'); }

  async function addMaterial(event) {
    event.preventDefault();
    const item = { title: materialTitle, description: materialDesc, class_name: taskClass, created_by: session?.user?.id };
    if (supabase && session) {
      const { error } = await supabase.from('materials').insert(item);
      if (error) { setNotice(error.message); return; }
      await refreshData();
    } else setMaterials([{ ...item, id: crypto.randomUUID(), created_at: new Date().toISOString() }, ...materials]);
    setMaterialTitle(''); setMaterialDesc(''); setModal(''); setNotice('Materi berhasil ditambahkan.');
  }

  async function addTask(event) {
    event.preventDefault();
    const item = { title: taskTitle, description: taskDesc, class_name: taskClass, created_by: session?.user?.id };
    if (supabase && session) {
      const { error } = await supabase.from('assignments').insert(item);
      if (error) { setNotice(error.message); return; }
      await refreshData();
    } else setTasks([{ ...item, id: crypto.randomUUID(), created_at: new Date().toISOString() }, ...tasks]);
    setTaskTitle(''); setTaskDesc(''); setModal(''); setNotice('Tugas berhasil dibuat.');
  }

  async function submitTask(event) {
    event.preventDefault();
    const file = event.target.elements.file.files[0];
    if (!file) { setNotice('Pilih file tugas terlebih dahulu.'); return; }
    if (!supabase || !session) { setNotice('Login siswa melalui Supabase untuk mengunggah tugas.'); return; }
    const path = session.user.id + '/' + Date.now() + '-' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const upload = await supabase.storage.from('student-submissions').upload(path, file);
    if (upload.error) { setNotice(upload.error.message); return; }
    const { error } = await supabase.from('submissions').insert({ assignment_id: event.target.elements.assignment.value, student_id: session.user.id, file_path: path, file_name: file.name });
    if (error) { setNotice(error.message); return; }
    await refreshData(); setNotice('Tugas berhasil dikumpulkan.');
  }

  async function createExam(event) {
    event.preventDefault();
    if (!examTitle.trim() || examQuestions.some(q => !q.question.trim() || q.options.some(o => !o.trim()))) { setNotice('Lengkapi judul, pertanyaan, dan empat pilihan jawaban.'); return; }
    const exam = { title: examTitle, class_name: taskClass, duration: Number(examDuration), created_by: session?.user?.id };
    if (supabase && session) {
      const { data, error } = await supabase.from('exams').insert(exam).select().single();
      if (error) { setNotice(error.message); return; }
      const rows = examQuestions.map((q, i) => ({ exam_id: data.id, question: q.question, options: q.options, correct_index: q.answer, order_no: i + 1 }));
      const inserted = await supabase.from('questions').insert(rows);
      if (inserted.error) { setNotice(inserted.error.message); return; }
      await refreshData();
    } else setExams([{ ...exam, id: crypto.randomUUID(), questions: examQuestions }, ...exams]);
    setExamTitle(''); setExamQuestions([{ question: '', options: ['', '', '', ''], answer: 0 }]); setModal(''); setNotice('Ujian berhasil dibuat.');
  }

  async function finishExam() {
    if (!activeExam) return;
    const score = activeExam.questions.reduce((sum, q, i) => sum + (Number(answers[i]) === Number(q.correct_index ?? q.answer) ? 1 : 0), 0);
    const result = Math.round(score / activeExam.questions.length * 100);
    if (supabase && session) {
      const { error } = await supabase.from('exam_attempts').insert({ exam_id: activeExam.id, student_id: session.user.id, answers, score: result });
      if (error) { setNotice(error.message); return; }
    }
    setNotice('Ujian selesai. Nilai Anda: ' + result);
    setActiveExam(null); setAnswers({}); setTab('results');
  }

  const isTeacher = role === 'admin' || role === 'guru';
  const nav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'materials', label: 'Materi KKA', icon: BookOpen },
    { id: 'tasks', label: 'Tugas', icon: ClipboardList },
    { id: 'exams', label: 'Ujian CBT', icon: Monitor },
    ...(isTeacher ? [{ id: 'submissions', label: 'Pengumpulan', icon: Upload }, { id: 'students', label: 'Data Siswa', icon: Users }] : [{ id: 'results', label: 'Hasil Belajar', icon: GraduationCap }])
  ];

  if (!session) return <Login email={email} setEmail={setEmail} password={password} setPassword={setPassword} role={role} setRole={setRole} login={login} loading={loading} error={loginError} />;

  return <div className="app-shell">
    <aside className={'sidebar ' + (mobileMenu ? 'open' : '')}>
      <div className="brand"><div className="brand-mark"><GraduationCap size={25}/></div><div><b>SMART KKA</b><small>SDIT Nur Hidayah</small></div><button className="mobile-close" onClick={() => setMobileMenu(false)}><X/></button></div>
      <div className="side-label">MENU UTAMA</div>
      <nav>{nav.map(item => <button key={item.id} className={'nav-link ' + (tab === item.id ? 'active' : '')} onClick={() => { setTab(item.id); setMobileMenu(false); }}><item.icon size={19}/><span>{item.label}</span>{tab === item.id && <ChevronRight size={16}/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="school-mini"><ShieldCheck size={18}/><span>Belajar dengan aman<br/><b>dan menyenangkan</b></span></div><button className="nav-link logout" onClick={logout}><LogOut size={18}/>Keluar</button></div>
    </aside>
    {mobileMenu && <div className="scrim" onClick={() => setMobileMenu(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="menu-toggle" onClick={() => setMobileMenu(true)}><Menu/></button><div className="breadcrumb">SMART KKA <span>/</span> {nav.find(n => n.id === tab)?.label || 'Dashboard'}</div><div className="user-chip"><div className="avatar">{(profile?.full_name || session.user.email || 'S').slice(0,1).toUpperCase()}</div><div><b>{profile?.full_name || session.user.email}</b><small>{isTeacher ? 'Guru / Admin' : 'Siswa'}</small></div></div></header>
      <div className="page-content">
        {notice && <div className="notice"><CheckCircle2 size={17}/>{notice}<button onClick={() => setNotice('')}><X size={16}/></button></div>}
        {tab === 'dashboard' && <Dashboard isTeacher={isTeacher} materials={materials} tasks={tasks} exams={exams} submissions={submissions} setTab={setTab} />}
        {tab === 'materials' && <section><PageHeading title="Materi KKA" subtitle="Pelajari materi dan sumber belajar yang dibagikan guru." action={isTeacher ? () => setModal('material') : null} actionLabel="Tambah Materi"/><div className="content-grid">{materials.map(m => <article className="content-card" key={m.id}><div className="card-icon purple"><BookOpen/></div><span className="pill">{m.class_name}</span><h3>{m.title}</h3><p>{m.description}</p><small>Dibagikan oleh guru</small></article>)}</div>{!materials.length && <Empty text="Belum ada materi yang dibagikan."/>}</section>}
        {tab === 'tasks' && <section><PageHeading title="Tugas KKA" subtitle={isTeacher ? 'Buat tugas dan pantau pengumpulan siswa.' : 'Daftar tugas yang perlu kamu kerjakan.'} action={isTeacher ? () => setModal('task') : null} actionLabel="Buat Tugas"/><div className="task-list">{tasks.map(t => <article className="task-row" key={t.id}><div className="card-icon blue"><FileText/></div><div className="task-info"><h3>{t.title}</h3><p>{t.description}</p><small>{t.class_name} · {new Date(t.created_at).toLocaleDateString('id-ID')}</small></div><span className="status"><Clock3 size={14}/> Aktif</span></article>)}</div>{!isTeacher && tasks.length > 0 && <form className="upload-panel" onSubmit={submitTask}><h3>Kumpulkan tugas</h3><label>Pilih tugas<select name="assignment">{tasks.map(t => <option value={t.id} key={t.id}>{t.title}</option>)}</select></label><label>File tugas<input name="file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" required/></label><button className="primary-btn" type="submit"><Upload size={17}/> Unggah Tugas</button></form>}</section>}
        {tab === 'exams' && <section><PageHeading title="Ujian CBT" subtitle="Kerjakan latihan dan ujian KKA dengan tertib." action={isTeacher ? () => setModal('exam') : null} actionLabel="Buat Ujian"/><div className="task-list">{exams.map(e => <article className="task-row" key={e.id}><div className="card-icon orange"><Monitor/></div><div className="task-info"><h3>{e.title}</h3><p>{e.questions?.length || 0} soal pilihan ganda · Durasi {e.duration} menit</p><small>{e.class_name}</small></div>{!isTeacher && <button className="outline-btn" onClick={() => { setActiveExam(e); setAnswers({}); setExamIndex(0); }}>Mulai Ujian <ChevronRight size={16}/></button>}</article>)}</div>{!exams.length && <Empty text="Belum ada ujian."/>}</section>}
        {tab === 'submissions' && <section><PageHeading title="Pengumpulan Tugas" subtitle="Pantau tugas yang dikirim oleh siswa."/><div className="table-wrap"><table><thead><tr><th>Nama File</th><th>Nama Siswa</th><th>Status</th><th>Waktu</th></tr></thead><tbody>{submissions.map(s => <tr key={s.id}><td>{s.file_name}</td><td>{s.student_name || 'Siswa'}</td><td><span className="status"><CheckCircle2 size={14}/> Terkumpul</span></td><td>{new Date(s.created_at).toLocaleDateString('id-ID')}</td></tr>)}</tbody></table>{!submissions.length && <Empty text="Belum ada tugas yang dikumpulkan."/>}</div></section>}
        {tab === 'students' && <section><PageHeading title="Data Siswa" subtitle="Data akun siswa dikelola melalui Supabase Auth dan tabel profil."/><div className="info-panel"><Users size={25}/><div><b>Pengelolaan akun siswa</b><p>Tambahkan akun siswa melalui Supabase Authentication, lalu isi nama, kelas, dan peran pada tabel profiles. Siswa akan melihat materi, tugas, dan ujian sesuai kelasnya.</p></div></div></section>}
        {tab === 'results' && <section><PageHeading title="Hasil Belajar" subtitle="Pantau perkembangan hasil ujian KKA."/><div className="info-panel"><GraduationCap size={25}/><div><b>Hasil ujian</b><p>Riwayat nilai ujian yang tersimpan akan ditampilkan di sini setelah siswa menyelesaikan CBT.</p></div></div></section>}
      </div>
    </main>
    {modal && <Modal title={modal === 'task' ? 'Buat Tugas Baru' : modal === 'material' ? 'Tambah Materi' : 'Buat Ujian CBT'} close={() => setModal('')}>
      {modal === 'task' && <form onSubmit={addTask}><Field label="Judul Tugas"><input value={taskTitle} onChange={e => setTaskTitle(e.target.value)} required placeholder="Contoh: Latihan Algoritma"/></Field><Field label="Deskripsi"><textarea value={taskDesc} onChange={e => setTaskDesc(e.target.value)} placeholder="Petunjuk pengerjaan tugas" required/></Field><ClassField value={taskClass} onChange={setTaskClass}/><button className="primary-btn full">Simpan Tugas</button></form>}
      {modal === 'material' && <form onSubmit={addMaterial}><Field label="Judul Materi"><input value={materialTitle} onChange={e => setMaterialTitle(e.target.value)} required/></Field><Field label="Deskripsi"><textarea value={materialDesc} onChange={e => setMaterialDesc(e.target.value)} required/></Field><ClassField value={taskClass} onChange={setTaskClass}/><button className="primary-btn full">Simpan Materi</button></form>}
      {modal === 'exam' && <form onSubmit={createExam}><Field label="Judul Ujian"><input value={examTitle} onChange={e => setExamTitle(e.target.value)} required/></Field><ClassField value={taskClass} onChange={setTaskClass}/><Field label="Durasi (menit)"><input type="number" min="1" value={examDuration} onChange={e => setExamDuration(e.target.value)}/></Field><div className="question-editor"><b>Daftar Soal</b>{examQuestions.map((q, i) => <div className="question-edit" key={i}><label>Soal {i+1}<textarea value={q.question} onChange={e => setExamQuestions(old => old.map((x,j) => j===i ? {...x, question:e.target.value} : x))} required/></label>{q.options.map((o,j) => <label className="option-edit" key={j}><input type="radio" name={'correct'+i} checked={q.answer===j} onChange={() => setExamQuestions(old => old.map((x,k)=>k===i?{...x,answer:j}:x))}/><input value={o} placeholder={'Pilihan '+String.fromCharCode(65+j)} onChange={e=>setExamQuestions(old=>old.map((x,k)=>k===i?{...x,options:x.options.map((v,n)=>n===j?e.target.value:v)}:x))} required/></label>)}</div>)}<button type="button" className="text-btn" onClick={()=>setExamQuestions([...examQuestions,{question:'',options:['','','',''],answer:0}])}><Plus size={15}/> Tambah Soal</button></div><button className="primary-btn full">Simpan Ujian</button></form>}
    </Modal>}
    {activeExam && <ExamModal exam={activeExam} answers={answers} setAnswers={setAnswers} index={examIndex} setIndex={setExamIndex} finish={finishExam} close={() => setActiveExam(null)}/>}
  </div>;
}

function Login({ email, setEmail, password, setPassword, role, setRole, login, loading, error }) {
  return <div className="login-page"><div className="login-art"><div className="login-brand"><div className="brand-mark"><GraduationCap size={27}/></div><b>SMART KKA</b></div><div className="art-copy"><span className="eyebrow">SDIT NUR HIDAYAH SURAKARTA</span><h1>Belajar Koding,<br/>Berpikir Kreatif.</h1><p>Ruang belajar digital untuk tumbuh, berkarya, dan berprestasi bersama.</p><div className="art-shapes"><div className="shape shape-one"><BookOpen size={35}/></div><div className="shape shape-two"><Monitor size={35}/></div><div className="shape shape-three"><GraduationCap size={35}/></div></div></div><div className="login-footer">© 2026 SMART KKA · SDIT Nur Hidayah Surakarta</div></div><div className="login-form-side"><form className="login-card" onSubmit={login}><div className="login-icon"><ShieldCheck size={27}/></div><span className="eyebrow blue-text">SELAMAT DATANG</span><h2>Masuk ke SMART KKA</h2><p className="muted">Gunakan akun sekolah untuk melanjutkan.</p><div className="role-select"><button type="button" className={role==='siswa'?'selected':''} onClick={()=>setRole('siswa')}><GraduationCap size={17}/> Siswa</button><button type="button" className={role==='guru'?'selected':''} onClick={()=>setRole('guru')}><Users size={17}/> Guru / Admin</button></div><Field label="Email"><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com" required/></Field><Field label="Kata Sandi"><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Masukkan kata sandi" required/></Field>{error && <div className="error-msg"><AlertCircle size={16}/>{error}</div>}<button className="primary-btn full" disabled={loading}>{loading?'Memproses...':'Masuk'}</button><p className="login-hint">Akun dibuat oleh admin sekolah. Hubungi guru/admin jika belum memiliki akun.</p></form></div></div>;
}
function Dashboard({ isTeacher, materials, tasks, exams, submissions, setTab }) {
  const stats = [{label:'Materi KKA',value:materials.length,icon:BookOpen,tone:'purple'},{label:'Tugas',value:tasks.length,icon:ClipboardList,tone:'blue'},{label:'Ujian CBT',value:exams.length,icon:Monitor,tone:'orange'},{label:isTeacher?'Tugas Terkumpul':'Kegiatan Belajar',value:isTeacher?submissions.length:materials.length+tasks.length,icon:CheckCircle2,tone:'green'}];
  return <section><div className="welcome"><div><span className="eyebrow">PUSAT PEMBELAJARAN DIGITAL</span><h1>{isTeacher?'Selamat datang, Bapak/Ibu Guru!':'Halo, selamat belajar!'}</h1><p>{isTeacher?'Kelola materi, tugas, dan ujian KKA siswa dari satu tempat.':'Siapkan dirimu untuk belajar dan mencoba hal baru hari ini.'}</p></div><div className="welcome-art"><GraduationCap size={75}/></div></div><div className="stats-grid">{stats.map(s=><div className="stat-card" key={s.label}><div className={'stat-icon '+s.tone}><s.icon size={20}/></div><div><strong>{s.value}</strong><small>{s.label}</small></div></div>)}</div><div className="section-heading"><div><h2>Akses Cepat</h2><p>Pilih menu untuk mulai beraktivitas.</p></div></div><div className="quick-grid">{[{id:'materials',title:'Materi KKA',desc:'Baca dan pelajari materi',icon:BookOpen,tone:'purple'},{id:'tasks',title:'Tugas',desc:'Lihat dan kumpulkan tugas',icon:ClipboardList,tone:'blue'},{id:'exams',title:'Ujian CBT',desc:'Kerjakan latihan dan ujian',icon:Monitor,tone:'orange'}].map(x=><button className="quick-card" key={x.id} onClick={()=>setTab(x.id)}><div className={'stat-icon '+x.tone}><x.icon/></div><div><b>{x.title}</b><small>{x.desc}</small></div><ChevronRight size={18}/></button>)}</div><div className="tip-banner"><ShieldCheck size={22}/><div><b>Belajar dengan bijak dan aman</b><p>Jaga data pribadi, gunakan internet secara bertanggung jawab, dan saling menghargai.</p></div></div></section>;
}
function PageHeading({title,subtitle,action,actionLabel}) { return <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{action && <button className="primary-btn" onClick={action}><Plus size={17}/>{actionLabel}</button>}</div>; }
function Empty({text}) { return <div className="empty-state"><BookOpen size={28}/><p>{text}</p></div>; }
function Field({label,children}) { return <label className="field"><span>{label}</span>{children}</label>; }
function ClassField({value,onChange}) { return <Field label="Kelas"><select value={value} onChange={e=>onChange(e.target.value)}><option>Kelas 4</option><option>Kelas 5</option><option>Kelas 6</option></select></Field>; }
function Modal({title,close,children}) { return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal"><div className="modal-head"><h2>{title}</h2><button onClick={close}><X/></button></div>{children}</div></div>; }
function ExamModal({exam,answers,setAnswers,index,setIndex,finish,close}) {
  const questions = exam.questions || [];
  const q = questions[index];
  const options = Array.isArray(q.options) ? q.options : [];
  return <div className="modal-backdrop exam-backdrop"><div className="exam-window"><div className="exam-top"><div><span className="eyebrow">UJIAN CBT KKA</span><h2>{exam.title}</h2></div><button onClick={close}><X/></button></div><div className="exam-progress"><span>Soal {index+1} dari {questions.length}</span><span>{Object.keys(answers).length} dijawab</span></div><div className="progress-track"><div style={{width:((index+1)/questions.length*100)+'%'}}/></div><div className="exam-body"><div className="question-number">PERTANYAAN {index+1}</div><h3>{q.question}</h3><div className="answer-list">{options.map((o,i)=><button key={i} className={'answer-option '+(Number(answers[index])===i?'chosen':'')} onClick={()=>setAnswers({...answers,[index]:i})}><span>{String.fromCharCode(65+i)}</span>{o}</button>)}</div></div><div className="exam-bottom"><button className="outline-btn" disabled={index===0} onClick={()=>setIndex(index-1)}>Sebelumnya</button>{index<questions.length-1?<button className="primary-btn" onClick={()=>setIndex(index+1)}>Berikutnya <ChevronRight size={16}/></button>:<button className="primary-btn" onClick={finish}>Selesaikan Ujian</button>}</div></div></div>;
}