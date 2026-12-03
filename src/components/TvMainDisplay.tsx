import React, { useEffect, useState } from 'react';
import {
  BellRing,
  BookOpen,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
} from 'lucide-react';
import { BACKGROUND_PRESETS, INDONESIAN_CITIES } from '../data/cities';
import {
  DailyPrayerSchedule,
  MosqueSettings,
  PrayerKey,
  SynchronizedPhaseState,
} from '../types/prayer';
import {
  CALCULATION_METHOD_LABELS,
  formatGregorianDateId,
  formatHijriDateId,
} from '../utils/prayerEngine';

interface TvMainDisplayProps {
  now: Date;
  settings: MosqueSettings;
  schedule: DailyPrayerSchedule;
  phaseState: SynchronizedPhaseState;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenSettings: (initialTab?: string, focusPrayer?: PrayerKey) => void;
  onTriggerTestAlert: () => void;
}

export const TvMainDisplay: React.FC<TvMainDisplayProps> = ({
  now,
  settings,
  schedule,
  phaseState,
  isFullscreen,
  onToggleFullscreen,
  onOpenSettings,
  onTriggerTestAlert,
}) => {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [activeBgIndex, setActiveBgIndex] = useState(0);
  const [imgErrorIds, setImgErrorIds] = useState<Record<string, boolean>>({});
  const [controlsIdle, setControlsIdle] = useState(false);

  const enabledSlides = settings.slides.filter((s) => s.enabled);
  const currentSlide =
    enabledSlides[activeSlideIndex % Math.max(1, enabledSlides.length)] ??
    settings.slides[0];

  // Rotate info slides automatically
  useEffect(() => {
    if (enabledSlides.length <= 1) return;
    const ms = Math.max(5, settings.slideDurationSeconds) * 1000;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % enabledSlides.length);
    }, ms);
    return () => window.clearInterval(timer);
  }, [enabledSlides.length, settings.slideDurationSeconds]);

  // Rotate architectural backgrounds when slideshow mode is enabled
  useEffect(() => {
    if (settings.backgroundMode !== 'slideshow') return;
    const timer = window.setInterval(() => {
      setActiveBgIndex((prev) => (prev + 1) % BACKGROUND_PRESETS.length);
    }, 28_000);
    return () => window.clearInterval(timer);
  }, [settings.backgroundMode]);

  // Auto-dim floating utility buttons after inactivity for pure TV signage look
  useEffect(() => {
    let timeoutId: number;
    const wake = () => {
      setControlsIdle(false);
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => setControlsIdle(true), 8000);
    };
    wake();
    window.addEventListener('mousemove', wake);
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('mousemove', wake);
      window.removeEventListener('keydown', wake);
      window.clearTimeout(timeoutId);
    };
  }, []);

  const hours24 = now.getHours();
  const displayHour = settings.use24Hour
    ? hours24.toString().padStart(2, '0')
    : (hours24 % 12 || 12).toString().padStart(2, '0');
  const displayMinute = now.getMinutes().toString().padStart(2, '0');
  const displaySecond = now.getSeconds().toString().padStart(2, '0');
  const amPm = hours24 >= 12 ? 'PM' : 'AM';

  const gregorianDate = formatGregorianDateId(now);
  const hijriDate = formatHijriDateId(now, settings.hijriOffsetDays);

  const cityLabel =
    settings.cityId === 'custom'
      ? settings.customCityName || 'Koordinat Kustom'
      : INDONESIAN_CITIES.find((c) => c.id === settings.cityId)?.name ??
        settings.customCityName;

  const visibleEntries = settings.showImsak
    ? schedule.entries
    : schedule.entries.filter((e) => e.key !== 'imsak');

  const enabledRunningTexts = settings.runningTexts.filter((r) => r.enabled);
  const marqueeCombined =
    enabledRunningTexts.length > 0
      ? enabledRunningTexts.map((r) => r.text).join('   ◆   ')
      : 'Selamat datang di masjid · Mohon menjaga kebersihan dan ketenangan ruang ibadah';

  // Background image resolution
  const activeBackgroundUrl =
    settings.backgroundMode === 'solid'
      ? ''
      : settings.backgroundMode === 'single'
      ? settings.customBackgroundUrl.trim() ||
        BACKGROUND_PRESETS.find((b) => b.id === settings.selectedBackgroundId)
          ?.url ||
        BACKGROUND_PRESETS[0].url
      : BACKGROUND_PRESETS[activeBgIndex % BACKGROUND_PRESETS.length].url;

  const scrimAlpha = Math.min(0.95, Math.max(0.45, settings.backgroundScrimOpacity / 100));

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090F0D] text-[#F5F3EE] flex flex-col justify-between select-none">
      {/* Architectural Background Layer */}
      {settings.backgroundMode !== 'solid' && activeBackgroundUrl && (
        <div aria-hidden="true" className="absolute inset-0 z-0">
          {settings.backgroundMode === 'slideshow' ? (
            BACKGROUND_PRESETS.map((bg, idx) =>
              !imgErrorIds[bg.id] ? (
                <img
                  key={bg.id}
                  src={bg.url}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImgErrorIds((prev) => ({ ...prev, [bg.id]: true }))
                  }
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                    idx === activeBgIndex % BACKGROUND_PRESETS.length
                      ? 'opacity-100'
                      : 'opacity-0'
                  }`}
                />
              ) : null
            )
          ) : !imgErrorIds['custom'] ? (
            <img
              src={activeBackgroundUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() =>
                setImgErrorIds((prev) => ({ ...prev, custom: true }))
              }
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : null}

          {/* Measured Contrast Scrim for 10-foot TV legibility */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(8,14,12,${scrimAlpha}) 0%, rgba(8,14,12,${Math.max(
                0.55,
                scrimAlpha - 0.1
              )}) 48%, rgba(7,12,10,${Math.min(0.96, scrimAlpha + 0.14)}) 100%)`,
            }}
          />
        </div>
      )}

      {/* Subtle Ambient Islamic Geometric Lattice SVG Fallback / Texture */}
      {settings.backgroundMode === 'solid' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0"
          style={{
            background:
              'radial-gradient(circle at 20% 25%, rgba(20, 83, 45, 0.28) 0%, rgba(9, 15, 13, 0.96) 60%)',
          }}
        />
      )}

      {/* TOP HEADER BAR */}
      <header className="relative z-10 flex items-start justify-between gap-8 px-8 lg:px-12 pt-6 lg:pt-8 pb-4 border-b border-white/10">
        {/* Left: Mosque Identity */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 flex items-center justify-center shrink-0">
            <svg
              className="w-7 h-7 lg:w-8 lg:h-8 text-[#E5C158]"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M18 4C18 4 9 11 9 19V30H27V19C27 11 18 4 18 4Z"
                stroke="currentColor"
                strokeWidth="1.75"
              />
              <path
                d="M14 30V22C14 19.8 15.8 18 18 18C20.2 18 22 19.8 22 22V30"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle cx="18" cy="12" r="1.5" fill="currentColor" />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#F5F3EE] tracking-tight truncate">
              {settings.mosqueName}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs lg:text-sm text-[#B7C2BC] mt-0.5">
              <span className="truncate">{settings.mosqueSubtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#E5C158] font-medium whitespace-nowrap">
                {cityLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                {CALCULATION_METHOD_LABELS[settings.calculationMethod]}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Dual Calendar + Quiet TV Action Controls */}
        <div className="flex items-center gap-6 shrink-0">
          <div className="text-right">
            <div className="text-base lg:text-xl font-semibold text-[#F5F3EE] capitalize">
              {gregorianDate}
            </div>
            <div className="text-sm lg:text-base font-medium text-[#E5C158] mt-0.5">
              {hijriDate}
            </div>
          </div>

          {/* TV Control Strip (auto-dims when idle) */}
          <div
            className={`flex items-center gap-2 transition-opacity duration-500 ${
              controlsIdle ? 'opacity-30 hover:opacity-100 focus-within:opacity-100' : 'opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={onTriggerTestAlert}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs lg:text-sm font-medium rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-[#F5F3EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Simulasi Notifikasi Visual Adzan & Iqamah [T]"
            >
              <BellRing className="w-4 h-4 text-[#E5C158]" />
              <span className="hidden xl:inline">Tes Notifikasi</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSettings('identitas')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs lg:text-sm font-medium rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#F5F3EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Edit Jadwal & Pengaturan TV [M]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#E5C158]" />
              <span>Edit & Pengaturan</span>
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex items-center justify-center p-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-[#F5F3EE] transition-colors shrink-0 cursor-pointer"
              title="Layar Penuh TV [F]"
              aria-label={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* MIDDLE HERO STAGE: 2-Column TV Layout */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 px-8 lg:px-12 py-6 items-center min-h-0">
        {/* Left Dominant Focal Anchor: Giant Clock + Next Prayer Countdown */}
        <section className="lg:col-span-5 flex flex-col justify-center space-y-6">
          <div>
            <div className="flex items-baseline gap-2 font-mono tabular-nums tracking-tight">
              <span className="text-[4.5rem] sm:text-[5.5rem] lg:text-[6.75rem] xl:text-[7.75rem] font-bold leading-none text-[#F5F3EE]">
                {displayHour}:{displayMinute}
              </span>
              {settings.showSeconds && (
                <span className="text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#E5C158]">
                  :{displaySecond}
                </span>
              )}
              {!settings.use24Hour && (
                <span className="text-xl lg:text-2xl font-medium text-[#9BA8A2] ml-1">
                  {amPm}
                </span>
              )}
            </div>
          </div>

          {/* Synchronized Next Prayer Countdown Card */}
          <div className="border border-[#D4AF37]/40 bg-[#0D1613]/80 backdrop-blur-sm rounded-xl p-5 lg:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs lg:text-sm uppercase tracking-[0.18em] text-[#E5C158] font-semibold">
                  Waktu Sholat Berikutnya
                </p>
                <div className="flex items-baseline gap-3 mt-1">
                  <h2 className="font-serif text-3xl lg:text-4xl font-bold text-[#F5F3EE]">
                    {phaseState.nextPrayer.label}
                  </h2>
                  <span className="font-mono tabular-nums text-xl lg:text-2xl text-[#C8D0CC]">
                    {phaseState.nextPrayer.formattedTime}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="font-mono tabular-nums text-3xl lg:text-4xl font-bold text-[#E5C158]">
                  -{phaseState.countdownFormatted}
                </div>
                <p className="text-xs text-[#9BA8A2] mt-1">Hitung mundur otomatis</p>
              </div>
            </div>

            {/* Linear Sync Progress */}
            <div className="mt-4 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D4AF37] transition-all duration-700"
                style={{ width: `${Math.round(phaseState.phaseProgress * 100)}%` }}
              />
            </div>
          </div>
        </section>

        {/* Right Content Stage: Rotating Editorial Slides & Masjid Info */}
        <section className="lg:col-span-7 h-full flex flex-col justify-center min-h-0">
          <div className="border border-white/12 bg-[#0D1613]/75 backdrop-blur-sm rounded-2xl p-7 lg:p-10 flex flex-col justify-between min-h-[260px] lg:min-h-[320px]">
            <div>
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                <span className="text-xs lg:text-sm uppercase tracking-[0.2em] text-[#E5C158] font-semibold">
                  {currentSlide?.category || 'Informasi Masjid'}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenSettings('konten')}
                  className="inline-flex items-center gap-1.5 text-xs text-[#9BA8A2] hover:text-[#F5F3EE] transition-colors cursor-pointer"
                  title="Edit Slide Informasi"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Edit Konten</span>
                </button>
              </div>

              <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#F5F3EE] mt-5 text-balance">
                {currentSlide?.title}
              </h3>

              <p className="text-base sm:text-lg lg:text-xl text-[#D4DDD8] leading-relaxed mt-3 max-w-3xl">
                {currentSlide?.body}
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs lg:text-sm text-[#9BA8A2] font-medium">
                {currentSlide?.reference || settings.imamSchedule}
              </span>

              {/* Clean architectural dash indicators (no pills) */}
              {enabledSlides.length > 1 && (
                <div className="flex items-center gap-2">
                  {enabledSlides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveSlideIndex(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeSlideIndex % enabledSlides.length
                          ? 'w-8 bg-[#D4AF37]'
                          : 'w-3 bg-white/25 hover:bg-white/45'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Subdued Operational Line below slide */}
          <div className="mt-3 px-2 flex flex-wrap items-center justify-between gap-4 text-xs lg:text-sm text-[#B7C2BC]">
            <span>{settings.imamSchedule}</span>
            <span>{settings.infaqSummary}</span>
          </div>
        </section>
      </main>

      {/* BOTTOM SCHEDULE BAR + RUNNING TEXT MARQUEE */}
      <footer className="relative z-10">
        {/* 7-Column Prayer Times Grid */}
        <div className="px-8 lg:px-12 pb-4">
          <div
            className={`grid gap-3 ${
              visibleEntries.length === 7
                ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
            }`}
          >
            {visibleEntries.map((entry) => {
              const isNext =
                phaseState.nextPrayer.key === entry.key &&
                entry.time.getDate() === now.getDate();
              const isPast = entry.time.getTime() < now.getTime() && !isNext;

              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => onOpenSettings('jadwal', entry.key)}
                  title={`Klik untuk edit waktu atau iqamah ${entry.label}`}
                  className={`group text-left rounded-xl px-4 py-3.5 lg:py-4 border transition-all cursor-pointer ${
                    isNext
                      ? 'border-[#D4AF37]/80 bg-[#D4AF37]/18 shadow-lg'
                      : isPast
                      ? 'border-white/10 bg-[#0B1210]/70 opacity-65 hover:opacity-100 hover:border-white/25'
                      : 'border-white/15 bg-[#0D1613]/85 hover:border-[#D4AF37]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm lg:text-base font-semibold tracking-wide ${
                        isNext ? 'text-[#E5C158]' : 'text-[#C8D0CC]'
                      }`}
                    >
                      {entry.label}
                    </span>
                    {isNext ? (
                      <span className="text-[11px] font-medium text-[#E5C158]">
                        Berikutnya
                      </span>
                    ) : entry.isAdjusted ? (
                      <span className="text-[11px] text-[#9BA8A2]">
                        Tersesuai
                      </span>
                    ) : null}
                  </div>
                  <div
                    className={`font-mono tabular-nums text-2xl sm:text-3xl lg:text-[2rem] font-bold mt-1 ${
                      isNext ? 'text-white' : 'text-[#F5F3EE]'
                    }`}
                  >
                    {entry.formattedTime}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Running Text Marquee */}
        <div className="border-t border-white/10 bg-[#060A09]/95 py-2.5 lg:py-3 overflow-hidden">
          <div
            className="animate-tv-marquee text-sm lg:text-base font-medium text-[#E4E1D8]"
            style={{
              animationDuration: `${Math.max(18, settings.marqueeSpeedSeconds)}s`,
            }}
          >
            <span className="px-8 whitespace-nowrap">{marqueeCombined}</span>
            <span className="px-8 whitespace-nowrap" aria-hidden="true">
              {marqueeCombined}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
