import { formatWhen } from '@core/utils/formatWhen';
import React, { useState, useEffect } from 'react';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import { OnboardingQueueView } from './views/OnboardingQueueView';
import { InstructorVerificationView } from './views/InstructorVerificationView';
import { PlatformAnalyticsView } from './views/PlatformAnalyticsView';
import { PackagesManagementView } from './views/PackagesManagementView';
import { BusinessPlanView } from './views/BusinessPlanView';
import { CentersManagementView } from './views/CentersManagementView';
import { FinanceDesk } from './views/FinanceDesk';
import { ActivityLogView } from './views/ActivityLogView';
import { PREVIEW_FEATURES } from '@core/config';
import { Avatar, EmptyState } from '@shared/ui';
import {
  ShieldCheck,
  Briefcase,
  AlertTriangle,
  FileText,
  DollarSign,
  Activity,
  RotateCcw,
  Search,
  Smartphone,
  Download,
  UserCheck,
  Package,
  Calendar,
  CreditCard,
  FileSpreadsheet,
  CheckCircle2,
  Building2,
  BellRing,
} from 'lucide-react';

export const AdminWebPortal: React.FC = () => {
  const {
    setRole,
    language,
    isRtl,
    disputes,
    resolveDispute,
    rejectionRecords,
    adminReviewRejection,
    instructors,
    pendingInstructors,
    packages,
    packagePass,
    setShowBookingSuccessToast,
    payments,
    financeTotals,
    trainingCenters,
    partnerNotifications,
    markNotificationRead,
    signOutUser,
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    'onboarding' | 'centers' | 'bookings' | 'packages' | 'payments_reports' | 'verification' | 'analytics' | 'cancellations' | 'disputes' | 'business_plan' | 'activity'
  >('onboarding');
  const [searchQuery, setSearchQuery] = useState('');
  const [studentsList, setStudentsList] = useState<any[]>([]);

  useEffect(() => { void ApiService.getStudents().then((list) => { if (Array.isArray(list)) setStudentsList(list); }); }, []);

  const totalFinesCollectedEgp = rejectionRecords.reduce((acc, r) => acc + r.penaltyAppliedEgp, 0);
  const totalCollectedEgp = financeTotals.collectedEgp;
  const lockedEscrowEgp = financeTotals.keptForLessonsEgp;
  const pendingIds = new Set<string>([
    ...instructors.filter((i) => i.status === 'pending' || !i.verified).map((i) => i.id),
    ...(pendingInstructors || []).map((i) => i.id),
  ]);
  const pendingApplicantsCount = pendingIds.size;
  const pendingCentersCount = (trainingCenters || []).filter((c) => c.status === 'pending' || c.status === 'docs_requested').length;
  const unreadAdminNotifs = (partnerNotifications || []).filter(
    (n) => n.recipientRole === 'admin' && !n.isRead
  );
  const latestAdminNotif = unreadAdminNotifs[0];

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

  const filteredRejections = rejectionRecords.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.instructorName.toLowerCase().includes(q) ||
      r.studentName.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      r.reasonDescription.toLowerCase().includes(q) ||
      r.reasonDescriptionAr.includes(q)
    );
  });

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-full min-h-screen bg-[#F6F7FA] text-[#0A1230] flex flex-col font-sans overflow-x-hidden selection:bg-[#0044FC] selection:text-white"
    >
      {/* Top Operations Widescreen Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E4E7EF] px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 yd-card-subtle">
        {/* Brand & Portal Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl font-black tracking-tight text-[#0A1230] flex items-center gap-1 shrink-0">
              <span>Dre</span><span className="text-[#0044FC]">vo</span>
            </span>
            <span className="text-xs font-bold text-[#5F6582] border-s border-[#E4E7EF] ps-2.5 sm:ps-3 truncate">
              {isRtl ? 'بوابة الإدارة المركزية' : 'Operations Portal'}
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 ps-4 border-s border-[#E4E7EF] text-xs text-[#5F6582]">
            <span>{isRtl ? 'توقيت القاهرة:' : 'Cairo:'}</span>
            <strong dir="ltr" className="font-mono tabular-nums text-[#0A1230] inline-block">
              {new Date().toLocaleTimeString(isRtl ? 'ar-EG' : 'en-US', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' })} {isRtl ? 'توقيت القاهرة' : 'EET'}
            </strong>
          </div>
        </div>

        {/* Global Search Bar */}
        <div className="flex-1 max-w-md relative hidden md:block">
          <Search className="w-4 h-4 text-[#5F6582] absolute start-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isRtl ? 'بحث في السجلات، المدربين، المتدربين، أو الباقات...' : 'Search records, coaches, packages, or national ID...'}
            className="w-full min-h-[40px] ps-10 pe-3.5 py-2 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs text-[#0A1230] placeholder:text-[#5F6582] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
          />
        </div>

        {/* Quick Actions & Role Switcher */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">

          {/* In-App Portal Switchers (Work inside iOS PWA & AI Studio Preview without external URL blockers) */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs">
            <button
              type="button"
              onClick={async () => { await signOutUser(); setRole('center'); }}
              title={isRtl ? 'تسجيل الخروج وفتح بوابة المركز' : 'Sign out and open the centre portal'}
              className="min-h-[40px] px-3.5 py-2 rounded-[12px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] border border-[#D6E0FF] flex items-center justify-center gap-1.5 font-bold leading-snug text-center transition-all yd-press cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isRtl ? 'بوابة المركز' : 'Center Portal'}</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              title={isRtl ? 'تسجيل الخروج' : 'Sign out'}
              className="min-h-[40px] px-3.5 py-2 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] border border-[#E4E7EF] flex items-center justify-center gap-1.5 font-semibold leading-snug text-center transition-all yd-press cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
              <span>{isRtl ? 'تسجيل الخروج' : 'Sign out'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Portal Body: Sidebar + Content */}
      <div className="flex-1 flex flex-col md:flex-row min-w-0 overflow-x-hidden">
        {/* Navigation Sidebar */}
        <aside className="w-64 border-e border-[#E4E7EF] bg-white p-4 flex flex-col justify-between hidden md:flex shrink-0">
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6582] px-3 block mb-2">
                {isRtl ? 'قوائم التشغيل والرقابة' : 'OPERATIONS & COMPLIANCE'}
              </span>

              <nav className="space-y-1">
                {[
                  {
                    id: 'onboarding',
                    icon: UserCheck,
                    labelEn: 'Onboarding & Clients',
                    labelAr: 'فحص المدربين وسجل الطلاب',
                    badge: pendingApplicantsCount,
                    badgeColor: 'bg-[#FFF4DC] text-[#7A4D00] font-bold',
                  },
                  {
                    id: 'centers',
                    icon: Building2,
                    labelEn: 'Partner Centers',
                    labelAr: 'مراكز التدريب الشريكة',
                    badge: unreadAdminNotifs.length > 0
                      ? unreadAdminNotifs.length
                      : pendingCentersCount > 0
                      ? pendingCentersCount
                      : (trainingCenters || []).length,
                    badgeColor: unreadAdminNotifs.length > 0
                      ? 'bg-[#FDECEA] text-[#B42318] font-bold'
                      : pendingCentersCount > 0
                      ? 'bg-[#FFF4DC] text-[#7A4D00] font-bold'
                      : 'bg-[#EBF0FF] text-[#0044FC] font-bold',
                  },
                  {
                    id: 'bookings',
                    icon: Calendar,
                    labelEn: 'Bookings & Passes',
                    labelAr: 'إدارة الحجوزات والباقات',
                    badge: packagePass ? 1 : 0,
                    badgeColor: 'bg-[#E6F6EE] text-[#0B8A4E] font-bold',
                  },
                  {
                    id: 'packages',
                    icon: Package,
                    labelEn: 'Packages & Pricing',
                    labelAr: 'إدارة الباقات والأسعار',
                    badge: packages.length,
                    badgeColor: 'bg-[#EBF0FF] text-[#0044FC] font-bold',
                  },
                  {
                    id: 'payments_reports',
                    icon: CreditCard,
                    labelEn: 'Payments, Refunds & Reports',
                    labelAr: 'المدفوعات والمرتجعات والتقارير',
                    badge: (payments || []).length,
                    badgeColor: 'bg-[#E6F6EE] text-[#0B8A4E] font-bold',
                  },
                  {
                    id: 'verification',
                    icon: ShieldCheck,
                    labelEn: 'Instructor Roster',
                    labelAr: 'دليل المدربين المعتمدين',
                    badge: instructors.length,
                    badgeColor: 'bg-[#E6F6EE] text-[#0B8A4E] font-bold',
                  },
                  {
                    id: 'analytics',
                    icon: Activity,
                    labelEn: 'Platform Analytics',
                    labelAr: 'تحليلات المنظومة والأداء',
                  },
                  {
                    id: 'cancellations',
                    icon: RotateCcw,
                    labelEn: 'Cancellations & Penalties',
                    labelAr: 'سجل الإلغاءات والغرامات',
                    badge: rejectionRecords.length,
                  },
                  {
                    id: 'disputes',
                    icon: AlertTriangle,
                    labelEn: 'Lesson Complaints',
                    labelAr: 'نزاعات المواقع والتقارب',
                    badge: disputes.filter((d) => d.status === 'pending_review').length,
                    badgeColor: 'bg-[#FDECEA] text-[#B42318] font-bold',
                  },
                  {
                    id: 'business_plan',
                    icon: Briefcase,
                    labelEn: 'Business Plan & Pitch',
                    labelAr: 'دراسة الجدوى وخطة العمل',
                    badgeColor: 'bg-[#E6F6EE] text-[#0B8A4E] font-bold',
                    highlight: true,
                  },
                  {
                    id: 'activity',
                    icon: FileText,
                    labelEn: 'Activity Log',
                    labelAr: 'سجل النشاط',
                    highlight: false,
                  },
                ].filter((item) => item.id !== 'business_plan' || PREVIEW_FEATURES).map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id as any)}
                      className={`w-full min-h-[42px] flex items-center justify-between px-3.5 py-2.5 rounded-[14px] border text-xs font-semibold transition-all cursor-pointer yd-press ${
                        isActive
                          ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
                          : 'border-transparent text-[#3D4466] hover:text-[#0A1230] hover:bg-[#F6F7FA]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-[#0044FC]' : item.highlight ? 'text-[#0044FC]' : 'text-[#5F6582]'}`} />
                        <span>{isRtl ? item.labelAr : item.labelEn}</span>
                      </div>

                      {item.badge !== undefined && item.badge > 0 && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono tabular-nums font-bold ${isActive ? 'bg-white text-[#0044FC]' : item.badgeColor || 'bg-[#F0F2F7] text-[#3D4466]'}`}>
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Quick Escrow & System Snapshot */}
            <div className="p-4 rounded-[20px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-2 text-xs yd-card-subtle">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#5F6582] block">
                {isRtl ? 'مبالغ الحصص القادمة' : 'KEPT FOR LESSONS'}
              </span>
              <div className="flex items-center justify-between">
                <span className="text-[#3D4466]">{isRtl ? 'الرصيد المحتجز:' : 'Kept for lessons:'}</span>
                <span className="font-mono tabular-nums font-bold text-[#0B8A4E]">
                  {lockedEscrowEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#5F6582] pt-1 border-t border-[#E4E7EF]">
                <span>{isRtl ? 'غرامات الشهر:' : 'Fines Levied:'}</span>
                <span className="font-mono tabular-nums text-[#B42318] font-bold">
                  {totalFinesCollectedEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </span>
              </div>
            </div>
          </div>

          {/* Portal Summary Footer */}
          <div className="pt-3 border-t border-[#E4E7EF] text-[11px] text-[#5F6582] flex items-center justify-between">
            <span>{isRtl ? 'منصة دريفو مصر' : 'Drevo Egypt'}</span>
            <span className="font-mono font-semibold text-[#0A1230]">
              {isRtl ? 'ج.م · القاهرة' : 'EGP · Cairo'}
            </span>
          </div>
        </aside>

        {/* Content View Area */}
        <main className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
          {/* Mobile Global Search Bar */}
          <div className="relative md:hidden">
            <Search className="w-4 h-4 text-[#5F6582] absolute start-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRtl ? 'بحث في السجلات، المدربين، أو الباقات...' : 'Search records, coaches, packages...'}
              className="w-full min-h-[40px] ps-10 pe-3.5 py-2 bg-white border border-[#E4E7EF] rounded-[14px] text-xs text-[#0A1230] placeholder:text-[#5F6582] focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF] transition-all"
            />
          </div>

          {/* Mobile Tab Selector */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar md:hidden pb-1 text-xs">
            {(['onboarding', 'centers', 'bookings', 'packages', 'payments_reports', 'verification', 'analytics', 'cancellations', 'disputes', 'business_plan', 'activity'] as const).filter((t) => t !== 'business_plan' || PREVIEW_FEATURES).map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-[12px] border shrink-0 font-bold transition-all cursor-pointer yd-press text-center leading-snug break-words ${
                  activeTab === t
                    ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
                    : 'bg-white border-[#E4E7EF] text-[#3D4466]'
                }`}
              >
                {t === 'onboarding'
                  ? isRtl ? 'التدقيق والمتدربون' : 'Onboarding'
                  : t === 'centers'
                  ? isRtl ? 'مراكز التدريب' : 'Centers'
                  : t === 'bookings'
                  ? isRtl ? 'الحجوزات والباقات' : 'Bookings'
                  : t === 'packages'
                  ? isRtl ? 'الباقات والأسعار' : 'Packages'
                  : t === 'payments_reports'
                  ? isRtl ? 'المدفوعات والتقارير' : 'Payments & Reports'
                  : t === 'verification'
                  ? isRtl ? 'دليل المدربين' : 'Coaches'
                  : t === 'analytics'
                  ? isRtl ? 'التحليلات' : 'Analytics'
                  : t === 'cancellations'
                  ? isRtl ? 'الإلغاءات' : 'Penalties'
                  : t === 'disputes'
                  ? isRtl ? 'الشكاوى' : 'Complaints'
                  : t === 'business_plan'
                  ? isRtl ? 'دراسة الجدوى' : 'Business Plan'
                  : isRtl ? 'سجل النشاط' : 'Activity'}
              </button>
            ))}
          </div>

          {/* Live Admin Drive-Request & WhatsApp Escalation Banner */}
          {latestAdminNotif && (
            <div
              data-testid="admin-live-alert-banner"
              className="p-4 rounded-[20px] bg-[#FFF4DC] border border-[#F5DFA8] text-[#7A4D00] flex flex-wrap items-center justify-between gap-3 yd-card-subtle yd-rise"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-[#C27803] text-white flex items-center justify-center shrink-0">
                  <BellRing className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-extrabold text-xs sm:text-sm text-[#0A1230]">
                      {isRtl ? latestAdminNotif.titleAr : latestAdminNotif.titleEn}
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-white text-[#7A4D00] border border-[#F5DFA8] font-mono tabular-nums text-[10px] font-bold">
                      {unreadAdminNotifs.length} {isRtl ? 'إشعار جديد' : 'unread'}
                    </span>
                  </div>
                  <p className="text-xs text-[#3D4466] mt-0.5">
                    {isRtl ? latestAdminNotif.messageAr : latestAdminNotif.messageEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('centers');
                    markNotificationRead(latestAdminNotif.id);
                  }}
                  className="min-h-[38px] px-4 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
                >
                  {isRtl ? 'فتح المراكز والطلبات' : 'Open Centers & Requests'}
                </button>
                <button
                  type="button"
                  onClick={() => markNotificationRead(latestAdminNotif.id)}
                  className="min-h-[38px] px-3.5 py-2 rounded-[14px] bg-white hover:bg-[#F6F7FA] text-[#7A4D00] border border-[#F5DFA8] font-bold text-xs cursor-pointer yd-press"
                >
                  {isRtl ? 'تحديد كمقروء' : 'Dismiss'}
                </button>
              </div>
            </div>
          )}

          {/* TAB 1: ONBOARDING QUEUE & STUDENT ROSTER */}
          {activeTab === 'onboarding' && (
            <OnboardingQueueView searchQuery={searchQuery} />
          )}

          {/* TAB: TRAINING CENTERS PARTNER ECOSYSTEM */}
          {activeTab === 'centers' && (
            <CentersManagementView searchQuery={searchQuery} />
          )}

          {/* TAB 2: ACTIVE BOOKINGS & PACKAGE PASSES MANAGEMENT */}
          {activeTab === 'bookings' && (
            <div className="space-y-4 yd-rise">
              <div className="bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0A1230] flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#0044FC]" />
                    <span>{isRtl ? 'إدارة حجوزات وباقات التدريب النشطة' : 'Active Driving Lesson Bookings & Pass Allocations'}</span>
                  </h2>
                  <p className="text-xs text-[#5F6582] mt-0.5">
                    {isRtl
                      ? 'متابعة حية لحصص الطلاب، الكباتن المخصصين، رصيد الساعات المتبقية، وحسابات حماية الدفع المودعة'
                      : 'Live tracking of active student package passes, assigned certified coaches, lesson progress, and payment status'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-[12px] bg-[#E6F6EE] text-[#0B8A4E] font-bold text-xs border border-[#A6E2C4]">
                    {packagePass
                      ? isRtl ? 'باقة نشطة واحدة' : '1 Active Pass'
                      : isRtl ? '٠ باقات نشطة' : '0 Active Passes'}
                  </span>
                </div>
              </div>

              {/* Bookings Table / Cards */}
              {packagePass ? (
                <div className="bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E7EF] pb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={packagePass.instructorAvatar}
                        name={packagePass.instructorName}
                        size="md"
                        ring
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-extrabold text-sm text-[#0A1230]">
                            {isRtl ? (packagePass.packageTitleAr || packagePass.packageTitle) : packagePass.packageTitle}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-[#EBF0FF] text-[#0044FC] text-[10px] font-bold">
                            {packagePass.bookingStrategy === 'rolling_session'
                              ? isRtl ? 'جدولة مرنة' : 'Rolling Flexible'
                              : isRtl ? 'مواعيد ثابتة' : 'Locked Schedule'}
                          </span>
                        </div>
                        <p className="text-xs text-[#5F6582] mt-0.5 flex flex-wrap items-center gap-1">
                          <span>{isRtl ? 'المدرب المعتمد: ' : 'Coach: '}</span>
                          <span className="font-semibold text-[#0A1230]">{packagePass.instructorName}</span>
                          <span>·</span>
                          <span dir="ltr" className="font-mono tabular-nums">{packagePass.instructorPhone}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-end">
                      <span className="font-mono tabular-nums text-base font-black text-[#0044FC] block">
                        {(packagePass.totalPaidEgp || 4640).toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                      </span>
                      <span className="text-[10px] text-[#0B8A4E] font-bold bg-[#E6F6EE] px-2 py-0.5 rounded-full border border-[#A6E2C4]">
                        {isRtl ? 'مدفوعة' : 'Payment protected'}
                      </span>
                    </div>
                  </div>

                  {/* Sessions Matrix */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold text-[#3D4466]">
                        {isRtl ? 'تقدم الحصص التدريبية (١٠ حصص / ٢٠ ساعة):' : 'Curriculum Sessions Matrix (10 Lessons / 20 Hours):'}
                      </span>
                      <span className="font-mono tabular-nums text-[#0044FC] font-bold">
                        {packagePass.sessions.filter(s => s.status === 'completed').length} / {packagePass.totalSessions} {isRtl ? 'مكتمل' : 'Completed'}
                      </span>
                    </div>

                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                      {packagePass.sessions.map((sess) => {
                        const statusArMap: Record<string, string> = {
                          completed: '✓ مكتمل',
                          confirmed: 'مؤكد',
                          scheduled: 'مجدول',
                          pending: 'قيد الانتظار',
                          cancelled: 'ملغي',
                          available: 'متاح',
                        };
                        return (
                          <div
                            key={sess.sessionNumber}
                            className={`p-2 rounded-xl text-center border text-xs ${
                              sess.status === 'completed'
                                ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B8A4E] font-bold'
                                : sess.status === 'confirmed'
                                ? 'bg-[#EBF0FF] border-[#D6E0FF] text-[#0044FC] font-bold'
                                : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#5F6582]'
                            }`}
                          >
                            <span className="block font-mono tabular-nums text-[11px]">#{sess.sessionNumber}</span>
                            <span className="block text-[9px] mt-0.5 font-medium truncate capitalize">
                              {isRtl ? (statusArMap[sess.status] || sess.status) : (sess.status === 'completed' ? '✓ Done' : sess.status)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center bg-white border border-dashed border-[#C9CEDB] rounded-[20px] text-[#5F6582]">
                  <Calendar className="w-8 h-8 mx-auto mb-2 text-[#5F6582]" />
                  <p className="text-xs font-bold text-[#0A1230]">
                    {isRtl ? 'لا توجد باقات أو حجوزات نشطة حالياً' : 'Zero Active Package Passes'}
                  </p>
                  <p className="text-[11px] text-[#5F6582] mt-1">
                    {isRtl
                      ? 'عندما يقوم الطالب بحجز باقة مع مدرب، ستظهر كافة تفاصيل الحصص وجداولها هنا.'
                      : 'When students book a course package with a coach, live session progression will appear here.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PACKAGES & PRICING MANAGEMENT (ADMIN CREATED & PRICED) */}
          {activeTab === 'packages' && (
            <PackagesManagementView />
          )}

          {/* TAB: PAYMENTS, REFUNDS & REPORTS */}
          {activeTab === 'payments_reports' && (
            <div className="space-y-5 yd-rise">
              {/* Header & CSV Exports */}
              <div className="bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0A1230] flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#0044FC]" />
                    <span>{isRtl ? 'المدفوعات والمرتجعات والتقارير' : 'Payments, Refunds & Reports'}</span>
                  </h2>
                  <p className="text-xs text-[#5F6582] mt-0.5">
                    {isRtl
                      ? 'متابعة جميع معاملات الدفع (إنستاباي، بطاقات ميزة، المحافظ، فوري)، تسوية المرتجعات، وتصدير التقارير'
                      : 'Track InstaPay, Paymob Cards, Mobile Wallets, Fawry collections, dispute refunds, and export CSV reports'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'drevo-payments-ledger.csv',
                        ['Payment ID', 'Amount EGP', 'Method', 'Status', 'Timestamp'],
                        (payments || []).map((p) => [
                          p.id,
                          p.amountEgp,
                          p.paymentMethod || '',
                          p.gatewayStatus || '',
                          p.paidAt || p.createdAt || '',
                        ])
                      )
                    }
                    className="px-4 py-2 min-h-[42px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold leading-snug text-center flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>{isRtl ? 'تصدير تقرير المدفوعات' : 'Export Payments CSV'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'drevo-instructors.csv',
                        ['ID', 'Name', 'Phone', 'Area', 'Rate EGP', 'Status', 'Completed Lessons'],
                        instructors.map((i) => [
                          i.id,
                          i.name,
                          i.phone,
                          i.locationArea,
                          i.hourlyRateEgp,
                          i.status || 'pending',
                          i.completedLessons,
                        ])
                      )
                    }
                    className="px-4 py-2 min-h-[42px] rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] border border-[#E4E7EF] text-[#0A1230] font-semibold leading-snug text-center flex items-center justify-center gap-1.5 cursor-pointer yd-press"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                    <span>{isRtl ? 'تصدير سجل المدربين' : 'Coaches CSV'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'drevo-students.csv',
                        ['ID', 'Name', 'Phone', 'Area', 'Completed Hours'],
                        studentsList.map((s) => [
                          s.id || '',
                          s.name || '',
                          s.phone || '',
                          s.area || '',
                          s.completedHours || 0,
                        ])
                      )
                    }
                    className="px-4 py-2 min-h-[42px] rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] border border-[#E4E7EF] text-[#0A1230] font-semibold leading-snug text-center flex items-center justify-center gap-1.5 cursor-pointer yd-press"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                    <span>{isRtl ? 'تصدير سجل الطلاب' : 'Students CSV'}</span>
                  </button>
                </div>
              </div>

              {/* Financial Summary KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-1">
                  <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider block">
                    {isRtl ? 'إجمالي التحصيلات' : 'Gross Collected'}
                  </span>
                  <span className="font-mono tabular-nums text-2xl font-extrabold text-[#0A1230] block">
                    {totalCollectedEgp.toLocaleString()} <span className="text-xs font-sans text-[#5F6582]">{isRtl ? 'ج.م' : 'EGP'}</span>
                  </span>
                </div>
                <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-1">
                  <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider block">
                    {isRtl ? 'محفوظ للحصص' : 'Kept for lessons'}
                  </span>
                  <span className="font-mono tabular-nums text-2xl font-extrabold text-[#0044FC] block">
                    {lockedEscrowEgp.toLocaleString()} <span className="text-xs font-sans text-[#5F6582]">{isRtl ? 'ج.م' : 'EGP'}</span>
                  </span>
                </div>
                <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-1">
                  <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider block">
                    {isRtl ? 'مرتجعات وتعويضات الطلاب' : 'Refunds & Credits'}
                  </span>
                  <span className="font-mono tabular-nums text-2xl font-extrabold text-[#B42318] block">
                    {financeTotals.refundedEgp.toLocaleString()} <span className="text-xs font-sans text-[#5F6582]">{isRtl ? 'ج.م' : 'EGP'}</span>
                  </span>
                </div>
                <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-1">
                  <span className="text-[11px] font-bold text-[#5F6582] uppercase tracking-wider block">
                    {isRtl ? 'عدد المعاملات' : 'Transactions'}
                  </span>
                  <span className="font-mono tabular-nums text-2xl font-extrabold text-[#0B8A4E] block">
                    {(payments || []).length}
                  </span>
                </div>
              </div>

              <FinanceDesk />

              {/* Payments & Ledger Table */}
              <div className="bg-white rounded-[20px] border border-[#E4E7EF] yd-card-subtle p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0A1230] flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-[#0B8A4E]" />
                    <span>{isRtl ? 'سجل مدفوعات الطلاب' : 'Student payments'}</span>
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-[#5F6582]">
                    {(payments || []).length} {isRtl ? 'عملية' : 'records'}
                  </span>
                </div>

                {(!payments || payments.length === 0) ? (
                  <EmptyState
                    icon={<CreditCard className="w-6 h-6" />}
                    title={isRtl ? 'لا توجد معاملات دفع مسجلة حالياً' : 'No Payments Recorded Yet'}
                    description={
                      isRtl
                        ? 'عند إتمام الطالب حجز باقة عبر إنستاباي أو البطاقة البنكية أو المحفظة، ستظهر العملية هنا فورياً.'
                        : 'Once a student completes checkout via InstaPay, Card, Wallet, or Fawry, the payment appears here.'
                    }
                  />
                ) : (
                  <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full text-xs text-start">
                      <thead className="bg-[#F6F7FA] text-[#5F6582] border-b border-[#E4E7EF] text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3">{isRtl ? 'رقم العملية' : 'Payment ID'}</th>
                          <th className="py-2.5 px-3">{isRtl ? 'الوسيلة' : 'Method'}</th>
                          <th className="py-2.5 px-3">{isRtl ? 'التوقيت' : 'Timestamp'}</th>
                          <th className="py-2.5 px-3">{isRtl ? 'الحالة' : 'Status'}</th>
                          <th className="py-2.5 px-3 text-end">{isRtl ? 'المبلغ' : 'Amount'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E7EF]">
                        {payments.map((pay) => {
                          const methodMap: Record<string, string> = {
                            paymob_card: 'بطاقة بنكية',
                            instapay: 'إنستاباي',
                            vodafone_cash: 'محفظة إلكترونية',
                            fawry: 'فوري',
                            valu: 'تقسيط فاليو',
                          };
                          const gwMap: Record<string, string> = {
                            verified_in_escrow: 'مدفوع',
                            settled: 'تمت التسوية',
                            pending: 'قيد المعالجة',
                            pending_gateway: 'بانتظار الدفع',
                            awaiting_fawry_cash: 'بانتظار الدفع في فوري',
                            awaiting_review: 'بانتظار المراجعة',
                            failed: 'لم تتم',
                            expired: 'انتهت المهلة',
                            refunded: 'تم الاسترداد',
                          };
                          return (
                            <tr key={pay.id} className="hover:bg-[#F6F7FA]">
                              <td dir="ltr" className="py-3 px-3 font-mono font-bold text-[#0A1230]">{pay.id}</td>
                              <td className="py-3 px-3 capitalize text-[#3D4466] font-medium">
                                {isRtl ? (methodMap[pay.paymentMethod] || pay.paymentMethod.replace(/_/g, ' ')) : pay.paymentMethod.replace(/_/g, ' ')}
                              </td>
                              <td dir="ltr" className="py-3 px-3 font-mono tabular-nums text-[#5F6582]">{formatWhen(pay.paidAt || pay.createdAt, isRtl)}</td>
                              <td className="py-3 px-3">
                                <span className="px-2 py-0.5 rounded-md bg-[#E6F6EE] border border-[#A6E2C4] text-[#0B8A4E] font-semibold text-[11px]">
                                  {isRtl ? (gwMap[pay.gatewayStatus] || pay.gatewayStatus) : pay.gatewayStatus}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-end font-mono tabular-nums font-bold text-[#0A1230]">
                                {pay.amountEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Pending Refunds & Dispute Settlements */}
              <div className="bg-white rounded-[20px] border border-[#E4E7EF] yd-card-subtle p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0A1230] flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-[#B42318]" />
                    <span>{isRtl ? 'طلبات الاسترداد والتسويات المعلقة' : 'Refund Requests & Dispute Arbitrations'}</span>
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-[#5F6582]">
                    {disputes.length} {isRtl ? 'نزاعات' : 'disputes'}
                  </span>
                </div>

                {disputes.length === 0 ? (
                  <div className="p-6 rounded-[16px] bg-[#F6F7FA] border border-dashed border-[#C9CEDB] text-center space-y-1.5">
                    <CheckCircle2 className="w-6 h-6 mx-auto text-[#0B8A4E]" />
                    <p className="text-xs font-bold text-[#0A1230]">
                      {isRtl ? 'لا توجد طلبات استرداد أو نزاعات مفتوحة' : 'Zero Pending Refund Requests'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {disputes.map((disp) => (
                      <div key={disp.id} className="p-3.5 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span dir="ltr" className="font-mono font-bold text-[#0A1230]">{disp.id}</span>
                            <span className="text-[#858BA3]">·</span>
                            <span className="font-semibold text-[#3D4466]">{disp.studentName} ↔ {disp.instructorName}</span>
                            <span className="text-[#858BA3]">·</span>
                            <span className="font-bold text-[#7A4D00] bg-[#FFF4DC] border border-[#F5DFA8] px-2 py-0.5 rounded-md text-[10px]">
                              {isRtl
                                ? disp.status === 'pending_review'
                                  ? 'قيد المراجعة'
                                  : disp.status === 'resolved_refunded'
                                  ? 'تم الاسترداد'
                                  : disp.status === 'resolved_dismissed' || disp.status === 'dismissed'
                                  ? 'مرفوض'
                                  : disp.status
                                : disp.status}
                            </span>
                          </div>
                          <p className="text-[#3D4466] mt-1">
                            {isRtl ? disp.disputeReasonAr || disp.evidenceSummaryAr : disp.disputeReason || disp.evidenceSummary}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums font-bold text-[#0A1230]">
                            {disp.amountEgp} {isRtl ? 'ج.م' : 'EGP'}
                          </span>
                          {disp.status === 'pending_review' && (
                            <>
                              <button
                                onClick={() => resolveDispute(disp.id, 'refund')}
                                className="px-4 py-2 min-h-[40px] rounded-[12px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold leading-snug text-center cursor-pointer yd-press"
                              >
                                {isRtl ? 'اعتماد الاسترداد' : 'Approve Refund'}
                              </button>
                              <button
                                onClick={() => resolveDispute(disp.id, 'dismiss')}
                                className="px-4 py-2 min-h-[40px] rounded-[12px] bg-white border border-[#C9CEDB] hover:bg-[#F0F2F7] text-[#3D4466] font-semibold leading-snug text-center cursor-pointer yd-press"
                              >
                                {isRtl ? 'رفض' : 'Dismiss'}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: INSTRUCTOR PROFILE VERIFICATION */}
          {activeTab === 'verification' && (
            <InstructorVerificationView searchQuery={searchQuery} />
          )}

          {/* TAB 4: PLATFORM OPERATIONS & ANALYTICS */}
          {activeTab === 'analytics' && (
            <PlatformAnalyticsView />
          )}

          {/* TAB 5: CANCELLATIONS, PENALTIES & ESCROW AUDIT */}
          {activeTab === 'cancellations' && (
            <div className="space-y-4 yd-rise">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0A1230] flex items-center gap-2">
                    <RotateCcw className="w-5 h-5 text-[#0044FC]" />
                    <span>{isRtl ? 'سجل الإلغاءات، الغرامات والتعويضات الفورية' : 'Cancellations, Penalties & Compensation'}</span>
                  </h2>
                  <p className="text-xs text-[#5F6582] mt-0.5">
                    {isRtl
                      ? 'لائحة موثوقية المواعيد: فحص أسباب الاعتذار، إثباتات الأعطال، والغرامات المخصومة والمحولة لمحفظة الطلاب'
                      : 'Audit ledger of all coach cancellations, auto-calculated fines (150 EGP), and student compensation'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="px-3.5 py-2 rounded-[14px] bg-[#FDECEA] border border-[#F5C2C0] text-xs flex items-center gap-2">
                    <span className="text-[#B42318] font-semibold">{isRtl ? 'إجمالي الغرامات:' : 'Levied Fines:'}</span>
                    <span className="font-mono tabular-nums font-bold text-[#B42318]">
                      {totalFinesCollectedEgp} {isRtl ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Data Table */}
              <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-3">
                {filteredRejections.length === 0 ? (
                  <EmptyState
                    icon={<CheckCircle2 className="w-7 h-7 text-[#0B8A4E]" />}
                    title={isRtl ? 'لا توجد إلغاءات أو غرامات مسجلة' : 'Zero Cancellations or Penalties Logged'}
                    description={isRtl ? 'كافة الحصص تسير بانضباط تام بدون اعتذارات متأخرة.' : 'All lessons are adhering to punctuality requirements.'}
                  />
                ) : (
                  <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full text-xs text-start">
                      <thead className="bg-[#F6F7FA] text-[#5F6582] border-b border-[#E4E7EF] text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3">{isRtl ? 'المعرف / التوقيت' : 'ID / Time'}</th>
                          <th className="py-2.5 px-3">{isRtl ? 'المدرب' : 'Coach'}</th>
                          <th className="py-2.5 px-3">{isRtl ? 'المتدرب' : 'Student'}</th>
                          <th className="py-2.5 px-3">{isRtl ? 'سبب الاعتذار والمستند' : 'Reason & Evidence'}</th>
                          <th className="py-2.5 px-3 text-center">{isRtl ? 'الغرامة المخصومة' : 'Fine Levied'}</th>
                          <th className="py-2.5 px-3 text-center">{isRtl ? 'تعويض المتدرب' : 'Student Credit'}</th>
                          <th className="py-2.5 px-3 text-center">{isRtl ? 'المدرب البديل' : 'Rematch Coach'}</th>
                          <th className="py-2.5 px-3 text-end">{isRtl ? 'اعتماد الإدارة' : 'Adjudication'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E7EF]">
                        {filteredRejections.map((rec) => {
                          const catAr: Record<string, string> = {
                            mechanical_emergency: 'عطل ميكانيكي طارئ',
                            traffic_gridlock: 'ازدحام مروري شديد',
                            medical_proof: 'ظرف صحي أو عائلي',
                            unexcused_conflict: 'اعتذار غير مبرر',
                          };
                          return (
                            <tr key={rec.id} className="hover:bg-[#F6F7FA] transition-colors">
                              <td dir="ltr" className="py-3 px-3 font-mono tabular-nums text-[#5F6582]">
                                <span className="font-bold text-[#0A1230] block">{rec.id}</span>
                                <span className="text-[10px]">{rec.timestamp}</span>
                              </td>
                              <td className="py-3 px-3 font-bold text-[#0A1230]">
                                {rec.instructorName}
                              </td>
                              <td className="py-3 px-3 text-[#3D4466]">
                                {rec.studentName}
                              </td>
                              <td className="py-3 px-3">
                                <span className="font-semibold text-[#0A1230] block">
                                  {isRtl ? rec.reasonDescriptionAr : rec.reasonDescription}
                                </span>
                                <span className="text-[10px] text-[#5F6582] capitalize">
                                  {isRtl
                                    ? `الفئة: ${catAr[rec.reasonCategory] || rec.reasonCategory.replace('_', ' ')}`
                                    : `Category: ${rec.reasonCategory.replace('_', ' ')}`}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-[#B42318]">
                                {rec.penaltyAppliedEgp > 0
                                  ? `-${rec.penaltyAppliedEgp} ${isRtl ? 'ج.م' : 'EGP'}`
                                  : isRtl ? '٠ ج.م' : '0 EGP'}
                              </td>
                              <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-[#0B8A4E]">
                                +{rec.studentCompensationEgp} {isRtl ? 'ج.م' : 'EGP'}
                              </td>
                              <td className="py-3 px-3 text-center text-[#3D4466] font-medium">
                                {rec.reallocatedInstructorName || (isRtl ? 'جارٍ الترشيح' : 'Auto Rematching')}
                              </td>
                            <td className="py-3 px-3 text-end">
                              {rec.adminReviewed ? (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#F0F2F7] text-[#5F6582]">
                                  {isRtl ? 'معتمد' : 'Audited'}
                                </span>
                              ) : (
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => adminReviewRejection(rec.id, 'uphold_fine')}
                                    className="px-2.5 py-1 min-h-[30px] rounded-[10px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#0A1230] text-[10px] font-bold cursor-pointer yd-press"
                                  >
                                    {isRtl ? 'تثبيت' : 'Uphold'}
                                  </button>
                                  <button
                                    onClick={() => adminReviewRejection(rec.id, 'waive_fine')}
                                    className="px-2.5 py-1 min-h-[30px] rounded-[10px] bg-[#E6F6EE] hover:bg-[#D0EFE0] border border-[#A6E2C4] text-[#0B8A4E] text-[10px] font-bold cursor-pointer yd-press"
                                  >
                                    {isRtl ? 'إسقاط' : 'Waive'}
                                  </button>
                                </div>
                              )}
                            </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: GPS DISPUTES */}
          {activeTab === 'disputes' && (
            <div className="space-y-4 yd-rise">
              <div className="bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle">
                <h2 className="text-lg font-extrabold text-[#0A1230] flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-[#C27803]" />
                  <span>{isRtl ? 'شكاوى الحصص' : 'Lesson complaints'}</span>
                </h2>
                <p className="text-xs text-[#5F6582] mt-0.5">
                  {isRtl
                    ? 'شكاوى أرسلها المتدربون عن حصصهم. الموافقة تنشئ طلب استرداد لتحويله.'
                    : 'Complaints students sent about a lesson. Approving one creates a refund to transfer.'}
                </p>
              </div>

              {disputes.length === 0 ? (
                <div className="p-8 text-center bg-white border border-dashed border-[#C9CEDB] rounded-[20px] space-y-1.5">
                  <CheckCircle2 className="w-8 h-8 mx-auto text-[#0B8A4E]" />
                  <p className="text-xs font-bold text-[#0A1230]">
                    {isRtl ? 'لا توجد شكاوى مفتوحة' : 'No open complaints'}
                  </p>
                  <p className="text-[11px] text-[#5F6582]">
                    {isRtl ? 'تظهر الشكاوى الجديدة هنا.' : 'New complaints appear here.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {disputes.map((disp) => (
                    <div key={disp.id} className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span dir="ltr" className="font-mono font-bold text-[#0A1230]">{disp.id}</span>
                          <span className="text-[#858BA3]">·</span>
                          <span className="text-xs font-bold text-[#7A4D00] bg-[#FFF4DC] border border-[#F5DFA8] px-2 py-0.5 rounded-md">
                            {isRtl
                              ? disp.status === 'pending_review'
                                ? 'قيد المراجعة'
                                : disp.status === 'resolved_refunded'
                                ? 'تم الاسترداد'
                                : disp.status === 'resolved_dismissed' || disp.status === 'dismissed'
                                ? 'مرفوض'
                                : disp.status
                              : disp.status}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-[#0A1230]">
                          {disp.amountEgp} {isRtl ? 'ج.م' : 'EGP'}
                        </span>
                      </div>

                      <p className="text-xs text-[#3D4466]">
                        {isRtl ? disp.disputeReasonAr || disp.evidenceSummaryAr : disp.disputeReason || disp.evidenceSummary}
                      </p>

                      {disp.status === 'pending_review' && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E4E7EF]">
                          <button
                            onClick={() => resolveDispute(disp.id, 'refund')}
                            className="px-4 py-2 min-h-[38px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
                          >
                            {isRtl ? `اعتماد رد ${disp.amountEgp} ج.م للطالب` : `Approve ${disp.amountEgp} EGP Refund`}
                          </button>
                          <button
                            onClick={() => resolveDispute(disp.id, 'dismiss')}
                            className="px-3.5 py-2 min-h-[38px] rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-semibold cursor-pointer yd-press"
                          >
                            {isRtl ? 'رفض النزاع' : 'Dismiss Dispute'}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: BUSINESS PLAN & INVESTMENT MEMORANDUM */}
          {activeTab === 'business_plan' && (
            <BusinessPlanView language={language} />
          )}

          {activeTab === 'activity' && <ActivityLogView />}
        </main>
      </div>
    </div>
  );
};
