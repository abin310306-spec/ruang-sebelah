---
name: atur
description: Ganti judul kantor dan nama para agen di Ruang Sebelah. Rename the office and its people.
argument-hint: "[contoh: karya jadi Budi]"
disable-model-invocation: true
allowed-tools: Bash(node "*/skrip/ruang.mjs" *), PowerShell(node "*/skrip/ruang.mjs" *)
---

Permintaan pengguna: $ARGUMENTS

1. Lihat pengaturan sekarang:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skrip/ruang.mjs" atur
   ```

2. Kalau permintaannya kosong, tanyakan judul kantor dan nama yang mau diganti. Peran tiap orang tetap:

   | Kunci | Peran |
   |---|---|
   | `jarvis` | sesi utama yang membagi tugas |
   | `karya` | menulis kode |
   | `arsi` | menyusun rencana |
   | `rupa` | mengurus tampilan |
   | `lana` | mencari dan membaca |
   | `titi` | mengecek hasil |
   | `sastra` | menulis dokumentasi |
   | `restu` | manajer, tempat minta izin dan lapor hasil |
   | `pemilik` | pengguna sendiri, saat jalan-jalan di kantor ("saya", "aku", "gua") |

   Anak magang (subagen) tidak punya nama sendiri; mereka ikut nama pembimbingnya.

3. Simpan satu per satu. Judul paling panjang 24 huruf, nama 14 huruf. Tulis nilainya di antara kutip tunggal:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skrip/ruang.mjs" atur karya 'Budi'
   node "${CLAUDE_PLUGIN_ROOT}/skrip/ruang.mjs" atur judul 'Kantor Budi'
   ```

   Nilai kosong (`''`) mengembalikan ke bawaan.

4. Ubah hanya yang diminta. Setelah selesai, minta pengguna memuat ulang halaman kantornya.
