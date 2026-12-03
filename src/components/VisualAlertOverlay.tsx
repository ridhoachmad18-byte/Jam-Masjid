import React from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { PrayerPhase, SynchronizedPhaseState } from '../types/prayer';

interface VisualAlertOverlayProps {
  phaseState: SynchronizedPhaseState;
  mosqueName: string;
  currentTimeFormatted: string;
  enableChimeAudio: boolean;
  onStopSimulation: () => void;
  onSwitchSimulationPhase: (phase: Exclude<PrayerPhase, 'NORMAL'>) => void;
  onToggleAudio: () => void;
}

const PHASE_LABELS: Record<Exclude<PrayerPhase, 'NORMAL'>, string> = {
  PRE_ADZAN: 'Pra-Adzan',
  ADZAN: 'Adzan',
  IQAMAH_WAIT: 'Iqamah',
  SHOLAT_QUIET: 'Mode Sholat',
};

export const VisualAlertOverlay: React.FC<VisualAlertOverlayProps> = ({
  phaseState,
  mosqueName,
  currentTimeFormatted,
  enableChimeAudio,
  onStopSimulation,
  onSwitchSimulationPhase,
  onToggleAudio,
}) => {
  const { phase, activePrayer, countdownFormatted, phaseProgress, isSimulation } =
    phaseState;

  if (phase === 'NORMAL') return null;

  const SimulationControls = isSimulation ? (
    <div className="fixed bottom-6 right-6 z-[70] flex items-center gap-2 bg-[#111916]/95 border border-[#D4AF37]/40 rounded-lg px-3 py-2 shadow-2xl">
      <span className="text-xs font-medium text-[#E5C158] pr-2 border-r border-white/10 whitespace-nowrap">
        Mode Simulasi
      </span>
      {(['PRE_ADZAN', 'ADZAN', 'IQAMAH_WAIT', 'SHOLAT_QUIET'] as const).map(
        (p) => (
          <button
            key={p}
            type="button"
            onClick={() => onSwitchSimulationPhase(p)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              phase === p
                ? 'bg-[#D4AF37] text-[#090F0D]'
                : 'text-[#C8D0CC] hover:bg-white/10'
            }`}
          >
            {PHASE_LABELS[p]}
          </button>
        )
      )}
      <button
        type="button"
        onClick={onStopSimulation}
        className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
        Tutup [Esc]
      </button>
    </div>
  ) : null;

  // 1. PRE_ADZAN: Non-blocking synchronized visual banner & subtle gold frame
  if (phase === 'PRE_ADZAN') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 border-4 border-[#D4AF37]/50 transition-opacity duration-500"
        />
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,760px)] bg-[#0E1814]/95 border border-[#D4AF37]/60 rounded-xl px-7 py-4 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#E5C158] font-semibold">
                Peringatan Menjelang Adzan
              </p>
              <h2 className="text-2xl md:text-3xl font-serif font-semibold text-[#F5F3EE] mt-0.5">
                Menuju Waktu {activePrayer.label} ({activePrayer.formattedTime})
              </h2>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono tabular-nums text-3xl md:text-4xl font-bold text-[#E5C158]">
                {countdownFormatted}
              </div>
              <p className="text-xs text-[#9BA8A2] mt-0.5">
                Bersiap menuju masjid
              </p>
            </div>
          </div>
          <div className="mt-3 h-1 w-full bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#D4AF37] transition-all duration-700"
              style={{ width: `${Math.round(phaseProgress * 100)}%` }}
            />
          </div>
        </div>
        {SimulationControls}
      </>
    );
  }

  // 2. SHOLAT_QUIET: Ultra-calm dimmed screen during congregational prayer
  if (phase === 'SHOLAT_QUIET') {
    return (
      <div className="fixed inset-0 z-50 bg-[#040706] flex flex-col items-center justify-center px-8 text-center transition-opacity duration-700">
        <div className="max-w-3xl space-y-6">
          <p className="text-sm uppercase tracking-[0.25em] text-[#D4AF37]/75 font-medium">
            {mosqueName}
          </p>
          <h1 className="font-serif text-4xl md:text-6xl font-medium text-[#E8E4DA]/90 tracking-tight text-balance">
            Sholat {activePrayer.label} Sedang Berlangsung
          </h1>
          <p className="text-lg md:text-xl text-[#8D9993]">
            Luruskan dan rapatkan shaf · Mohon menjaga ketenangan dan kekhusyukan
          </p>
          <div className="pt-8 font-mono tabular-nums text-3xl text-[#8D9993]/80">
            {currentTimeFormatted}
          </div>
        </div>
        {SimulationControls}
      </div>
    );
  }

  // 3. ADZAN or IQAMAH_WAIT: Full-screen synchronized visual notification
  const isAdzan = phase === 'ADZAN';

  return (
    <div className="fixed inset-0 z-50 bg-[#070D0B] flex flex-col justify-between p-8 md:p-14 overflow-hidden">
      {/* Subtle architectural radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isAdzan
            ? 'radial-gradient(circle at 50% 42%, rgba(212, 175, 55, 0.18) 0%, rgba(11, 20, 17, 0.92) 60%, #060B09 100%)'
            : 'radial-gradient(circle at 50% 42%, rgba(34, 197, 94, 0.12) 0%, rgba(212, 175, 55, 0.1) 35%, #060B09 80%)',
        }}
      />

      {/* Synchronized Breathing Outer Frame */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-5 md:inset-8 rounded-2xl border ${
          isAdzan ? 'border-[#D4AF37]/45' : 'border-emerald-400/40'
        }`}
      />

      {/* Top Metadata Row */}
      <div className="relative z-10 flex items-center justify-between px-4">
        <div className="flex items-center gap-3 text-sm text-[#C4CCC8]">
          <span className="font-serif text-xl font-semibold text-[#F5F3EE]">
            {mosqueName}
          </span>
          <span aria-hidden="true">·</span>
          <span>Pukul {currentTimeFormatted}</span>
        </div>

        <button
          type="button"
          onClick={onToggleAudio}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#C4CCC8] hover:text-white border border-white/15 rounded-lg bg-white/5 transition-colors cursor-pointer"
          title="Aktifkan/Matikan Nada Peringatan"
        >
          {enableChimeAudio ? (
            <>
              <Volume2 className="w-4 h-4 text-[#E5C158]" />
              <span>Nada Aktif</span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4 text-[#8D9993]" />
              <span>Senyap</span>
            </>
          )}
        </button>
      </div>

      {/* Center Dominant Visual Notification */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center max-w-5xl mx-auto px-6">
        {/* Clean Architectural Crest SVG */}
        <svg
          className={`w-14 h-14 mb-5 ${
            isAdzan ? 'text-[#E5C158]' : 'text-emerald-400'
          }`}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M32 6L37.5 19.5L51 25L37.5 30.5L32 44L26.5 30.5L13 25L26.5 19.5L32 6Z"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <circle
            cx="32"
            cy="25"
            r="21"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeDasharray="4 4"
            opacity="0.6"
          />
        </svg>

        <p
          className={`text-sm md:text-base uppercase tracking-[0.28em] font-semibold ${
            isAdzan ? 'text-[#E5C158]' : 'text-emerald-300'
          }`}
        >
          {isAdzan ? 'Telah Masuk Waktu Sholat' : 'Menuju Pelaksanaan Iqamah'}
        </p>

        <h1 className="font-serif text-5xl sm:text-7xl md:text-8xl font-bold text-[#F5F3EE] tracking-tight mt-2 text-balance">
          {activePrayer.label}
        </h1>

        {isAdzan ? (
          <div className="mt-6 space-y-4">
            <div className="font-mono tabular-nums text-5xl sm:text-6xl font-bold text-[#E5C158]">
              {activePrayer.formattedTime}
            </div>
            <p className="text-lg md:text-2xl text-[#C8D0CC] max-w-2xl mx-auto leading-relaxed">
              {activePrayer.isFardhu
                ? 'Saatnya kumandang Adzan · Hitung mundur Iqamah otomatis dimulai setelah layar ini'
                : `Memasuki waktu ${activePrayer.label}`}
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div className="font-mono tabular-nums text-6xl sm:text-8xl md:text-[7.5rem] leading-none font-bold text-white tracking-tight">
              {countdownFormatted}
            </div>
            <p className="text-lg md:text-2xl text-[#D6DDD9] max-w-3xl mx-auto">
              Mohon matikan atau senyapkan ponsel · Luruskan dan rapatkan shaf
            </p>
          </div>
        )}
      </div>

      {/* Bottom Synchronized Progress Bar */}
      <div className="relative z-10 max-w-4xl w-full mx-auto px-4 pb-2">
        <div className="flex items-center justify-between text-xs md:text-sm text-[#9BA8A2] mb-2">
          <span>
            {isAdzan
              ? 'Durasi Tampilan Adzan'
              : `Hitung Mundur Iqamah Sholat ${activePrayer.label}`}
          </span>
          <span className="font-mono tabular-nums text-[#F5F3EE]">
            Sisa waktu {countdownFormatted}
          </span>
        </div>
        <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-700 ${
              isAdzan ? 'bg-[#D4AF37]' : 'bg-emerald-400'
            }`}
            style={{ width: `${Math.round(phaseProgress * 100)}%` }}
          />
        </div>
      </div>

      {SimulationControls}
    </div>
  );
};
