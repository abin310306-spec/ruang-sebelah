---
name: buka
description: Buka Ruang Sebelah, kantor 3D yang menampilkan agen Claude Code bekerja. Open the 3D office that shows your Claude Code agents at work.
argument-hint: "[simulasi]"
disable-model-invocation: true
allowed-tools: Bash(node "*/skrip/ruang.mjs" *), PowerShell(node "*/skrip/ruang.mjs" *)
---

Permintaan pengguna: $ARGUMENTS

Jalankan perintah ini satu kali. Tambahkan kata `simulasi` di ujungnya hanya kalau pengguna memintanya, dan jangan tambahkan yang lain:

```bash
node "${CLAUDE_PLUGIN_ROOT}/skrip/ruang.mjs" buka
```

Kalau berhasil, balas satu kalimat berisi alamat yang dicetak, dalam bahasa yang dipakai pengguna. Kantornya terbuka sendiri di peramban dan tetap jalan sampai ditutup dengan `/ruang-sebelah:tutup`. Kalau pengguna bertanya caranya: tombol "Jalan-jalan" untuk masuk ke kantor, `W` `A` `S` `D` untuk jalan, `E` untuk menyapa, `Esc` untuk keluar.

Kalau `node` tidak ditemukan, beri tahu pengguna bahwa Node.js 18.17 ke atas perlu dipasang dulu dari nodejs.org. Jangan memasangnya sendiri. Kalau gagal karena sebab lain, sampaikan pesan galatnya apa adanya.
