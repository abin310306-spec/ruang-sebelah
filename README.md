# Ruang Sebelah

Kantor 3D di laptop sendiri yang nunjukin agen Claude Code kamu lagi ngapain. Yang kerja duduk di mejanya, yang butuh izin antre di meja manajer, yang nganggur main pingpong. Kamu bisa masuk dan nyamperin mereka.

*A local 3D office that shows your Claude Code agents at work. The interface is in Indonesian. [Jump to English](#english).*

![Kantor 3D dengan agen yang sedang bekerja dan antre di meja manajer](design/kantor.png)

## Pasang

Butuh [Claude Code](https://code.claude.com) dan [Node.js](https://nodejs.org) 18.17 ke atas. Jalankan di terminal:

```
claude plugin marketplace add abin310306-spec/ruang-sebelah
claude plugin install ruang-sebelah@ruang-sebelah
```

Buka sesi Claude Code baru, lalu ketik:

```
/ruang-sebelah:buka
```

Kantornya terbuka di peramban, di `http://127.0.0.1:4321`.

## Perintah

| Perintah | Gunanya |
|---|---|
| `/ruang-sebelah:buka` | Buka kantor. Tetap jalan walau sesi Claude ditutup |
| `/ruang-sebelah:buka simulasi` | Buka dengan data contoh, aman buat dipamerin |
| `/ruang-sebelah:atur` | Ganti judul kantor dan nama orangnya |
| `/ruang-sebelah:tutup` | Matikan server |

Contoh: `/ruang-sebelah:atur karya jadi Budi, gua jadi Tony, judulnya Kantor Budi`

## Di dalam kantor

![Kamu berjalan di dalam kantor dan menyapa agen](design/jalan.png)

- **Jalan-jalan.** Klik "Jalan-jalan", lalu jalan pakai `W` `A` `S` `D` atau panah. `Shift` buat lari, `E` buat nyapa orang di dekatmu dan lihat kerjaannya, `Esc` buat keluar. Di HP pakai lingkaran geser.
- **Anak magang.** Tiap subagen yang sedang jalan masuk sebagai anak magang dan duduk di samping pembimbingnya, atau di meja sebelah kalau kursinya sudah dipakai. Paling banyak empat. Begitu selesai, dia pamit pulang.
- **Obrolan kantor.** Siapa dititipi apa, apa yang beres, dan apa yang gagal, urut dari yang terbaru.
- **Waduh.** Orang yang langkahnya gagal kaget sebentar, dan kartunya menyebut langkah yang mana.
- **Siang dan malam.** Cahayanya ikut jam di komputermu. Tombol bulan membaliknya.

![Kantor saat malam dengan lampu menyala](design/malam.png)

## Siapa ngerjain apa

Tiap orang mewakili satu jenis kerjaan. Pembagiannya ditebak dari alat dan nama file yang dipakai Claude.

| Nama bawaan | Kerjaan |
|---|---|
| Jarvis | Sesi utama yang membagi tugas |
| Karya | Menulis kode |
| Arsi | Menyusun rencana |
| Rupa | Mengurus tampilan |
| Lana | Mencari dan membaca |
| Titi | Mengecek hasil |
| Sastra | Menulis dokumentasi |
| Restu | Manajer. Semua permintaan izin dan laporan hasil lewat dia |
| Kamu | Kamu sendiri, saat jalan-jalan |

Klik orangnya buat lihat tugas, file terakhir, dan langkah-langkahnya. Klik Restu buat lihat hasil jadinya ada di mana.

![Restu melaporkan file yang sudah jadi beserta foldernya](design/restu.png)

## Yang dibaca dan yang tidak

Server membaca catatan sesi Claude Code di `~/.claude/projects` dan tidak mengubahnya.

- **Ditampilkan:** nama dan folder file, nama proyek, deskripsi perintah dan tugas subagen, nama skill dan alat, pertanyaan dari Claude, paragraf pertama jawaban akhirnya, serta jumlah langkah, menit, dan token.
- **Tidak ditampilkan:** isi file, pesan kamu, teks perintah, hasil perintah, dan blok kode di jawaban Claude.
- Kalau Claude mengutip sesuatu yang rahasia di paragraf pertama jawabannya, kutipan itu ikut tampil.
- Server hanya mendengarkan di `127.0.0.1`, jadi pengguna lain di komputer yang sama juga bisa membukanya. Catatan sesi tidak dikirim ke mana pun. Halamannya mengambil huruf dari Google Fonts.
- Plugin ini memasang satu hook `Notification` yang memberi tahu kantor saat Claude menunggu izin. Kantor tidak bisa menyetujui apa pun; jawabannya tetap di Claude Code. Tombol Acc dan Tolak hanya ada di simulasi. Pemberitahuannya selalu dikirim ke port 4321, jadi jangan pakai port itu untuk program yang tidak kamu percaya.

## Batasannya

- File yang diubah lewat perintah terminal tidak tercatat, kecuali ditautkan di jawaban Claude.
- Isi "Obrolan kantor" ditulis ulang dari langkah yang tercatat, bukan percakapan asli antaragen.
- Subagen yang berhenti tanpa catatan selesai baru dianggap pulang setelah 15 menit, atau satu jam kalau alat terakhirnya belum selesai.
- Main dan ngobrol para agen di ruangan cuma hiasan. Status yang benar ada di daftar sebelah kanan.
- Sejauh ini baru dites di Windows 11. Kalau ada yang rusak di macOS atau Linux, kabari lewat Issues.

## Lihat dari HP (opsional)

Pakai [Tailscale](https://tailscale.com) di laptop dan HP, supaya kantornya hanya bisa dibuka dari jaringan Tailscale kamu. Kalau jaringannya dipakai bareng orang lain, mereka juga bisa membukanya kecuali dibatasi. Dari folder repo ini:

```
tailscale serve --bg --https=8443 http://127.0.0.1:4321
node skrip/ruang.mjs atur alamatHP nama-laptop.nama-jaringan.ts.net:8443
```

Dari HP hanya bisa melihat. Tutup lagi dengan `tailscale serve --https=8443 off`. Kalau laptopnya tidur, kantornya ikut berhenti, dan halamannya nyambung lagi sendiri begitu laptopnya bangun.

## Ubah sendiri

```
git clone https://github.com/abin310306-spec/ruang-sebelah
cd ruang-sebelah
npm install
npm run build
npm test
npm start
```

Kantornya ada di `src/`, pembaca sesinya di `server/`. `npm run build` menggabungkan semuanya jadi `web/index.html`.

## English

Install with the two commands above, start a new Claude Code session, then run `/ruang-sebelah:buka` ("open"). Click "Jalan-jalan" to walk in with WASD and press E next to someone to see their work. Running subagents show up as interns next to their mentor. Use `/ruang-sebelah:atur` to rename the office and its people, and `/ruang-sebelah:tutup` to stop the server. Everything runs on `127.0.0.1`; session logs are read locally, never modified and never uploaded. File contents, your messages and command output are not shown, but the first paragraph of Claude's final answer is. Tested on Windows 11 only so far.

## Terinspirasi dari

Ide jalan-jalan di kantor, subagen yang punya orang sendiri, dan cahaya yang ikut waktu datang dari [Agent Office](https://github.com/GENERAL009/Agent-Office) buatan GENERAL009. Kode dan modelnya ditulis sendiri.

## Lisensi

[MIT](LICENSE). Memakai three.js, lihat [THIRD-PARTY.md](THIRD-PARTY.md).
