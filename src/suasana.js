// Cahaya kantor mengikuti jam di komputer. Angkanya dipilih supaya judul di atas latar tetap terbaca di semua waktu.
export const SUASANA = {
  pagi:  { latar: '#F3E9DC', langit: '#FFF6EA', lantai: '#D9C3A4', isi: 1.9, surya: '#FFD9AE', kuat: 2.2, dari: [13, 10, 6], kaca: '#F6DDBB', kilau: 0.5, lampu: 0.15 },
  siang: { latar: '#EFEBE1', langit: '#FFFDF8', lantai: '#D9C3A4', isi: 2.1, surya: '#FFE9C9', kuat: 2.3, dari: [9, 15, 8], kaca: '#BFDDE4', kilau: 0.35, lampu: 0 },
  sore:  { latar: '#F2DFC8', langit: '#FFE9CF', lantai: '#C99F78', isi: 1.7, surya: '#FFB070', kuat: 2.4, dari: [14, 8, 9], kaca: '#F0A868', kilau: 0.6, lampu: 0.45 },
  malam: { latar: '#232938', langit: '#93A3CC', lantai: '#4A4358', isi: 0.95, surya: '#9FB2E6', kuat: 0.55, dari: [7, 16, 9], kaca: '#2C3A5E', kilau: 0.7, lampu: 1 },
};
export function suasanaJam(jam) { return jam < 5 || jam >= 18.5 ? 'malam' : jam < 9 ? 'pagi' : jam < 16 ? 'siang' : 'sore'; }
