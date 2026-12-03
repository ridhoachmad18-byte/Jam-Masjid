import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
} from 'adhan';
import {
  CalculationMethodId,
  ComputedPrayerEntry,
  DailyPrayerSchedule,
  FardhuPrayerKey,
  MosqueSettings,
  PrayerKey,
  SimulationConfig,
  SynchronizedPhaseState,
} from '../types/prayer';

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  imsak: 'Imsak',
  subuh: 'Subuh',
  syuruq: 'Syuruq',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: 'Isya',
};

export const CALCULATION_METHOD_LABELS: Record<CalculationMethodId, string> = {
  kemenag: 'Kemenag RI (20° / 18°)',
  muhammadiyah: 'Muhammadiyah (18° / 18°)',
  singapore: 'MUIS Singapura (20° / 18°)',
  mwl: 'Muslim World League (18° / 17°)',
  umm_al_qura: 'Umm al-Qura Makkah',
  egyptian: 'Egyptian General Authority',
};

export function getAdhanParameters(
  methodId: CalculationMethodId,
  madhabId: 'shafi' | 'hanafi'
): CalculationParameters {
  let params: CalculationParameters;
  switch (methodId) {
    case 'kemenag':
      // Kemenag RI uses Fajr 20 deg, Isha 18 deg (same angles as Singapore/MABIMS)
      params = CalculationMethod.Singapore();
      params.fajrAngle = 20;
      params.ishaAngle = 18;
      break;
    case 'muhammadiyah':
      params = CalculationMethod.Other();
      params.fajrAngle = 18;
      params.ishaAngle = 18;
      break;
    case 'singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'mwl':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'umm_al_qura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'egyptian':
      params = CalculationMethod.Egyptian();
      break;
    default:
      params = CalculationMethod.Singapore();
      params.fajrAngle = 20;
      params.ishaAngle = 18;
  }

  params.madhab = madhabId === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

function applyManualOrOffset(
  baseDate: Date,
  computedTime: Date,
  offsetMinutes: number,
  useManualTime: boolean,
  manualTime: string
): { date: Date; isAdjusted: boolean } {
  if (useManualTime && /^\d{2}:\d{2}$/.test(manualTime)) {
    const [hh, mm] = manualTime.split(':').map(Number);
    const overridden = new Date(baseDate);
    overridden.setHours(hh, mm, 0, 0);
    return { date: overridden, isAdjusted: true };
  }

  const shifted = new Date(computedTime.getTime() + offsetMinutes * 60_000);
  shifted.setSeconds(0, 0);
  return { date: shifted, isAdjusted: offsetMinutes !== 0 };
}

export function formatTimeShort(date: Date, use24Hour: boolean): string {
  const hours24 = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  if (use24Hour) {
    return `${hours24.toString().padStart(2, '0')}:${minutes}`;
  }
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = (hours24 % 12 || 12).toString().padStart(2, '0');
  return `${hours12}:${minutes} ${period}`;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function computeDailyPrayerSchedule(
  targetDate: Date,
  settings: MosqueSettings
): DailyPrayerSchedule {
  const coords = new Coordinates(settings.latitude, settings.longitude);
  const params = getAdhanParameters(settings.calculationMethod, settings.madhab);
  const prayerTimes = new PrayerTimes(coords, targetDate, params);

  const tomorrow = new Date(targetDate);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowTimes = new PrayerTimes(coords, tomorrow, params);

  const isFriday = targetDate.getDay() === 5;

  const subuhComputed = applyManualOrOffset(
    targetDate,
    prayerTimes.fajr,
    settings.adjustments.subuh.offsetMinutes,
    settings.adjustments.subuh.useManualTime,
    settings.adjustments.subuh.manualTime
  );

  // Imsak defaults to 10 minutes before Subuh (plus user imsak offset)
  const imsakBase = new Date(subuhComputed.date.getTime() - 10 * 60_000);
  const imsakComputed = applyManualOrOffset(
    targetDate,
    imsakBase,
    settings.adjustments.imsak.offsetMinutes,
    settings.adjustments.imsak.useManualTime,
    settings.adjustments.imsak.manualTime
  );

  const syuruqComputed = applyManualOrOffset(
    targetDate,
    prayerTimes.sunrise,
    settings.adjustments.syuruq.offsetMinutes,
    settings.adjustments.syuruq.useManualTime,
    settings.adjustments.syuruq.manualTime
  );

  const dzuhurComputed = applyManualOrOffset(
    targetDate,
    prayerTimes.dhuhr,
    settings.adjustments.dzuhur.offsetMinutes,
    settings.adjustments.dzuhur.useManualTime,
    settings.adjustments.dzuhur.manualTime
  );

  const asharComputed = applyManualOrOffset(
    targetDate,
    prayerTimes.asr,
    settings.adjustments.ashar.offsetMinutes,
    settings.adjustments.ashar.useManualTime,
    settings.adjustments.ashar.manualTime
  );

  const maghribComputed = applyManualOrOffset(
    targetDate,
    prayerTimes.maghrib,
    settings.adjustments.maghrib.offsetMinutes,
    settings.adjustments.maghrib.useManualTime,
    settings.adjustments.maghrib.manualTime
  );

  const isyaComputed = applyManualOrOffset(
    targetDate,
    prayerTimes.isha,
    settings.adjustments.isya.offsetMinutes,
    settings.adjustments.isya.useManualTime,
    settings.adjustments.isya.manualTime
  );

  const nextSubuh = applyManualOrOffset(
    tomorrow,
    tomorrowTimes.fajr,
    settings.adjustments.subuh.offsetMinutes,
    settings.adjustments.subuh.useManualTime,
    settings.adjustments.subuh.manualTime
  );

  const entries: ComputedPrayerEntry[] = [
    {
      key: 'imsak',
      label: PRAYER_LABELS.imsak,
      time: imsakComputed.date,
      formattedTime: formatTimeShort(imsakComputed.date, settings.use24Hour),
      isFardhu: false,
      isAdjusted: imsakComputed.isAdjusted,
    },
    {
      key: 'subuh',
      label: PRAYER_LABELS.subuh,
      time: subuhComputed.date,
      formattedTime: formatTimeShort(subuhComputed.date, settings.use24Hour),
      isFardhu: true,
      isAdjusted: subuhComputed.isAdjusted,
    },
    {
      key: 'syuruq',
      label: PRAYER_LABELS.syuruq,
      time: syuruqComputed.date,
      formattedTime: formatTimeShort(syuruqComputed.date, settings.use24Hour),
      isFardhu: false,
      isAdjusted: syuruqComputed.isAdjusted,
    },
    {
      key: 'dzuhur',
      label: isFriday ? "Jum'at" : PRAYER_LABELS.dzuhur,
      time: dzuhurComputed.date,
      formattedTime: formatTimeShort(dzuhurComputed.date, settings.use24Hour),
      isFardhu: true,
      isAdjusted: dzuhurComputed.isAdjusted,
    },
    {
      key: 'ashar',
      label: PRAYER_LABELS.ashar,
      time: asharComputed.date,
      formattedTime: formatTimeShort(asharComputed.date, settings.use24Hour),
      isFardhu: true,
      isAdjusted: asharComputed.isAdjusted,
    },
    {
      key: 'maghrib',
      label: PRAYER_LABELS.maghrib,
      time: maghribComputed.date,
      formattedTime: formatTimeShort(maghribComputed.date, settings.use24Hour),
      isFardhu: true,
      isAdjusted: maghribComputed.isAdjusted,
    },
    {
      key: 'isya',
      label: PRAYER_LABELS.isya,
      time: isyaComputed.date,
      formattedTime: formatTimeShort(isyaComputed.date, settings.use24Hour),
      isFardhu: true,
      isAdjusted: isyaComputed.isAdjusted,
    },
  ];

  return {
    date: targetDate,
    isFriday,
    entries,
    nextDaySubuh: nextSubuh.date,
  };
}

export function evaluatePrayerPhase(
  now: Date,
  schedule: DailyPrayerSchedule,
  settings: MosqueSettings,
  simulation: SimulationConfig | null
): SynchronizedPhaseState {
  const visibleEntries = settings.showImsak
    ? schedule.entries
    : schedule.entries.filter((e) => e.key !== 'imsak');

  // Helper to get next upcoming prayer entry
  const findNextAndPrev = (): {
    next: ComputedPrayerEntry;
    prevTime: Date;
  } => {
    for (let i = 0; i < visibleEntries.length; i++) {
      if (now.getTime() < visibleEntries[i].time.getTime()) {
        const prevTime =
          i > 0
            ? visibleEntries[i - 1].time
            : new Date(
                visibleEntries[visibleEntries.length - 1].time.getTime() -
                  24 * 3600_000
              );
        return { next: visibleEntries[i], prevTime };
      }
    }
    // After Isya -> next is tomorrow's Subuh
    const subuhToday = schedule.entries.find((e) => e.key === 'subuh')!;
    const nextTomorrowSubuh: ComputedPrayerEntry = {
      ...subuhToday,
      time: schedule.nextDaySubuh,
      formattedTime: formatTimeShort(schedule.nextDaySubuh, settings.use24Hour),
    };
    return {
      next: nextTomorrowSubuh,
      prevTime: visibleEntries[visibleEntries.length - 1].time,
    };
  };

  const { next: nextUpcoming, prevTime } = findNextAndPrev();

  // Check Simulation Override first
  if (simulation) {
    const simTarget =
      schedule.entries.find((e) => e.key === simulation.prayerKey) ??
      visibleEntries[1];
    const elapsedSec = Math.max(
      0,
      Math.floor((now.getTime() - simulation.startedAtMs) / 1000)
    );
    let totalSec = 60;
    if (simulation.phase === 'PRE_ADZAN') {
      totalSec = Math.max(15, settings.preAdzanMinutes * 60);
    } else if (simulation.phase === 'ADZAN') {
      totalSec = Math.max(15, settings.adzanDisplaySeconds);
    } else if (simulation.phase === 'IQAMAH_WAIT') {
      const fardhuKey: FardhuPrayerKey = simTarget.isFardhu
        ? (simTarget.key as FardhuPrayerKey)
        : 'dzuhur';
      totalSec = Math.max(30, settings.iqamahDurations[fardhuKey] * 60);
    } else if (simulation.phase === 'SHOLAT_QUIET') {
      totalSec = Math.max(30, settings.sholatQuietMinutes * 60);
    }

    const remaining = Math.max(0, totalSec - (elapsedSec % (totalSec + 1)));
    return {
      phase: simulation.phase,
      activePrayer: simTarget,
      nextPrayer: nextUpcoming,
      previousPrayerTime: prevTime,
      countdownSeconds: remaining,
      countdownFormatted: formatCountdown(remaining),
      phaseTotalSeconds: totalSec,
      phaseProgress: totalSec > 0 ? Math.min(1, (totalSec - remaining) / totalSec) : 0,
      isSimulation: true,
    };
  }

  // Real-time synchronized check for active prayer window (ADZAN -> IQAMAH_WAIT -> SHOLAT_QUIET)
  const nowMs = now.getTime();
  for (const entry of schedule.entries) {
    if (entry.key === 'imsak' || entry.key === 'syuruq') {
      // Non-fardhu: subtle 60s visual cue at entry time only
      const startMs = entry.time.getTime();
      const endMs = startMs + 60_000;
      if (nowMs >= startMs && nowMs < endMs) {
        const remaining = Math.ceil((endMs - nowMs) / 1000);
        return {
          phase: 'ADZAN',
          activePrayer: entry,
          nextPrayer: nextUpcoming,
          previousPrayerTime: prevTime,
          countdownSeconds: remaining,
          countdownFormatted: formatCountdown(remaining),
          phaseTotalSeconds: 60,
          phaseProgress: (60 - remaining) / 60,
          isSimulation: false,
        };
      }
      continue;
    }

    const fardhuKey = entry.key as FardhuPrayerKey;
    const adzanStartMs = entry.time.getTime();
    const adzanEndMs = adzanStartMs + settings.adzanDisplaySeconds * 1000;
    const iqamahDurationSec = settings.iqamahDurations[fardhuKey] * 60;
    const iqamahEndMs = adzanEndMs + iqamahDurationSec * 1000;
    const sholatQuietEndMs = iqamahEndMs + settings.sholatQuietMinutes * 60 * 1000;

    if (nowMs >= adzanStartMs && nowMs < adzanEndMs) {
      const remaining = Math.ceil((adzanEndMs - nowMs) / 1000);
      return {
        phase: 'ADZAN',
        activePrayer: entry,
        nextPrayer: nextUpcoming,
        previousPrayerTime: prevTime,
        countdownSeconds: remaining,
        countdownFormatted: formatCountdown(remaining),
        phaseTotalSeconds: settings.adzanDisplaySeconds,
        phaseProgress:
          (settings.adzanDisplaySeconds - remaining) /
          Math.max(1, settings.adzanDisplaySeconds),
        isSimulation: false,
      };
    }

    if (nowMs >= adzanEndMs && nowMs < iqamahEndMs && iqamahDurationSec > 0) {
      const remaining = Math.ceil((iqamahEndMs - nowMs) / 1000);
      return {
        phase: 'IQAMAH_WAIT',
        activePrayer: entry,
        nextPrayer: nextUpcoming,
        previousPrayerTime: prevTime,
        countdownSeconds: remaining,
        countdownFormatted: formatCountdown(remaining),
        phaseTotalSeconds: iqamahDurationSec,
        phaseProgress:
          (iqamahDurationSec - remaining) / Math.max(1, iqamahDurationSec),
        isSimulation: false,
      };
    }

    if (nowMs >= iqamahEndMs && nowMs < sholatQuietEndMs && settings.sholatQuietMinutes > 0) {
      const totalSec = settings.sholatQuietMinutes * 60;
      const remaining = Math.ceil((sholatQuietEndMs - nowMs) / 1000);
      return {
        phase: 'SHOLAT_QUIET',
        activePrayer: entry,
        nextPrayer: nextUpcoming,
        previousPrayerTime: prevTime,
        countdownSeconds: remaining,
        countdownFormatted: formatCountdown(remaining),
        phaseTotalSeconds: totalSec,
        phaseProgress: (totalSec - remaining) / Math.max(1, totalSec),
        isSimulation: false,
      };
    }
  }

  // Check PRE_ADZAN window before next prayer
  const secondsToNext = Math.max(
    0,
    Math.ceil((nextUpcoming.time.getTime() - nowMs) / 1000)
  );
  const preAdzanWindowSec = settings.preAdzanMinutes * 60;

  if (
    settings.preAdzanMinutes > 0 &&
    secondsToNext > 0 &&
    secondsToNext <= preAdzanWindowSec
  ) {
    return {
      phase: 'PRE_ADZAN',
      activePrayer: nextUpcoming,
      nextPrayer: nextUpcoming,
      previousPrayerTime: prevTime,
      countdownSeconds: secondsToNext,
      countdownFormatted: formatCountdown(secondsToNext),
      phaseTotalSeconds: preAdzanWindowSec,
      phaseProgress:
        (preAdzanWindowSec - secondsToNext) / Math.max(1, preAdzanWindowSec),
      isSimulation: false,
    };
  }

  // Default NORMAL phase: tracking countdown to next prayer
  const spanSec = Math.max(
    1,
    Math.floor((nextUpcoming.time.getTime() - prevTime.getTime()) / 1000)
  );
  const elapsedFromPrev = Math.max(
    0,
    Math.floor((nowMs - prevTime.getTime()) / 1000)
  );

  return {
    phase: 'NORMAL',
    activePrayer: nextUpcoming,
    nextPrayer: nextUpcoming,
    previousPrayerTime: prevTime,
    countdownSeconds: secondsToNext,
    countdownFormatted: formatCountdown(secondsToNext),
    phaseTotalSeconds: spanSec,
    phaseProgress: Math.min(1, Math.max(0, elapsedFromPrev / spanSec)),
    isSimulation: false,
  };
}

const HIJRI_MONTHS_ID = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  'Sya’ban',
  'Ramadhan',
  'Syawal',
  'Dzulqa’dah',
  'Dzulhijjah',
];

export function formatGregorianDateId(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatHijriDateId(date: Date, offsetDays: number): string {
  const shifted = new Date(date.getTime() + offsetDays * 86_400_000);
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(shifted);

    const day = parts.find((p) => p.type === 'day')?.value ?? '1';
    const monthNum = Number(parts.find((p) => p.type === 'month')?.value ?? '1');
    const year = parts.find((p) => p.type === 'year')?.value ?? '1448';
    const monthName = HIJRI_MONTHS_ID[(monthNum - 1 + 12) % 12] ?? 'Muharram';
    return `${day} ${monthName} ${year} H`;
  } catch {
    return '1448 H';
  }
}
