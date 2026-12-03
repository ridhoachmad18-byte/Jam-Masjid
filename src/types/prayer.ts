export type PrayerKey =
  | 'imsak'
  | 'subuh'
  | 'syuruq'
  | 'dzuhur'
  | 'ashar'
  | 'maghrib'
  | 'isya';

export type FardhuPrayerKey = 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

export type CalculationMethodId =
  | 'kemenag'
  | 'muhammadiyah'
  | 'mwl'
  | 'umm_al_qura'
  | 'egyptian'
  | 'singapore';

export type MadhabId = 'shafi' | 'hanafi';

export type PrayerPhase =
  | 'NORMAL'
  | 'PRE_ADZAN'
  | 'ADZAN'
  | 'IQAMAH_WAIT'
  | 'SHOLAT_QUIET';

export interface CityPreset {
  id: string;
  name: string;
  province: string;
  latitude: number;
  longitude: number;
}

export interface PrayerAdjustment {
  offsetMinutes: number; // -30 to +30
  manualTime: string; // "HH:MM" if manual override is enabled
  useManualTime: boolean;
}

export interface InfoSlide {
  id: string;
  category: string;
  title: string;
  body: string;
  reference?: string;
  enabled: boolean;
}

export interface RunningTextItem {
  id: string;
  text: string;
  enabled: boolean;
}

export interface MosqueSettings {
  mosqueName: string;
  mosqueSubtitle: string;
  imamSchedule: string;
  infaqSummary: string;

  // Location & Calculation
  cityId: string;
  customCityName: string;
  latitude: number;
  longitude: number;
  calculationMethod: CalculationMethodId;
  madhab: MadhabId;
  hijriOffsetDays: number; // -2 to +2

  // Per-prayer time offsets / manual overrides
  adjustments: Record<PrayerKey, PrayerAdjustment>;

  // Iqamah wait durations (in minutes)
  iqamahDurations: Record<FardhuPrayerKey, number>;

  // Visual alert timings
  preAdzanMinutes: number; // e.g. 5 min before adzan
  adzanDisplaySeconds: number; // e.g. 180 sec (3 min)
  sholatQuietMinutes: number; // e.g. 10 min dimmed quiet screen
  enableChimeAudio: boolean;
  showImsak: boolean;
  showSeconds: boolean;
  use24Hour: boolean;

  // Visual theme & background slides
  backgroundMode: 'slideshow' | 'single' | 'solid';
  selectedBackgroundId: string;
  customBackgroundUrl: string;
  backgroundScrimOpacity: number; // 45 to 92
  slideDurationSeconds: number; // 10 to 60
  marqueeSpeedSeconds: number; // 20 to 70

  // Editable content
  slides: InfoSlide[];
  runningTexts: RunningTextItem[];
}

export interface ComputedPrayerEntry {
  key: PrayerKey;
  label: string;
  time: Date;
  formattedTime: string;
  isFardhu: boolean;
  isAdjusted: boolean;
}

export interface DailyPrayerSchedule {
  date: Date;
  isFriday: boolean;
  entries: ComputedPrayerEntry[];
  nextDaySubuh: Date;
}

export interface SynchronizedPhaseState {
  phase: PrayerPhase;
  activePrayer: ComputedPrayerEntry;
  nextPrayer: ComputedPrayerEntry;
  previousPrayerTime: Date;
  countdownSeconds: number;
  countdownFormatted: string;
  phaseTotalSeconds: number;
  phaseProgress: number; // 0 to 1
  isSimulation: boolean;
}

export interface SimulationConfig {
  phase: Exclude<PrayerPhase, 'NORMAL'>;
  prayerKey: PrayerKey;
  startedAtMs: number;
}
