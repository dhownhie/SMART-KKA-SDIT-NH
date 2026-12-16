# SMART KKA – SDIT Nur Hidayah Surakarta

Aplikasi pembelajaran Koding dan Kecerdasan Artifisial untuk guru dan siswa SDIT Nur Hidayah Surakarta.

## Fitur awal
- Login menggunakan Supabase Auth.
- Dashboard guru/admin dan siswa.
- Pengelolaan materi dan tugas KKA.
- Pengumpulan file tugas ke Supabase Storage.
- Pembuatan ujian CBT pilihan ganda, durasi, navigasi soal, dan penilaian otomatis.
- Tampilan responsif untuk komputer, tablet, dan HP.

## Menjalankan di komputer
1. Instal Node.js versi LTS.
2. Clone repository ini.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env`.
5. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari pengaturan proyek Supabase.
6. Jalankan `npm run dev`.

## Menyiapkan Supabase
1. Buat proyek Supabase.
2. Buka SQL Editor dan jalankan seluruh isi `supabase/schema.sql`.
3. Aktifkan Email/Password pada Authentication.
4. Buat akun guru/admin dan siswa melalui Authentication > Users.
5. Tambahkan profil setiap akun pada tabel `profiles` dengan ID yang sama dengan Auth User ID. Isi role dengan `admin`, `guru`, atau `siswa`; untuk siswa isi juga `class_name`.
6. Isi environment variable di hosting (misalnya Vercel) dengan URL dan anon key proyek Supabase.

Contoh membuat profil (ganti UUID dan nama):
```sql
insert into public.profiles (id, full_name, role, class_name)
values ('UUID-AUTH-USER', 'Nama Guru', 'guru', null);
```

## Catatan penting sebelum digunakan untuk ujian resmi
Ini merupakan fondasi/MVP awal. Sebelum digunakan untuk penilaian resmi, lakukan pengujian dan penguatan keamanan. Pada versi awal ini data kunci jawaban soal dikirim ke browser untuk penilaian CBT; untuk ujian sungguhan, pindahkan proses penilaian ke server/Edge Function agar kunci jawaban tidak dapat dilihat siswa. Tambahkan pula pengaturan jadwal ujian, batas percobaan, timer server-side, filter kelas, dan alur penilaian guru sesuai kebutuhan sekolah.

Jangan pernah memasukkan Supabase service-role key ke aplikasi frontend. Gunakan anon key dengan Row Level Security.
