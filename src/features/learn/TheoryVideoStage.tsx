import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Gauge,
  Zap,
  ShieldAlert,
  CarFront,
  Activity,
  ExternalLink,
} from 'lucide-react';
import type { TheoreticalLesson } from '@core/data/theoreticalLessons';
import { VideoWebView } from '@shared/ui';
import posterEngine from '../../assets/images/theory_engine_bay_poster_1795184807750.jpg';
import posterFaults from '../../assets/images/theory_faults_poster_1795184807917.jpg';
import posterBrakes from '../../assets/images/theory_brakes_cooling_poster_1795184807581.jpg';
import posterMoroor from '../../assets/images/theory_moroor_signs_poster_1795184807842.jpg';

const POSTER_BY_KEY: Record<string, string> = {
  engine: posterEngine,
  faults: posterFaults,
  brakes: posterBrakes,
  moroor: posterMoroor,
};

interface TheoryVideoStageProps {
  lesson: TheoreticalLesson;
  isRtl: boolean;
  selectedPartId: string;
  onSelectPart: (partId: string) => void;
  onLessonWatchedComplete?: (lessonId: string) => void;
  autoStart?: boolean;
  variant?: 'default' | 'reel';
}

type IgnitionState = 'OFF' | 'ACC' | 'CRANK' | 'RUN';

export const TheoryVideoStage: React.FC<TheoryVideoStageProps> = ({
  lesson,
  isRtl,
  selectedPartId,
  onSelectPart,
  onLessonWatchedComplete,
  autoStart = false,
  variant = 'default',
}) => {
  const activeVideoUrl = (isRtl ? lesson.videoUrlAr || lesson.videoUrl : lesson.videoUrl || lesson.videoUrlAr) || '';
  const hasExternalVideo = Boolean(activeVideoUrl.trim());

  const [isPlaying, setIsPlaying] = useState(Boolean(autoStart));
  const [hasActivatedStage, setHasActivatedStage] = useState(Boolean(autoStart));
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5>(1);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [ignitionMode, setIgnitionMode] = useState<IgnitionState | null>(null);
  const [absMode, setAbsMode] = useState<'abs_on' | 'abs_off'>('abs_on');
  const [brakePressed, setBrakePressed] = useState(true);
  const [tick, setTick] = useState(0);
  const [stageViewMode, setStageViewMode] = useState<'webview' | 'simulation'>(
    hasExternalVideo ? 'webview' : 'simulation'
  );

  const completedReportedRef = useRef<string | null>(null);
  const lastSpokenChapterRef = useRef<string | null>(null);

  const resolvedPosterUrl =
    (lesson.posterKey ? POSTER_BY_KEY[lesson.posterKey] : undefined) || lesson.posterUrl;

  // Reset timeline & default to external YouTube poster view when switching lessons
  useEffect(() => {
    setIsPlaying(Boolean(autoStart));
    setHasActivatedStage(Boolean(autoStart));
    setCurrentTime(0);
    setIgnitionMode(null);
    setStageViewMode(hasExternalVideo ? 'webview' : 'simulation');
    lastSpokenChapterRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [lesson.id, autoStart, hasExternalVideo]);

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Playback timer + visual animation tick (runs ONLY after user activates stage — 0% idle overhead)
  useEffect(() => {
    if (!hasActivatedStage && !isPlaying) return;
    const intervalMs = 60;
    const timer = setInterval(() => {
      setTick((t) => (t + 1) % 36000);
      if (isPlaying) {
        setCurrentTime((prev) => {
          const next = prev + (intervalMs / 1000) * playbackRate;
          if (next >= lesson.durationSec) {
            setIsPlaying(false);
            if (completedReportedRef.current !== lesson.id) {
              completedReportedRef.current = lesson.id;
              onLessonWatchedComplete?.(lesson.id);
            }
            return lesson.durationSec;
          }
          return next;
        });
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [hasActivatedStage, isPlaying, playbackRate, lesson.durationSec, lesson.id, onLessonWatchedComplete]);

  // Resolve active chapter based on timeline
  const activeChapter =
    lesson.chapters.find((c) => currentTime >= c.startSec && currentTime < c.endSec) ||
    lesson.chapters[lesson.chapters.length - 1];

  // Auto-highlight the chapter's part while playing
  useEffect(() => {
    if (isPlaying && activeChapter?.highlightPartId) {
      onSelectPart(activeChapter.highlightPartId);
    }
  }, [isPlaying, activeChapter?.id]);

  // Optional Voiceover narration on chapter transitions
  useEffect(() => {
    if (!voiceEnabled || !isPlaying || !activeChapter) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (lastSpokenChapterRef.current === activeChapter.id) return;

    lastSpokenChapterRef.current = activeChapter.id;
    try {
      window.speechSynthesis.cancel();
      const text = isRtl ? activeChapter.captionAr : activeChapter.captionEn;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = isRtl ? 'ar-EG' : 'en-US';
      utter.rate = playbackRate === 1.5 ? 1.15 : 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors on restricted webviews
    }
  }, [voiceEnabled, isPlaying, activeChapter?.id, isRtl, playbackRate]);

  useEffect(() => {
    if (!voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [voiceEnabled]);


  const formatTime = (sec: number) => {
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Derive stage mode for electrical circuit
  const derivedIgnition: IgnitionState = (() => {
    if (ignitionMode) return ignitionMode;
    if (currentTime < 13) return 'ACC';
    if (currentTime < 26) return 'CRANK';
    return 'RUN';
  })();

  const phase = tick * 0.14;
  const pistonOffset1 = Math.sin(phase) * 9;
  const pistonOffset2 = Math.sin(phase + Math.PI) * 9;
  const dashOffset = -(tick * 2.2) % 40;
  const fanAngle = (tick * 12) % 360;

  return (
    <div
      data-testid="theory-video-stage"
      className={`${
        variant === 'reel'
          ? 'rounded-2xl bg-[#0A1230] border border-[#1E2A5E]'
          : 'rounded-3xl bg-[#0A1230] border border-[#1E2A5E] shadow-lg'
      } overflow-hidden text-white`}
    >
      {/* Top Theater Metadata Bar */}
      <div className="px-4 py-2.5 bg-[#0D163A] border-b border-[#1E2A5E] flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              stageViewMode === 'webview'
                ? 'bg-[#FF3B30]'
                : isPlaying
                ? 'bg-emerald-400 animate-pulse'
                : 'bg-[#9DB7FF]'
            }`}
          />
          <span className="font-bold text-white truncate">
            {isRtl ? lesson.titleAr : lesson.titleEn}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {hasExternalVideo && (
            <div className="flex items-center gap-1 bg-[#060B20] p-0.5 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setStageViewMode('webview');
                  setIsPlaying(false);
                }}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                  stageViewMode === 'webview'
                    ? 'bg-[#FF0000] text-white shadow-xs'
                    : 'text-[#9DB7FF] hover:text-white'
                }`}
              >
                <Play className="w-3 h-3" />
                <span>{isRtl ? 'فيديو يوتيوب' : 'YouTube Video'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStageViewMode('simulation');
                  setHasActivatedStage(true);
                }}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                  stageViewMode === 'simulation'
                    ? 'bg-[#0044FC] text-white shadow-xs'
                    : 'text-[#9DB7FF] hover:text-white'
                }`}
              >
                <Activity className="w-3 h-3 text-[#FFB547]" />
                <span>{isRtl ? 'الشرح التفاعلي' : 'Diagram'}</span>
              </button>
            </div>
          )}
          <span className="font-mono tabular-nums text-[11px] text-[#9DB7FF]">
            {stageViewMode === 'simulation'
              ? `${formatTime(currentTime)} / ${formatTime(lesson.durationSec)}`
              : lesson.durationLabel}
          </span>
        </div>
      </div>

      {/* Interactive Viewport (External YouTube Poster Card -> Secondary Interactive Diagram) */}
      <div className={`relative bg-gradient-to-b from-[#0A1230] via-[#101A42] to-[#0A1230] ${variant === 'reel' ? 'p-2.5 sm:p-3' : 'p-3 sm:p-4'}`}>
        <div className={`w-full ${variant === 'reel' ? 'aspect-[16/10] sm:aspect-[16/9]' : 'aspect-[16/9] max-h-[300px]'} mx-auto relative rounded-2xl overflow-hidden bg-[#060B20] border border-white/10`}>
          {stageViewMode === 'webview' && hasExternalVideo ? (
            <VideoWebView
              src={activeVideoUrl}
              title={isRtl ? lesson.titleAr : lesson.titleEn}
              subtitle={isRtl ? lesson.levelAr : lesson.levelEn}
              poster={resolvedPosterUrl}
              aspectRatio="auto"
              className="w-full h-full border-0 rounded-2xl"
              isRtl={isRtl}
              onExternalLaunch={() => {
                if (completedReportedRef.current !== lesson.id) {
                  completedReportedRef.current = lesson.id;
                }
                onLessonWatchedComplete?.(lesson.id);
              }}
            />
          ) : (
          <>
          {/* Scene 0: Common Car Faults & Breakdown Diagnostics */}
          {lesson.sceneId === 'faults_diagnostics' && (() => {
            const activeFault =
              ['fault_dead_battery', 'fault_overheat', 'fault_oil_pressure', 'fault_tire_abs'].includes(
                selectedPartId
              )
                ? selectedPartId
                : 'fault_dead_battery';
            const alertBlink = tick % 12 < 7;
            return (
              <svg viewBox="0 0 640 340" className="w-full h-full select-none">
                <rect width="640" height="340" rx="16" fill="#020617" />
                {[
                  { id: 'fault_dead_battery', labelEn: 'BATTERY 11.4V', labelAr: 'ضعف البطارية', x: 30, color: '#f59e0b' },
                  { id: 'fault_overheat', labelEn: 'OVERHEAT 112°C', labelAr: 'سخونة الموتور', x: 180, color: '#ef4444' },
                  { id: 'fault_oil_pressure', labelEn: 'OIL PRESSURE', labelAr: 'لمبة الزيت', x: 330, color: '#ef4444' },
                  { id: 'fault_tire_abs', labelEn: 'FLAT TIRE / ABS', labelAr: 'الإطارات والفرامل', x: 480, color: '#38bdf8' },
                ].map((tab) => {
                  const sel = activeFault === tab.id;
                  return (
                    <g key={tab.id} onClick={() => onSelectPart(tab.id)} className="cursor-pointer">
                      <rect
                        x={tab.x}
                        y="22"
                        width="134"
                        height="44"
                        rx="10"
                        fill={sel ? '#1e293b' : '#0f172a'}
                        stroke={sel ? tab.color : '#334155'}
                        strokeWidth={sel ? '2.5' : '1.5'}
                      />
                      <text
                        x={tab.x + 67}
                        y="48"
                        textAnchor="middle"
                        fill={sel ? '#f8fafc' : '#94a3b8'}
                        fontSize="10.5"
                        fontWeight="800"
                      >
                        {isRtl ? tab.labelAr : tab.labelEn}
                      </text>
                    </g>
                  );
                })}

                {activeFault === 'fault_dead_battery' && (
                  <g>
                    <rect x="60" y="96" width="210" height="175" rx="16" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
                    <text x="165" y="138" textAnchor="middle" fill={alertBlink ? '#fbbf24' : '#f59e0b'} fontSize="28" fontWeight="900">11.4 V</text>
                    <text x="165" y="168" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="700">
                      {isRtl ? 'تكتكة عند التدوير -> بطارية ضعيفة' : 'CLICKING SOUND = WEAK BATTERY'}
                    </text>
                    <rect x="86" y="196" width="158" height="44" rx="10" fill="#1e293b" stroke="#475569" />
                    <text x="165" y="222" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="800">
                      {isRtl ? 'وصل (+) أحمر بالأحمر ثم (-) بجسم المحرك' : 'JUMP: + TO + THEN - TO ENGINE GROUND'}
                    </text>

                    <rect x="308" y="96" width="272" height="175" rx="16" fill="#0f172a" stroke="#475569" strokeWidth="2" />
                    <text x="444" y="132" textAnchor="middle" fill="#93c5fd" fontSize="12" fontWeight="800">
                      {isRtl ? 'بطارية أم دينامو؟' : 'BATTERY VS ALTERNATOR'}
                    </text>
                    <text x="444" y="170" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
                      {isRtl ? '١- صعوبة تشغيل صباحاً = بطارية' : '1. Won’t crank on start = Battery / Terminals'}
                    </text>
                    <text x="444" y="205" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="700">
                      {isRtl ? '٢- إضاءة اللمبة أثناء السير = عطل دينامو' : '2. Red light while driving = Alternator / Belt'}
                    </text>
                  </g>
                )}

                {activeFault === 'fault_overheat' && (
                  <g>
                    <rect x="64" y="96" width="220" height="175" rx="16" fill="#0f172a" stroke="#ef4444" strokeWidth="2.5" />
                    <circle cx="174" cy="176" r="56" fill="#1e293b" stroke="#475569" strokeWidth="4" />
                    <path d="M 134 150 A 56 56 0 0 1 214 150" fill="none" stroke="#ef4444" strokeWidth="8" />
                    <line x1="174" y1="176" x2="210" y2="142" stroke="#f87171" strokeWidth="4" strokeLinecap="round" />
                    <text x="174" y="216" textAnchor="middle" fill={alertBlink ? '#f87171' : '#ef4444'} fontSize="14" fontWeight="900">
                      {isRtl ? '١١٢° م خطر' : '112°C RED'}
                    </text>

                    <rect x="308" y="96" width="272" height="175" rx="16" fill="#0f172a" stroke="#ef4444" strokeWidth="2" />
                    <text x="444" y="132" textAnchor="middle" fill="#fca5a5" fontSize="12" fontWeight="900">
                      {isRtl ? 'خطوات الإنقاذ الآمنة عند السخونة:' : 'SAFE OVERHEAT RECOVERY'}
                    </text>
                    <text x="444" y="166" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
                      {isRtl ? '١- افصل التكييف واركن بأمان وأطفئ الموتور' : '1. Turn AC OFF · Pull Over · Engine OFF'}
                    </text>
                    <text x="444" y="198" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="800">
                      {isRtl ? '٢- ممنوع فتح غطاء الردياتير وهو ساخن!' : '2. NEVER open hot radiator cap (steam burns!)'}
                    </text>
                    <text x="444" y="230" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="700">
                      {isRtl ? '٣- انتظر ٣٠ دقيقة قبل تزويد سائل التبريد' : '3. Wait 30 min cool-down before topping coolant'}
                    </text>
                  </g>
                )}

                {activeFault === 'fault_oil_pressure' && (
                  <g>
                    <rect x="64" y="96" width="512" height="175" rx="16" fill="#0f172a" stroke="#ef4444" strokeWidth="2.5" />
                    <circle cx="164" cy="184" r="46" fill="#ef4444" opacity={alertBlink ? 0.28 : 0.1} />
                    <text x="164" y="190" textAnchor="middle" fill="#ef4444" fontSize="22" fontWeight="900">
                      {isRtl ? 'زيت' : 'OIL'}
                    </text>
                    <text x="392" y="142" textAnchor="middle" fill="#fca5a5" fontSize="13" fontWeight="900">
                      {isRtl ? 'تحذير أحمر: توقف وأطفئ المحرك خلال ١٠ ثوانٍ!' : 'CRITICAL RED ALERT: STOP & SHUT OFF ENGINE'}
                    </text>
                    <text x="392" y="182" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700">
                      {isRtl ? 'استمرار السير يدمر السبيكة والمحرك بالكامل' : 'Driving with zero oil pressure destroys engine bearings'}
                    </text>
                    <text x="392" y="218" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="700">
                      {isRtl ? 'افحص مقاس الزيت وأسفل السيارة لأي تسريب' : 'Check dipstick level & under-car oil leak once parked'}
                    </text>
                  </g>
                )}

                {activeFault === 'fault_tire_abs' && (
                  <g>
                    <rect x="64" y="96" width="512" height="175" rx="16" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
                    <circle cx="164" cy="184" r="42" fill="#1e293b" stroke="#38bdf8" strokeWidth="6" strokeDasharray="16 6" />
                    <text x="164" y="189" textAnchor="middle" fill="#7dd3fc" fontSize="13" fontWeight="900">
                      {isRtl ? 'إطار · ضغط' : 'ABS · PSI'}
                    </text>
                    <text x="392" y="142" textAnchor="middle" fill="#7dd3fc" fontSize="13" fontWeight="900">
                      {isRtl ? 'تصرف بنشر الإطار على الطريق السريع:' : 'HIGHWAY TIRE BLOWOUT PROTOCOL'}
                    </text>
                    <text x="392" y="180" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700">
                      {isRtl ? 'ثبّت الدريكسيون بكلتا يديك · ارفع عن البنزين تدريجياً' : 'Grip wheel straight · Ease off gas gradually'}
                    </text>
                    <text x="392" y="216" textAnchor="middle" fill="#fca5a5" fontSize="11.5" fontWeight="800">
                      {isRtl ? 'لا تكبس فرامل فجأة ولا ترفع فرامل اليد على سرعة!' : 'Do NOT slam brakes or pull handbrake at speed'}
                    </text>
                  </g>
                )}
              </svg>
            );
          })()}

          {/* Scene 1: Engine Bay Mechanical Parts */}
          {lesson.sceneId === 'engine_bay' && (
            <svg viewBox="0 0 640 340" className="w-full h-full select-none">
              <defs>
                <pattern id="techGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1e293b" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="640" height="340" rx="16" fill="url(#techGrid)" />
              <rect x="28" y="24" width="584" height="292" rx="18" fill="none" stroke="#334155" strokeDasharray="6 4" />

              {/* Engine Block & Animated Pistons */}
              <g
                onClick={() => onSelectPart('engine_block')}
                className="cursor-pointer"
              >
                <rect
                  x="70"
                  y="65"
                  width="210"
                  height="185"
                  rx="16"
                  fill="#0f172a"
                  stroke={selectedPartId === 'engine_block' ? '#38bdf8' : '#475569'}
                  strokeWidth={selectedPartId === 'engine_block' ? '3' : '2'}
                />
                <text x="175" y="90" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">
                  {isRtl ? 'كتلة المحرك والبساتم' : '4-CYLINDER ENGINE BLOCK'}
                </text>
                {[0, 1, 2, 3].map((idx) => {
                  const cx = 92 + idx * 44;
                  const dy = idx % 2 === 0 ? pistonOffset1 : pistonOffset2;
                  const firing = Math.sin(phase + idx * 1.5) > 0.72;
                  return (
                    <g key={idx}>
                      <rect x={cx} y="106" width="32" height="92" rx="6" fill="#1e293b" stroke="#334155" />
                      {firing && <circle cx={cx + 16} cy="116" r="7" fill="#f97316" opacity="0.85" />}
                      <rect
                        x={cx + 3}
                        y={132 + dy}
                        width="26"
                        height="26"
                        rx="4"
                        fill="#38bdf8"
                      />
                      <line
                        x1={cx + 16}
                        y1={158 + dy}
                        x2={cx + 16}
                        y2="215"
                        stroke="#94a3b8"
                        strokeWidth="4"
                      />
                    </g>
                  );
                })}
                <rect x="86" y="212" width="178" height="22" rx="11" fill="#334155" />
              </g>

              {/* Oil Dipstick */}
              <g
                onClick={() => onSelectPart('oil_dipstick')}
                className="cursor-pointer"
              >
                <rect
                  x="306"
                  y="65"
                  width="115"
                  height="112"
                  rx="14"
                  fill="#0f172a"
                  stroke={selectedPartId === 'oil_dipstick' ? '#f59e0b' : '#475569'}
                  strokeWidth={selectedPartId === 'oil_dipstick' ? '3' : '2'}
                />
                <circle cx="363" cy="96" r="11" fill="none" stroke="#f59e0b" strokeWidth="4" />
                <line x1="363" y1="107" x2="363" y2="162" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
                <rect x="358" y="142" width="10" height="16" rx="2" fill="#f59e0b" />
                <text x="363" y="170" textAnchor="middle" fill="#fcd34d" fontSize="11" fontWeight="700">
                  {isRtl ? 'مقاس الزيت أدنى/أقصى' : 'OIL DIPSTICK'}
                </text>
              </g>

              {/* Serpentine Belt */}
              <g
                onClick={() => onSelectPart('serpentine_belt')}
                className="cursor-pointer"
              >
                <rect
                  x="306"
                  y="190"
                  width="115"
                  height="100"
                  rx="14"
                  fill="#0f172a"
                  stroke={selectedPartId === 'serpentine_belt' ? '#34d399' : '#475569'}
                  strokeWidth={selectedPartId === 'serpentine_belt' ? '3' : '2'}
                />
                <circle cx="340" cy="235" r="16" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
                <circle cx="390" cy="235" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
                <rect
                  x="324"
                  y="218"
                  width="80"
                  height="34"
                  rx="17"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="3"
                  strokeDasharray="8 6"
                  strokeDashoffset={dashOffset}
                />
                <text x="363" y="280" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="700">
                  {isRtl ? 'سير المجموعة' : 'SERPENTINE BELT'}
                </text>
              </g>

              {/* Air Filter & Reservoirs */}
              <g
                onClick={() => onSelectPart('air_filter')}
                className="cursor-pointer"
              >
                <rect
                  x="442"
                  y="65"
                  width="148"
                  height="225"
                  rx="14"
                  fill="#0f172a"
                  stroke={selectedPartId === 'air_filter' ? '#60a5fa' : '#475569'}
                  strokeWidth={selectedPartId === 'air_filter' ? '3' : '2'}
                />
                <rect x="462" y="88" width="108" height="72" rx="10" fill="#1e293b" stroke="#60a5fa" />
                {[0, 1, 2, 3, 4].map((rib) => (
                  <line
                    key={rib}
                    x1={474 + rib * 20}
                    y1="96"
                    x2={474 + rib * 20}
                    y2="152"
                    stroke="#38bdf8"
                    strokeWidth="2"
                  />
                ))}
                <text x="516" y="176" textAnchor="middle" fill="#93c5fd" fontSize="11" fontWeight="700">
                  {isRtl ? 'فلتر الهواء' : 'AIR INTAKE FILTER'}
                </text>

                <rect x="466" y="198" width="42" height="58" rx="8" fill="#1e293b" stroke="#fbbf24" />
                <rect x="470" y="226" width="34" height="26" rx="4" fill="#f59e0b" opacity="0.65" />
                <text x="487" y="274" textAnchor="middle" fill="#fde68a" fontSize="9" fontWeight="700">
                  {isRtl ? 'باكم' : 'BRAKE'}
                </text>

                <rect x="524" y="198" width="42" height="58" rx="8" fill="#1e293b" stroke="#38bdf8" />
                <rect x="528" y="218" width="34" height="34" rx="4" fill="#0ea5e9" opacity="0.7" />
                <text x="545" y="274" textAnchor="middle" fill="#bae6fd" fontSize="9" fontWeight="700">
                  {isRtl ? 'مساحات' : 'WASHER'}
                </text>
              </g>
            </svg>
          )}

          {/* Scene 2: Car Electrical Circuit */}
          {lesson.sceneId === 'electrical_circuit' && (
            <svg viewBox="0 0 640 340" className="w-full h-full select-none">
              <rect width="640" height="340" rx="16" fill="#020617" />

              {/* Animated Wire Paths */}
              {/* Battery -> Fuse Box (Always live in ACC/CRANK/RUN) */}
              <path
                d="M 190 120 L 295 120"
                fill="none"
                stroke={derivedIgnition !== 'OFF' ? '#38bdf8' : '#334155'}
                strokeWidth="4"
                strokeDasharray="8 6"
                strokeDashoffset={derivedIgnition !== 'OFF' ? dashOffset : 0}
              />
              {/* Battery -> Starter Motor (Active during CRANK) */}
              <path
                d="M 130 185 L 130 245 L 250 245"
                fill="none"
                stroke={derivedIgnition === 'CRANK' ? '#f59e0b' : '#334155'}
                strokeWidth={derivedIgnition === 'CRANK' ? '6' : '3'}
                strokeDasharray="10 6"
                strokeDashoffset={derivedIgnition === 'CRANK' ? dashOffset * 1.5 : 0}
              />
              {/* Alternator -> Battery Recharge (Active during RUN) */}
              <path
                d="M 465 245 L 555 245 L 555 62 L 130 62 L 130 85"
                fill="none"
                stroke={derivedIgnition === 'RUN' ? '#34d399' : '#334155'}
                strokeWidth="4"
                strokeDasharray="8 6"
                strokeDashoffset={derivedIgnition === 'RUN' ? dashOffset : 0}
              />

              {/* 12V Battery */}
              <g onClick={() => onSelectPart('battery_12v')} className="cursor-pointer">
                <rect
                  x="60"
                  y="85"
                  width="135"
                  height="100"
                  rx="14"
                  fill="#0f172a"
                  stroke={selectedPartId === 'battery_12v' ? '#38bdf8' : '#475569'}
                  strokeWidth={selectedPartId === 'battery_12v' ? '3' : '2'}
                />
                <rect x="82" y="75" width="22" height="10" rx="2" fill="#ef4444" />
                <rect x="150" y="75" width="22" height="10" rx="2" fill="#64748b" />
                <text x="93" y="108" textAnchor="middle" fill="#fca5a5" fontSize="14" fontWeight="900">+</text>
                <text x="161" y="108" textAnchor="middle" fill="#cbd5e1" fontSize="14" fontWeight="900">-</text>
                <text x="128" y="135" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">
                  {isRtl
                    ? derivedIgnition === 'RUN'
                      ? '١٤.٢ فولت شحن'
                      : derivedIgnition === 'CRANK'
                      ? '١٠.٨ فولت سحب'
                      : '١٢.٦ فولت مستمر'
                    : derivedIgnition === 'RUN'
                    ? '14.2V CHG'
                    : derivedIgnition === 'CRANK'
                    ? '10.8V LOAD'
                    : '12.6V DC'}
                </text>
                <text x="128" y="162" textAnchor="middle" fill="#93c5fd" fontSize="11" fontWeight="700">
                  {isRtl ? 'البطارية ١٢ فولت' : '12V BATTERY'}
                </text>
              </g>

              {/* Fuse & Relay Box */}
              <g onClick={() => onSelectPart('fuse_box')} className="cursor-pointer">
                <rect
                  x="295"
                  y="75"
                  width="200"
                  height="105"
                  rx="14"
                  fill="#0f172a"
                  stroke={selectedPartId === 'fuse_box' ? '#60a5fa' : '#475569'}
                  strokeWidth={selectedPartId === 'fuse_box' ? '3' : '2'}
                />
                {[
                  { label: '15A', color: '#3b82f6' },
                  { label: '20A', color: '#eab308' },
                  { label: '10A', color: '#ef4444' },
                  { label: '30A', color: '#22c55e' },
                ].map((f, i) => (
                  <g key={f.label}>
                    <rect
                      x={315 + i * 42}
                      y="96"
                      width="32"
                      height="44"
                      rx="6"
                      fill="#1e293b"
                      stroke={derivedIgnition !== 'OFF' ? f.color : '#334155'}
                      strokeWidth="2"
                    />
                    <text
                      x={331 + i * 42}
                      y="123"
                      textAnchor="middle"
                      fill={derivedIgnition !== 'OFF' ? '#f8fafc' : '#64748b'}
                      fontSize="10"
                      fontWeight="800"
                    >
                      {f.label}
                    </text>
                  </g>
                ))}
                <text x="395" y="164" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
                  {isRtl ? 'علبة الفيوزات والكتاوت' : 'FUSE & RELAY BOX'}
                </text>
              </g>

              {/* Starter Motor */}
              <g onClick={() => onSelectPart('starter_motor')} className="cursor-pointer">
                <rect
                  x="210"
                  y="208"
                  width="155"
                  height="86"
                  rx="14"
                  fill="#0f172a"
                  stroke={selectedPartId === 'starter_motor' ? '#f59e0b' : '#475569'}
                  strokeWidth={selectedPartId === 'starter_motor' ? '3' : '2'}
                />
                <circle
                  cx="252"
                  cy="248"
                  r="18"
                  fill="#1e293b"
                  stroke={derivedIgnition === 'CRANK' ? '#f59e0b' : '#64748b'}
                  strokeWidth="3"
                />
                <text x="308" y="246" textAnchor="middle" fill="#fde68a" fontSize="12" fontWeight="800">
                  {derivedIgnition === 'CRANK' ? (isRtl ? 'يدور الآن' : 'CRANKING') : isRtl ? 'خامل' : 'IDLE'}
                </text>
                <text x="288" y="278" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
                  {isRtl ? 'بادئ الحركة (المارش)' : 'STARTER MOTOR'}
                </text>
              </g>

              {/* Alternator */}
              <g onClick={() => onSelectPart('alternator')} className="cursor-pointer">
                <rect
                  x="410"
                  y="208"
                  width="175"
                  height="86"
                  rx="14"
                  fill="#0f172a"
                  stroke={selectedPartId === 'alternator' ? '#34d399' : '#475569'}
                  strokeWidth={selectedPartId === 'alternator' ? '3' : '2'}
                />
                <g transform={`translate(450, 248) rotate(${derivedIgnition === 'RUN' ? fanAngle : 0})`}>
                  <circle r="18" fill="#1e293b" stroke="#34d399" strokeWidth="2.5" />
                  <line x1="-12" y1="0" x2="12" y2="0" stroke="#34d399" strokeWidth="2.5" />
                  <line x1="0" y1="-12" x2="0" y2="12" stroke="#34d399" strokeWidth="2.5" />
                </g>
                <text x="524" y="246" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="800">
                  {isRtl ? (derivedIgnition === 'RUN' ? '+١٤.٢ فولت' : '٠.٠ فولت') : derivedIgnition === 'RUN' ? '+14.2V' : '0.0V'}
                </text>
                <text x="498" y="278" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
                  {isRtl ? 'المولد (الدينامو)' : 'ALTERNATOR'}
                </text>
              </g>
            </svg>
          )}

          {/* Scene 3: Cooling System */}
          {lesson.sceneId === 'cooling_system' && (
            <svg viewBox="0 0 640 340" className="w-full h-full select-none">
              <rect width="640" height="340" rx="16" fill="#020617" />
              {/* Hot Top Hose */}
              <path
                d="M 225 110 L 390 110"
                fill="none"
                stroke="#f97316"
                strokeWidth="7"
                strokeDasharray="10 6"
                strokeDashoffset={dashOffset}
              />
              {/* Cooled Bottom Hose */}
              <path
                d="M 390 235 L 225 235"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="7"
                strokeDasharray="10 6"
                strokeDashoffset={dashOffset}
              />

              {/* Engine & Thermostat */}
              <g onClick={() => onSelectPart('thermostat')} className="cursor-pointer">
                <rect
                  x="60"
                  y="78"
                  width="165"
                  height="190"
                  rx="16"
                  fill="#0f172a"
                  stroke={selectedPartId === 'thermostat' ? '#f97316' : '#475569'}
                  strokeWidth={selectedPartId === 'thermostat' ? '3' : '2'}
                />
                <text x="142" y="135" textAnchor="middle" fill="#fb923c" fontSize="22" fontWeight="900">90°C</text>
                <text x="142" y="164" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
                  {isRtl ? 'المحرك + الثرموستات' : 'ENGINE & THERMOSTAT'}
                </text>
                <rect x="92" y="185" width="100" height="36" rx="8" fill="#1e293b" stroke="#38bdf8" />
                <text x="142" y="207" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="700">
                  {isRtl ? 'طرمبة المياه' : 'WATER PUMP'}
                </text>
              </g>

              {/* Radiator & Electric Fan */}
              <g onClick={() => onSelectPart('radiator')} className="cursor-pointer">
                <rect
                  x="390"
                  y="70"
                  width="110"
                  height="204"
                  rx="14"
                  fill="#0f172a"
                  stroke={selectedPartId === 'radiator' ? '#38bdf8' : '#475569'}
                  strokeWidth={selectedPartId === 'radiator' ? '3' : '2'}
                />
                {[0, 1, 2, 3, 4, 5].map((row) => (
                  <line
                    key={row}
                    x1="404"
                    y1={92 + row * 24}
                    x2="486"
                    y2={92 + row * 24}
                    stroke="#0284c7"
                    strokeWidth="3"
                  />
                ))}
                <text x="445" y="258" textAnchor="middle" fill="#93c5fd" fontSize="11" fontWeight="700">
                  {isRtl ? 'الردياتير' : 'RADIATOR'}
                </text>
              </g>

              <g onClick={() => onSelectPart('cooling_fan')} className="cursor-pointer">
                <g transform={`translate(445, 155) rotate(${fanAngle})`}>
                  <circle r="32" fill="#0f172a" stroke={selectedPartId === 'cooling_fan' ? '#34d399' : '#64748b'} strokeWidth="2.5" opacity="0.88" />
                  <line x1="-24" y1="0" x2="24" y2="0" stroke="#34d399" strokeWidth="5" strokeLinecap="round" />
                  <line x1="0" y1="-24" x2="0" y2="24" stroke="#34d399" strokeWidth="5" strokeLinecap="round" />
                </g>
              </g>

              {/* Overflow Qerba Tank */}
              <g onClick={() => onSelectPart('overflow_tank')} className="cursor-pointer">
                <rect
                  x="522"
                  y="112"
                  width="82"
                  height="128"
                  rx="12"
                  fill="#0f172a"
                  stroke={selectedPartId === 'overflow_tank' ? '#34d399' : '#475569'}
                  strokeWidth={selectedPartId === 'overflow_tank' ? '3' : '2'}
                />
                <rect x="534" y="156" width="58" height="62" rx="6" fill="#10b981" opacity="0.6" />
                <text x="563" y="142" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="700">
                  {isRtl ? 'أقصى' : 'MAX'}
                </text>
                <text x="563" y="262" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700">
                  {isRtl ? 'قربة المياه' : 'COOLANT TANK'}
                </text>
              </g>
            </svg>
          )}

          {/* Scene 4: Brakes, ABS & Tires */}
          {lesson.sceneId === 'braking_tires' && (
            <svg viewBox="0 0 640 340" className="w-full h-full select-none">
              <rect width="640" height="340" rx="16" fill="#020617" />
              {/* Hydraulic Line */}
              <path
                d="M 205 165 L 315 165"
                fill="none"
                stroke={brakePressed ? '#ef4444' : '#334155'}
                strokeWidth={brakePressed ? '6' : '3'}
                strokeDasharray="10 6"
                strokeDashoffset={brakePressed ? dashOffset : 0}
              />

              {/* Vacuum Booster & Master Cylinder */}
              <g onClick={() => onSelectPart('brake_booster')} className="cursor-pointer">
                <rect
                  x="55"
                  y="90"
                  width="150"
                  height="155"
                  rx="16"
                  fill="#0f172a"
                  stroke={selectedPartId === 'brake_booster' ? '#f87171' : '#475569'}
                  strokeWidth={selectedPartId === 'brake_booster' ? '3' : '2'}
                />
                <circle cx="130" cy="155" r="34" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
                <text x="130" y="160" textAnchor="middle" fill="#f87171" fontSize="12" fontWeight="800">
                  {isRtl ? (brakePressed ? 'ضغط عالٍ' : 'جاهز') : brakePressed ? 'HIGH PSI' : 'READY'}
                </text>
                <text x="130" y="228" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
                  {isRtl ? 'الباكم والماستر' : 'BOOSTER & MASTER'}
                </text>
              </g>

              {/* Disc Rotor, Caliper & ABS */}
              <g onClick={() => onSelectPart('disc_caliper')} className="cursor-pointer">
                <rect
                  x="275"
                  y="70"
                  width="190"
                  height="196"
                  rx="16"
                  fill="#0f172a"
                  stroke={selectedPartId === 'disc_caliper' ? '#38bdf8' : '#475569'}
                  strokeWidth={selectedPartId === 'disc_caliper' ? '3' : '2'}
                />
                <g transform={`translate(362, 160) rotate(${brakePressed && absMode === 'abs_off' ? 0 : fanAngle * 0.4})`}>
                  <circle r="52" fill="#1e293b" stroke="#94a3b8" strokeWidth="6" />
                  <circle r="22" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
                </g>
                {/* Red Caliper Clamp */}
                <path
                  d={
                    brakePressed && absMode === 'abs_on' && tick % 6 < 3
                      ? 'M 398 118 L 430 118 L 430 198 L 398 198 Z'
                      : 'M 402 118 L 434 118 L 434 198 L 402 198 Z'
                  }
                  fill="#dc2626"
                  stroke="#fca5a5"
                />
                <text x="370" y="250" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">
                  {absMode === 'abs_on'
                    ? isRtl ? 'مانع انغلاق نبضي (توجيه متاح)' : 'ABS PULSE ACTIVE'
                    : isRtl ? 'انغلاق كامل (انزلاق!)' : 'WHEEL LOCK SKID'}
                </text>
              </g>

              {/* Tire Tread & PSI */}
              <g onClick={() => onSelectPart('tire_tread')} className="cursor-pointer">
                <rect
                  x="486"
                  y="90"
                  width="112"
                  height="155"
                  rx="16"
                  fill="#0f172a"
                  stroke={selectedPartId === 'tire_tread' ? '#34d399' : '#475569'}
                  strokeWidth={selectedPartId === 'tire_tread' ? '3' : '2'}
                />
                <rect x="515" y="110" width="54" height="82" rx="10" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
                <line x1="532" y1="114" x2="532" y2="188" stroke="#34d399" strokeWidth="3" strokeDasharray="6 4" />
                <line x1="552" y1="114" x2="552" y2="188" stroke="#34d399" strokeWidth="3" strokeDasharray="6 4" />
                <text x="542" y="216" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="800">
                  {isRtl ? '٣٢ رطل' : '32 PSI'}
                </text>
                <text x="542" y="234" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="700">
                  {isRtl ? 'الإطار والنقشة' : 'TIRE TREAD'}
                </text>
              </g>
            </svg>
          )}

          {/* Scene 5: Dashboard Warning Lights */}
          {lesson.sceneId === 'dashboard_lights' && (
            <svg viewBox="0 0 640 340" className="w-full h-full select-none">
              <rect width="640" height="340" rx="16" fill="#020617" />
              <rect x="44" y="42" width="552" height="256" rx="28" fill="#0f172a" stroke="#334155" strokeWidth="3" />
              {[
                {
                  id: 'oil_lamp',
                  x: 82,
                  color: '#ef4444',
                  badgeEn: 'RED · STOP',
                  badgeAr: 'أحمر · توقف فوراً',
                  titleEn: 'OIL PRESSURE',
                  titleAr: 'ضغط الزيت',
                  symbolEn: 'OIL',
                  symbolAr: 'زيت',
                },
                {
                  id: 'temp_lamp',
                  x: 208,
                  color: '#ef4444',
                  badgeEn: 'RED · STOP',
                  badgeAr: 'أحمر · توقف فوراً',
                  titleEn: 'COOLANT TEMP',
                  titleAr: 'حرارة المحرك',
                  symbolEn: '115°C',
                  symbolAr: '١١٥° م',
                },
                {
                  id: 'battery_lamp',
                  x: 334,
                  color: '#ef4444',
                  badgeEn: 'RED · ALERT',
                  badgeAr: 'أحمر · تنبيه',
                  titleEn: 'CHARGING / (!) ',
                  titleAr: 'الشحن والفرامل',
                  symbolEn: '[- +]',
                  symbolAr: '[- +]',
                },
                {
                  id: 'check_engine',
                  x: 460,
                  color: '#f59e0b',
                  badgeEn: 'AMBER · SCAN',
                  badgeAr: 'أصفر · فحص',
                  titleEn: 'CHECK ENGINE',
                  titleAr: 'أعطال الكمبيوتر',
                  symbolEn: 'OBD',
                  symbolAr: 'فحص',
                },
              ].map((card) => {
                const isSel = selectedPartId === card.id;
                const blink = tick % 14 < 9;
                return (
                  <g
                    key={card.id}
                    onClick={() => onSelectPart(card.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={card.x}
                      y="76"
                      width="106"
                      height="186"
                      rx="16"
                      fill="#1e293b"
                      stroke={isSel ? '#38bdf8' : card.color}
                      strokeWidth={isSel ? '3.5' : '1.8'}
                    />
                    <circle
                      cx={card.x + 53}
                      cy="132"
                      r="28"
                      fill={card.color}
                      opacity={isSel || blink ? 0.25 : 0.08}
                    />
                    <text
                      x={card.x + 53}
                      y="138"
                      textAnchor="middle"
                      fill={card.color}
                      fontSize="16"
                      fontWeight="900"
                    >
                      {isRtl ? card.symbolAr : card.symbolEn}
                    </text>
                    <text
                      x={card.x + 53}
                      y="188"
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="11"
                      fontWeight="800"
                    >
                      {isRtl ? card.titleAr : card.titleEn}
                    </text>
                    <text
                      x={card.x + 53}
                      y="214"
                      textAnchor="middle"
                      fill={card.color}
                      fontSize="10"
                      fontWeight="800"
                    >
                      {isRtl ? card.badgeAr : card.badgeEn}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}

          {/* Scene 6: Traffic Signs & Roundabout Priority */}
          {lesson.sceneId === 'traffic_priority' && (
            <svg viewBox="0 0 640 340" className="w-full h-full select-none">
              <rect width="640" height="340" rx="16" fill="#0f172a" />
              {/* Roundabout Intersection */}
              <g onClick={() => onSelectPart('roundabout_yield')} className="cursor-pointer">
                <circle
                  cx="175"
                  cy="170"
                  r="98"
                  fill="#1e293b"
                  stroke={selectedPartId === 'roundabout_yield' ? '#38bdf8' : '#475569'}
                  strokeWidth="3"
                />
                <circle cx="175" cy="170" r="46" fill="#065f46" stroke="#34d399" strokeWidth="2" />
                <text x="175" y="174" textAnchor="middle" fill="#ecfdf5" fontSize="11" fontWeight="800">
                  {isRtl ? 'ميدان' : 'CIRCLE'}
                </text>
                {/* Circulating Priority Car */}
                <g transform={`translate(175, 170) rotate(${fanAngle * 0.5})`}>
                  <rect x="58" y="-10" width="22" height="14" rx="4" fill="#34d399" />
                </g>
                {/* Yielding Car */}
                <rect x="46" y="160" width="26" height="18" rx="4" fill="#38bdf8" />
                <line x1="78" y1="150" x2="78" y2="190" stroke="#f8fafc" strokeWidth="3" strokeDasharray="4 4" />
              </g>

              {/* Sign Shapes */}
              <g onClick={() => onSelectPart('sign_shapes')} className="cursor-pointer">
                <rect
                  x="306"
                  y="44"
                  width="302"
                  height="126"
                  rx="16"
                  fill="#1e293b"
                  stroke={selectedPartId === 'sign_shapes' ? '#38bdf8' : '#334155'}
                  strokeWidth={selectedPartId === 'sign_shapes' ? '3' : '2'}
                />
                {/* STOP Octagon */}
                <polygon points="348,66 372,66 386,80 386,104 372,118 348,118 334,104 334,80" fill="#dc2626" stroke="#fff" strokeWidth="2" />
                <text x="360" y="96" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="900">
                  {isRtl ? 'قف' : 'STOP'}
                </text>
                {/* Warning Triangle */}
                <polygon points="457,66 490,118 424,118" fill="#fef2f2" stroke="#dc2626" strokeWidth="5" />
                <text x="457" y="108" textAnchor="middle" fill="#dc2626" fontSize="16" fontWeight="900">!</text>
                {/* Speed Limit Circle */}
                <circle cx="554" cy="92" r="26" fill="#fff" stroke="#dc2626" strokeWidth="6" />
                <text x="554" y="98" textAnchor="middle" fill="#0f172a" fontSize="16" fontWeight="900">80</text>
                <text x="457" y="150" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
                  {isRtl ? 'قف (ثماني) · تحذير (مثلث) · إلزام (دائرة)' : 'OCTAGON STOP · TRIANGLE HAZARD · CIRCLE LIMIT'}
                </text>
              </g>

              {/* 3-Second Following Rule */}
              <g onClick={() => onSelectPart('three_sec_rule')} className="cursor-pointer">
                <rect
                  x="306"
                  y="186"
                  width="302"
                  height="112"
                  rx="16"
                  fill="#1e293b"
                  stroke={selectedPartId === 'three_sec_rule' ? '#34d399' : '#334155'}
                  strokeWidth={selectedPartId === 'three_sec_rule' ? '3' : '2'}
                />
                <rect x="334" y="218" width="46" height="22" rx="6" fill="#38bdf8" />
                <line x1="386" y1="229" x2="516" y2="229" stroke="#34d399" strokeWidth="3" strokeDasharray="6 4" strokeDashoffset={dashOffset} />
                <rect x="522" y="218" width="46" height="22" rx="6" fill="#e2e8f0" />
                <text x="457" y="274" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="800">
                  {isRtl ? 'قاعدة ٣ ثوانٍ لمسافة الأمان' : '3-SECOND SAFE FOLLOWING GAP'}
                </text>
              </g>
            </svg>
          )}

          {/* Scene 7: Car Types & Handling Comparison */}
          {lesson.sceneId === 'car_types_compare' && (() => {
            const activeType =
              ['sedan_auto', 'manual_clutch', 'suv_crossover', 'hatchback_city', 'hybrid_ev'].includes(
                selectedPartId
              )
                ? selectedPartId
                : 'sedan_auto';
            const speedPulse = (tick * 3) % 60;
            return (
              <svg viewBox="0 0 640 340" className="w-full h-full select-none">
                <rect width="640" height="340" rx="16" fill="#020617" />
                {/* Scrolling asphalt road markings */}
                <rect x="24" y="238" width="592" height="66" rx="12" fill="#0f172a" stroke="#1e293b" />
                <line
                  x1="36"
                  y1="270"
                  x2="604"
                  y2="270"
                  stroke="#334155"
                  strokeWidth="4"
                  strokeDasharray="18 14"
                  strokeDashoffset={dashOffset}
                />

                {/* Top 5 Vehicle Class Selector Tiles */}
                {[
                  { id: 'sedan_auto', labelEn: 'SEDAN AUTO', labelAr: 'سيدان أوتو', accent: '#38bdf8', x: 30 },
                  { id: 'manual_clutch', labelEn: 'MANUAL', labelAr: 'مانيوال', accent: '#f59e0b', x: 148 },
                  { id: 'suv_crossover', labelEn: 'SUV 4x4', labelAr: 'دفع رباعي مرتفع', accent: '#a855f7', x: 266 },
                  { id: 'hatchback_city', labelEn: 'HATCHBACK', labelAr: 'هاتشباك', accent: '#ec4899', x: 384 },
                  { id: 'hybrid_ev', labelEn: 'HYBRID / EV', labelAr: 'هايبرد / كهرباء', accent: '#34d399', x: 502 },
                ].map((v) => {
                  const sel = activeType === v.id;
                  return (
                    <g key={v.id} onClick={() => onSelectPart(v.id)} className="cursor-pointer">
                      <rect
                        x={v.x}
                        y="22"
                        width="108"
                        height="44"
                        rx="10"
                        fill={sel ? '#1e293b' : '#0f172a'}
                        stroke={sel ? v.accent : '#334155'}
                        strokeWidth={sel ? '2.5' : '1.5'}
                      />
                      <text
                        x={v.x + 54}
                        y="48"
                        textAnchor="middle"
                        fill={sel ? '#f8fafc' : '#94a3b8'}
                        fontSize="10.5"
                        fontWeight="800"
                      >
                        {isRtl ? v.labelAr : v.labelEn}
                      </text>
                    </g>
                  );
                })}

                {/* Side Silhouette & Drivetrain Stage */}
                {activeType === 'sedan_auto' && (
                  <g>
                    {/* PRND Gate Panel */}
                    <rect x="44" y="88" width="146" height="132" rx="14" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                    <text x="117" y="112" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">
                      {isRtl ? 'بوابة النقل' : 'PRND GATE'}
                    </text>
                    {['P', 'R', 'N', 'D'].map((gChar, idx) => (
                      <g key={gChar}>
                        <rect
                          x={56 + idx * 32}
                          y="132"
                          width="24"
                          height="34"
                          rx="6"
                          fill={gChar === 'D' ? '#0284c7' : '#1e293b'}
                          stroke={gChar === 'D' ? '#7dd3fc' : '#475569'}
                        />
                        <text x={68 + idx * 32} y="154" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">{gChar}</text>
                      </g>
                    ))}
                    <text x="117" y="196" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="700">
                      {isRtl ? 'توقف تماماً قبل النقل' : 'FULL STOP BEFORE SHIFT'}
                    </text>

                    {/* Sedan Silhouette */}
                    <path d="M 248 212 L 268 168 L 336 142 L 434 142 L 494 172 L 552 178 L 556 212 Z" fill="#0ea5e9" opacity="0.24" stroke="#38bdf8" strokeWidth="3" />
                    <circle cx="312" cy="218" r="24" fill="#1e293b" stroke="#cbd5e1" strokeWidth="4" />
                    <circle cx="496" cy="218" r="24" fill="#1e293b" stroke="#cbd5e1" strokeWidth="4" />
                    <text x="404" y="122" textAnchor="middle" fill="#bae6fd" fontSize="12" fontWeight="800">
                      {isRtl ? 'سيدان: توازن قيادة يومي مريح' : 'SEDAN: BALANCED WHEELBASE & CREEP'}
                    </text>
                  </g>
                )}

                {activeType === 'manual_clutch' && (
                  <g>
                    {/* 3 Pedals: Clutch, Brake, Gas */}
                    <rect x="44" y="88" width="166" height="132" rx="14" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
                    <text x="127" y="112" textAnchor="middle" fill="#fcd34d" fontSize="11" fontWeight="800">
                      {isRtl ? 'الدبرياج + الفرامل + البنزين' : 'CLUTCH · BRAKE · GAS'}
                    </text>
                    <rect x="64" y="130" width="32" height={48 + (Math.sin(phase) * 8)} rx="6" fill="#f59e0b" opacity="0.85" />
                    <rect x="111" y="130" width="32" height="44" rx="6" fill="#ef4444" opacity="0.7" />
                    <rect x="158" y="130" width="28" height="54" rx="6" fill="#34d399" opacity="0.85" />
                    <text x="80" y="206" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="800">
                      {isRtl ? 'د' : 'C'}
                    </text>
                    <text x="127" y="206" textAnchor="middle" fill="#fca5a5" fontSize="9.5" fontWeight="800">
                      {isRtl ? 'ف' : 'B'}
                    </text>
                    <text x="172" y="206" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="800">
                      {isRtl ? 'ب' : 'G'}
                    </text>

                    {/* 5-Speed H Pattern */}
                    <rect x="242" y="96" width="160" height="120" rx="14" fill="#0f172a" stroke="#475569" strokeWidth="2" />
                    <line x1="274" y1="126" x2="274" y2="184" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
                    <line x1="322" y1="126" x2="322" y2="184" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
                    <line x1="370" y1="126" x2="370" y2="184" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
                    <line x1="274" y1="155" x2="370" y2="155" stroke="#f59e0b" strokeWidth="4" />
                    <circle cx="274" cy="126" r="8" fill="#fbbf24" />
                    <text x="322" y="204" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="800">
                      {isRtl ? 'نقطة الفصل والتعشيق' : '1-3-5 / 2-4-R BITE POINT'}
                    </text>

                    {/* Torque Plate Visual */}
                    <rect x="430" y="96" width="168" height="120" rx="14" fill="#0f172a" stroke="#475569" strokeWidth="2" />
                    <circle cx="514" cy="150" r="36" fill="#1e293b" stroke="#f59e0b" strokeWidth="4" strokeDasharray="10 5" />
                    <text x="514" y="155" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="900">
                      {isRtl ? 'دبرياج' : 'CLUTCH'}
                    </text>
                    <text x="514" y="204" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="700">
                      {isRtl ? 'حماية الأسطوانة' : 'SMOOTH HILL START'}
                    </text>
                  </g>
                )}

                {activeType === 'suv_crossover' && (
                  <g>
                    {/* Blind-Spot Radar Cone */}
                    <path d="M 248 182 L 104 128 L 104 226 Z" fill="#a855f7" opacity="0.25" stroke="#c084fc" strokeDasharray="5 4" />
                    <text x="150" y="176" textAnchor="middle" fill="#e9d5ff" fontSize="11" fontWeight="800">
                      {isRtl ? 'زاوية عمياء أكبر' : 'BLIND-SPOT ZONE'}
                    </text>
                    {/* High Ground Clearance SUV Box */}
                    <path d="M 248 202 L 258 134 L 462 126 L 542 158 L 552 202 Z" fill="#a855f7" opacity="0.22" stroke="#c084fc" strokeWidth="3" />
                    <circle cx="310" cy="212" r="28" fill="#1e293b" stroke="#e2e8f0" strokeWidth="5" />
                    <circle cx="496" cy="212" r="28" fill="#1e293b" stroke="#e2e8f0" strokeWidth="5" />
                    <line x1="345" y1="228" x2="460" y2="228" stroke="#34d399" strokeWidth="3" />
                    <text x="404" y="106" textAnchor="middle" fill="#e9d5ff" fontSize="12" fontWeight="800">
                      {isRtl ? 'ارتفاع عن المطبات + تهدئة قبل المنحنيات' : 'HIGH CLEARANCE · CHECK REAR PILLARS'}
                    </text>
                  </g>
                )}

                {activeType === 'hatchback_city' && (
                  <g>
                    {/* Short rear overhang & tight radius */}
                    <rect x="84" y="108" width="128" height="106" rx="14" fill="#0f172a" stroke="#ec4899" strokeWidth="2" />
                    <text x="148" y="152" textAnchor="middle" fill="#fbcfe8" fontSize="22" fontWeight="900">
                      {isRtl ? '٤.١ م' : '4.1m'}
                    </text>
                    <text x="148" y="176" textAnchor="middle" fill="#f9a8d4" fontSize="10" fontWeight="700">
                      {isRtl ? 'نصف قطر دوران ضيق' : 'TIGHT TURNING RADIUS'}
                    </text>
                    <path d="M 272 212 L 296 144 L 444 142 L 486 174 L 512 212 Z" fill="#ec4899" opacity="0.24" stroke="#f472b6" strokeWidth="3" />
                    <circle cx="322" cy="218" r="24" fill="#1e293b" stroke="#cbd5e1" strokeWidth="4" />
                    <circle cx="468" cy="218" r="24" fill="#1e293b" stroke="#cbd5e1" strokeWidth="4" />
                    <line x1="272" y1="138" x2="272" y2="224" stroke="#f472b6" strokeWidth="2" strokeDasharray="5 4" />
                    <text x="396" y="122" textAnchor="middle" fill="#fbcfe8" fontSize="12" fontWeight="800">
                      {isRtl ? 'خلفية قصيرة لسهولة الركن بالمدينة' : 'SHORT REAR OVERHANG FOR TIGHT STREETS'}
                    </text>
                  </g>
                )}

                {activeType === 'hybrid_ev' && (
                  <g>
                    {/* Floor Battery & Regen Flow */}
                    <rect x="76" y="112" width="144" height="104" rx="14" fill="#0f172a" stroke="#34d399" strokeWidth="2" />
                    <rect x="94" y="136" width={68 + speedPulse * 0.5} height="28" rx="6" fill="#10b981" opacity="0.85" />
                    <text x="148" y="194" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="800">
                      {isRtl ? 'شحن استرجاعي ذكي' : 'REGEN CHARGING ON COAST'}
                    </text>
                    <path d="M 252 212 L 278 164 L 348 142 L 442 142 L 504 170 L 552 178 L 554 212 Z" fill="#10b981" opacity="0.22" stroke="#34d399" strokeWidth="3" />
                    <rect x="322" y="200" width="166" height="10" rx="5" fill="#34d399" />
                    <circle cx="310" cy="218" r="24" fill="#1e293b" stroke="#34d399" strokeWidth="4" />
                    <circle cx="496" cy="218" r="24" fill="#1e293b" stroke="#34d399" strokeWidth="4" />
                    <text x="404" y="122" textAnchor="middle" fill="#a7f3d0" fontSize="12" fontWeight="800">
                      {isRtl ? 'عزم فوري صامت · انتبه للمشاة' : 'SILENT INSTANT TORQUE · LOW CENTER BATTERY'}
                    </text>
                  </g>
                )}
              </svg>
            );
          })()}

          {/* Scene 8: Parallel Parking, 90° Reverse Bay & Lane Merge */}
          {lesson.sceneId === 'parking_maneuvers' && (() => {
            const activeManeuver =
              ['parallel_park', 'reverse_bay', 'lane_merge'].includes(selectedPartId)
                ? selectedPartId
                : 'parallel_park';
            const t = (tick % 80) / 80; // 0 -> 1 loop
            return (
              <svg viewBox="0 0 640 340" className="w-full h-full select-none">
                <rect width="640" height="340" rx="16" fill="#020617" />

                {activeManeuver === 'parallel_park' && (
                  <g>
                    {/* Curb */}
                    <rect x="40" y="246" width="560" height="44" rx="8" fill="#1e293b" stroke="#475569" />
                    <text x="320" y="272" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="800">
                      {isRtl ? 'الرصيف الجانبي' : 'SIDEWALK CURB'}
                    </text>
                    {/* Rear & Front Parked Cars */}
                    <rect x="86" y="192" width="114" height="42" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
                    <rect x="394" y="192" width="114" height="42" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
                    {/* Target Parallel Box */}
                    <rect x="228" y="192" width="136" height="42" rx="8" fill="none" stroke="#34d399" strokeWidth="2" strokeDasharray="6 4" />
                    {/* Curved Reverse Arc */}
                    <path d="M 416 118 C 362 118, 336 212, 294 212" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 5" />
                    {/* Animated Student Car backing into box */}
                    <g
                      transform={`translate(${416 - t * 122}, ${118 + Math.sin(t * Math.PI * 0.5) * 94}) rotate(${
                        t < 0.5 ? -36 * (t * 2) : -36 * (1 - (t - 0.5) * 2)
                      })`}
                    >
                      <rect x="-48" y="-19" width="96" height="38" rx="9" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2.5" />
                    </g>
                    <text x="320" y="48" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="800">
                      {isRtl ? 'الركن الموازي: محاذاة -> زاوية ٤٥° -> تسوية للأمام' : 'PARALLEL PARK: ALIGN -> 45° REVERSE -> TUCK NOSE'}
                    </text>
                  </g>
                )}

                {activeManeuver === 'reverse_bay' && (
                  <g>
                    {/* Three vertical garage bays */}
                    {[0, 1, 2].map((b) => (
                      <rect
                        key={b}
                        x={164 + b * 108}
                        y="176"
                        width="94"
                        height="132"
                        rx="6"
                        fill={b === 1 ? '#064e3b' : '#0f172a'}
                        stroke={b === 1 ? '#34d399' : '#475569'}
                        strokeWidth="2.5"
                      />
                    ))}
                    <rect x="174" y="190" width="74" height="106" rx="10" fill="#334155" />
                    <rect x="390" y="190" width="74" height="106" rx="10" fill="#334155" />
                    <path d="M 426 98 C 340 98, 319 156, 319 238" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 4" />
                    <g
                      transform={`translate(${426 - t * 107}, ${98 + t * 144}) rotate(${90 * Math.min(1, t * 1.25)})`}
                    >
                      <rect x="-44" y="-18" width="88" height="36" rx="9" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2.5" />
                    </g>
                    <text x="320" y="42" textAnchor="middle" fill="#a7f3d0" fontSize="13" fontWeight="800">
                      {isRtl ? 'ركن ٩٠° خلفي: خروج آمن ورؤية كاملة' : '90° REVERSE BAY: EQUAL LINE GAPS IN BOTH MIRRORS'}
                    </text>
                  </g>
                )}

                {activeManeuver === 'lane_merge' && (
                  <g>
                    {/* 2 Highway Lanes */}
                    <rect x="40" y="90" width="560" height="170" rx="14" fill="#0f172a" stroke="#334155" strokeWidth="2" />
                    <line x1="48" y1="175" x2="592" y2="175" stroke="#cbd5e1" strokeWidth="3" strokeDasharray="18 14" strokeDashoffset={dashOffset} />
                    {/* Blind-spot hazard vehicle in top lane */}
                    <rect x="190" y="116" width="88" height="36" rx="8" fill="#f59e0b" opacity="0.85" />
                    <text x="234" y="106" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="800">
                      {isRtl ? 'النقطة العمياء!' : 'BLIND SPOT CAR'}
                    </text>
                    {/* Student car signaling & smoothly merging ahead when clear */}
                    <path d="M 320 218 C 380 218, 405 134, 480 134" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="6 4" />
                    <g transform={`translate(${310 + t * 175}, ${218 - t * 84})`}>
                      <rect x="-46" y="-18" width="92" height="36" rx="9" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2.5" />
                    </g>
                    <text x="320" y="54" textAnchor="middle" fill="#7dd3fc" fontSize="13" fontWeight="800">
                      {isRtl ? 'المرايا -> الإشارة -> نظرة الكتف -> الانتقال' : 'MIRROR -> SIGNAL -> SHOULDER CHECK -> SMOOTH MERGE'}
                    </text>
                  </g>
                )}
              </svg>
            );
          })()}
          </>
          )}
        </div>

        {/* Interactive Mode Controls inside Simulation Stage */}
        {stageViewMode === 'simulation' && lesson.sceneId === 'car_types_compare' && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-[#9DB7FF] flex items-center gap-1 me-1">
              <CarFront className="w-3.5 h-3.5" />
              <span>{isRtl ? 'اختر نوع السيارة:' : 'Switch Car Type:'}</span>
            </span>
            {lesson.parts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPart(p.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                  selectedPartId === p.id
                    ? 'bg-[#0044FC] text-white border-[#9DB7FF]'
                    : 'bg-[#16204A] text-white/80 border-white/15 hover:border-white/35'
                }`}
              >
                {isRtl ? p.nameAr.split('(')[0].trim() : p.nameEn.split('(')[0].trim()}
              </button>
            ))}
          </div>
        )}

        {stageViewMode === 'simulation' && lesson.sceneId === 'parking_maneuvers' && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5 flex-wrap">
            {lesson.parts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPart(p.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                  selectedPartId === p.id
                    ? 'bg-[#0B8A4E] text-white border-emerald-400'
                    : 'bg-[#16204A] text-white/80 border-white/15 hover:border-white/35'
                }`}
              >
                {isRtl ? p.nameAr : p.nameEn}
              </button>
            ))}
          </div>
        )}

        {stageViewMode === 'simulation' && lesson.sceneId === 'electrical_circuit' && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-[#9DB7FF] flex items-center gap-1 me-1">
              <Zap className="w-3.5 h-3.5" />
              <span>{isRtl ? 'مفتاح التشغيل التفاعلي:' : 'Ignition Test:'}</span>
            </span>
            {(
              [
                { id: 'OFF', ar: 'إيقاف' },
                { id: 'ACC', ar: 'إكسسوارات' },
                { id: 'CRANK', ar: 'تشغيل' },
                { id: 'RUN', ar: 'دوران' },
              ] as Array<{ id: IgnitionState; ar: string }>
            ).map((modeObj) => (
              <button
                key={modeObj.id}
                type="button"
                onClick={() => setIgnitionMode(modeObj.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                  derivedIgnition === modeObj.id
                    ? 'bg-[#0044FC] text-white border-[#9DB7FF]'
                    : 'bg-[#16204A] text-white/80 border-white/15 hover:border-white/35'
                }`}
              >
                {isRtl ? modeObj.ar : modeObj.id}
              </button>
            ))}
          </div>
        )}

        {stageViewMode === 'simulation' && lesson.sceneId === 'braking_tires' && (
          <div className="mt-2.5 flex items-center justify-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setBrakePressed((p) => !p)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                brakePressed
                  ? 'bg-[#B42318] text-white border-[#F5C2C0]'
                  : 'bg-[#16204A] text-white/80 border-white/15'
              }`}
            >
              {brakePressed
                ? isRtl ? 'دواسة الفرامل: مضغوطة' : 'Brake Pedal: Pressed'
                : isRtl ? 'دواسة الفرامل: محررة' : 'Brake Pedal: Released'}
            </button>
            <button
              type="button"
              onClick={() => setAbsMode((m) => (m === 'abs_on' ? 'abs_off' : 'abs_on'))}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer flex items-center gap-1 ${
                absMode === 'abs_on'
                  ? 'bg-[#0B8A4E] text-white border-emerald-400'
                  : 'bg-[#C27803] text-white border-[#FFB547]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {absMode === 'abs_on'
                  ? isRtl ? 'مانع الانغلاق: مفعل' : 'ABS: ON'
                  : isRtl ? 'بدون مانع انغلاق' : 'ABS: OFF (Lockup)'}
              </span>
            </button>
          </div>
        )}
      </div>

      {stageViewMode === 'webview' ? (
        <div className="px-4 py-2.5 bg-[#0D163A] border-t border-[#1E2A5E] flex items-center justify-between gap-2 flex-wrap text-xs">
          <span className="text-white/85 flex items-center gap-1.5">
            <ExternalLink className="w-3.5 h-3.5 text-[#9DB7FF] shrink-0" />
            <span>
              {isRtl
                ? 'اضغط على الصورة لفتح الفيديو على يوتيوب مباشرة بدون استهلاك مساحة أو سيرفر.'
                : 'Tap the video poster above to watch on YouTube externally (zero server load).'}
            </span>
          </span>
        </div>
      ) : (
        <>
          {/* Synchronized Subtitles / Captions */}
          <div className="px-4 py-2.5 bg-[#0D163A] border-t border-[#1E2A5E]">
            <p className="text-xs sm:text-sm font-medium text-white/95 leading-relaxed text-center">
              {isRtl ? activeChapter.captionAr : activeChapter.captionEn}
            </p>
          </div>

          {/* Scrubber & Playback Controls */}
          <div className="px-4 py-3 bg-[#080E26] border-t border-[#1E2A5E] space-y-2.5">
            <input
              type="range"
              min={0}
              max={lesson.durationSec}
              step={0.5}
              value={currentTime}
              aria-label={isRtl ? 'شريط وقت الفيديو' : 'Video timeline'}
              onChange={(e) => setCurrentTime(Number(e.target.value))}
              className="w-full h-1.5 accent-[#0044FC] cursor-pointer"
            />

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="theory-play-pause-btn"
                  onClick={() => {
                    if (!hasActivatedStage) setHasActivatedStage(true);
                    if (currentTime >= lesson.durationSec) setCurrentTime(0);
                    setIsPlaying((p) => !p);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                  <span>
                    {isPlaying
                      ? isRtl ? 'إيقاف' : 'Pause'
                      : isRtl ? 'تشغيل الشرح' : 'Play Diagram'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setHasActivatedStage(true);
                    setCurrentTime(0);
                    setIsPlaying(true);
                  }}
                  aria-label={isRtl ? 'إعادة التشغيل' : 'Restart diagram'}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#16204A] hover:bg-[#1E2A5E] text-white/90 border border-white/15 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlaybackRate((r) => (r === 1 ? 1.5 : 1))}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#16204A] hover:bg-[#1E2A5E] text-white/90 border border-white/15 font-mono tabular-nums text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Gauge className="w-3.5 h-3.5 text-[#9DB7FF]" />
                  <span>{playbackRate}x</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    voiceEnabled
                      ? 'bg-[#0B8A4E] text-white border-emerald-400'
                      : 'bg-[#16204A] text-white/80 border-white/15 hover:bg-[#1E2A5E]'
                  }`}
                >
                  {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{isRtl ? 'شرح صوتي' : 'Voice'}</span>
                </button>
              </div>
            </div>

            {/* Chapter Jump Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {lesson.chapters.map((ch) => {
                const isActive = activeChapter?.id === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setHasActivatedStage(true);
                      setCurrentTime(ch.startSec);
                      if (ch.highlightPartId) onSelectPart(ch.highlightPartId);
                      setIsPlaying(true);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#0044FC]/25 border-[#9DB7FF] text-white'
                        : 'bg-[#0D163A] border-white/10 text-white/65 hover:text-white'
                    }`}
                  >
                    <span className="font-mono tabular-nums opacity-80 me-1">{formatTime(ch.startSec)}</span>
                    <span>{isRtl ? ch.titleAr : ch.titleEn}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
