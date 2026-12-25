import type { Instructor, ShiftId, TransmissionType } from '../types';
import {
  getDriverAvailableShiftsForDay,
  type UpcomingDateOption,
} from './shiftSchedule.ts';
import { doesAreaMatch } from './areaMatcher.ts';

export interface RankedInstructorMatch {
  instructor: Instructor;
  score: number; // 0..100 normalized recommendation percentage
  rawPoints: number;
  rank: number; // 1-indexed
  reasons: string[];
}

export interface RankMatchingOptions {
  preferredArea?: string;
  preferredAreaAr?: string;
  preferredTransmission?: TransmissionType | 'all';
  selectedDateOption?: UpcomingDateOption | null;
  selectedShift?: ShiftId | 'all';
}

export function doesInstructorCoverArea(
  inst: Instructor,
  targetArea?: string,
  targetAreaAr?: string
): boolean {
  return doesAreaMatch(
    [inst.locationArea, inst.locationAreaAr, ...(inst.serviceAreas || [])],
    [targetArea, targetAreaAr],
    { allowWildcardRequest: true }
  );
}

/**
 * Multi-factor driver ranking algorithm built to scale cleanly across 100+ coaches
 * across multiple partner centers & independent drivers:
 *  - Area match (up to 32 pts)
 *  - Exact Date & Shift availability match (up to 24 pts)
 *  - Transmission alignment (up to 14 pts)
 *  - Quality: rating, Moroor pass rate & years of experience (up to 20 pts)
 *  - Load balancing fairness so newer/idle drivers get surfaced (up to 10 pts)
 */
export function rankMatchingInstructors(
  coaches: Instructor[],
  options: RankMatchingOptions = {}
): RankedInstructorMatch[] {
  const {
    preferredArea = '',
    preferredTransmission = 'all',
    selectedDateOption = null,
    selectedShift = 'all',
  } = options;

  const scored = coaches.map((inst) => {
    let pts = 0;
    const reasons: string[] = [];

    // 1. Area proximity bonus (0..32)
    if (preferredArea && doesInstructorCoverArea(inst, preferredArea)) {
      pts += 32;
      reasons.push('area_match');
    } else {
      pts += 8;
    }

    // 2. Exact Shift & Date verification bonus (0..24)
    const dayShifts = getDriverAvailableShiftsForDay(inst, selectedDateOption || undefined);
    if (selectedShift !== 'all' && dayShifts.includes(selectedShift)) {
      pts += 24;
      reasons.push('exact_shift');
    } else if (dayShifts.length > 0) {
      pts += Math.min(20, 12 + dayShifts.length * 3);
    } else {
      pts += 4;
    }

    // 3. Transmission compatibility (0..14)
    if (
      preferredTransmission !== 'all' &&
      (inst.transmission === preferredTransmission || inst.transmission === 'both')
    ) {
      pts += 14;
      reasons.push('transmission_match');
    } else {
      pts += 6;
    }

    // 4. Quality metrics: rating (5.0 -> 10 pts), passRate (100% -> 6 pts), experience (0..4 pts)
    const ratingScore = Math.min(10, (Math.max(3.5, inst.rating || 4.8) / 5) * 10);
    const passScore = Math.min(6, ((inst.passRate || 0) / 100) * 6);
    const expScore = Math.min(4, ((inst.experienceYears || 4) / 10) * 4);
    pts += ratingScore + passScore + expScore;

    // 5. Fairness load-balance (0..10): avoid monopolizing a single driver when 100+ exist
    const loadPenalty = (inst.totalBookingsCount || 0) * 1.4;
    const fairnessPts = Math.max(0, 10 - loadPenalty);
    pts += fairnessPts;

    const clampedPct = Math.max(70, Math.min(99, Math.round(pts)));
    return {
      instructor: inst,
      score: clampedPct,
      rawPoints: pts,
      reasons,
    };
  });

  scored.sort((a, b) => {
    if (Math.abs(b.rawPoints - a.rawPoints) > 0.25) return b.rawPoints - a.rawPoints;
    return (b.instructor.rating || 5) - (a.instructor.rating || 5);
  });

  // Gentle top-tier provider interleaving so top matches include diverse vetted drivers
  const centerTop = scored.filter(
    (s) => s.instructor.providerType === 'center_driver' || Boolean(s.instructor.centerId)
  );
  const indepTop = scored.filter(
    (s) => s.instructor.providerType !== 'center_driver' && !s.instructor.centerId
  );

  const balanced: typeof scored = [];
  if (centerTop.length > 0 && indepTop.length > 0) {
    let ci = 0;
    let ii = 0;
    while (ci < centerTop.length || ii < indepTop.length) {
      if (ci < centerTop.length && ii < indepTop.length) {
        if (centerTop[ci].rawPoints >= indepTop[ii].rawPoints - 4) {
          balanced.push(centerTop[ci++]);
          if (ii < indepTop.length) balanced.push(indepTop[ii++]);
        } else {
          balanced.push(indepTop[ii++]);
          if (ci < centerTop.length) balanced.push(centerTop[ci++]);
        }
      } else if (ci < centerTop.length) {
        balanced.push(centerTop[ci++]);
      } else {
        balanced.push(indepTop[ii++]);
      }
    }
  } else {
    balanced.push(...scored);
  }

  return balanced.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
