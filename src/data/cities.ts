import { CityPreset, MosqueSettings } from '../types/prayer';

export interface BackgroundPreset {
  id: string;
  label: string;
  url: string;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'dawn-interior',
    label: 'Interior Masjid Fajar',
    url: '/src/assets/images/mosque_interior_dawn_1796276626357.jpg',
  },
  {
    id: 'courtyard-twilight',
    label: 'Pelataran Senja',
    url: '/src/assets/images/masjid_courtyard_twilight_1796276626009.jpg',
  },
  {
    id: 'dome-geometry',
    label: 'Kubah Geometris Kayu',
    url: '/src/assets/images/islamic_dome_geometry_1796276627306.jpg',
  },
];

export const INDONESIAN_CITIES: CityPreset[] = [
  { id: 'jakarta', name: 'DKI Jakarta', province: 'DKI Jakarta', latitude: -6.2088, longitude: 106.8456 },
  { id: 'bandung', name: 'Kota Bandung', province: 'Jawa Barat', latitude: -6.9175, longitude: 107.6191 },
  { id: 'surabaya', name: 'Kota Surabaya', province: 'Jawa Timur', latitude: -7.2575, longitude: 112.7521 },
  { id: 'yogyakarta', name: 'Kota Yogyakarta', province: 'DI Yogyakarta', latitude: -7.7956, longitude: 110.3695 },
  { id: 'semarang', name: 'Kota Semarang', province: 'Jawa Tengah', latitude: -6.9667, longitude: 110.4167 },
  { id: 'medan', name: 'Kota Medan', province: 'Sumatera Utara', latitude: 3.5952, longitude: 98.6722 },
  { id: 'makassar', name: 'Kota Makassar', province: 'Sulawesi Selatan', latitude: -5.1477, longitude: 119.4327 },
  { id: 'palembang', name: 'Kota Palembang', province: 'Sumatera Selatan', latitude: -2.9761, longitude: 104.7754 },
  { id: 'denpasar', name: 'Kota Denpasar', province: 'Bali', latitude: -8.6705, longitude: 115.2126 },
  { id: 'balikpapan', name: 'Kota Balikpapan', province: 'Kalimantan Timur', latitude: -1.2379, longitude: 116.8529 },
  { id: 'banda-aceh', name: 'Kota Banda Aceh', province: 'Aceh', latitude: 5.5483, longitude: 95.3238 },
  { id: 'padang', name: 'Kota Padang', province: 'Sumatera Barat', latitude: -0.9471, longitude: 100.4172 },
  { id: 'pekanbaru', name: 'Kota Pekanbaru', province: 'Riau', latitude: 0.5071, longitude: 101.4478 },
  { id: 'banjarmasin', name: 'Kota Banjarmasin', province: 'Kalimantan Selatan', latitude: -3.3194, longitude: 114.5908 },
  { id: 'pontianak', name: 'Kota Pontianak', province: 'Kalimantan Barat', latitude: -0.0263, longitude: 109.3425 },
  { id: 'samarinda', name: 'Kota Samarinda', province: 'Kalimantan Timur', latitude: -0.5022, longitude: 117.1536 },
  { id: 'malang', name: 'Kota Malang', province: 'Jawa Timur', latitude: -7.9666, longitude: 112.6326 },
  { id: 'solo', name: 'Kota Surakarta (Solo)', province: 'Jawa Tengah', latitude: -7.5755, longitude: 110.8243 },
  { id: 'bogor', name: 'Kota Bogor', province: 'Jawa Barat', latitude: -6.5971, longitude: 106.8060 },
  { id: 'bekasi', name: 'Kota Bekasi', province: 'Jawa Barat', latitude: -6.2383, longitude: 106.9756 },
  { id: 'tangerang', name: 'Kota Tangerang', province: 'Banten', latitude: -6.1783, longitude: 106.6319 },
  { id: 'mataram', name: 'Kota Mataram', province: 'Nusa Tenggara Barat', latitude: -8.5833, longitude: 116.1167 },
  { id: 'manado', name: 'Kota Manado', province: 'Sulawesi Utara', latitude: 1.4748, longitude: 124.8421 },
  { id: 'jayapura', name: 'Kota Jayapura', province: 'Papua', latitude: -2.5916, longitude: 140.6690 },
  { id: 'custom', name: 'Koordinat Kustom', province: 'Manual / GPS', latitude: -6.2088, longitude: 106.8456 },
];

export const DEFAULT_SETTINGS: MosqueSettings = {
  mosqueName: 'Masjid Agung Al-Munawwarah',
  mosqueSubtitle: 'Jl. Merdeka Selatan No. 14 · Layanan Informasi Jamaah',
  imamSchedule: 'Imam Rawatib: Ust. H. Ahmad Fauzan · Khatib Jumat: Dr. M. Ridwan',
  infaqSummary: 'Saldo Kas Masjid: Rp 42.850.000 · Infaq Pekan Ini: Rp 6.420.000',

  cityId: 'jakarta',
  customCityName: 'DKI Jakarta',
  latitude: -6.2088,
  longitude: 106.8456,
  calculationMethod: 'kemenag',
  madhab: 'shafi',
  hijriOffsetDays: 0,

  adjustments: {
    imsak: { offsetMinutes: 0, manualTime: '04:05', useManualTime: false },
    subuh: { offsetMinutes: 2, manualTime: '04:15', useManualTime: false },
    syuruq: { offsetMinutes: 0, manualTime: '05:32', useManualTime: false },
    dzuhur: { offsetMinutes: 2, manualTime: '11:48', useManualTime: false },
    ashar: { offsetMinutes: 2, manualTime: '15:10', useManualTime: false },
    maghrib: { offsetMinutes: 2, manualTime: '17:58', useManualTime: false },
    isya: { offsetMinutes: 2, manualTime: '19:12', useManualTime: false },
  },

  iqamahDurations: {
    subuh: 12,
    dzuhur: 10,
    ashar: 10,
    maghrib: 7,
    isya: 10,
  },

  preAdzanMinutes: 5,
  adzanDisplaySeconds: 180,
  sholatQuietMinutes: 10,
  enableChimeAudio: true,
  showImsak: true,
  showSeconds: true,
  use24Hour: true,

  backgroundMode: 'slideshow',
  selectedBackgroundId: 'dawn-interior',
  customBackgroundUrl: '',
  backgroundScrimOpacity: 74,
  slideDurationSeconds: 16,
  marqueeSpeedSeconds: 38,

  slides: [
    {
      id: 'slide-1',
      category: 'Adab Sholat Berjamaah',
      title: 'Luruskan dan Rapatkan Shaf',
      body: '“Luruskanlah shaf-shaf kalian, karena sesungguhnya meluruskan shaf adalah bagian dari kesempurnaan sholat.”',
      reference: 'HR. Bukhari No. 723 & Muslim No. 433',
      enabled: true,
    },
    {
      id: 'slide-2',
      category: 'Keutamaan Masjid',
      title: 'Menjaga Kekhusyukan Bersama',
      body: 'Mohon menonaktifkan atau menyenyapkan nada dering telepon genggam sebelum memasuki waktu sholat agar jamaah dapat beribadah dengan tenang.',
      reference: 'Pengurus Takmir Masjid',
      enabled: true,
    },
    {
      id: 'slide-3',
      category: 'Jadwal Kajian Rutin',
      title: 'Kajian Tafsir Tematik Pekanan',
      body: 'Setiap Ahad ba’da Subuh berjamaah bersama Ust. Dr. Abdullah Hakim di ruang utama masjid. Terbuka untuk jamaah ikhwan dan akhwat.',
      reference: 'Bidang Dakwah & Pembinaan Umat',
      enabled: true,
    },
    {
      id: 'slide-4',
      category: 'Firman Allah Ta’ala',
      title: 'Peliharalah Waktu Sholat',
      body: '“Sesungguhnya sholat itu adalah kewajiban yang ditentukan waktunya atas orang-orang yang beriman.”',
      reference: 'QS. An-Nisa Ayat 103',
      enabled: true,
    },
  ],

  runningTexts: [
    {
      id: 'rt-1',
      text: 'Mohon matikan atau senyapkan nada dering ponsel selama berada di dalam masjid.',
      enabled: true,
    },
    {
      id: 'rt-2',
      text: 'Luruskan dan rapatkan shaf sebelum takbiratul ihram dimulai.',
      enabled: true,
    },
    {
      id: 'rt-3',
      text: 'Kajian Ba’da Subuh setiap hari Ahad & Kajian Fiqih Ibadah setiap malam Kamis ba’da Maghrib.',
      enabled: true,
    },
    {
      id: 'rt-4',
      text: 'Salurkan infaq & sedekah operasional masjid melalui kotak amal atau QRIS resmi Takmir Masjid.',
      enabled: true,
    },
  ],
};
