import React, { useRef, useState } from 'react';
import {
  BellRing,
  BookOpen,
  Clock,
  Crosshair,
  Download,
  MapPin,
  Plus,
  RotateCcw,
  Trash2,
  Tv,
  Upload,
  X,
} from 'lucide-react';
import {
  BACKGROUND_PRESETS,
  DEFAULT_SETTINGS,
  INDONESIAN_CITIES,
} from '../data/cities';
import {
  CalculationMethodId,
  DailyPrayerSchedule,
  FardhuPrayerKey,
  InfoSlide,
  MosqueSettings,
  PrayerKey,
  PrayerPhase,
  RunningTextItem,
} from '../types/prayer';
import {
  CALCULATION_METHOD_LABELS,
  PRAYER_LABELS,
} from '../utils/prayerEngine';

export type SettingsTab =
  | 'identitas'
  | 'jadwal'
  | 'notifikasi'
  | 'konten'
  | 'panduan';

interface SettingsModalProps {
  isOpen: boolean;
  initialTab: SettingsTab;
  focusPrayer: PrayerKey | null;
  settings: MosqueSettings;
  schedule: DailyPrayerSchedule;
  onUpdateSettings: (updater: (prev: MosqueSettings) => MosqueSettings) => void;
  onClose: () => void;
  onStartSimulation: (
    phase: Exclude<PrayerPhase, 'NORMAL'>,
    prayerKey: PrayerKey
  ) => void;
  onResetDefaults: () => void;
}

const TABS: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
  { id: 'identitas', label: 'Masjid & Lokasi', icon: <MapPin className="w-4 h-4" /> },
  { id: 'jadwal', label: 'Edit Jadwal & Iqamah', icon: <Clock className="w-4 h-4" /> },
  { id: 'notifikasi', label: 'Notifikasi & Tampilan', icon: <BellRing className="w-4 h-4" /> },
  { id: 'konten', label: 'Slide & Running Text', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'panduan', label: 'Panduan TV Android', icon: <Tv className="w-4 h-4" /> },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  initialTab,
  focusPrayer,
  settings,
  schedule,
  onUpdateSettings,
  onClose,
  onStartSimulation,
  onResetDefaults,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [geoStatus, setGeoStatus] = useState<string>('');
  const [simPrayerKey, setSimPrayerKey] = useState<PrayerKey>(
    focusPrayer && focusPrayer !== 'imsak' && focusPrayer !== 'syuruq'
      ? focusPrayer
      : 'dzuhur'
  );
  const [importMessage, setImportMessage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handleCitySelect = (cityId: string) => {
    const preset = INDONESIAN_CITIES.find((c) => c.id === cityId);
    if (!preset) return;
    onUpdateSettings((prev) => ({
      ...prev,
      cityId: preset.id,
      customCityName: preset.id === 'custom' ? prev.customCityName : preset.name,
      latitude: preset.id === 'custom' ? prev.latitude : preset.latitude,
      longitude: preset.id === 'custom' ? prev.longitude : preset.longitude,
    }));
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser perangkat tidak mendukung GPS.');
      return;
    }
    setGeoStatus('Mendeteksi koordinat perangkat...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onUpdateSettings((prev) => ({
          ...prev,
          cityId: 'custom',
          customCityName: 'Lokasi Terdeteksi (GPS)',
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
        }));
        setGeoStatus('Koordinat GPS berhasil diterapkan.');
      },
      () => {
        setGeoStatus('Izin lokasi ditolak atau tidak tersedia.');
      },
      { timeout: 8000 }
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mawaqit-tv-${settings.cityId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || !parsed.mosqueName) {
          setImportMessage('Format file JSON tidak valid.');
          return;
        }
        onUpdateSettings(() => ({
          ...DEFAULT_SETTINGS,
          ...parsed,
          adjustments: {
            ...DEFAULT_SETTINGS.adjustments,
            ...(parsed.adjustments || {}),
          },
          iqamahDurations: {
            ...DEFAULT_SETTINGS.iqamahDurations,
            ...(parsed.iqamahDurations || {}),
          },
        }));
        setImportMessage('Konfigurasi berhasil dimuat.');
      } catch {
        setImportMessage('Gagal membaca file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const addSlide = () => {
    const newSlide: InfoSlide = {
      id: `slide-${Date.now()}`,
      category: 'Pengumuman Masjid',
      title: 'Judul Informasi Baru',
      body: 'Tuliskan pesan, jadwal kajian, atau kutipan ayat/hadits untuk jamaah.',
      reference: 'Takmir Masjid',
      enabled: true,
    };
    onUpdateSettings((prev) => ({
      ...prev,
      slides: [...prev.slides, newSlide],
    }));
  };

  const addRunningText = () => {
    const newItem: RunningTextItem = {
      id: `rt-${Date.now()}`,
      text: 'Informasi terbaru jamaah masjid...',
      enabled: true,
    };
    onUpdateSettings((prev) => ({
      ...prev,
      runningTexts: [...prev.runningTexts, newItem],
    }));
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 lg:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan Jam Sholat TV"
    >
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#0F1714] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#0B1210]">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#F5F3EE]">
              Pengaturan & Editor Jam Sholat TV
            </h2>
            <p className="text-xs text-[#9BA8A2] mt-0.5">
              Semua perubahan tersimpan otomatis di perangkat TV · Navigasi D-Pad / Keyboard didukung
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Selesai [Esc]</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-6 py-3 border-b border-white/10 bg-[#0B1210]/70 overflow-x-auto">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#090F0D]'
                    : 'text-[#C8D0CC] hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto tv-scroll p-6 space-y-6">
          {/* TAB 1: IDENTITAS & LOKASI */}
          {activeTab === 'identitas' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#E5C158]">
                    Nama Masjid / Musholla
                  </span>
                  <input
                    type="text"
                    value={settings.mosqueName}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        mosqueName: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#E5C158]">
                    Alamat / Keterangan Wilayah
                  </span>
                  <input
                    type="text"
                    value={settings.mosqueSubtitle}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        mosqueSubtitle: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm focus:border-[#D4AF37]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9BA8A2]">
                    Jadwal Imam & Khatib
                  </span>
                  <input
                    type="text"
                    value={settings.imamSchedule}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        imamSchedule: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9BA8A2]">
                    Ringkasan Kas / Infaq Masjid
                  </span>
                  <input
                    type="text"
                    value={settings.infaqSummary}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        infaqSummary: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#F5F3EE]">
                      Lokasi & Metode Perhitungan Jadwal Otomatis
                    </h3>
                    <p className="text-xs text-[#9BA8A2]">
                      Jadwal dihitung otomatis setiap hari secara offline menggunakan posisi astronomis matahari.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDetectGps}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#E5C158] transition-colors cursor-pointer"
                  >
                    <Crosshair className="w-4 h-4" />
                    <span>Deteksi Lokasi GPS</span>
                  </button>
                </div>
                {geoStatus && (
                  <p className="text-xs text-[#E5C158]">{geoStatus}</p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Pilih Kota / Kabupaten
                    </span>
                    <select
                      value={settings.cityId}
                      onChange={(e) => handleCitySelect(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm"
                    >
                      {INDONESIAN_CITIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.province})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Metode Hisab
                    </span>
                    <select
                      value={settings.calculationMethod}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          calculationMethod: e.target.value as CalculationMethodId,
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm"
                    >
                      {Object.entries(CALCULATION_METHOD_LABELS).map(
                        ([id, label]) => (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Madzhab Waktu Ashar
                    </span>
                    <select
                      value={settings.madhab}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          madhab: e.target.value as 'shafi' | 'hanafi',
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm"
                    >
                      <option value="shafi">Syafi’i / Jumhur (Standar RI)</option>
                      <option value="hanafi">Hanafi</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Label Kota Kustom
                    </span>
                    <input
                      type="text"
                      value={settings.customCityName}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          customCityName: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Latitude
                    </span>
                    <input
                      type="number"
                      step="0.0001"
                      value={settings.latitude}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          cityId: 'custom',
                          latitude: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm font-mono tabular-nums"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Longitude
                    </span>
                    <input
                      type="number"
                      step="0.0001"
                      value={settings.longitude}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          cityId: 'custom',
                          longitude: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#090F0D] border border-white/15 text-[#F5F3EE] text-sm font-mono tabular-nums"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Koreksi Hijriah (Hari)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            hijriOffsetDays: Math.max(-3, prev.hijriOffsetDays - 1),
                          }))
                        }
                        className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-mono cursor-pointer"
                      >
                        -1
                      </button>
                      <span className="flex-1 text-center font-mono tabular-nums text-sm">
                        {settings.hijriOffsetDays > 0
                          ? `+${settings.hijriOffsetDays}`
                          : settings.hijriOffsetDays}{' '}
                        hari
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            hijriOffsetDays: Math.min(3, prev.hijriOffsetDays + 1),
                          }))
                        }
                        className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-mono cursor-pointer"
                      >
                        +1
                      </button>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EDIT JADWAL & IQAMAH */}
          {activeTab === 'jadwal' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#F5F3EE]">
                    Penyesuaian Waktu Sholat & Durasi Tunggu Iqamah
                  </h3>
                  <p className="text-xs text-[#9BA8A2]">
                    Gunakan koreksi menit (ihtiyat) agar sinkron dengan jadwal lokal, atau aktifkan Jam Manual untuk menimpa waktu otomatis.
                  </p>
                </div>
              </div>

              <div className="border border-white/10 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-[#0B1210] text-xs uppercase tracking-wider text-[#9BA8A2]">
                      <th className="py-3 px-4">Waktu</th>
                      <th className="py-3 px-4">Jam Tampil</th>
                      <th className="py-3 px-4">Koreksi Menit</th>
                      <th className="py-3 px-4">Override Jam Manual</th>
                      <th className="py-3 px-4">Tunggu Iqamah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {schedule.entries.map((entry) => {
                      const adj = settings.adjustments[entry.key];
                      const isFocused = focusPrayer === entry.key;
                      const isFardhu = entry.isFardhu;
                      const fardhuKey = entry.key as FardhuPrayerKey;

                      return (
                        <tr
                          key={entry.key}
                          className={
                            isFocused
                              ? 'bg-[#D4AF37]/12'
                              : 'hover:bg-white/[0.03]'
                          }
                        >
                          <td className="py-3.5 px-4 font-semibold text-[#F5F3EE]">
                            {PRAYER_LABELS[entry.key]}
                            {entry.key === 'dzuhur' && schedule.isFriday && (
                              <span className="ml-2 text-xs text-[#E5C158]">
                                (Jum’at)
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-lg font-bold text-[#E5C158]">
                            {entry.formattedTime}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={adj.useManualTime}
                                onClick={() =>
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    adjustments: {
                                      ...prev.adjustments,
                                      [entry.key]: {
                                        ...prev.adjustments[entry.key],
                                        offsetMinutes: Math.max(
                                          -30,
                                          prev.adjustments[entry.key].offsetMinutes - 1
                                        ),
                                      },
                                    },
                                  }))
                                }
                                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 font-mono cursor-pointer"
                              >
                                -1
                              </button>
                              <span className="w-16 text-center font-mono tabular-nums text-xs">
                                {adj.offsetMinutes > 0
                                  ? `+${adj.offsetMinutes}`
                                  : adj.offsetMinutes}{' '}
                                mnt
                              </span>
                              <button
                                type="button"
                                disabled={adj.useManualTime}
                                onClick={() =>
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    adjustments: {
                                      ...prev.adjustments,
                                      [entry.key]: {
                                        ...prev.adjustments[entry.key],
                                        offsetMinutes: Math.min(
                                          30,
                                          prev.adjustments[entry.key].offsetMinutes + 1
                                        ),
                                      },
                                    },
                                  }))
                                }
                                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 font-mono cursor-pointer"
                              >
                                +1
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={adj.useManualTime}
                                onChange={(e) =>
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    adjustments: {
                                      ...prev.adjustments,
                                      [entry.key]: {
                                        ...prev.adjustments[entry.key],
                                        useManualTime: e.target.checked,
                                      },
                                    },
                                  }))
                                }
                                className="w-4 h-4 accent-[#D4AF37] cursor-pointer"
                                aria-label={`Aktifkan jam manual ${entry.label}`}
                              />
                              <input
                                type="time"
                                disabled={!adj.useManualTime}
                                value={adj.manualTime}
                                onChange={(e) =>
                                  onUpdateSettings((prev) => ({
                                    ...prev,
                                    adjustments: {
                                      ...prev.adjustments,
                                      [entry.key]: {
                                        ...prev.adjustments[entry.key],
                                        manualTime: e.target.value,
                                      },
                                    },
                                  }))
                                }
                                className="px-2.5 py-1 rounded bg-[#090F0D] border border-white/15 font-mono tabular-nums text-sm disabled:opacity-35"
                              />
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            {isFardhu ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSettings((prev) => ({
                                      ...prev,
                                      iqamahDurations: {
                                        ...prev.iqamahDurations,
                                        [fardhuKey]: Math.max(
                                          1,
                                          prev.iqamahDurations[fardhuKey] - 1
                                        ),
                                      },
                                    }))
                                  }
                                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 font-mono cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="w-16 text-center font-mono tabular-nums text-xs">
                                  {settings.iqamahDurations[fardhuKey]} mnt
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSettings((prev) => ({
                                      ...prev,
                                      iqamahDurations: {
                                        ...prev.iqamahDurations,
                                        [fardhuKey]: Math.min(
                                          45,
                                          prev.iqamahDurations[fardhuKey] + 1
                                        ),
                                      },
                                    }))
                                  }
                                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 font-mono cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-[#6B7670]">
                                Non-Iqamah
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: NOTIFIKASI VISUAL & TAMPILAN */}
          {activeTab === 'notifikasi' && (
            <div className="space-y-6">
              {/* Live Simulation Tester */}
              <div className="border border-[#D4AF37]/40 bg-[#D4AF37]/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#F5F3EE]">
                      Simulasi & Tes Notifikasi Visual Sinkron
                    </h3>
                    <p className="text-xs text-[#C8D0CC] mt-0.5">
                      Uji tampilan penuh layar Pra-Adzan, Adzan, Hitung Mundur Iqamah, dan Mode Sholat secara langsung.
                    </p>
                  </div>
                  <select
                    value={simPrayerKey}
                    onChange={(e) => setSimPrayerKey(e.target.value as PrayerKey)}
                    className="px-3 py-2 rounded-lg bg-[#090F0D] border border-white/20 text-sm text-[#F5F3EE]"
                  >
                    <option value="subuh">Subuh</option>
                    <option value="dzuhur">Dzuhur</option>
                    <option value="ashar">Ashar</option>
                    <option value="maghrib">Maghrib</option>
                    <option value="isya">Isya</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => onStartSimulation('PRE_ADZAN', simPrayerKey)}
                    className="px-4 py-2.5 text-sm font-medium rounded-lg bg-[#0B1210] hover:bg-white/10 border border-[#D4AF37]/50 text-[#E5C158] transition-colors cursor-pointer"
                  >
                    Tes Pra-Adzan
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartSimulation('ADZAN', simPrayerKey)}
                    className="px-4 py-2.5 text-sm font-medium rounded-lg bg-[#D4AF37] hover:bg-[#E5C158] text-[#090F0D] transition-colors cursor-pointer"
                  >
                    Tes Layar Adzan
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartSimulation('IQAMAH_WAIT', simPrayerKey)}
                    className="px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-300 transition-colors cursor-pointer"
                  >
                    Tes Countdown Iqamah
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartSimulation('SHOLAT_QUIET', simPrayerKey)}
                    className="px-4 py-2.5 text-sm font-medium rounded-lg bg-[#0B1210] hover:bg-white/10 border border-white/20 text-[#C8D0CC] transition-colors cursor-pointer"
                  >
                    Tes Mode Sholat
                  </button>
                </div>
              </div>

              {/* Phase Timings */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#C8D0CC]">
                    Peringatan Pra-Adzan (Menit)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={settings.preAdzanMinutes}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        preAdzanMinutes: Math.max(0, Math.min(30, Number(e.target.value))),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 font-mono tabular-nums text-sm"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#C8D0CC]">
                    Durasi Layar Adzan (Detik)
                  </span>
                  <input
                    type="number"
                    min={30}
                    max={600}
                    step={15}
                    value={settings.adzanDisplaySeconds}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        adzanDisplaySeconds: Math.max(30, Math.min(600, Number(e.target.value))),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 font-mono tabular-nums text-sm"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#C8D0CC]">
                    Durasi Mode Tenang Sholat (Menit)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={45}
                    value={settings.sholatQuietMinutes}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        sholatQuietMinutes: Math.max(0, Math.min(45, Number(e.target.value))),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 font-mono tabular-nums text-sm"
                  />
                </label>
              </div>

              {/* Display Toggles */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                {[
                  { key: 'enableChimeAudio', label: 'Nada Chime Adzan/Iqamah' },
                  { key: 'showImsak', label: 'Tampilkan Jadwal Imsak' },
                  { key: 'showSeconds', label: 'Tampilkan Detik Jam' },
                  { key: 'use24Hour', label: 'Format Jam 24-Jam' },
                ].map((item) => {
                  const k = item.key as keyof Pick<
                    MosqueSettings,
                    'enableChimeAudio' | 'showImsak' | 'showSeconds' | 'use24Hour'
                  >;
                  return (
                    <label
                      key={item.key}
                      className="flex items-center gap-3 p-3.5 rounded-xl border border-white/10 bg-[#0B1210] cursor-pointer hover:border-white/25"
                    >
                      <input
                        type="checkbox"
                        checked={settings[k]}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            [k]: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-[#D4AF37]"
                      />
                      <span className="text-xs font-medium text-[#E4E1D8]">
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>

              {/* Background Settings */}
              <div className="pt-4 border-t border-white/10 space-y-4">
                <h3 className="text-base font-semibold text-[#F5F3EE]">
                  Latar Belakang Arsitektur TV & Kegelapan Scrim
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Mode Latar Belakang
                    </span>
                    <select
                      value={settings.backgroundMode}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          backgroundMode: e.target.value as MosqueSettings['backgroundMode'],
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 text-sm"
                    >
                      <option value="slideshow">Slideshow Otomatis (3 Foto)</option>
                      <option value="single">Satu Gambar Tetap</option>
                      <option value="solid">Gelap Murni (Kontras Maksimal)</option>
                    </select>
                  </label>

                  {settings.backgroundMode === 'single' && (
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#C8D0CC]">
                        Pilih Gambar Preset
                      </span>
                      <select
                        value={settings.selectedBackgroundId}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            selectedBackgroundId: e.target.value,
                            customBackgroundUrl: '',
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#090F0D] border border-white/15 text-sm"
                      >
                        {BACKGROUND_PRESETS.map((bg) => (
                          <option key={bg.id} value={bg.id}>
                            {bg.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Kegelapan Lapisan Teks ({settings.backgroundScrimOpacity}%)
                    </span>
                    <input
                      type="range"
                      min={45}
                      max={92}
                      value={settings.backgroundScrimOpacity}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          backgroundScrimOpacity: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#D4AF37] mt-2"
                    />
                  </label>
                </div>

                {settings.backgroundMode === 'single' && (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#C8D0CC]">
                      Atau URL Gambar Masjid Sendiri (Opsional)
                    </span>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={settings.customBackgroundUrl}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          customBackgroundUrl: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#090F0D] border border-white/15 text-sm"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: SLIDE & RUNNING TEXT */}
          {activeTab === 'konten' && (
            <div className="space-y-8">
              {/* Slides Editor */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#F5F3EE]">
                      Daftar Slide Pengumuman & Ayat/Hadits
                    </h3>
                    <p className="text-xs text-[#9BA8A2]">
                      Berganti otomatis setiap {settings.slideDurationSeconds} detik di panel kanan TV.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-[#C8D0CC]">
                      <span>Durasi (dtk):</span>
                      <input
                        type="number"
                        min={6}
                        max={90}
                        value={settings.slideDurationSeconds}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            slideDurationSeconds: Math.max(6, Number(e.target.value)),
                          }))
                        }
                        className="w-16 px-2 py-1 rounded bg-[#090F0D] border border-white/15 font-mono tabular-nums"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={addSlide}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#D4AF37] text-[#090F0D] hover:bg-[#E5C158] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Slide</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {settings.slides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className="border border-white/12 bg-[#0B1210] rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={slide.enabled}
                            onChange={(e) =>
                              onUpdateSettings((prev) => ({
                                ...prev,
                                slides: prev.slides.map((s) =>
                                  s.id === slide.id
                                    ? { ...s, enabled: e.target.checked }
                                    : s
                                ),
                              }))
                            }
                            className="w-4 h-4 accent-[#D4AF37]"
                          />
                          <span className="text-xs font-semibold text-[#E5C158]">
                            Slide {idx + 1}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              slides: prev.slides.filter((s) => s.id !== slide.id),
                            }))
                          }
                          disabled={settings.slides.length <= 1}
                          className="text-xs text-red-400 hover:text-red-300 disabled:opacity-30 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={slide.category}
                          placeholder="Kategori"
                          onChange={(e) =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              slides: prev.slides.map((s) =>
                                s.id === slide.id
                                  ? { ...s, category: e.target.value }
                                  : s
                              ),
                            }))
                          }
                          className="px-3 py-2 rounded-lg bg-[#090F0D] border border-white/15 text-xs"
                        />
                        <input
                          type="text"
                          value={slide.title}
                          placeholder="Judul Slide"
                          onChange={(e) =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              slides: prev.slides.map((s) =>
                                s.id === slide.id
                                  ? { ...s, title: e.target.value }
                                  : s
                              ),
                            }))
                          }
                          className="px-3 py-2 rounded-lg bg-[#090F0D] border border-white/15 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={slide.reference || ''}
                          placeholder="Sumber / Keterangan"
                          onChange={(e) =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              slides: prev.slides.map((s) =>
                                s.id === slide.id
                                  ? { ...s, reference: e.target.value }
                                  : s
                              ),
                            }))
                          }
                          className="px-3 py-2 rounded-lg bg-[#090F0D] border border-white/15 text-xs"
                        />
                      </div>

                      <textarea
                        rows={2}
                        value={slide.body}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            slides: prev.slides.map((s) =>
                              s.id === slide.id
                                ? { ...s, body: e.target.value }
                                : s
                            ),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#090F0D] border border-white/15 text-sm"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Running Text Editor */}
              <div className="pt-6 border-t border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#F5F3EE]">
                      Teks Berjalan (Running Text Bawah TV)
                    </h3>
                    <p className="text-xs text-[#9BA8A2]">
                      Atur pengumuman singkat yang berjalan terus di pita bawah layar TV.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-[#C8D0CC]">
                      <span>Kecepatan (dtk/putaran):</span>
                      <input
                        type="number"
                        min={18}
                        max={90}
                        value={settings.marqueeSpeedSeconds}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            marqueeSpeedSeconds: Math.max(18, Number(e.target.value)),
                          }))
                        }
                        className="w-16 px-2 py-1 rounded bg-[#090F0D] border border-white/15 font-mono tabular-nums"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={addRunningText}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Teks</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {settings.runningTexts.map((rt) => (
                    <div
                      key={rt.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-white/10 bg-[#0B1210]"
                    >
                      <input
                        type="checkbox"
                        checked={rt.enabled}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            runningTexts: prev.runningTexts.map((item) =>
                              item.id === rt.id
                                ? { ...item, enabled: e.target.checked }
                                : item
                            ),
                          }))
                        }
                        className="w-4 h-4 accent-[#D4AF37] shrink-0"
                      />
                      <input
                        type="text"
                        value={rt.text}
                        onChange={(e) =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            runningTexts: prev.runningTexts.map((item) =>
                              item.id === rt.id
                                ? { ...item, text: e.target.value }
                                : item
                            ),
                          }))
                        }
                        className="flex-1 px-3 py-2 rounded-lg bg-[#090F0D] border border-white/15 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            runningTexts: prev.runningTexts.filter(
                              (item) => item.id !== rt.id
                            ),
                          }))
                        }
                        disabled={settings.runningTexts.length <= 1}
                        className="p-2 text-red-400 hover:text-red-300 disabled:opacity-30 cursor-pointer"
                        aria-label="Hapus teks berjalan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: PANDUAN MEMBUAT & PASANG DI TV ANDROID */}
          {activeTab === 'panduan' && (
            <div className="space-y-6 text-sm text-[#D4DDD8] leading-relaxed">
              <div className="border border-white/12 bg-[#0B1210] rounded-xl p-5 space-y-3">
                <h3 className="text-lg font-serif font-bold text-[#E5C158]">
                  1. Arsitektur Aplikasi Jam Sholat TV Android
                </h3>
                <p>
                  Aplikasi ini dibangun menggunakan arsitektur web modern (React + TypeScript + mesin hisab astronomis <code className="text-[#E5C158]">adhan</code>) sehingga mampu berjalan <strong>100% offline tanpa internet</strong> di TV Android setelah dimuat, serta tetap memiliki ketepatan perhitungan Kemenag RI / Muhammadiyah dan sinkronisasi fase otomatis (Pra-Adzan → Adzan → Hitung Mundur Iqamah → Mode Tenang Sholat).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="border border-white/12 bg-[#0B1210] rounded-xl p-5 space-y-2.5">
                  <h4 className="font-semibold text-[#F5F3EE]">
                    Cara Pasang Cepat (Mode Browser Kiosk TV)
                  </h4>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#B7C2BC]">
                    <li>Buka Play Store di TV Android / Google TV, lalu instal <strong>TV Bro</strong> atau <strong>Fully Kiosk Browser</strong>.</li>
                    <li>Buka URL aplikasi ini di browser tersebut, lalu tekan tombol <strong>Layar Penuh [F]</strong>.</li>
                    <li>Aktifkan opsi <em>Auto-Start on Boot</em> & <em>Keep Screen On</em> di Fully Kiosk Browser agar jam sholat langsung tampil otomatis setiap TV dinyalakan.</li>
                  </ol>
                </div>

                <div className="border border-white/12 bg-[#0B1210] rounded-xl p-5 space-y-2.5">
                  <h4 className="font-semibold text-[#F5F3EE]">
                    Cara Compile Menjadi APK TV Android (Native Wrapper)
                  </h4>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#B7C2BC]">
                    <li>Build project web menjadi folder statis dengan perintah <code className="text-[#E5C158]">npm run build</code>.</li>
                    <li>Bungkus menggunakan <strong>Capacitor</strong> (<code className="text-[#E5C158]">npx cap add android</code>) atau <strong>Android Studio WebView</strong>.</li>
                    <li>Tambahkan kategori <code className="text-[#E5C158]">android.intent.category.LEANBACK_LAUNCHER</code> di <code className="text-[#E5C158]">AndroidManifest.xml</code> dan atribut <code className="text-[#E5C158]">android:keepScreenOn="true"</code> agar tampil di beranda TV Android dan layar tidak pernah tidur.</li>
                  </ol>
                </div>
              </div>

              <div className="border border-white/12 bg-[#0B1210] rounded-xl p-5 space-y-2">
                <h4 className="font-semibold text-[#F5F3EE]">
                  Kontrol Remote TV Android (D-Pad & Pintasan Keyboard)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                  <div className="p-2.5 rounded-lg bg-[#090F0D] border border-white/10">
                    <div className="font-mono text-[#E5C158]">Panah / OK</div>
                    <div className="text-[#9BA8A2] mt-0.5">Navigasi & klik tombol</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#090F0D] border border-white/10">
                    <div className="font-mono text-[#E5C158]">Tombol M</div>
                    <div className="text-[#9BA8A2] mt-0.5">Buka / Tutup Pengaturan</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#090F0D] border border-white/10">
                    <div className="font-mono text-[#E5C158]">Tombol F</div>
                    <div className="text-[#9BA8A2] mt-0.5">Layar Penuh (Fullscreen)</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#090F0D] border border-white/10">
                    <div className="font-mono text-[#E5C158]">Tombol T / Esc</div>
                    <div className="text-[#9BA8A2] mt-0.5">Tes Notifikasi / Keluar</div>
                  </div>
                </div>
              </div>

              {/* Backup / Restore JSON */}
              <div className="border border-white/12 bg-[#0B1210] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="font-semibold text-[#F5F3EE]">
                    Backup & Kloning Pengaturan Masjid
                  </h4>
                  <p className="text-xs text-[#9BA8A2] mt-0.5">
                    Simpan file JSON agar pengaturan jadwal, slide, dan teks berjalan mudah dipindahkan ke TV lain.
                  </p>
                  {importMessage && (
                    <p className="text-xs text-[#E5C158] mt-1">{importMessage}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-white cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#E5C158]" />
                    <span>Ekspor JSON</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-white cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[#E5C158]" />
                    <span>Impor JSON</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={onResetDefaults}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-red-400/30 bg-red-500/10 hover:bg-red-500/20 text-red-300 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset Default</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
