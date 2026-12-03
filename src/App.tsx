import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_SETTINGS } from './data/cities';
import { SettingsModal, SettingsTab } from './components/SettingsModal';
import { TvMainDisplay } from './components/TvMainDisplay';
import { VisualAlertOverlay } from './components/VisualAlertOverlay';
import {
  MosqueSettings,
  PrayerKey,
  PrayerPhase,
  SimulationConfig,
} from './types/prayer';
import { playGentleChime } from './utils/audioChime';
import {
  computeDailyPrayerSchedule,
  evaluatePrayerPhase,
  formatTimeShort,
} from './utils/prayerEngine';

const STORAGE_KEY = 'mawaqit_tv_settings_v1';

function loadSavedSettings(): MosqueSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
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
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [settings, setSettings] = useState<MosqueSettings>(loadSavedSettings);
  const [now, setNow] = useState<Date>(() => new Date());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('identitas');
  const [focusPrayer, setFocusPrayer] = useState<PrayerKey | null>(null);
  const [simulation, setSimulation] = useState<SimulationConfig | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const lastChimedPhaseKeyRef = useRef<string>('');

  // Persist settings to localStorage whenever edited
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Synchronized 1-second master clock tick
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const schedule = useMemo(() => {
    return computeDailyPrayerSchedule(now, settings);
    // Recompute daily schedule when date rolls over or calculation settings change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    dayKey,
    settings.latitude,
    settings.longitude,
    settings.calculationMethod,
    settings.madhab,
    settings.adjustments,
    settings.use24Hour,
  ]);

  const phaseState = useMemo(
    () => evaluatePrayerPhase(now, schedule, settings, simulation),
    [now, schedule, settings, simulation]
  );

  // Trigger synchronized audio chime on phase transitions
  useEffect(() => {
    if (!settings.enableChimeAudio) return;
    if (
      phaseState.phase === 'PRE_ADZAN' ||
      phaseState.phase === 'ADZAN' ||
      phaseState.phase === 'IQAMAH_WAIT'
    ) {
      const transitionKey = `${phaseState.phase}:${phaseState.activePrayer.key}:${
        phaseState.isSimulation ? simulation?.startedAtMs : dayKey
      }`;
      if (lastChimedPhaseKeyRef.current !== transitionKey) {
        lastChimedPhaseKeyRef.current = transitionKey;
        if (phaseState.phase === 'PRE_ADZAN') playGentleChime('pre_adzan');
        if (phaseState.phase === 'ADZAN') playGentleChime('adzan');
        if (phaseState.phase === 'IQAMAH_WAIT') playGentleChime('iqamah');
      }
    }
  }, [
    phaseState.phase,
    phaseState.activePrayer.key,
    phaseState.isSimulation,
    simulation?.startedAtMs,
    settings.enableChimeAudio,
    dayKey,
  ]);

  const openSettings = useCallback(
    (tab?: string, prayer?: PrayerKey) => {
      setSettingsTab((tab as SettingsTab) || 'identitas');
      setFocusPrayer(prayer ?? null);
      setSettingsOpen(true);
    },
    []
  );

  const startSimulation = useCallback(
    (phase: Exclude<PrayerPhase, 'NORMAL'>, prayerKey: PrayerKey) => {
      setSettingsOpen(false);
      setSimulation({
        phase,
        prayerKey,
        startedAtMs: Date.now(),
      });
    },
    []
  );

  // Keyboard & Android TV Remote Control shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (simulation) {
          setSimulation(null);
          return;
        }
      }

      if (isTyping) return;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setSettingsOpen((prev) => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        if (simulation) {
          setSimulation(null);
        } else {
          startSimulation('ADZAN', 'dzuhur');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, simulation, toggleFullscreen, startSimulation]);

  const currentTimeFormatted = formatTimeShort(now, settings.use24Hour);

  return (
    <>
      <TvMainDisplay
        now={now}
        settings={settings}
        schedule={schedule}
        phaseState={phaseState}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        onOpenSettings={openSettings}
        onTriggerTestAlert={() => startSimulation('ADZAN', 'dzuhur')}
      />

      <VisualAlertOverlay
        phaseState={phaseState}
        mosqueName={settings.mosqueName}
        currentTimeFormatted={currentTimeFormatted}
        enableChimeAudio={settings.enableChimeAudio}
        onStopSimulation={() => setSimulation(null)}
        onSwitchSimulationPhase={(phase) =>
          setSimulation((prev) => ({
            phase,
            prayerKey: prev?.prayerKey ?? 'dzuhur',
            startedAtMs: Date.now(),
          }))
        }
        onToggleAudio={() =>
          setSettings((prev) => ({
            ...prev,
            enableChimeAudio: !prev.enableChimeAudio,
          }))
        }
      />

      <SettingsModal
        isOpen={settingsOpen}
        initialTab={settingsTab}
        focusPrayer={focusPrayer}
        settings={settings}
        schedule={schedule}
        onUpdateSettings={setSettings}
        onClose={() => setSettingsOpen(false)}
        onStartSimulation={startSimulation}
        onResetDefaults={() => setSettings(DEFAULT_SETTINGS)}
      />
    </>
  );
}
