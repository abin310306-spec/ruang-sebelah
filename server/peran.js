// Menentukan siapa yang mengerjakan satu panggilan tool, dan kalimat pendek tentang apa yang dikerjakan.
// Yang keluar dari sini hanya nama file dan deskripsi perintah. Isi file, prompt dan hasil tool tidak ikut.
import { basename, extname, isAbsolute, resolve } from 'node:path';
import { homedir } from 'node:os';

const SUBAGEN = [
  [/plan|architect|analyst/i, 'arsi'],
  [/explore|web-fetch|document|guide|research/i, 'lana'],
  [/design|impeccable/i, 'rupa'],
  [/verif|test|qa|review|critic|debug/i, 'titi'],
  [/writer|docs/i, 'sastra'],
];
export const potong = (s, n = 90) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const namaFile = i => basename(String(i.file_path ?? i.notebook_path ?? i.path ?? '').replaceAll('\\', '/'));

// File yang disentuh satu tool: hanya alamat dan jumlah baris yang ditulis, bukan isinya.
export function fileDari(tool, input = {}) {
  const baris = s => (typeof s === 'string' && s ? s.replace(/\n$/, '').split('\n').length : 0);
  const satu = (jalur, aksi, n = 0) => ({ jalur: String(jalur).replaceAll('\\', '/'), aksi, baris: n });
  if (tool === 'Write' && input.file_path) return [satu(input.file_path, 'ditulis', baris(input.content))];
  if (/^(Edit|NotebookEdit)$/.test(tool) && (input.file_path || input.notebook_path)) return [satu(input.file_path ?? input.notebook_path, 'diubah', baris(input.new_string ?? input.new_source))];
  if (tool === 'Read' && input.file_path) return [satu(input.file_path, 'dibaca')];
  if (tool === 'SendUserFile' && Array.isArray(input.files)) return input.files.map(f => satu(f, 'dikirim'));
  return [];
}
const RUMAH = homedir().replaceAll('\\', '/');
export function pisahAlamat(jalur) {
  const i = jalur.lastIndexOf('/'), folder = jalur.slice(0, Math.max(i, 0));
  return { nama: jalur.slice(i + 1), folder: folder.toLowerCase().startsWith(RUMAH.toLowerCase()) ? '~' + folder.slice(RUMAH.length) : folder };
}
// File yang ditautkan di jawaban akhir, termasuk yang dibuat lewat perintah terminal
export function tautanFile(teks, cwd) {
  const hasil = [];
  for (const [, t] of tanpaBlokKode(teks).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^([a-z][a-z+.-]+:|#|\/\/)/i.test(t)) continue;
    let j; try { j = decodeURI(t).replace(/:\d+$/, ''); } catch { continue; }
    if (/\.[a-z0-9]{1,6}$/i.test(j) && (cwd || isAbsolute(j))) hasil.push({ jalur: resolve(cwd ?? '/', j).replaceAll('\\', '/'), aksi: 'hasil', baris: 0 });
  }
  return hasil;
}
// Buang blok kode (``` atau ~~~), termasuk yang tidak ditutup: isinya bisa berupa isi file atau hasil perintah
function tanpaBlokKode(teks) {
  let pagar = null; const hasil = [];
  for (const b of String(teks ?? '').replace(/<pre[\s\S]*?(<\/pre>|$)/gi, '\n').split(/\r?\n/)) {
    const m = /^[\s>*+\-\d.)]*(`{3,}|~{3,})(.*)$/.exec(b);
    if (pagar) { const t = /^[\s>]*(`{3,}|~{3,})\s*$/.exec(b); if (t && t[1][0] === pagar[0] && t[1].length >= pagar.length) pagar = null; } // penutup tidak boleh berawalan tanda diff atau daftar
    else if (m && !(m[1][0] === '`' && m[2].includes('`'))) { pagar = m[1]; hasil.push(''); }
    else if (/^[>\s]*( {4}|\t)/.test(b)) hasil.push(''); // blok kode yang ditandai dengan menjorok
    else hasil.push(b);
  }
  return hasil.join('\n');
}
// Paragraf pertama jawaban akhir, tanpa tanda markdown
export function pembuka(teks) {
  const par = tanpaBlokKode(teks).split(/\n\s*\n/).map(x => x.trim()).filter(x => x && !/^(#|```|\||---)/.test(x));
  const p = /:$/.test(par[0] ?? '') ? `${par[0]} ${par[1] ?? ''}` : par[0] ?? ''; // "Hasilnya:" sendirian tidak menjelaskan apa-apa
  return potong(p.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#>]/g, ''), 260);
}

export const MENUNGGU = new Set(['AskUserQuestion', 'ExitPlanMode']);

// Pembimbing satu subagen, ditebak dari jenisnya. Yang serba bisa ikut Karya.
export const pembimbing = jenis => SUBAGEN.find(([pola]) => pola.test(jenis))?.[1] ?? 'karya';

export function siapa(tool, input = {}, jenisSubagen = '') {
  for (const [pola, id] of SUBAGEN) if (pola.test(jenisSubagen)) return id;
  const t = tool.replace(/^mcp__.*__/, '');
  if (/^(Edit|Write|NotebookEdit)$/.test(t)) {
    const e = extname(namaFile(input)).toLowerCase();
    if (['.md', '.txt', '.docx'].includes(e)) return 'sastra';
    if (['.css', '.html', '.svg'].includes(e)) return 'rupa';
    return 'karya';
  }
  if (/^(AskUserQuestion|EnterPlanMode|ExitPlanMode|update_plan|TodoWrite|Task\w*|Agent|start_session)$/.test(t)) return 'arsi';
  if (/^(Read|Grep|Glob|WebSearch|WebFetch|ToolSearch|Skill|ListMcp\w*|ReadMcp\w*)$/.test(t)) return 'lana';
  if (/^(Bash|PowerShell)$/.test(t)) {
    const d = `${input.description ?? ''} ${String(input.command ?? '').slice(0, 200)}`;
    if (/\b(tests?|verify|verif\w*|checks?|measure|validate|lint|screenshot|render)\b/i.test(d)) return 'titi';
    if (/^\s*(ls|cat|head|tail|find|grep|rg|sed -n|git (status|log|diff|show)|Get-)/.test(input.command ?? '')) return 'lana';
    return 'karya';
  }
  if (/Browser|chrome|preview|computer/i.test(tool)) return 'titi';
  if (/SendUserFile|draft|message|reply|document|wiki/i.test(t)) return 'sastra';
  if (/^(get|list|read|search|find|query)/i.test(t)) return 'lana';
  return 'karya';
}

export function kalimat(tool, input = {}) {
  const t = tool.replace(/^mcp__.*__/, ''), f = potong(namaFile(input), 40);
  if (/^(Edit|NotebookEdit)$/.test(t)) return `Mengedit ${f || 'file'}`;
  if (t === 'Write') return `Menulis ${f || 'file'}`;
  if (t === 'Read') return `Membaca ${f || 'file'}`;
  if (/^(Grep|Glob)$/.test(t)) return 'Mencari di dalam proyek';
  if (/^Web/.test(t)) return 'Mencari di web';
  if (/^(Bash|PowerShell)$/.test(t)) return potong(input.description || 'Menjalankan perintah');
  if (/^(update_plan|TodoWrite|Task\w*|EnterPlanMode)$/.test(t)) return 'Menyusun langkah kerja';
  if (t === 'Agent') return potong(`Menugaskan: ${input.description || 'subagen'}`);
  if (t === 'AskUserQuestion') return potong(input.questions?.[0]?.question || 'Ada pertanyaan untukmu');
  if (t === 'ExitPlanMode') return 'Rencana siap, perlu persetujuanmu';
  if (t === 'Skill') return potong(`Membuka skill ${input.skill ?? ''}`);
  if (t === 'SendUserFile') return 'Mengirim file untukmu';
  if (/Browser|chrome|preview/i.test(tool)) return 'Mengecek halaman di browser';
  return potong(`Memakai ${t.replaceAll('_', ' ')}`);
}

// Pertanyaan di baris terakhir jawaban berarti Claude sedang menunggu balasan.
export function pertanyaanAkhir(teks) {
  const baris = tanpaBlokKode(teks).trim().split('\n').at(-1).replace(/[*_`]/g, '').trim();
  if (!baris.endsWith('?')) return null;
  const kalimatAkhir = baris.split(/(?<=[.!?])\s+/).at(-1);
  return potong(kalimatAkhir);
}
