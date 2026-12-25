import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Path,
  Pattern,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import {
  Activity,
  CarFront,
  ExternalLink,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react-native';
import type { TheoreticalLesson } from '../../core/data/theoreticalLessons';
import {
  DREVO_ASSETS,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  resolveImageSource,
} from '../../assets/drevoAssets';
import { triggerHaptic } from '../../services/nativeBridge';
import { DREVO_COLORS, rtlRow, rtlText } from '../../theme/drevoTheme';

const POSTER_BY_KEY = {
  engine: DREVO_ASSETS.imgPosterEngine,
  faults: DREVO_ASSETS.imgPosterFaults,
  brakes: DREVO_ASSETS.imgPosterBrakes,
  moroor: DREVO_ASSETS.imgPosterMoroor,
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
  const activeVideoUrl =
    (isRtl ? lesson.videoUrlAr || lesson.videoUrl : lesson.videoUrl || lesson.videoUrlAr) || '';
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
  const [scrubberWidth, setScrubberWidth] = useState(280);
  const [posterFailed, setPosterFailed] = useState(false);

  const completedReportedRef = useRef<string | null>(null);

  const fallbackPoster =
    (lesson.posterKey ? POSTER_BY_KEY[lesson.posterKey] : undefined) ||
    DREVO_ASSETS.imgPosterEngine;
  const ytThumb = getYouTubeThumbnailUrl(activeVideoUrl);
  const posterSource =
    !posterFailed && (ytThumb || lesson.posterUrl)
      ? resolveImageSource(ytThumb || lesson.posterUrl, fallbackPoster)
      : fallbackPoster;

  useEffect(() => {
    setIsPlaying(Boolean(autoStart));
    setHasActivatedStage(Boolean(autoStart));
    setCurrentTime(0);
    setIgnitionMode(null);
    setPosterFailed(false);
    setStageViewMode(hasExternalVideo ? 'webview' : 'simulation');
  }, [lesson.id, autoStart, hasExternalVideo]);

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

  const activeChapter =
    lesson.chapters.find((c) => currentTime >= c.startSec && currentTime < c.endSec) ||
    lesson.chapters[lesson.chapters.length - 1];

  useEffect(() => {
    if (isPlaying && activeChapter?.highlightPartId) {
      onSelectPart(activeChapter.highlightPartId);
    }
  }, [isPlaying, activeChapter?.id]);

  const progressPct = Math.min(100, (currentTime / Math.max(1, lesson.durationSec)) * 100);

  const formatTime = (sec: number) => {
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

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

  const handleOpenExternalVideo = () => {
    triggerHaptic('light');
    const url = getYouTubeWatchUrl(activeVideoUrl) || activeVideoUrl;
    if (url) {
      void Linking.openURL(url).catch(() => {});
    }
    if (completedReportedRef.current !== lesson.id) {
      completedReportedRef.current = lesson.id;
    }
    onLessonWatchedComplete?.(lesson.id);
  };

  const renderInteractiveSvgScene = () => {
    if (lesson.sceneId === 'faults_diagnostics') {
      const activeFault =
        ['fault_dead_battery', 'fault_overheat', 'fault_oil_pressure', 'fault_tire_abs'].includes(
          selectedPartId
        )
          ? selectedPartId
          : 'fault_dead_battery';
      const alertBlink = tick % 12 < 7;
      return (
        <Svg viewBox="0 0 640 340" width="100%" height="100%">
          <Rect width="640" height="340" rx="16" fill="#020617" />
          {[
            { id: 'fault_dead_battery', labelEn: 'BATTERY 11.4V', labelAr: 'ضعف البطارية', x: 30, color: '#f59e0b' },
            { id: 'fault_overheat', labelEn: 'OVERHEAT 112°C', labelAr: 'سخونة الموتور', x: 180, color: '#ef4444' },
            { id: 'fault_oil_pressure', labelEn: 'OIL PRESSURE', labelAr: 'لمبة الزيت', x: 330, color: '#ef4444' },
            { id: 'fault_tire_abs', labelEn: 'FLAT TIRE / ABS', labelAr: 'الإطارات والفرامل', x: 480, color: '#38bdf8' },
          ].map((tab) => {
            const sel = activeFault === tab.id;
            return (
              <G key={tab.id} onPress={() => onSelectPart(tab.id)}>
                <Rect
                  x={tab.x}
                  y="22"
                  width="134"
                  height="44"
                  rx="10"
                  fill={sel ? '#1e293b' : '#0f172a'}
                  stroke={sel ? tab.color : '#334155'}
                  strokeWidth={sel ? '2.5' : '1.5'}
                />
                <SvgText
                  x={tab.x + 67}
                  y="48"
                  textAnchor="middle"
                  fill={sel ? '#f8fafc' : '#94a3b8'}
                  fontSize="10.5"
                  fontWeight="800"
                >
                  {isRtl ? tab.labelAr : tab.labelEn}
                </SvgText>
              </G>
            );
          })}

          {activeFault === 'fault_dead_battery' && (
            <G>
              <Rect x="60" y="96" width="210" height="175" rx="16" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
              <SvgText x="165" y="138" textAnchor="middle" fill={alertBlink ? '#fbbf24' : '#f59e0b'} fontSize="28" fontWeight="900">
                11.4 V
              </SvgText>
              <SvgText x="165" y="168" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="700">
                {isRtl ? 'تكتكة عند التدوير -> بطارية ضعيفة' : 'CLICKING SOUND = WEAK BATTERY'}
              </SvgText>
              <Rect x="86" y="196" width="158" height="44" rx="10" fill="#1e293b" stroke="#475569" />
              <SvgText x="165" y="222" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="800">
                {isRtl ? 'وصل (+) بالأحمر ثم (-) بجسم المحرك' : 'JUMP: + TO + THEN - TO GROUND'}
              </SvgText>
              <Rect x="308" y="96" width="272" height="175" rx="16" fill="#0f172a" stroke="#475569" strokeWidth="2" />
              <SvgText x="444" y="132" textAnchor="middle" fill="#93c5fd" fontSize="12" fontWeight="800">
                {isRtl ? 'بطارية أم دينامو؟' : 'BATTERY VS ALTERNATOR'}
              </SvgText>
              <SvgText x="444" y="170" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
                {isRtl ? '١- صعوبة تشغيل صباحاً = بطارية' : '1. Won’t crank = Battery'}
              </SvgText>
              <SvgText x="444" y="205" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="700">
                {isRtl ? '٢- اللمبة أثناء السير = عطل دينامو' : '2. Light while driving = Alternator'}
              </SvgText>
            </G>
          )}

          {activeFault === 'fault_overheat' && (
            <G>
              <Rect x="64" y="96" width="220" height="175" rx="16" fill="#0f172a" stroke="#ef4444" strokeWidth="2.5" />
              <Circle cx="174" cy="176" r="56" fill="#1e293b" stroke="#475569" strokeWidth="4" />
              <Path d="M 134 150 A 56 56 0 0 1 214 150" fill="none" stroke="#ef4444" strokeWidth="8" />
              <Line x1="174" y1="176" x2="210" y2="142" stroke="#f87171" strokeWidth="4" strokeLinecap="round" />
              <SvgText x="174" y="216" textAnchor="middle" fill={alertBlink ? '#f87171' : '#ef4444'} fontSize="14" fontWeight="900">
                {isRtl ? '١١٢° م خطر' : '112°C RED'}
              </SvgText>
              <Rect x="308" y="96" width="272" height="175" rx="16" fill="#0f172a" stroke="#ef4444" strokeWidth="2" />
              <SvgText x="444" y="132" textAnchor="middle" fill="#fca5a5" fontSize="12" fontWeight="900">
                {isRtl ? 'خطوات الإنقاذ الآمنة عند السخونة:' : 'SAFE OVERHEAT RECOVERY'}
              </SvgText>
              <SvgText x="444" y="166" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
                {isRtl ? '١- افصل التكييف واركن وأطفئ الموتور' : '1. AC OFF · Pull Over · Engine OFF'}
              </SvgText>
              <SvgText x="444" y="198" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="800">
                {isRtl ? '٢- ممنوع فتح غطاء الردياتير وهو ساخن!' : '2. NEVER open hot radiator cap!'}
              </SvgText>
              <SvgText x="444" y="230" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="700">
                {isRtl ? '٣- انتظر ٣٠ دقيقة قبل التزويد' : '3. Wait 30 min before topping coolant'}
              </SvgText>
            </G>
          )}

          {activeFault === 'fault_oil_pressure' && (
            <G>
              <Rect x="64" y="96" width="512" height="175" rx="16" fill="#0f172a" stroke="#ef4444" strokeWidth="2.5" />
              <Circle cx="164" cy="184" r="46" fill="#ef4444" opacity={alertBlink ? 0.28 : 0.1} />
              <SvgText x="164" y="190" textAnchor="middle" fill="#ef4444" fontSize="22" fontWeight="900">
                {isRtl ? 'زيت' : 'OIL'}
              </SvgText>
              <SvgText x="392" y="142" textAnchor="middle" fill="#fca5a5" fontSize="13" fontWeight="900">
                {isRtl ? 'تحذير أحمر: توقف وأطفئ المحرك خلال ١٠ ثوانٍ!' : 'CRITICAL RED ALERT: STOP & SHUT OFF ENGINE'}
              </SvgText>
              <SvgText x="392" y="182" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
                {isRtl ? 'استمرار السير يدمر السبيكة والمحرك بالكامل' : 'Driving with zero oil destroys bearings'}
              </SvgText>
              <SvgText x="392" y="218" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="700">
                {isRtl ? 'افحص مقاس الزيت وأسفل السيارة' : 'Check dipstick & under-car oil leak'}
              </SvgText>
            </G>
          )}

          {activeFault === 'fault_tire_abs' && (
            <G>
              <Rect x="64" y="96" width="512" height="175" rx="16" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
              <Circle cx="164" cy="184" r="42" fill="#1e293b" stroke="#38bdf8" strokeWidth="6" strokeDasharray="16 6" />
              <SvgText x="164" y="189" textAnchor="middle" fill="#7dd3fc" fontSize="13" fontWeight="900">
                {isRtl ? 'إطار · ضغط' : 'ABS · PSI'}
              </SvgText>
              <SvgText x="392" y="142" textAnchor="middle" fill="#7dd3fc" fontSize="13" fontWeight="900">
                {isRtl ? 'تصرف بنشر الإطار على الطريق السريع:' : 'HIGHWAY TIRE BLOWOUT PROTOCOL'}
              </SvgText>
              <SvgText x="392" y="180" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
                {isRtl ? 'ثبّت الدريكسيون · ارفع عن البنزين تدريجياً' : 'Grip wheel straight · Ease off gas'}
              </SvgText>
              <SvgText x="392" y="216" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="800">
                {isRtl ? 'لا تكبس فرامل فجأة ولا ترفع فرامل اليد!' : 'Do NOT slam brakes or pull handbrake'}
              </SvgText>
            </G>
          )}
        </Svg>
      );
    }

    if (lesson.sceneId === 'engine_bay') {
      return (
        <Svg viewBox="0 0 640 340" width="100%" height="100%">
          <Defs>
            <Pattern id="techGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <Path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1e293b" strokeWidth="1" />
            </Pattern>
          </Defs>
          <Rect width="640" height="340" rx="16" fill="url(#techGrid)" />
          <Rect x="28" y="24" width="584" height="292" rx="18" fill="none" stroke="#334155" strokeDasharray="6 4" />

          <G onPress={() => onSelectPart('engine_block')}>
            <Rect
              x="70"
              y="65"
              width="210"
              height="185"
              rx="16"
              fill="#0f172a"
              stroke={selectedPartId === 'engine_block' ? '#38bdf8' : '#475569'}
              strokeWidth={selectedPartId === 'engine_block' ? '3' : '2'}
            />
            <SvgText x="175" y="90" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">
              {isRtl ? 'كتلة المحرك والبساتم' : '4-CYLINDER ENGINE BLOCK'}
            </SvgText>
            {[0, 1, 2, 3].map((idx) => {
              const cx = 92 + idx * 44;
              const dy = idx % 2 === 0 ? pistonOffset1 : pistonOffset2;
              const firing = Math.sin(phase + idx * 1.5) > 0.72;
              return (
                <G key={idx}>
                  <Rect x={cx} y="106" width="32" height="92" rx="6" fill="#1e293b" stroke="#334155" />
                  {firing && <Circle cx={cx + 16} cy="116" r="7" fill="#f97316" opacity="0.85" />}
                  <Rect x={cx + 3} y={132 + dy} width="26" height="26" rx="4" fill="#38bdf8" />
                  <Line x1={cx + 16} y1={158 + dy} x2={cx + 16} y2="215" stroke="#94a3b8" strokeWidth="4" />
                </G>
              );
            })}
            <Rect x="86" y="212" width="178" height="22" rx="11" fill="#334155" />
          </G>

          <G onPress={() => onSelectPart('oil_dipstick')}>
            <Rect
              x="306"
              y="65"
              width="115"
              height="112"
              rx="14"
              fill="#0f172a"
              stroke={selectedPartId === 'oil_dipstick' ? '#f59e0b' : '#475569'}
              strokeWidth={selectedPartId === 'oil_dipstick' ? '3' : '2'}
            />
            <Circle cx="363" cy="96" r="11" fill="none" stroke="#f59e0b" strokeWidth="4" />
            <Line x1="363" y1="107" x2="363" y2="162" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
            <Rect x="358" y="142" width="10" height="16" rx="2" fill="#f59e0b" />
            <SvgText x="363" y="170" textAnchor="middle" fill="#fcd34d" fontSize="11" fontWeight="700">
              {isRtl ? 'مقاس الزيت' : 'OIL DIPSTICK'}
            </SvgText>
          </G>

          <G onPress={() => onSelectPart('serpentine_belt')}>
            <Rect
              x="306"
              y="190"
              width="115"
              height="100"
              rx="14"
              fill="#0f172a"
              stroke={selectedPartId === 'serpentine_belt' ? '#34d399' : '#475569'}
              strokeWidth={selectedPartId === 'serpentine_belt' ? '3' : '2'}
            />
            <Circle cx="340" cy="235" r="16" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
            <Circle cx="390" cy="235" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
            <Rect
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
            <SvgText x="363" y="280" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="700">
              {isRtl ? 'سير المجموعة' : 'SERPENTINE BELT'}
            </SvgText>
          </G>

          <G onPress={() => onSelectPart('air_filter')}>
            <Rect
              x="442"
              y="65"
              width="148"
              height="225"
              rx="14"
              fill="#0f172a"
              stroke={selectedPartId === 'air_filter' ? '#60a5fa' : '#475569'}
              strokeWidth={selectedPartId === 'air_filter' ? '3' : '2'}
            />
            <Rect x="462" y="88" width="108" height="72" rx="10" fill="#1e293b" stroke="#60a5fa" />
            {[0, 1, 2, 3, 4].map((rib) => (
              <Line key={rib} x1={474 + rib * 20} y1="96" x2={474 + rib * 20} y2="152" stroke="#38bdf8" strokeWidth="2" />
            ))}
            <SvgText x="516" y="176" textAnchor="middle" fill="#93c5fd" fontSize="11" fontWeight="700">
              {isRtl ? 'فلتر الهواء' : 'AIR INTAKE'}
            </SvgText>
            <Rect x="466" y="198" width="42" height="58" rx="8" fill="#1e293b" stroke="#fbbf24" />
            <Rect x="470" y="226" width="34" height="26" rx="4" fill="#f59e0b" opacity="0.65" />
            <SvgText x="487" y="274" textAnchor="middle" fill="#fde68a" fontSize="9" fontWeight="700">
              {isRtl ? 'باكم' : 'BRAKE'}
            </SvgText>
            <Rect x="524" y="198" width="42" height="58" rx="8" fill="#1e293b" stroke="#38bdf8" />
            <Rect x="528" y="218" width="34" height="34" rx="4" fill="#0ea5e9" opacity="0.7" />
            <SvgText x="545" y="274" textAnchor="middle" fill="#bae6fd" fontSize="9" fontWeight="700">
              {isRtl ? 'مساحات' : 'WASHER'}
            </SvgText>
          </G>
        </Svg>
      );
    }

    if (lesson.sceneId === 'electrical_circuit') {
      return (
        <Svg viewBox="0 0 640 340" width="100%" height="100%">
          <Rect width="640" height="340" rx="16" fill="#020617" />
          <Path
            d="M 190 120 L 295 120"
            fill="none"
            stroke={derivedIgnition !== 'OFF' ? '#38bdf8' : '#334155'}
            strokeWidth="4"
            strokeDasharray="8 6"
            strokeDashoffset={derivedIgnition !== 'OFF' ? dashOffset : 0}
          />
          <Path
            d="M 130 185 L 130 245 L 250 245"
            fill="none"
            stroke={derivedIgnition === 'CRANK' ? '#f59e0b' : '#334155'}
            strokeWidth={derivedIgnition === 'CRANK' ? '6' : '3'}
            strokeDasharray="10 6"
            strokeDashoffset={derivedIgnition === 'CRANK' ? dashOffset * 1.5 : 0}
          />
          <Path
            d="M 465 245 L 555 245 L 555 62 L 130 62 L 130 85"
            fill="none"
            stroke={derivedIgnition === 'RUN' ? '#34d399' : '#334155'}
            strokeWidth="4"
            strokeDasharray="8 6"
            strokeDashoffset={derivedIgnition === 'RUN' ? dashOffset : 0}
          />

          <G onPress={() => onSelectPart('battery_12v')}>
            <Rect
              x="60"
              y="85"
              width="135"
              height="100"
              rx="14"
              fill="#0f172a"
              stroke={selectedPartId === 'battery_12v' ? '#38bdf8' : '#475569'}
              strokeWidth={selectedPartId === 'battery_12v' ? '3' : '2'}
            />
            <Rect x="82" y="75" width="22" height="10" rx="2" fill="#ef4444" />
            <Rect x="150" y="75" width="22" height="10" rx="2" fill="#64748b" />
            <SvgText x="93" y="108" textAnchor="middle" fill="#fca5a5" fontSize="14" fontWeight="900">+</SvgText>
            <SvgText x="161" y="108" textAnchor="middle" fill="#cbd5e1" fontSize="14" fontWeight="900">-</SvgText>
            <SvgText x="128" y="135" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="800">
              {derivedIgnition === 'RUN'
                ? '14.2V CHG'
                : derivedIgnition === 'CRANK'
                ? '10.8V LOAD'
                : '12.6V DC'}
            </SvgText>
            <SvgText x="128" y="162" textAnchor="middle" fill="#93c5fd" fontSize="11" fontWeight="700">
              {isRtl ? 'البطارية ١٢ فولت' : '12V BATTERY'}
            </SvgText>
          </G>

          <G onPress={() => onSelectPart('fuse_box')}>
            <Rect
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
              <G key={f.label}>
                <Rect
                  x={315 + i * 42}
                  y="96"
                  width="32"
                  height="44"
                  rx="6"
                  fill="#1e293b"
                  stroke={derivedIgnition !== 'OFF' ? f.color : '#334155'}
                  strokeWidth="2"
                />
                <SvgText
                  x={331 + i * 42}
                  y="123"
                  textAnchor="middle"
                  fill={derivedIgnition !== 'OFF' ? '#f8fafc' : '#64748b'}
                  fontSize="10"
                  fontWeight="800"
                >
                  {f.label}
                </SvgText>
              </G>
            ))}
            <SvgText x="395" y="164" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
              {isRtl ? 'علبة الفيوزات' : 'FUSE & RELAY BOX'}
            </SvgText>
          </G>

          <G onPress={() => onSelectPart('starter_motor')}>
            <Rect
              x="210"
              y="208"
              width="155"
              height="86"
              rx="14"
              fill="#0f172a"
              stroke={selectedPartId === 'starter_motor' ? '#f59e0b' : '#475569'}
              strokeWidth={selectedPartId === 'starter_motor' ? '3' : '2'}
            />
            <Circle cx="252" cy="248" r="18" fill="#1e293b" stroke={derivedIgnition === 'CRANK' ? '#f59e0b' : '#64748b'} strokeWidth="3" />
            <SvgText x="308" y="246" textAnchor="middle" fill="#fde68a" fontSize="12" fontWeight="800">
              {derivedIgnition === 'CRANK' ? (isRtl ? 'يدور الآن' : 'CRANKING') : isRtl ? 'خامل' : 'IDLE'}
            </SvgText>
            <SvgText x="288" y="278" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
              {isRtl ? 'المارش' : 'STARTER'}
            </SvgText>
          </G>

          <G onPress={() => onSelectPart('alternator')}>
            <Rect
              x="410"
              y="208"
              width="175"
              height="86"
              rx="14"
              fill="#0f172a"
              stroke={selectedPartId === 'alternator' ? '#34d399' : '#475569'}
              strokeWidth={selectedPartId === 'alternator' ? '3' : '2'}
            />
            <G transform={`translate(450, 248) rotate(${derivedIgnition === 'RUN' ? fanAngle : 0})`}>
              <Circle r="18" fill="#1e293b" stroke="#34d399" strokeWidth="2.5" />
              <Line x1="-12" y1="0" x2="12" y2="0" stroke="#34d399" strokeWidth="2.5" />
              <Line x1="0" y1="-12" x2="0" y2="12" stroke="#34d399" strokeWidth="2.5" />
            </G>
            <SvgText x="524" y="246" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="800">
              {derivedIgnition === 'RUN' ? '+14.2V' : '0.0V'}
            </SvgText>
            <SvgText x="498" y="278" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
              {isRtl ? 'الدينامو' : 'ALTERNATOR'}
            </SvgText>
          </G>
        </Svg>
      );
    }

    if (lesson.sceneId === 'cooling_system') {
      return (
        <Svg viewBox="0 0 640 340" width="100%" height="100%">
          <Rect width="640" height="340" rx="16" fill="#020617" />
          <Path d="M 225 110 L 390 110" fill="none" stroke="#f97316" strokeWidth="7" strokeDasharray="10 6" strokeDashoffset={dashOffset} />
          <Path d="M 390 235 L 225 235" fill="none" stroke="#38bdf8" strokeWidth="7" strokeDasharray="10 6" strokeDashoffset={dashOffset} />

          <G onPress={() => onSelectPart('thermostat')}>
            <Rect
              x="60"
              y="78"
              width="165"
              height="190"
              rx="16"
              fill="#0f172a"
              stroke={selectedPartId === 'thermostat' ? '#f97316' : '#475569'}
              strokeWidth={selectedPartId === 'thermostat' ? '3' : '2'}
            />
            <SvgText x="142" y="135" textAnchor="middle" fill="#fb923c" fontSize="22" fontWeight="900">90°C</SvgText>
            <SvgText x="142" y="164" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
              {isRtl ? 'المحرك + الثرموستات' : 'THERMOSTAT'}
            </SvgText>
            <Rect x="92" y="185" width="100" height="36" rx="8" fill="#1e293b" stroke="#38bdf8" />
            <SvgText x="142" y="207" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="700">
              {isRtl ? 'طرمبة المياه' : 'WATER PUMP'}
            </SvgText>
          </G>

          <G onPress={() => onSelectPart('radiator')}>
            <Rect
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
              <Line key={row} x1="404" y1={92 + row * 24} x2="486" y2={92 + row * 24} stroke="#0284c7" strokeWidth="3" />
            ))}
            <SvgText x="445" y="258" textAnchor="middle" fill="#93c5fd" fontSize="11" fontWeight="700">
              {isRtl ? 'الردياتير' : 'RADIATOR'}
            </SvgText>
          </G>

          <G onPress={() => onSelectPart('cooling_fan')}>
            <G transform={`translate(445, 155) rotate(${fanAngle})`}>
              <Circle r="32" fill="#0f172a" stroke={selectedPartId === 'cooling_fan' ? '#34d399' : '#64748b'} strokeWidth="2.5" opacity={0.88} />
              <Line x1="-24" y1="0" x2="24" y2="0" stroke="#34d399" strokeWidth="5" strokeLinecap="round" />
              <Line x1="0" y1="-24" x2="0" y2="24" stroke="#34d399" strokeWidth="5" strokeLinecap="round" />
            </G>
          </G>

          <G onPress={() => onSelectPart('overflow_tank')}>
            <Rect
              x="522"
              y="112"
              width="82"
              height="128"
              rx="12"
              fill="#0f172a"
              stroke={selectedPartId === 'overflow_tank' ? '#34d399' : '#475569'}
              strokeWidth={selectedPartId === 'overflow_tank' ? '3' : '2'}
            />
            <Rect x="534" y="156" width="58" height="62" rx="6" fill="#10b981" opacity={0.6} />
            <SvgText x="563" y="142" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="700">MAX</SvgText>
            <SvgText x="563" y="262" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700">
              {isRtl ? 'قربة المياه' : 'TANK'}
            </SvgText>
          </G>
        </Svg>
      );
    }

    if (lesson.sceneId === 'braking_tires') {
      return (
        <Svg viewBox="0 0 640 340" width="100%" height="100%">
          <Rect width="640" height="340" rx="16" fill="#020617" />
          <Path
            d="M 205 165 L 315 165"
            fill="none"
            stroke={brakePressed ? '#ef4444' : '#334155'}
            strokeWidth={brakePressed ? '6' : '3'}
            strokeDasharray="10 6"
            strokeDashoffset={brakePressed ? dashOffset : 0}
          />
          <G onPress={() => onSelectPart('brake_booster')}>
            <Rect
              x="55"
              y="90"
              width="150"
              height="155"
              rx="16"
              fill="#0f172a"
              stroke={selectedPartId === 'brake_booster' ? '#f87171' : '#475569'}
              strokeWidth={selectedPartId === 'brake_booster' ? '3' : '2'}
            />
            <Circle cx="130" cy="155" r="34" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
            <SvgText x="130" y="160" textAnchor="middle" fill="#f87171" fontSize="12" fontWeight="800">
              {brakePressed ? 'HIGH PSI' : 'READY'}
            </SvgText>
            <SvgText x="130" y="228" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
              {isRtl ? 'الباكم والماستر' : 'BOOSTER'}
            </SvgText>
          </G>
          <G onPress={() => onSelectPart('disc_caliper')}>
            <Rect
              x="275"
              y="70"
              width="190"
              height="196"
              rx="16"
              fill="#0f172a"
              stroke={selectedPartId === 'disc_caliper' ? '#38bdf8' : '#475569'}
              strokeWidth={selectedPartId === 'disc_caliper' ? '3' : '2'}
            />
            <G transform={`translate(362, 160) rotate(${brakePressed && absMode === 'abs_off' ? 0 : fanAngle * 0.4})`}>
              <Circle r="52" fill="#1e293b" stroke="#94a3b8" strokeWidth="6" />
              <Circle r="22" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
            </G>
            <Path
              d={
                brakePressed && absMode === 'abs_on' && tick % 6 < 3
                  ? 'M 398 118 L 430 118 L 430 198 L 398 198 Z'
                  : 'M 402 118 L 434 118 L 434 198 L 402 198 Z'
              }
              fill="#dc2626"
              stroke="#fca5a5"
            />
            <SvgText x="370" y="250" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">
              {absMode === 'abs_on'
                ? isRtl ? 'مانع انغلاق نبضي' : 'ABS PULSE ACTIVE'
                : isRtl ? 'انغلاق كامل (انزلاق!)' : 'WHEEL LOCK SKID'}
            </SvgText>
          </G>
          <G onPress={() => onSelectPart('tire_tread')}>
            <Rect
              x="486"
              y="90"
              width="112"
              height="155"
              rx="16"
              fill="#0f172a"
              stroke={selectedPartId === 'tire_tread' ? '#34d399' : '#475569'}
              strokeWidth={selectedPartId === 'tire_tread' ? '3' : '2'}
            />
            <Rect x="515" y="110" width="54" height="82" rx="10" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
            <Line x1="532" y1="114" x2="532" y2="188" stroke="#34d399" strokeWidth="3" strokeDasharray="6 4" />
            <Line x1="552" y1="114" x2="552" y2="188" stroke="#34d399" strokeWidth="3" strokeDasharray="6 4" />
            <SvgText x="542" y="216" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="800">32 PSI</SvgText>
            <SvgText x="542" y="234" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="700">
              {isRtl ? 'الإطار' : 'TREAD'}
            </SvgText>
          </G>
        </Svg>
      );
    }

    if (lesson.sceneId === 'dashboard_lights') {
      const cards = [
        { id: 'oil_lamp', x: 82, color: '#ef4444', badgeEn: 'RED · STOP', badgeAr: 'أحمر · توقف', titleEn: 'OIL PRESSURE', titleAr: 'ضغط الزيت', symbolEn: 'OIL', symbolAr: 'زيت' },
        { id: 'temp_lamp', x: 208, color: '#ef4444', badgeEn: 'RED · STOP', badgeAr: 'أحمر · توقف', titleEn: 'COOLANT TEMP', titleAr: 'الحرارة', symbolEn: '115°C', symbolAr: '١١٥°' },
        { id: 'battery_lamp', x: 334, color: '#ef4444', badgeEn: 'RED · ALERT', badgeAr: 'أحمر · تنبيه', titleEn: 'CHARGING', titleAr: 'الشحن', symbolEn: '[- +]', symbolAr: '[- +]' },
        { id: 'check_engine', x: 460, color: '#f59e0b', badgeEn: 'AMBER · SCAN', badgeAr: 'أصفر · فحص', titleEn: 'CHECK ENGINE', titleAr: 'الكمبيوتر', symbolEn: 'OBD', symbolAr: 'فحص' },
      ];
      return (
        <Svg viewBox="0 0 640 340" width="100%" height="100%">
          <Rect width="640" height="340" rx="16" fill="#020617" />
          <Rect x="44" y="42" width="552" height="256" rx="28" fill="#0f172a" stroke="#334155" strokeWidth="3" />
          {cards.map((card) => {
            const isSel = selectedPartId === card.id;
            const blink = tick % 14 < 9;
            return (
              <G key={card.id} onPress={() => onSelectPart(card.id)}>
                <Rect
                  x={card.x}
                  y="76"
                  width="106"
                  height="186"
                  rx="16"
                  fill="#1e293b"
                  stroke={isSel ? '#38bdf8' : card.color}
                  strokeWidth={isSel ? '3.5' : '1.8'}
                />
                <Circle cx={card.x + 53} cy="132" r="28" fill={card.color} opacity={isSel || blink ? 0.25 : 0.08} />
                <SvgText x={card.x + 53} y="138" textAnchor="middle" fill={card.color} fontSize="16" fontWeight="900">
                  {isRtl ? card.symbolAr : card.symbolEn}
                </SvgText>
                <SvgText x={card.x + 53} y="188" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="800">
                  {isRtl ? card.titleAr : card.titleEn}
                </SvgText>
                <SvgText x={card.x + 53} y="214" textAnchor="middle" fill={card.color} fontSize="10" fontWeight="800">
                  {isRtl ? card.badgeAr : card.badgeEn}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      );
    }

    if (lesson.sceneId === 'traffic_priority') {
      return (
        <Svg viewBox="0 0 640 340" width="100%" height="100%">
          <Rect width="640" height="340" rx="16" fill="#0f172a" />
          <G onPress={() => onSelectPart('roundabout_yield')}>
            <Circle cx="175" cy="170" r="98" fill="#1e293b" stroke={selectedPartId === 'roundabout_yield' ? '#38bdf8' : '#475569'} strokeWidth="3" />
            <Circle cx="175" cy="170" r="46" fill="#065f46" stroke="#34d399" strokeWidth="2" />
            <SvgText x="175" y="174" textAnchor="middle" fill="#ecfdf5" fontSize="11" fontWeight="800">
              {isRtl ? 'ميدان' : 'CIRCLE'}
            </SvgText>
            <G transform={`translate(175, 170) rotate(${fanAngle * 0.5})`}>
              <Rect x="58" y="-10" width="22" height="14" rx="4" fill="#34d399" />
            </G>
            <Rect x="46" y="160" width="26" height="18" rx="4" fill="#38bdf8" />
            <Line x1="78" y1="150" x2="78" y2="190" stroke="#f8fafc" strokeWidth="3" strokeDasharray="4 4" />
          </G>
          <G onPress={() => onSelectPart('sign_shapes')}>
            <Rect x="306" y="44" width="302" height="126" rx="16" fill="#1e293b" stroke={selectedPartId === 'sign_shapes' ? '#38bdf8' : '#334155'} strokeWidth="2" />
            <Polygon points="348,66 372,66 386,80 386,104 372,118 348,118 334,104 334,80" fill="#dc2626" stroke="#fff" strokeWidth="2" />
            <SvgText x="360" y="96" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="900">STOP</SvgText>
            <Polygon points="457,66 490,118 424,118" fill="#fef2f2" stroke="#dc2626" strokeWidth="5" />
            <SvgText x="457" y="108" textAnchor="middle" fill="#dc2626" fontSize="16" fontWeight="900">!</SvgText>
            <Circle cx="554" cy="92" r="26" fill="#fff" stroke="#dc2626" strokeWidth="6" />
            <SvgText x="554" y="98" textAnchor="middle" fill="#0f172a" fontSize="16" fontWeight="900">80</SvgText>
            <SvgText x="457" y="150" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="700">
              {isRtl ? 'قف · تحذير · إلزام' : 'OCTAGON · TRIANGLE · CIRCLE'}
            </SvgText>
          </G>
          <G onPress={() => onSelectPart('three_sec_rule')}>
            <Rect x="306" y="186" width="302" height="112" rx="16" fill="#1e293b" stroke={selectedPartId === 'three_sec_rule' ? '#34d399' : '#334155'} strokeWidth="2" />
            <Rect x="334" y="218" width="46" height="22" rx="6" fill="#38bdf8" />
            <Line x1="386" y1="229" x2="516" y2="229" stroke="#34d399" strokeWidth="3" strokeDasharray="6 4" strokeDashoffset={dashOffset} />
            <Rect x="522" y="218" width="46" height="22" rx="6" fill="#e2e8f0" />
            <SvgText x="457" y="274" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="800">
              {isRtl ? 'قاعدة ٣ ثوانٍ لمسافة الأمان' : '3-SECOND SAFE GAP'}
            </SvgText>
          </G>
        </Svg>
      );
    }

    if (lesson.sceneId === 'car_types_compare') {
      const activeType =
        ['sedan_auto', 'manual_clutch', 'suv_crossover', 'hatchback_city', 'hybrid_ev'].includes(
          selectedPartId
        )
          ? selectedPartId
          : 'sedan_auto';
      const speedPulse = (tick * 3) % 60;
      return (
        <Svg viewBox="0 0 640 340" width="100%" height="100%">
          <Rect width="640" height="340" rx="16" fill="#020617" />
          <Rect x="24" y="238" width="592" height="66" rx="12" fill="#0f172a" stroke="#1e293b" />
          <Line x1="36" y1="270" x2="604" y2="270" stroke="#334155" strokeWidth="4" strokeDasharray="18 14" strokeDashoffset={dashOffset} />
          {[
            { id: 'sedan_auto', labelEn: 'SEDAN AUTO', labelAr: 'سيدان', accent: '#38bdf8', x: 30 },
            { id: 'manual_clutch', labelEn: 'MANUAL', labelAr: 'مانيوال', accent: '#f59e0b', x: 148 },
            { id: 'suv_crossover', labelEn: 'SUV 4x4', labelAr: 'SUV', accent: '#a855f7', x: 266 },
            { id: 'hatchback_city', labelEn: 'HATCHBACK', labelAr: 'هاتشباك', accent: '#ec4899', x: 384 },
            { id: 'hybrid_ev', labelEn: 'HYBRID / EV', labelAr: 'هايبرد', accent: '#34d399', x: 502 },
          ].map((v) => {
            const sel = activeType === v.id;
            return (
              <G key={v.id} onPress={() => onSelectPart(v.id)}>
                <Rect x={v.x} y="22" width="108" height="44" rx="10" fill={sel ? '#1e293b' : '#0f172a'} stroke={sel ? v.accent : '#334155'} strokeWidth={sel ? '2.5' : '1.5'} />
                <SvgText x={v.x + 54} y="48" textAnchor="middle" fill={sel ? '#f8fafc' : '#94a3b8'} fontSize="10.5" fontWeight="800">
                  {isRtl ? v.labelAr : v.labelEn}
                </SvgText>
              </G>
            );
          })}
          {activeType === 'sedan_auto' && (
            <G>
              <Rect x="44" y="88" width="146" height="132" rx="14" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
              {['P', 'R', 'N', 'D'].map((gChar, idx) => (
                <G key={gChar}>
                  <Rect x={56 + idx * 32} y="132" width="24" height="34" rx="6" fill={gChar === 'D' ? '#0284c7' : '#1e293b'} stroke={gChar === 'D' ? '#7dd3fc' : '#475569'} />
                  <SvgText x={68 + idx * 32} y="154" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">{gChar}</SvgText>
                </G>
              ))}
              <Path d="M 248 212 L 268 168 L 336 142 L 434 142 L 494 172 L 552 178 L 556 212 Z" fill="#0ea5e9" opacity={0.24} stroke="#38bdf8" strokeWidth="3" />
              <Circle cx="312" cy="218" r="24" fill="#1e293b" stroke="#cbd5e1" strokeWidth="4" />
              <Circle cx="496" cy="218" r="24" fill="#1e293b" stroke="#cbd5e1" strokeWidth="4" />
            </G>
          )}
          {activeType === 'manual_clutch' && (
            <G>
              <Rect x="44" y="88" width="166" height="132" rx="14" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
              <Rect x="64" y="130" width="32" height={48 + Math.sin(phase) * 8} rx="6" fill="#f59e0b" opacity={0.85} />
              <Rect x="111" y="130" width="32" height="44" rx="6" fill="#ef4444" opacity={0.7} />
              <Rect x="158" y="130" width="28" height="54" rx="6" fill="#34d399" opacity={0.85} />
              <Rect x="242" y="96" width="160" height="120" rx="14" fill="#0f172a" stroke="#475569" strokeWidth="2" />
              <Line x1="274" y1="126" x2="274" y2="184" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
              <Line x1="322" y1="126" x2="322" y2="184" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
              <Line x1="370" y1="126" x2="370" y2="184" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
              <Line x1="274" y1="155" x2="370" y2="155" stroke="#f59e0b" strokeWidth="4" />
              <Circle cx="274" cy="126" r="8" fill="#fbbf24" />
            </G>
          )}
          {activeType === 'suv_crossover' && (
            <G>
              <Path d="M 248 182 L 104 128 L 104 226 Z" fill="#a855f7" opacity={0.25} stroke="#c084fc" strokeDasharray="5 4" />
              <Path d="M 248 202 L 258 134 L 462 126 L 542 158 L 552 202 Z" fill="#a855f7" opacity={0.22} stroke="#c084fc" strokeWidth="3" />
              <Circle cx="310" cy="212" r="28" fill="#1e293b" stroke="#e2e8f0" strokeWidth="5" />
              <Circle cx="496" cy="212" r="28" fill="#1e293b" stroke="#e2e8f0" strokeWidth="5" />
            </G>
          )}
          {activeType === 'hatchback_city' && (
            <G>
              <Rect x="84" y="108" width="128" height="106" rx="14" fill="#0f172a" stroke="#ec4899" strokeWidth="2" />
              <SvgText x="148" y="152" textAnchor="middle" fill="#fbcfe8" fontSize="22" fontWeight="900">4.1m</SvgText>
              <Path d="M 272 212 L 296 144 L 444 142 L 486 174 L 512 212 Z" fill="#ec4899" opacity={0.24} stroke="#f472b6" strokeWidth="3" />
              <Circle cx="322" cy="218" r="24" fill="#1e293b" stroke="#cbd5e1" strokeWidth="4" />
              <Circle cx="468" cy="218" r="24" fill="#1e293b" stroke="#cbd5e1" strokeWidth="4" />
            </G>
          )}
          {activeType === 'hybrid_ev' && (
            <G>
              <Rect x="76" y="112" width="144" height="104" rx="14" fill="#0f172a" stroke="#34d399" strokeWidth="2" />
              <Rect x="94" y="136" width={68 + speedPulse * 0.5} height="28" rx="6" fill="#10b981" opacity={0.85} />
              <Path d="M 252 212 L 278 164 L 348 142 L 442 142 L 504 170 L 552 178 L 554 212 Z" fill="#10b981" opacity={0.22} stroke="#34d399" strokeWidth="3" />
              <Rect x="322" y="200" width="166" height="10" rx="5" fill="#34d399" />
              <Circle cx="310" cy="218" r="24" fill="#1e293b" stroke="#34d399" strokeWidth="4" />
              <Circle cx="496" cy="218" r="24" fill="#1e293b" stroke="#34d399" strokeWidth="4" />
            </G>
          )}
        </Svg>
      );
    }

    // parking_maneuvers (default fallback)
    const activeManeuver =
      ['parallel_park', 'reverse_bay', 'lane_merge'].includes(selectedPartId)
        ? selectedPartId
        : 'parallel_park';
    const t = (tick % 80) / 80;
    return (
      <Svg viewBox="0 0 640 340" width="100%" height="100%">
        <Rect width="640" height="340" rx="16" fill="#020617" />
        {activeManeuver === 'parallel_park' && (
          <G>
            <Rect x="40" y="246" width="560" height="44" rx="8" fill="#1e293b" stroke="#475569" />
            <Rect x="86" y="192" width="114" height="42" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <Rect x="394" y="192" width="114" height="42" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <Rect x="228" y="192" width="136" height="42" rx="8" fill="none" stroke="#34d399" strokeWidth="2" strokeDasharray="6 4" />
            <Path d="M 416 118 C 362 118, 336 212, 294 212" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 5" />
            <G
              transform={`translate(${416 - t * 122}, ${118 + Math.sin(t * Math.PI * 0.5) * 94}) rotate(${
                t < 0.5 ? -36 * (t * 2) : -36 * (1 - (t - 0.5) * 2)
              })`}
            >
              <Rect x="-48" y="-19" width="96" height="38" rx="9" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2.5" />
            </G>
            <SvgText x="320" y="48" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="800">
              {isRtl ? 'الركن الموازي: محاذاة -> زاوية ٤٥° -> تسوية' : 'PARALLEL PARK: ALIGN -> 45° REVERSE -> TUCK NOSE'}
            </SvgText>
          </G>
        )}
        {activeManeuver === 'reverse_bay' && (
          <G>
            {[0, 1, 2].map((b) => (
              <Rect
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
            <Rect x="174" y="190" width="74" height="106" rx="10" fill="#334155" />
            <Rect x="390" y="190" width="74" height="106" rx="10" fill="#334155" />
            <Path d="M 426 98 C 340 98, 319 156, 319 238" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 4" />
            <G transform={`translate(${426 - t * 107}, ${98 + t * 144}) rotate(${90 * Math.min(1, t * 1.25)})`}>
              <Rect x="-44" y="-18" width="88" height="36" rx="9" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2.5" />
            </G>
            <SvgText x="320" y="42" textAnchor="middle" fill="#a7f3d0" fontSize="12" fontWeight="800">
              {isRtl ? 'ركن ٩٠° خلفي: رؤية متساوية في المرايا' : '90° REVERSE BAY: EQUAL LINE GAPS IN MIRRORS'}
            </SvgText>
          </G>
        )}
        {activeManeuver === 'lane_merge' && (
          <G>
            <Rect x="40" y="90" width="560" height="170" rx="14" fill="#0f172a" stroke="#334155" strokeWidth="2" />
            <Line x1="48" y1="175" x2="592" y2="175" stroke="#cbd5e1" strokeWidth="3" strokeDasharray="18 14" strokeDashoffset={dashOffset} />
            <Rect x="190" y="116" width="88" height="36" rx="8" fill="#f59e0b" opacity={0.85} />
            <SvgText x="234" y="106" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="800">
              {isRtl ? 'النقطة العمياء!' : 'BLIND SPOT CAR'}
            </SvgText>
            <Path d="M 320 218 C 380 218, 405 134, 480 134" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="6 4" />
            <G transform={`translate(${310 + t * 175}, ${218 - t * 84})`}>
              <Rect x="-46" y="-18" width="92" height="36" rx="9" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2.5" />
            </G>
            <SvgText x="320" y="54" textAnchor="middle" fill="#7dd3fc" fontSize="12" fontWeight="800">
              {isRtl ? 'المرايا -> الإشارة -> نظرة الكتف -> الانتقال' : 'MIRROR -> SIGNAL -> SHOULDER CHECK -> MERGE'}
            </SvgText>
          </G>
        )}
      </Svg>
    );
  };

  return (
    <View style={[styles.container, variant === 'reel' && { borderRadius: 16 }]}>
      {/* Top Theater Metadata Bar */}
      <View style={[styles.metaBar, rtlRow(isRtl)]}>
        <View style={[styles.metaLeft, rtlRow(isRtl)]}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor:
                  stageViewMode === 'webview'
                    ? '#FF3B30'
                    : isPlaying
                    ? '#34D399'
                    : '#9DB7FF',
              },
            ]}
          />
          <Text style={[styles.metaTitle, rtlText(isRtl)]} numberOfLines={1}>
            {isRtl ? lesson.titleAr : lesson.titleEn}
          </Text>
        </View>

        <View style={[styles.metaRight, rtlRow(isRtl)]}>
          {hasExternalVideo && (
            <View style={[styles.modeSwitch, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => {
                  setStageViewMode('webview');
                  setIsPlaying(false);
                }}
                style={[
                  styles.modeBtn,
                  rtlRow(isRtl),
                  stageViewMode === 'webview' && styles.modeBtnYoutube,
                ]}
              >
                <Play size={12} color="#FFFFFF" />
                <Text
                  style={[
                    styles.modeBtnText,
                    stageViewMode === 'webview' && { color: '#FFFFFF' },
                  ]}
                >
                  {isRtl ? 'يوتيوب' : 'YouTube'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => {
                  setStageViewMode('simulation');
                  setHasActivatedStage(true);
                }}
                style={[
                  styles.modeBtn,
                  rtlRow(isRtl),
                  stageViewMode === 'simulation' && styles.modeBtnSim,
                ]}
              >
                <Activity size={12} color={DREVO_COLORS.amber} />
                <Text
                  style={[
                    styles.modeBtnText,
                    stageViewMode === 'simulation' && { color: '#FFFFFF' },
                  ]}
                >
                  {isRtl ? 'تفاعلي' : 'Diagram'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          <Text style={styles.timeText}>
            {stageViewMode === 'simulation'
              ? `${formatTime(currentTime)}/${formatTime(lesson.durationSec)}`
              : lesson.durationLabel}
          </Text>
        </View>
      </View>

      {/* Stage Canvas */}
      <View style={styles.stageWrap}>
        <View style={[styles.viewportBox, variant === 'reel' ? { height: 220 } : { height: 215 }]}>
          {stageViewMode === 'webview' && hasExternalVideo ? (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.9}
              onPress={handleOpenExternalVideo}
              style={styles.posterTouchable}
            >
              <Image
                source={posterSource}
                onError={() => setPosterFailed(true)}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
              <View style={styles.posterDim} />
              <View style={styles.ytPlayCircle}>
                <Play size={22} color="#FFFFFF" fill="#FFFFFF" />
              </View>
              <View style={[styles.ytTopBadge, isRtl ? { right: 10 } : { left: 10 }, rtlRow(isRtl)]}>
                <Play size={13} color="#FF4E45" />
                <Text style={styles.ytTopBadgeText}>YouTube</Text>
              </View>
              <View style={[styles.ytBottomPill, isRtl ? { left: 10 } : { right: 10 }, rtlRow(isRtl)]}>
                <ExternalLink size={12} color="#FFFFFF" />
                <Text style={styles.ytBottomPillText}>
                  {isRtl ? 'فتح على يوتيوب' : 'Watch on YouTube'}
                </Text>
              </View>
            </TouchableOpacity>
          ) : (
            renderInteractiveSvgScene()
          )}
        </View>

        {/* Interactive Mode Scene Sub-controls */}
        {stageViewMode === 'simulation' && lesson.sceneId === 'car_types_compare' && (
          <View style={[styles.subControlsRow, rtlRow(isRtl)]}>
            <CarFront size={14} color="#9DB7FF" />
            {lesson.parts.map((p) => {
              const sel = selectedPartId === p.id;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={p.id}
                  onPress={() => onSelectPart(p.id)}
                  style={[styles.subChip, sel && styles.subChipBlue]}
                >
                  <Text style={styles.subChipText}>
                    {isRtl ? p.nameAr.split('(')[0].trim() : p.nameEn.split('(')[0].trim()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {stageViewMode === 'simulation' && lesson.sceneId === 'parking_maneuvers' && (
          <View style={[styles.subControlsRow, rtlRow(isRtl)]}>
            {lesson.parts.map((p) => {
              const sel = selectedPartId === p.id;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={p.id}
                  onPress={() => onSelectPart(p.id)}
                  style={[styles.subChip, sel && styles.subChipGreen]}
                >
                  <Text style={styles.subChipText}>{isRtl ? p.nameAr : p.nameEn}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {stageViewMode === 'simulation' && lesson.sceneId === 'electrical_circuit' && (
          <View style={[styles.subControlsRow, rtlRow(isRtl)]}>
            <Zap size={14} color="#9DB7FF" />
            {(
              [
                { id: 'OFF', ar: 'إيقاف' },
                { id: 'ACC', ar: 'إكسسوارات' },
                { id: 'CRANK', ar: 'تشغيل' },
                { id: 'RUN', ar: 'دوران' },
              ] as Array<{ id: IgnitionState; ar: string }>
            ).map((modeObj) => {
              const sel = derivedIgnition === modeObj.id;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={modeObj.id}
                  onPress={() => setIgnitionMode(modeObj.id)}
                  style={[styles.subChip, sel && styles.subChipBlue]}
                >
                  <Text style={styles.subChipText}>{isRtl ? modeObj.ar : modeObj.id}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {stageViewMode === 'simulation' && lesson.sceneId === 'braking_tires' && (
          <View style={[styles.subControlsRow, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button"
              onPress={() => setBrakePressed((p) => !p)}
              style={[styles.subChip, brakePressed && styles.subChipRed]}
            >
              <Text style={styles.subChipText}>
                {brakePressed
                  ? isRtl ? 'دواسة الفرامل: مضغوطة' : 'Brake: Pressed'
                  : isRtl ? 'دواسة الفرامل: محررة' : 'Brake: Released'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button"
              onPress={() => setAbsMode((m) => (m === 'abs_on' ? 'abs_off' : 'abs_on'))}
              style={[
                styles.subChip,
                rtlRow(isRtl),
                absMode === 'abs_on' ? styles.subChipGreen : styles.subChipAmber,
              ]}
            >
              <ShieldAlert size={13} color="#FFFFFF" />
              <Text style={styles.subChipText}>
                {absMode === 'abs_on'
                  ? isRtl ? 'مانع الانغلاق: مفعل' : 'ABS: ON'
                  : isRtl ? 'بدون مانع انغلاق' : 'ABS: OFF'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {stageViewMode === 'webview' ? (
        <View style={[styles.externalNoteBar, rtlRow(isRtl)]}>
          <ExternalLink size={14} color="#9DB7FF" />
          <Text style={[styles.externalNoteText, rtlText(isRtl)]}>
            {isRtl
              ? 'اضغط على الصورة لفتح الفيديو على يوتيوب مباشرة، أو بدّل إلى الشرح التفاعلي.'
              : 'Tap the video poster above to watch on YouTube externally, or switch to Diagram.'}
          </Text>
        </View>
      ) : (
        <>
          {/* Captions */}
          <View style={styles.captionBar}>
            <Text style={styles.captionText}>
              {isRtl ? activeChapter?.captionAr : activeChapter?.captionEn}
            </Text>
          </View>

          {/* Playback Controls */}
          <View style={styles.controlsFooter}>
            <Pressable accessibilityRole="button"
              onLayout={(e: any) => setScrubberWidth(Math.max(120, e.nativeEvent.layout.width))}
              onPress={(e: any) => {
                const ratio = Math.max(0, Math.min(1, e.nativeEvent.locationX / scrubberWidth));
                setHasActivatedStage(true);
                setCurrentTime(ratio * lesson.durationSec);
              }}
              style={styles.scrubberTrack}
            >
              <View style={[styles.scrubberFill, { width: `${progressPct}%` }]} />
            </Pressable>

            <View style={[styles.playbackButtonsRow, rtlRow(isRtl)]}>
              <View style={[styles.playGroup, rtlRow(isRtl)]}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => {
                    if (!hasActivatedStage) setHasActivatedStage(true);
                    if (currentTime >= lesson.durationSec) setCurrentTime(0);
                    setIsPlaying((p) => !p);
                  }}
                  style={[styles.playPrimaryBtn, rtlRow(isRtl)]}
                >
                  {isPlaying ? (
                    <Pause size={15} color="#FFFFFF" />
                  ) : (
                    <Play size={15} color="#FFFFFF" fill="#FFFFFF" />
                  )}
                  <Text style={styles.playPrimaryText}>
                    {isPlaying
                      ? isRtl ? 'إيقاف' : 'Pause'
                      : isRtl ? 'تشغيل الشرح' : 'Play Diagram'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => {
                    setHasActivatedStage(true);
                    setCurrentTime(0);
                    setIsPlaying(true);
                  }}
                  style={styles.iconControlBtn}
                  accessibilityLabel={isRtl ? 'إعادة التشغيل' : 'Restart diagram'}
                >
                  <RotateCcw size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              <View style={[styles.playGroup, rtlRow(isRtl)]}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => setPlaybackRate((r) => (r === 1 ? 1.5 : 1))}
                  style={[styles.rateControlBtn, rtlRow(isRtl)]}
                >
                  <Gauge size={14} color="#9DB7FF" />
                  <Text style={styles.rateControlText}>{playbackRate}x</Text>
                </TouchableOpacity>

                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => setVoiceEnabled((v) => !v)}
                  style={[
                    styles.rateControlBtn,
                    rtlRow(isRtl),
                    voiceEnabled && {
                      backgroundColor: DREVO_COLORS.emerald,
                      borderColor: '#34D399',
                    },
                  ]}
                >
                  {voiceEnabled ? (
                    <Volume2 size={14} color="#FFFFFF" />
                  ) : (
                    <VolumeX size={14} color="#FFFFFF" />
                  )}
                  <Text style={styles.rateControlText}>{isRtl ? 'نص' : 'Captions'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Chapter Jump Strip */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.chapterStrip, rtlRow(isRtl)]}
            >
              {lesson.chapters.map((ch) => {
                const isActive = activeChapter?.id === ch.id;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={ch.id}
                    activeOpacity={0.8}
                    onPress={() => {
                      setHasActivatedStage(true);
                      setCurrentTime(ch.startSec);
                      if (ch.highlightPartId) onSelectPart(ch.highlightPartId);
                      setIsPlaying(true);
                    }}
                    style={[
                      styles.chapterChip,
                      rtlRow(isRtl),
                      isActive && styles.chapterChipActive,
                    ]}
                  >
                    <Text style={styles.chapterTime}>{formatTime(ch.startSec)}</Text>
                    <Text style={[styles.chapterTitle, isActive && { color: '#FFFFFF' }]}>
                      {isRtl ? ch.titleAr : ch.titleEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    backgroundColor: DREVO_COLORS.ink,
    borderWidth: 1,
    borderColor: '#1E2A5E',
    overflow: 'hidden',
  },
  metaBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0D163A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E2A5E',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  metaTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  metaRight: {
    alignItems: 'center',
    gap: 8,
  },
  modeSwitch: {
    backgroundColor: '#060B20',
    padding: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 3,
  },
  modeBtn: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
    gap: 4,
  },
  modeBtnYoutube: {
    backgroundColor: '#FF0000',
  },
  modeBtnSim: {
    backgroundColor: DREVO_COLORS.cobalt,
  },
  modeBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9DB7FF',
  },
  timeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9DB7FF',
    fontVariant: ['tabular-nums'],
  },
  stageWrap: {
    backgroundColor: '#0C1438',
    padding: 12,
    gap: 10,
  },
  viewportBox: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#060B20',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  posterTouchable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterDim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10,18,48,0.28)',
  },
  ytPlayCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,0,0,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ytTopBadge: {
    position: 'absolute',
    top: 10,
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(10,18,48,0.82)',
    alignItems: 'center',
    gap: 5,
  },
  ytTopBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  ytBottomPill: {
    position: 'absolute',
    bottom: 10,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(10,18,48,0.86)',
    alignItems: 'center',
    gap: 5,
  },
  ytBottomPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  subControlsRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  subChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#16204A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    gap: 4,
  },
  subChipBlue: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: '#9DB7FF',
  },
  subChipGreen: {
    backgroundColor: DREVO_COLORS.emeraldBright,
    borderColor: '#34D399',
  },
  subChipRed: {
    backgroundColor: DREVO_COLORS.crimson,
    borderColor: '#F5C2C0',
  },
  subChipAmber: {
    backgroundColor: '#C27803',
    borderColor: DREVO_COLORS.amber,
  },
  subChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  externalNoteBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0D163A',
    borderTopWidth: 1,
    borderTopColor: '#1E2A5E',
    alignItems: 'center',
    gap: 8,
  },
  externalNoteText: {
    flex: 1,
    fontSize: 11,
    color: 'rgba(255,255,255,0.86)',
    lineHeight: 16,
  },
  captionBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0D163A',
    borderTopWidth: 1,
    borderTopColor: '#1E2A5E',
  },
  captionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 18,
    textAlign: 'center',
  },
  controlsFooter: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#080E26',
    borderTopWidth: 1,
    borderTopColor: '#1E2A5E',
    gap: 10,
  },
  scrubberTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  scrubberFill: {
    height: '100%',
    backgroundColor: DREVO_COLORS.cobalt,
    borderRadius: 4,
  },
  playbackButtonsRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  playGroup: {
    alignItems: 'center',
    gap: 6,
  },
  playPrimaryBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    gap: 6,
  },
  playPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  iconControlBtn: {
    minHeight: 38,
    width: 38,
    borderRadius: 12,
    backgroundColor: '#16204A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateControlBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#16204A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    gap: 5,
  },
  rateControlText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  chapterStrip: {
    gap: 6,
    paddingTop: 2,
  },
  chapterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#0D163A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    gap: 5,
  },
  chapterChipActive: {
    backgroundColor: 'rgba(0,68,252,0.28)',
    borderColor: '#9DB7FF',
  },
  chapterTime: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9DB7FF',
    fontVariant: ['tabular-nums'],
  },
  chapterTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.68)',
  },
});
