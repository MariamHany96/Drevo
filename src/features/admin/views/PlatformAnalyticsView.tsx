import React, { useState, useEffect } from 'react';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import {
  Activity,
  DollarSign,
  ShieldCheck,
  MapPin,
  RotateCcw,
  Download,
  FileSpreadsheet,
  Wallet,
  CheckCircle2,
} from 'lucide-react';

export const PlatformAnalyticsView: React.FC = () => {
  const {
    isRtl,
    rejectionRecords,
    instructors,
    disputes,
    payments,
    financeTotals,
    setShowBookingSuccessToast,
  } = useApp();

  const [timeRange, setTimeRange] = useState<'30d' | '90d' | 'ytd'>('30d');
  const [students, setStudents] = useState<any[]>([]);

  useEffect(() => {
    ApiService.getStudents().then((stds) => {
      if (Array.isArray(stds)) setStudents(stds);
    });
  }, []);

  const totalFines = rejectionRecords.reduce((acc, r) => acc + r.penaltyAppliedEgp, 0);
  const totalCompensations = rejectionRecords.reduce((acc, r) => acc + r.studentCompensationEgp, 0);

  // Dynamic Financials
  const totalGmv = financeTotals.collectedEgp;
  const lockedEscrow = financeTotals.keptForLessonsEgp;
  const releasedPayouts = financeTotals.settledEgp;
  const refundedDisputes = financeTotals.refundedEgp;

  const verifiedCoaches = instructors.filter((i) => i.status === 'active' || i.verified);
  const readyGraduates = students.filter((s) => s.completedHours >= (s.totalRequiredHours || 20)).length;

  // Dynamic Geographic Cairo Zone Aggregation
  const ZONE_CONFIGS = [
    {
      nameEn: 'New Cairo & 5th Settlement',
      nameAr: 'القاهرة الجديدة والتجمع الخامس',
      keys: ['new cairo', '5th settlement', 'التجمع', 'القاهرة الجديدة'],
      avgBufferMinutes: 42,
    },
    {
      nameEn: 'Sheikh Zayed & 6th October',
      nameAr: 'الشيخ زايد ومدينة ٦ أكتوبر',
      keys: ['sheikh zayed', '6th october', 'zayed', 'october', 'زايد', 'أكتوبر'],
      avgBufferMinutes: 75,
    },
    {
      nameEn: 'Maadi, Degla & Katameya',
      nameAr: 'المعادي ودجلة والقطامية',
      keys: ['maadi', 'degla', 'katameya', 'المعادي', 'دجلة', 'القطامية'],
      avgBufferMinutes: 50,
    },
    {
      nameEn: 'Nasr City & Heliopolis',
      nameAr: 'مدينة نصر ومصر الجديدة',
      keys: ['nasr city', 'heliopolis', 'مدينة نصر', 'مصر الجديدة'],
      avgBufferMinutes: 38,
    },
    {
      nameEn: 'Alexandria Coastal Strip',
      nameAr: 'كورنيش وسموحة بالإسكندرية',
      keys: ['alexandria', 'smouha', 'corniche', 'الإسكندرية', 'سموحة'],
      avgBufferMinutes: 30,
    },
  ];

  const dynamicZones = ZONE_CONFIGS.map((z) => {
    const zoneCoaches = instructors.filter((i) =>
      z.keys.some(
        (k) =>
          (i.locationArea || '').toLowerCase().includes(k) ||
          (i.locationAreaAr || '').includes(k)
      )
    );
    const zoneStudents = students.filter((s) =>
      z.keys.some(
        (k) =>
          (s.area || '').toLowerCase().includes(k) ||
          (s.areaAr || '').includes(k)
      )
    );
    const coaches = zoneCoaches.length;
    const learners = zoneStudents.length;
    const lessons = zoneCoaches.reduce((acc, c) => acc + (c.completedLessons || 0), 0);
    const utilizationPercent =
      coaches > 0 ? Math.min(100, Math.round((learners / (coaches * 3 || 1)) * 100)) : 0;

    return {
      ...z,
      coaches,
      learners,
      lessons,
      utilizationPercent,
    };
  });

  const totalZoneActivity = dynamicZones.reduce((acc, z) => acc + z.coaches + z.learners, 0);

  // Dynamic Cancellation Breakdown from real rejectionRecords
  const totalCancellations = rejectionRecords.length;
  const cancellationBreakdown = [
    {
      key: 'mechanical',
      labelEn: 'Mechanical Breakdown (Dual Brake / Vehicle)',
      labelAr: 'عطل ميكانيكي طارئ بدواسات الأمان أو السيارة',
      count: rejectionRecords.filter((r) => r.reasonCategory === 'mechanical_emergency').length,
      color: 'bg-[#C27803]',
    },
    {
      key: 'traffic',
      labelEn: 'Severe Cairo Ring Road / Traffic Gridlock',
      labelAr: 'شلل مروري حاد على الطريق الدائري والمحور',
      count: rejectionRecords.filter((r) => r.reasonCategory === 'traffic_gridlock').length,
      color: 'bg-[#0044FC]',
    },
    {
      key: 'medical',
      labelEn: 'Medical / Family Emergency',
      labelAr: 'ظرف صحي أو عائلي طارئ',
      count: rejectionRecords.filter((r) => r.reasonCategory === 'medical_proof').length,
      color: 'bg-[#0B8A4E]',
    },
    {
      key: 'unexcused',
      labelEn: 'Unexcused / Late Cancellation (150 EGP Penalty)',
      labelAr: 'اعتذار غير مبرر (تطبيق غرامة ١٥٠ ج.م)',
      count: rejectionRecords.filter((r) => r.reasonCategory === 'unexcused_conflict' || r.penaltyAppliedEgp > 0).length,
      color: 'bg-[#B42318]',
    },
  ].map((item) => ({
    ...item,
    percent: totalCancellations > 0 ? Math.round((item.count / totalCancellations) * 100) : 0,
  }));

  const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const escapeCell = (val: string | number) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowBookingSuccessToast(
      isRtl ? `تم تصدير التقرير (${filename}) بنجاح.` : `Report exported: ${filename}`
    );
  };

  return (
    <div className="space-y-6 yd-rise">
      {/* Top Header & Range Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A1230] flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#0044FC]" />
            <span>{isRtl ? 'تحليلات الأداء والرقابة التشغيلية' : 'Platform Operations & Analytics'}</span>
          </h2>
          <p className="text-xs text-[#5F6582] mt-1">
            {isRtl
              ? 'المبالغ المحفوظة للحصص والطلب حسب المنطقة'
              : 'Payments kept for lessons and demand by region'}
          </p>
        </div>

        {/* Range Selector */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E9ECF3] border border-[#E4E7EF] rounded-[14px] text-xs max-w-full">
          {(['30d', '90d', 'ytd'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-[10px] font-semibold transition-all cursor-pointer whitespace-nowrap yd-press ${
                timeRange === r
                  ? 'bg-white text-[#0044FC] font-bold shadow-xs'
                  : 'text-[#3D4466] hover:text-[#0A1230]'
              }`}
            >
              {r === '30d'
                ? isRtl ? 'آخر ٣٠ يوماً' : 'Last 30 Days'
                : r === '90d'
                ? isRtl ? 'آخر ٩٠ يوماً' : '90 Days'
                : isRtl ? 'عام ٢٠٢٦' : 'YTD 2026'}
            </button>
          ))}
        </div>
      </div>

      {/* Main 4-Pillar Executive Dashboard Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Financial GMV & Escrow */}
        <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider">
              {isRtl ? 'حجم المعاملات الإجمالي' : 'Gross Volume (GMV)'}
            </span>
            <span className="p-2 rounded-[12px] bg-[#EBF0FF] text-[#0044FC]">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <span className="font-mono tabular-nums text-2xl font-extrabold text-[#0A1230] block">
            {totalGmv.toLocaleString()} <span className="text-xs text-[#5F6582] font-sans">{isRtl ? 'ج.م' : 'EGP'}</span>
          </span>
          <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#E4E7EF] text-[#5F6582]">
            <span>{isRtl ? 'محفوظ للحصص:' : 'Kept for lessons:'}</span>
            <span className="font-mono tabular-nums font-bold text-[#0044FC]">
              {lockedEscrow.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </span>
          </div>
        </div>

        {/* Metric 2: Coaches */}
        <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider">
              {isRtl ? 'المدربون النشطون' : 'Active coaches'}
            </span>
            <span className="p-2 rounded-[12px] bg-[#E6F6EE] text-[#0B8A4E]">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-2xl font-extrabold text-[#0B8A4E]">
              {verifiedCoaches.length}
            </span>
            <span className="text-[11px] text-[#5F6582] tabular-nums">
              {isRtl ? 'مدرب' : 'coaches'}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#E4E7EF] text-[#5F6582]">
            <span>{isRtl ? 'أكملوا ساعاتهم:' : 'Finished their hours:'}</span>
            <span className="font-mono tabular-nums font-bold text-[#0B8A4E]">
              {readyGraduates} {isRtl ? 'متدرب' : 'learners'}
            </span>
          </div>
        </div>

        {/* Metric 3: Fleet Reliability & Fines */}
        <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider">
              {isRtl ? 'غرامات الالتزام بالمواعيد' : 'Punctuality Penalties'}
            </span>
            <span className="p-2 rounded-[12px] bg-[#FDECEA] text-[#B42318]">
              <RotateCcw className="w-4 h-4" />
            </span>
          </div>
          <span className="font-mono tabular-nums text-2xl font-extrabold text-[#B42318] block">
            {totalFines.toLocaleString()} <span className="text-xs text-[#5F6582] font-sans">{isRtl ? 'ج.م' : 'EGP'}</span>
          </span>
          <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#E4E7EF] text-[#5F6582]">
            <span>{isRtl ? 'تعويضات الطلاب:' : 'Student Credits:'}</span>
            <span className="font-mono tabular-nums font-bold text-[#0B8A4E]">
              {totalCompensations.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </span>
          </div>
        </div>

        {/* Metric 4: GPS Geofence Accuracy */}
        <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider">
              {isRtl ? 'الشكاوى' : 'Complaints'}
            </span>
            <span className="p-2 rounded-[12px] bg-[#EBF0FF] text-[#0044FC]">
              <MapPin className="w-4 h-4" />
            </span>
          </div>
          <span className="font-mono tabular-nums text-2xl font-extrabold text-[#0A1230] block">
            {disputes.length}
          </span>
          <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#E4E7EF] text-[#5F6582]">
            <span>{isRtl ? 'مفتوحة:' : 'Open:'}</span>
            <span className="font-mono tabular-nums font-bold text-[#7A4D00]">
              {disputes.filter((d) => d.status === 'pending_review').length} {isRtl ? 'حالات' : 'cases'}
            </span>
          </div>
        </div>
      </div>

      {/* Cairo Geographic Density & Transit Zone Matrix */}
      <div className="rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E4E7EF] flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0A1230] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#0044FC]" />
              <span>{isRtl ? 'توزيع الطلب ومعدلات الاستيعاب بمناطق القاهرة الكبرى' : 'Regional Zone Capacity & Transit Buffers'}</span>
            </h3>
            <p className="text-xs text-[#5F6582] mt-0.5">
              {isRtl
                ? 'فحص زمن الانتقال الإلزامي بين المناطق (المحور والدائري) ومعدل إشغال جدول المدربين'
                : 'Transit buffer compliance and instructor calendar utilization across zones'}
            </p>
          </div>

          <span className="text-xs font-mono tabular-nums text-[#0B8A4E] font-bold" data-testid="active-learners-count">
            {students.length} {isRtl ? 'متدرب نشط' : 'Active Learners'} · {instructors.length} {isRtl ? 'مدرب' : 'Coaches'}
          </span>
        </div>

        {totalZoneActivity === 0 ? (
          <div
            data-testid="cairo-zones-empty-state"
            className="p-8 text-center text-[#5F6582] bg-[#F6F7FA] rounded-2xl border border-dashed border-[#C9CEDB] space-y-2"
          >
            <MapPin className="w-7 h-7 mx-auto text-[#5F6582]" />
            <h4 className="text-xs font-bold text-[#0A1230]">
              {isRtl ? 'لا توجد بيانات جغرافية نشطة حالياً' : 'No Regional Activity Logged Yet'}
            </h4>
            <p className="text-[11px] text-[#5F6582] max-w-sm mx-auto">
              {isRtl
                ? 'عند تسجيل المتدربين والمدربين في مناطق القاهرة والجيزة والإسكندرية، ستظهر مؤشرات كثافة الطلب هنا فورياً.'
                : 'As students and instructors register across Egypt, regional capacity and buffer analytics will populate automatically.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-xs text-start">
              <thead className="bg-[#F6F7FA] text-[#5F6582] border-b border-[#E4E7EF] text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">{isRtl ? 'المنطقة الجغرافية' : 'Geographic Zone'}</th>
                  <th className="py-2.5 px-3 text-center">{isRtl ? 'المتدربون' : 'Active Students'}</th>
                  <th className="py-2.5 px-3 text-center">{isRtl ? 'المدربون' : 'Coaches'}</th>
                  <th className="py-2.5 px-3 text-center">{isRtl ? 'حصص مكتملة' : 'Lessons'}</th>
                  <th className="py-2.5 px-3 text-center">{isRtl ? 'متوسط وقت الطريق' : 'Avg Transit Buffer'}</th>
                  <th className="py-2.5 px-3 text-end">{isRtl ? 'نسبة الإشغال' : 'Capacity Load'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EF]">
                {dynamicZones.map((zone) => (
                  <tr key={zone.nameEn} className="hover:bg-[#F6F7FA]/80 transition-colors">
                    <td className="py-3 px-3">
                      <span className="font-bold text-[#0A1230] block">
                        {isRtl ? zone.nameAr : zone.nameEn}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums text-[#3D4466]">
                      {zone.learners}
                    </td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-[#0044FC]">
                      {zone.coaches}
                    </td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-[#0B8A4E]">
                      {zone.lessons}
                    </td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums text-[#3D4466]">
                      {zone.avgBufferMinutes} {isRtl ? 'دقيقة' : 'mins'}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-mono tabular-nums text-xs font-bold text-[#0A1230]">
                          {zone.utilizationPercent}%
                        </span>
                        <div className="w-16 h-2 bg-[#F0F2F7] rounded-full overflow-hidden border border-[#E4E7EF]">
                          <div
                            className={`h-full rounded-full ${
                              zone.utilizationPercent > 85 ? 'bg-[#C27803]' : 'bg-[#0B8A4E]'
                            }`}
                            style={{ width: `${zone.utilizationPercent}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2-Column Section: Cancellation Breakdown + Escrow Settlement & CSV Exports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left Column: Real Cancellation Root Causes */}
        <div className="p-5 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E4E7EF]">
            <h3 className="text-sm font-bold text-[#0A1230] flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-[#B42318]" />
              <span>{isRtl ? 'تحليل أسباب اعتذار وإلغاء المدربين' : 'Instructor Cancellation Root Causes'}</span>
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-[#5F6582]">
              {totalCancellations} {isRtl ? 'سجل' : 'logged'}
            </span>
          </div>

          {totalCancellations === 0 ? (
            <div className="p-6 rounded-[16px] bg-[#F6F7FA] border border-dashed border-[#C9CEDB] text-center space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-[#0B8A4E] mx-auto" />
              <p className="text-xs font-bold text-[#0A1230]">
                {isRtl ? 'صفر إلغاءات غير مبررة مسجلة' : 'Zero Cancellations Recorded'}
              </p>
              <p className="text-[11px] text-[#5F6582]">
                {isRtl
                  ? 'ستظهر نسب أسباب الاعتذار تلقائياً هنا عند حدوث أي إلغاء من المدربين.'
                  : 'Root-cause ratios populate automatically whenever a coach logs a cancellation.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {cancellationBreakdown.map((cause) => (
                <div key={cause.key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[#3D4466] font-medium">
                      {isRtl ? cause.labelAr : cause.labelEn}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[#0A1230]">
                      {cause.count} ({cause.percent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#F0F2F7] rounded-full overflow-hidden border border-[#E4E7EF]">
                    <div className={`h-full rounded-full ${cause.color}`} style={{ width: `${cause.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] text-[11px] text-[#3D4466] leading-relaxed">
            {isRtl
              ? 'لائحة الامتثال: تُخصم غرامة ١٥٠ ج.م آلياً على أي اعتذار غير مبرر وتُحوّل كتعويض فوري لمحفظة المتدرب.'
              : 'Compliance Policy: 150 EGP penalty is held from coach payouts for unexcused cancellations and credited directly to the student.'}
          </div>
        </div>

        {/* Right Column: Escrow Financial Settlement & Operational Reports */}
        <div className="p-5 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E4E7EF]">
            <h3 className="text-sm font-bold text-[#0A1230] flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#0B8A4E]" />
              <span>{isRtl ? 'التسويات المالية وتصدير التقارير' : 'Settlement & CSV Reports'}</span>
            </h3>
            <span className="text-[11px] font-mono text-[#5F6582]">
              {isRtl ? 'سجل المنصة' : 'Platform records'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF]">
              <span className="text-[#5F6582] text-[11px] block">{isRtl ? 'محفوظ للحصص:' : 'Kept for lessons'}</span>
              <span className="font-mono tabular-nums font-bold text-[#0A1230] text-sm block mt-0.5">
                {lockedEscrow.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF]">
              <span className="text-[#5F6582] text-[11px] block">{isRtl ? 'أرباح منصرفة للمدربين:' : 'Released Payouts'}</span>
              <span className="font-mono tabular-nums font-bold text-[#0B8A4E] text-sm block mt-0.5">
                {releasedPayouts.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF]">
              <span className="text-[#5F6582] text-[11px] block">{isRtl ? 'مبالغ مستردة للنزاعات:' : 'Dispute Refunds'}</span>
              <span className="font-mono tabular-nums font-bold text-[#B42318] text-sm block mt-0.5">
                {refundedDisputes.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF]">
              <span className="text-[#5F6582] text-[11px] block">{isRtl ? 'توقيت العمليات (القاهرة):' : 'Cairo Operations Time'}</span>
              <span dir="ltr" className="font-mono tabular-nums font-bold text-[#0044FC] text-sm inline-block mt-0.5">
                {new Date().toLocaleTimeString(isRtl ? 'ar-EG' : 'en-US', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' })} {isRtl ? 'توقيت القاهرة' : 'EET'}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E4E7EF] space-y-2">
            <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0044FC]" />
              <span>{isRtl ? 'تصدير تقارير المنصة كملفات جدولية:' : 'Export Operational Reports (CSV):'}</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'drevo-instructors.csv',
                    ['ID', 'Name', 'Area', 'Vehicle', 'Rate EGP', 'Status', 'Completed Lessons'],
                    instructors.map((i) => [
                      i.id,
                      i.name,
                      i.locationArea,
                      i.vehicleModel,
                      i.hourlyRateEgp,
                      i.status || 'pending',
                      i.completedLessons,
                    ])
                  )
                }
                className="min-h-[40px] px-3.5 py-2 rounded-[14px] bg-[#F6F7FA] hover:bg-[#EBF0FF] text-[#3D4466] hover:text-[#0044FC] border border-[#E4E7EF] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap yd-press"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isRtl ? 'المدربون' : 'Instructors'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'drevo-students.csv',
                    ['ID', 'Name', 'Phone', 'Area', 'Completed Hours', 'Required Hours'],
                    students.map((s) => [
                      s.id || '',
                      s.name || '',
                      s.phone || '',
                      s.area || '',
                      s.completedHours || 0,
                      s.totalRequiredHours || 20,
                    ])
                  )
                }
                className="min-h-[40px] px-3.5 py-2 rounded-[14px] bg-[#F6F7FA] hover:bg-[#EBF0FF] text-[#3D4466] hover:text-[#0044FC] border border-[#E4E7EF] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap yd-press"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isRtl ? 'الطلاب' : 'Students'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'drevo-payments-ledger.csv',
                    ['Payment ID', 'Amount EGP', 'Method', 'Status', 'Timestamp'],
                    (payments || []).map((p) => [
                      p.id,
                      p.amountEgp,
                      p.paymentMethod || 'paymob_card',
                      p.gatewayStatus || 'verified_in_escrow',
                      p.paidAt || p.createdAt || '',
                    ])
                  )
                }
                className="min-h-[40px] px-3.5 py-2 rounded-[14px] bg-[#F6F7FA] hover:bg-[#EBF0FF] text-[#3D4466] hover:text-[#0044FC] border border-[#E4E7EF] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap yd-press"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isRtl ? 'المدفوعات' : 'Payments'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

