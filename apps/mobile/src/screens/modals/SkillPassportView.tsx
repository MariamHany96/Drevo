import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import { NavyPassportSurface } from '../../components/CobaltWaveHeader';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

export const SkillPassportView: React.FC = () => {
  const {
    skills,
    studentProfile,
    language,
  } = useApp();
  const isRtl = language === 'ar';

  const masteredCount = skills.filter((s) => s.mastered).length;
  const avgScore =
    skills.length > 0
      ? (skills.reduce((acc, s) => acc + s.score, 0) / skills.length).toFixed(1)
      : '0.0';

  return (
    <View style={styles.root}>
      {/* Certified Skill Passport Surface */}
      <NavyPassportSurface style={DREVO_SHADOWS.card}>
        <View style={[styles.passportTopRow, rtlRow(isRtl)]}>
          <View style={[styles.passportBadgeRow, rtlRow(isRtl)]}>
            <ShieldCheck size={16} color="#4AE396" />
            <Text style={styles.passportBadgeText}>
              {isRtl ? 'جواز المهارات الرقمي المعتمد' : 'CERTIFIED SKILL PASSPORT'}
            </Text>
          </View>
          <Text style={[styles.passportCode, styles.tabular]}>#DREVO-PAS-2026</Text>
        </View>

        <Text style={[styles.studentName, rtlText(isRtl)]}>
          {studentProfile.name || (isRtl ? 'متدرب دريفو' : 'Drevo Learner')}
        </Text>
        <Text style={[styles.studentSub, rtlText(isRtl)]}>
          {isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area} ·{' '}
          {studentProfile.transmission === 'automatic'
            ? isRtl
              ? 'ناقل حركة أوتوماتيك'
              : 'Automatic Transmission'
            : isRtl
            ? 'ناقل حركة مانيوال'
            : 'Manual Transmission'}
        </Text>

        <View style={[styles.passportStatsRow, rtlRow(isRtl)]}>
          <View style={styles.passportStatCol}>
            <Text style={[styles.passportStatLabel, rtlText(isRtl)]}>
              {isRtl ? 'المهارات' : 'Mastered'}
            </Text>
            <Text style={[styles.passportStatVal, styles.tabular]}>
              {masteredCount}/{skills.length}
            </Text>
          </View>
          <View style={styles.passportStatCol}>
            <Text style={[styles.passportStatLabel, rtlText(isRtl)]}>
              {isRtl ? 'الساعات' : 'Hours'}
            </Text>
            <Text style={[styles.passportStatVal, styles.tabular]}>
              {studentProfile.completedHours}/{studentProfile.totalRequiredHours}h
            </Text>
          </View>
          <View style={styles.passportStatCol}>
            <Text style={[styles.passportStatLabel, rtlText(isRtl)]}>
              {isRtl ? 'المتوسط' : 'Avg Score'}
            </Text>
            <Text style={[styles.passportStatValGreen, styles.tabular]}>
              {avgScore}/5.0
            </Text>
          </View>
        </View>
      </NavyPassportSurface>

      {/* Skills Checklist */}
      <View style={styles.checklistCard}>
        <Text style={[styles.checklistTitle, rtlText(isRtl)]}>
          {isRtl ? 'سجل تقييم المهارات العملية:' : 'Practical Skills Assessment Log'}
        </Text>

        <View style={{ gap: 8 }}>
          {skills.map((skill) => (
            <TouchableOpacity
              key={skill.id}
              activeOpacity={0.85}
              disabled
              style={[
                styles.skillRow,
                rtlRow(isRtl),
                skill.mastered ? styles.skillRowDone : styles.skillRowIdle,
              ]}
            >
              <View style={[styles.skillLeft, rtlRow(isRtl)]}>
                {skill.mastered ? (
                  <CheckCircle2
                    size={16}
                    color={DREVO_COLORS.emeraldBright}
                    style={{ marginTop: 2 }}
                  />
                ) : (
                  <Clock
                    size={16}
                    color={DREVO_COLORS.amberIcon}
                    style={{ marginTop: 2 }}
                  />
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.skillTitle, rtlText(isRtl)]}>
                    {isRtl ? skill.nameAr : skill.name}
                  </Text>
                  {skill.notes ? (
                    <Text style={[styles.skillNotes, rtlText(isRtl)]}>{skill.notes}</Text>
                  ) : null}
                </View>
              </View>
              <Text style={[styles.skillScore, styles.tabular]}>{skill.score}/5</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  root: {
    gap: 16,
  },
  passportTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  passportBadgeRow: {
    alignItems: 'center',
    gap: 6,
  },
  passportBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9DB7FF',
    letterSpacing: 0.6,
  },
  passportCode: {
    fontSize: 11,
    color: '#9DB7FF',
    ...DREVO_TYPE.mono,
  },
  studentName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  studentSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  passportStatsRow: {
    gap: 10,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.16)',
  },
  passportStatCol: {
    flex: 1,
  },
  passportStatLabel: {
    fontSize: 11,
    color: '#9DB7FF',
  },
  passportStatVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 2,
    ...DREVO_TYPE.mono,
  },
  passportStatValGreen: {
    fontSize: 16,
    fontWeight: '900',
    color: '#4AE396',
    marginTop: 2,
    ...DREVO_TYPE.mono,
  },
  checklistCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    gap: 12,
  },
  checklistTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  skillRow: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  skillRowDone: {
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  skillRowIdle: {
    backgroundColor: DREVO_COLORS.canvas,
    borderColor: DREVO_COLORS.border,
  },
  skillLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 10,
  },
  skillTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  skillNotes: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  skillScore: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    ...DREVO_TYPE.mono,
  },
});
