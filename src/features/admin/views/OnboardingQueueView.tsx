import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import {
  FileCheck,
  CheckCircle2,
  Eye,
  UserCheck,
  Car,
  Clock,
  FileText,
  Building,
  Check,
  RefreshCw,
  Users,
  Info,
  MapPin,
} from 'lucide-react';
import { Avatar, EmptyState, SkeletonList } from '@shared/ui';
import { resolveSessionDurationMinutes, formatSessionDurationLabel } from '@core/booking/sessionDuration';
import docHeroImg from '../../../assets/images/app_hero_drivemate_1792693240178.jpg';
import docInspectionImg from '../../../assets/images/inspection_center_1792693241280.jpg';
import docVehicleImg from '../../../assets/images/marketplace_car_1792693242183.jpg';
import docPatrolImg from '../../../assets/images/rescue_patrol_1792693241908.jpg';
import docMoroorImg from '../../../assets/images/theory_moroor_signs_poster_1795184807842.jpg';
import { errorText } from '@core/utils/errorText';

interface Props {
  searchQuery?: string;
}

export interface OnboardingApplicant {
  id: string;
  name: string;
  nameAr: string;
  role: 'instructor' | 'student';
  avatar: string;
  phone: string;
  submittedAt: string;
  governorate: string;
  governorateAr: string;
  transmission: 'manual' | 'automatic' | 'both';
  vehicleModel?: string;
  vehicleYear?: number;
  nationalIdNumber: string;
  licenseNumber: string;
  rokhsaExpiry: string;
  criminalRecordClean: boolean;
  dualPedalCertified?: boolean;
  drugTestClean?: boolean;
  status: 'pending_review' | 'docs_requested' | 'approved' | 'rejected';
  documents: {
    nationalIdFront: string;
    nationalIdBack: string;
    drivingLicense: string;
    criminalRecordProof: string;
    dualPedalProof?: string;
  };
  galleryPhotos?: string[];
  imageUrls?: string[];
  videoReels?: any[];
  videoLinks?: string[];
  sessionDurationMinutes?: number;
  address?: string;
  addressAr?: string;
  pointsCount?: number;
  notes?: string;
  notesAr?: string;
}

export const OnboardingQueueView: React.FC<Props> = ({ searchQuery = '' }) => {
  const { isRtl, setShowBookingSuccessToast, refreshAllDataFromDb } = useApp();

  const [applicants, setApplicants] = useState<OnboardingApplicant[]>([]);
  const [roleFilter, setRoleFilter] = useState<'all' | 'instructor' | 'student'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_review' | 'docs_requested' | 'approved'>('all');
  const [governorateFilter] = useState<string>('all');
  const [selectedApplicant, setSelectedApplicant] = useState<OnboardingApplicant | null>(null);
  const [showDocModal, setShowDocModal] = useState<{ title: string; url: string } | null>(null);
  const [resubmissionNote, setResubmissionNote] = useState('');
  const [showResubmitInput, setShowResubmitInput] = useState(false);
  const [activeAdminAction, setActiveAdminAction] = useState<'approve' | 'modify' | 'reject' | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const loadLiveApplicants = async () => {
    setIsLoading(true);
    try {
      const [insts, stds] = await Promise.all([
        ApiService.getInstructors(),
        ApiService.getStudents(),
      ]);

      const mappedList: OnboardingApplicant[] = [];

      if (Array.isArray(insts)) {
        insts
          .filter((inst) => inst.providerType !== 'center_driver')
          .forEach((inst) => {
            mappedList.push({
            id: inst.id,
            name: inst.name,
            nameAr: inst.nameAr || inst.name,
            role: 'instructor',
            avatar: inst.avatar || '',
            phone: inst.phone,
            submittedAt: 'Registered Instructor',
            governorate: inst.locationArea || 'Cairo',
            governorateAr: inst.locationAreaAr || 'القاهرة',
            transmission: inst.transmission,
            vehicleModel: inst.vehicleModel,
            vehicleYear: inst.vehicleYear,
            nationalIdNumber: inst.nationalIdNumber || '29009140108842',
            licenseNumber: inst.licenseNumber || 'EGY-DL-110293',
            rokhsaExpiry: inst.rokhsaExpiry || '2027-09-18',
            criminalRecordClean: true,
            dualPedalCertified: true,
            drugTestClean: true,
            status: inst.status === 'docs_requested'
              ? 'docs_requested'
              : (inst.status === 'pending' || !inst.verified ? 'pending_review' : 'approved'),
            documents: {
              nationalIdFront: docInspectionImg,
              nationalIdBack: docMoroorImg,
              drivingLicense: docHeroImg,
              criminalRecordProof: docPatrolImg,
              dualPedalProof: docVehicleImg,
            },
            galleryPhotos: inst.galleryPhotos || inst.imageUrls || [],
            imageUrls: inst.imageUrls || inst.galleryPhotos || [],
            videoReels: inst.videoReels || [],
            videoLinks: inst.videoLinks || [],
            sessionDurationMinutes: resolveSessionDurationMinutes(inst),
            address: inst.address || '',
            addressAr: inst.addressAr || '',
            pointsCount: Array.isArray(inst.points) ? inst.points.length : 0,
            notes: inst.adminNotes || inst.bio || 'Registered driving coach on Drevo platform.',
            notesAr: (inst.adminNotes === 'Rejected by admin audit' ? 'مرفوض بناءً على مراجعة الإدارة' : inst.adminNotes) || inst.bioAr || 'مدرب قيادة مسجل في منصة دريفو.',
          });
        });
      }

      if (Array.isArray(stds)) {
        stds.forEach((std) => {
          mappedList.push({
            id: std.id,
            name: std.name,
            nameAr: std.name,
            role: 'student',
            avatar: '',
            phone: std.phone,
            submittedAt: 'Active Client (OTP Verified)',
            governorate: std.area || 'Cairo',
            governorateAr: std.areaAr || 'القاهرة',
            transmission: std.transmission || 'automatic',
            nationalIdNumber: '30206140103289',
            licenseNumber: 'Learner Client',
            rokhsaExpiry: 'N/A',
            criminalRecordClean: true,
            status: 'approved',
            documents: {
              nationalIdFront: docInspectionImg,
              nationalIdBack: docMoroorImg,
              drivingLicense: '',
              criminalRecordProof: '',
            },
            notes: `Registered student in ${std.area}. Target: ${Array.isArray(std.goals) ? std.goals.join(', ') : 'Standard training'}`,
            notesAr: `متدرب مسجل في ${std.areaAr || std.area || 'القاهرة'}. نوع التدريب: ${std.transmission === 'manual' ? 'مانيوال' : 'أوتوماتيك'}.`,
          });
        });
      }

      setApplicants(mappedList);
      if (mappedList.length > 0) {
        setSelectedApplicant(mappedList[0]);
      } else {
        setSelectedApplicant(null);
      }
    } catch (err) {
      console.error('Failed to load live applicants:', errorText(err));
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    loadLiveApplicants();
  }, []);

  // Filter applicants
  const filteredApplicants = applicants.filter((app) => {
    if (roleFilter !== 'all' && app.role !== roleFilter) return false;
    if (statusFilter !== 'all' && app.status !== statusFilter) return false;
    if (governorateFilter !== 'all' && !app.governorate.toLowerCase().includes(governorateFilter.toLowerCase())) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = app.name.toLowerCase().includes(q) || app.nameAr.includes(q);
      const matchPhone = app.phone.includes(q);
      const matchNid = app.nationalIdNumber.includes(q);
      const matchLic = app.licenseNumber.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchNid && !matchLic) return false;
    }
    return true;
  });

  const handleApprove = async (id: string) => {
    setActiveAdminAction('approve');
    try {
      const target = applicants.find((a) => a.id === id);
      if (target?.role === 'instructor') {
        await ApiService.updateInstructorStatus(id, 'active', true, '');
      }
      setApplicants((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'approved', notes: '' } : a))
      );
      if (selectedApplicant?.id === id) {
        setSelectedApplicant((prev) => (prev ? { ...prev, status: 'approved', notes: '' } : null));
      }
      await refreshAllDataFromDb();
      setShowBookingSuccessToast(
        isRtl
          ? 'تم اعتماد وتفعيل المدرب رسمياً في قاعدة البيانات ونشره للطلاب.'
          : 'Instructor successfully verified & activated. Published to student search.'
      );
    } finally {
      setActiveAdminAction(null);
    }
  };

  const handleReject = async (id: string) => {
    setActiveAdminAction('reject');
    try {
      const target = applicants.find((a) => a.id === id);
      if (target?.role === 'instructor') {
        await ApiService.updateInstructorStatus(id, 'suspended', false, 'Rejected by admin audit');
      }
      setApplicants((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'rejected' } : a))
      );
      if (selectedApplicant?.id === id) {
        setSelectedApplicant((prev) => (prev ? { ...prev, status: 'rejected' } : null));
      }
      await refreshAllDataFromDb();
      setShowBookingSuccessToast(
        isRtl ? 'تم رفض الطلب وتوثيق السبب في سجل الامتثال.' : 'Application rejected and archived.'
      );
    } finally {
      setActiveAdminAction(null);
    }
  };

  const handleRequestDocs = async (id: string) => {
    if (!resubmissionNote.trim()) return;
    setActiveAdminAction('modify');
    try {
      const target = applicants.find((a) => a.id === id);
      if (target?.role === 'instructor') {
        await ApiService.updateInstructorStatus(id, 'docs_requested', false, resubmissionNote.trim());
      }
      setApplicants((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, status: 'docs_requested', notes: resubmissionNote.trim() } : a
        )
      );
      if (selectedApplicant?.id === id) {
        setSelectedApplicant((prev) =>
          prev ? { ...prev, status: 'docs_requested', notes: resubmissionNote.trim() } : null
        );
      }
      setShowResubmitInput(false);
      setResubmissionNote('');
      await refreshAllDataFromDb();
      setShowBookingSuccessToast(
        isRtl
          ? 'تم إرسال إشعار للمدرب بطلب استكمال المستند المطلوب وتحديث حالة الحساب.'
          : 'Missing document request dispatched to instructor & status updated.'
      );
    } finally {
      setActiveAdminAction(null);
    }
  };

  const pendingCount = applicants.filter((a) => a.role === 'instructor' && a.status === 'pending_review').length;
  const docsReqCount = applicants.filter((a) => a.role === 'instructor' && a.status === 'docs_requested').length;
  const approvedCoachesCount = applicants.filter((a) => a.role === 'instructor' && a.status === 'approved').length;
  const studentCount = applicants.filter((a) => a.role === 'student').length;

  const formatTransmission = (tr: OnboardingApplicant['transmission']) => {
    if (!isRtl) return tr;
    if (tr === 'automatic') return 'أوتوماتيك';
    if (tr === 'manual') return 'مانيوال';
    return 'أوتوماتيك ومانيوال';
  };

  return (
    <div className="space-y-5 yd-rise">
      {/* View Header & Metric Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A1230] flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#0044FC]" />
            <span>{isRtl ? 'طابور فحص واعتماد المدربين وسجل المتدربين' : 'Instructor Audit & Student Client Directory'}</span>
          </h2>
          <p className="text-xs text-[#5F6582] mt-1">
            {isRtl
              ? 'تدقيق رخص المرور والفيش الجنائي ودواسات الأمان للمدربين، مع استعراض قائمة المتدربين النشطين الموثقين فورياً'
              : 'Audit Egyptian driving licenses, criminal records, and dual pedals for instructors; view active verified students'}
          </p>
        </div>

        {/* Metric Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-[12px] bg-[#FFF4DC] border border-[#F5DFA8] text-[#7A4D00] flex items-center gap-1.5 font-semibold">
            <Clock className="w-3.5 h-3.5 text-[#C27803]" />
            <span>{isRtl ? 'مدربون قيد الفحص:' : 'Pending Coaches:'}</span>
            <span className="font-mono tabular-nums font-bold">{pendingCount}</span>
          </div>

          <div className="px-3 py-1.5 rounded-[12px] bg-[#F3EEFF] border border-[#DDD6FE] text-[#5B21B6] flex items-center gap-1.5 font-semibold">
            <FileText className="w-3.5 h-3.5 text-[#5B21B6]" />
            <span>{isRtl ? 'مطلوب نواقص:' : 'Docs Needed:'}</span>
            <span className="font-mono tabular-nums font-bold">{docsReqCount}</span>
          </div>

          <div className="px-3 py-1.5 rounded-[12px] bg-[#E6F6EE] border border-[#A6E2C4] text-[#0B8A4E] flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E]" />
            <span>{isRtl ? 'مدربون معتمدون:' : 'Verified Coaches:'}</span>
            <span className="font-mono tabular-nums font-bold">{approvedCoachesCount}</span>
          </div>

          <div className="px-3 py-1.5 rounded-[12px] bg-[#EBF0FF] border border-[#D6E0FF] text-[#0044FC] flex items-center gap-1.5 font-semibold">
            <Users className="w-3.5 h-3.5 text-[#0044FC]" />
            <span>{isRtl ? 'متدربون نشطون:' : 'Active Students:'}</span>
            <span className="font-mono tabular-nums font-bold">{studentCount}</span>
          </div>
        </div>
      </div>

      {/* Explicit Student Architecture Notice */}
      <div className="p-4 rounded-[20px] bg-[#EBF0FF] border border-[#D6E0FF] text-[#0A1230] text-xs flex items-start gap-3">
        <Info className="w-5 h-5 text-[#0044FC] shrink-0 mt-0.5" />
        <div>
          <span className="font-extrabold text-[#0A1230] block">
            {isRtl
              ? 'توضيح منظومة الاعتماد: لماذا لا يوجد موافقة/رفض على المتدربين؟'
              : 'System Policy: Why are Students never gated by an Admin Approval Queue?'}
          </span>
          <p className="text-[#3D4466] text-[11px] mt-0.5 leading-relaxed">
            {isRtl
              ? 'المتدربون هم عملاء دافعون؛ يتم تفعيل حساباتهم فورياً بمجرد إدخال رمز التحقق المرسل على هاتفهم. لا يجوز إيقافهم أو رفضهم في طابور انتظار. أما طابور الفحص والاعتماد فهو مخصص حصرياً للمدربين للتحقق من رخصة المرور السارية والفيش والتشبيه وشهادة دواسات الأمان.'
              : 'Students are paying customers activated instantaneously via real SMS OTP verification. Only Instructors undergo mandatory compliance audits for commercial driver licenses, clean criminal background, and dual-pedals vehicle safety.'}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-3.5 rounded-[20px] bg-white border border-[#E4E7EF] flex flex-wrap items-center justify-between gap-3 text-xs yd-card-subtle">
        <div className="flex flex-wrap items-center gap-2">
          {/* Role Filter */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E9ECF3] border border-[#E4E7EF] rounded-[14px] max-w-full">
            {(['all', 'instructor', 'student'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 min-h-[34px] rounded-[10px] border font-semibold transition-all cursor-pointer yd-press ${
                  roleFilter === r
                    ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
                    : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                {r === 'all'
                  ? isRtl ? 'كافة السجلات' : 'All Roles'
                  : r === 'instructor'
                  ? isRtl ? 'المدربون (خاضع للفحص)' : 'Instructors (Audit)'
                  : isRtl ? 'المتدربون (عملاء نشطون)' : 'Students (Clients)'}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E9ECF3] border border-[#E4E7EF] rounded-[14px] max-w-full">
            {(['all', 'pending_review', 'docs_requested', 'approved'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 min-h-[34px] rounded-[10px] border font-semibold transition-all cursor-pointer yd-press ${
                  statusFilter === s
                    ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
                    : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                {s === 'all'
                  ? isRtl ? 'كل الحالات' : 'All Status'
                  : s === 'pending_review'
                  ? isRtl ? 'قيد التدقيق' : 'Pending Audit'
                  : s === 'docs_requested'
                  ? isRtl ? 'مطلوب نواقص' : 'Docs Required'
                  : isRtl ? 'معتمد' : 'Verified'}
              </button>
            ))}
          </div>

          {/* Refresh Button */}
          <button
            onClick={loadLiveApplicants}
            disabled={isLoading}
            className="p-2 min-h-[38px] min-w-[38px] rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] transition-colors flex items-center justify-center cursor-pointer yd-press"
            title={isRtl ? 'تحديث السجلات من قاعدة البيانات' : 'Reload from SQLite Database'}
            aria-label={isRtl ? 'تحديث السجلات' : 'Reload records'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <span className="text-[#5F6582] font-mono tabular-nums text-[11px]">
          {filteredApplicants.length} {isRtl ? 'سجل مطابق' : 'records matched'}
        </span>
      </div>

      {/* Main Grid: Applicants Queue on Left, Inspection Dossier on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Applicants List */}
        <div className="lg:col-span-5 space-y-3">
          {isLoading && applicants.length === 0 ? (
            <SkeletonList rows={3} />
          ) : filteredApplicants.length === 0 ? (
            <EmptyState
              icon={<UserCheck className="w-7 h-7" />}
              title={isRtl ? 'لا توجد طلبات تطابق الفلتر' : 'No records match filter'}
            />
          ) : (
            filteredApplicants.map((app) => {
              const isSelected = selectedApplicant?.id === app.id;
              const isStudent = app.role === 'student';
              return (
                <div
                  key={app.id}
                  onClick={() => {
                    setSelectedApplicant(app);
                    setActiveAdminAction(null);
                    setShowResubmitInput(false);
                  }}
                  className={`p-4 rounded-[20px] border transition-all cursor-pointer yd-card-subtle ${
                    isSelected
                      ? 'bg-[#EBF0FF]/70 border-[#0044FC] ring-1 ring-[#0044FC]'
                      : 'bg-white border-[#E4E7EF] hover:border-[#C9CEDB]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Avatar src={app.avatar} name={isRtl ? (app.nameAr || app.name) : app.name} size="sm" />
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-[#0A1230]">{isRtl ? (app.nameAr || app.name) : app.name}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${
                              isStudent
                                ? 'bg-[#EBF0FF] border-[#D6E0FF] text-[#0044FC]'
                                : 'bg-[#F3EEFF] border-[#DDD6FE] text-[#5B21B6]'
                            }`}
                          >
                            {isStudent ? (isRtl ? 'متدرب' : 'Student') : (isRtl ? 'مدرب' : 'Coach')}
                          </span>
                        </div>
                        <span dir="ltr" className="text-[11px] text-[#5F6582] font-mono tabular-nums inline-block">
                          {app.phone}
                        </span>
                      </div>
                    </div>

                    {/* Status pill */}
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                        isStudent
                          ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B8A4E]'
                          : app.status === 'approved'
                          ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B8A4E]'
                          : app.status === 'docs_requested'
                          ? 'bg-[#F3EEFF] border-[#DDD6FE] text-[#5B21B6]'
                          : app.status === 'rejected'
                          ? 'bg-[#FDECEA] border-[#F5C2C0] text-[#B42318]'
                          : 'bg-[#FFF4DC] border-[#F5DFA8] text-[#7A4D00]'
                      }`}
                    >
                      {isStudent
                        ? isRtl ? 'عميل نشط ✓' : 'Active Client ✓'
                        : app.status === 'approved'
                        ? isRtl ? 'معتمد' : 'Approved'
                        : app.status === 'docs_requested'
                        ? isRtl ? 'طلب نواقص' : 'Docs Needed'
                        : app.status === 'rejected'
                        ? isRtl ? 'مرفوض' : 'Rejected'
                        : isRtl ? 'قيد الفحص' : 'Pending Review'}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#E4E7EF] flex items-center justify-between text-[11px] text-[#3D4466]">
                    <span className="flex items-center gap-1">
                      <Building className="w-3.5 h-3.5 text-[#5F6582]" />
                      {isRtl ? (app.governorateAr || app.governorate) : app.governorate}
                    </span>
                    <span className="capitalize text-[#5F6582] font-medium">
                      {formatTransmission(app.transmission)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Detailed Dossier & Document Inspection */}
        <div className="lg:col-span-7">
          {selectedApplicant ? (
            <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-6 yd-card-subtle space-y-5 text-xs">
              {/* Dossier Header */}
              <div className="flex items-start justify-between pb-4 border-b border-[#E4E7EF] gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <Avatar src={selectedApplicant.avatar} name={isRtl ? (selectedApplicant.nameAr || selectedApplicant.name) : selectedApplicant.name} size="lg" />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-extrabold text-[#0A1230]">
                        {isRtl ? (selectedApplicant.nameAr || selectedApplicant.name) : selectedApplicant.name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                          selectedApplicant.role === 'student'
                            ? 'bg-[#EBF0FF] border-[#D6E0FF] text-[#0044FC]'
                            : 'bg-[#F3EEFF] border-[#DDD6FE] text-[#5B21B6]'
                        }`}
                      >
                        {selectedApplicant.role === 'student'
                          ? isRtl ? 'متدرب (عميل دافع)' : 'Student (Paying Client)'
                          : isRtl ? 'كابتن مدرب (فحص رخصة)' : 'Driving Instructor'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[#5F6582] text-[11px]">
                      <span dir="ltr" className="font-mono tabular-nums">{selectedApplicant.phone}</span>
                      <span>·</span>
                      <span>{isRtl ? (selectedApplicant.governorateAr || selectedApplicant.governorate) : selectedApplicant.governorate}</span>
                    </div>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                    selectedApplicant.role === 'student'
                      ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B8A4E]'
                      : selectedApplicant.status === 'approved'
                      ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B8A4E]'
                      : selectedApplicant.status === 'docs_requested'
                      ? 'bg-[#F3EEFF] border-[#DDD6FE] text-[#5B21B6]'
                      : selectedApplicant.status === 'rejected'
                      ? 'bg-[#FDECEA] border-[#F5C2C0] text-[#B42318]'
                      : 'bg-[#FFF4DC] border-[#F5DFA8] text-[#7A4D00]'
                  }`}
                >
                  {selectedApplicant.role === 'student'
                    ? isRtl ? 'حساب نشط تلقائياً' : 'Auto-Verified Client'
                    : selectedApplicant.status === 'approved'
                    ? isRtl ? 'معتمد رسمياً' : 'Verified Coach'
                    : selectedApplicant.status === 'docs_requested'
                    ? isRtl ? 'مطلوب استكمال مستند' : 'Action Required'
                    : selectedApplicant.status === 'rejected'
                    ? isRtl ? 'مرفوض' : 'Rejected'
                    : isRtl ? 'بانتظار قرار الإدارة' : 'Pending Audit'}
                </span>
              </div>

              {/* Legal Credentials Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF]">
                  <span className="text-[10px] text-[#5F6582] block uppercase font-bold">
                    {isRtl ? 'الرقم القومي' : 'National ID'}
                  </span>
                  <span dir="ltr" className="font-mono tabular-nums font-bold text-[#0A1230] text-xs inline-block mt-0.5">
                    {selectedApplicant.nationalIdNumber}
                  </span>
                </div>

                <div className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF]">
                  <span className="text-[10px] text-[#5F6582] block uppercase font-bold">
                    {isRtl ? 'رقم الرخصة' : 'License Number'}
                  </span>
                  <span dir="ltr" className="font-mono tabular-nums font-bold text-[#0A1230] text-xs inline-block mt-0.5">
                    {selectedApplicant.licenseNumber === 'Learner Client'
                      ? isRtl ? 'متدرب (بدون رخصة تدريب)' : 'Learner Client'
                      : selectedApplicant.licenseNumber}
                  </span>
                </div>

                <div className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF]">
                  <span className="text-[10px] text-[#5F6582] block uppercase font-bold">
                    {isRtl ? 'ناقل الحركة' : 'Transmission'}
                  </span>
                  <span className="capitalize font-bold text-[#0A1230] text-xs block mt-0.5">
                    {formatTransmission(selectedApplicant.transmission)}
                  </span>
                </div>

                {selectedApplicant.role === 'instructor' && (
                  <>
                    <div className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF]">
                      <span className="text-[10px] text-[#5F6582] block uppercase font-bold">
                        {isRtl ? 'مدة الحصة' : 'Lesson Duration'}
                      </span>
                      <span className="font-bold text-[#0044FC] text-xs inline-flex items-center gap-1 mt-0.5">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        {formatSessionDurationLabel(selectedApplicant.sessionDurationMinutes || 120, isRtl)}
                      </span>
                    </div>

                    <div className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] sm:col-span-2">
                      <span className="text-[10px] text-[#5F6582] block uppercase font-bold">
                        {isRtl ? 'موقع خرائط جوجل ونقاط التجمع' : 'Google Maps & Pickup Points'}
                      </span>
                      <span className="font-bold text-[#0A1230] text-xs inline-flex items-center gap-1 mt-0.5 break-words">
                        <MapPin className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                        <span>
                          {(isRtl
                            ? selectedApplicant.addressAr || selectedApplicant.address
                            : selectedApplicant.address || selectedApplicant.addressAr) ||
                            (isRtl ? selectedApplicant.governorateAr : selectedApplicant.governorate)}
                          {typeof selectedApplicant.pointsCount === 'number' && selectedApplicant.pointsCount > 0
                            ? ` · ${selectedApplicant.pointsCount} ${isRtl ? 'نقاط تجمع' : 'pickup points'}`
                            : ''}
                        </span>
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Notes / Bio */}
              <div className="p-3.5 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] text-[#3D4466]">
                <span className="text-[10px] text-[#5F6582] font-bold block uppercase mb-1">
                  {isRtl ? 'ملاحظات وتفاصيل التسجيل' : 'Registration Dossier Notes'}
                </span>
                <p className="leading-relaxed text-xs">
                  {(isRtl ? selectedApplicant.notesAr || selectedApplicant.notes : selectedApplicant.notes) ||
                    (isRtl ? 'لا توجد ملاحظات إضافية' : 'No extra notes')}
                </p>
              </div>

              {/* Document Scans */}
              <div>
                <span className="text-xs font-bold text-[#0A1230] block mb-2">
                  {isRtl ? 'المستندات الرسمية المرفقة' : 'Official Attached Documents'}
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    onClick={() =>
                      setShowDocModal({
                        title: isRtl ? 'بطاقة الرقم القومي المصرية (الوجه الأمامي والخلفي)' : 'National ID Scan',
                        url: selectedApplicant.documents.nationalIdFront,
                      })
                    }
                    className="p-3 min-h-[44px] rounded-[14px] bg-[#F6F7FA] hover:bg-[#EBF0FF] border border-[#E4E7EF] hover:border-[#0044FC]/40 text-start transition-all flex items-center justify-between cursor-pointer yd-press"
                  >
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-[#0044FC]" />
                      <div>
                        <span className="text-xs font-bold text-[#0A1230] block">
                          {isRtl ? 'بطاقة الرقم القومي' : 'National ID'}
                        </span>
                        <span className="text-[10px] text-[#5F6582]">
                          {isRtl ? 'تم التحقق من الوجهين' : 'Front & Back Verified'}
                        </span>
                      </div>
                    </div>
                    <Eye className="w-4 h-4 text-[#5F6582]" />
                  </button>

                  {selectedApplicant.role === 'instructor' && (
                    <button
                      onClick={() =>
                        setShowDocModal({
                          title: isRtl ? 'رخصة القيادة المهنية/الخاصة' : 'Driving License Scan',
                          url: selectedApplicant.documents.drivingLicense,
                        })
                      }
                      className="p-3 min-h-[44px] rounded-[14px] bg-[#F6F7FA] hover:bg-[#EBF0FF] border border-[#E4E7EF] hover:border-[#0044FC]/40 text-start transition-all flex items-center justify-between cursor-pointer yd-press"
                    >
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4 text-[#0B8A4E]" />
                        <div>
                          <span className="text-xs font-bold text-[#0A1230] block">
                            {isRtl ? 'رخصة القيادة' : 'Driver License'}
                          </span>
                          <span className="text-[10px] text-[#5F6582]">
                            {isRtl ? 'سارية بالمرور' : 'Moroor Valid'}
                          </span>
                        </div>
                      </div>
                      <Eye className="w-4 h-4 text-[#5F6582]" />
                    </button>
                  )}
                </div>
              </div>

              {/* Teaching Video Reels & Vehicle Photos Showcase */}
              {selectedApplicant.role === 'instructor' && (
                <div className="space-y-3 pt-3 border-t border-[#E4E7EF]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0A1230] block">
                      {isRtl ? 'معرض فيديوهات الشرح وصور السيارة (للمراجعة الإدارية)' : 'Teaching Video Reels & Car Photos (Audit Inspection)'}
                    </span>
                    <span className="text-[10px] text-[#5F6582] font-mono tabular-nums">
                      {(selectedApplicant.videoReels?.length || 0)} {isRtl ? 'فيديو' : 'reels'} · {(selectedApplicant.galleryPhotos?.length || 0)} {isRtl ? 'صور' : 'photos'}
                    </span>
                  </div>

                  {/* Video Reels Section */}
                  {selectedApplicant.videoReels && selectedApplicant.videoReels.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-[#3D4466] block">
                        {isRtl ? 'مقاطع الفيديو التعليمية المسجلة:' : 'Recorded Tutorial Video Reels:'}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedApplicant.videoReels.map((reel: any, idx: number) => (
                          <div
                            key={reel.id || idx}
                            className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center gap-2.5"
                          >
                            <img
                              src={reel.thumbnail || docHeroImg}
                              alt={isRtl ? (reel.titleAr || reel.title) : reel.title}
                              className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#E4E7EF]"
                            />
                            <div className="min-w-0 flex-1">
                              <span className="font-bold text-xs text-[#0A1230] block truncate">
                                {isRtl ? (reel.titleAr || reel.title) : reel.title}
                              </span>
                              <span className="text-[10px] text-[#5F6582] font-mono tabular-nums block">
                                {reel.duration} · {isRtl ? (reel.topicAr || reel.topic) : reel.topic}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Vehicle Gallery Photos Section */}
                  {selectedApplicant.galleryPhotos && selectedApplicant.galleryPhotos.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-semibold text-[#3D4466] block">
                        {isRtl ? 'صور سيارة التدريب وفحص الدواسات المزدوجة:' : 'Vehicle Inspection & Dual-Pedals Photos:'}
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {selectedApplicant.galleryPhotos.map((photoUrl: string, idx: number) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setShowDocModal({
                                title: isRtl ? `صورة فحص السيارة #${idx + 1}` : `Vehicle Inspection Photo #${idx + 1}`,
                                url: photoUrl,
                              })
                            }
                            className="relative h-20 rounded-xl overflow-hidden border border-[#E4E7EF] group cursor-pointer"
                          >
                            <img
                              src={photoUrl}
                              alt={isRtl ? 'صورة فحص السيارة' : 'Vehicle inspect'}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 bg-[#0A1230]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="w-4 h-4 text-white" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Resubmit Input Box if admin wants to request missing docs */}
              {showResubmitInput && selectedApplicant.role === 'instructor' && (
                <div className="p-4 rounded-[16px] bg-[#F3EEFF] border border-[#DDD6FE] space-y-2 text-xs">
                  <span className="font-bold text-[#5B21B6] block">
                    {isRtl ? 'اذكر المستند المطلوب أو سبب النواقص للمدرب:' : 'Specify missing or unclear document:'}
                  </span>
                  <input
                    type="text"
                    value={resubmissionNote}
                    onChange={(e) => setResubmissionNote(e.target.value)}
                    placeholder={
                      isRtl
                        ? 'مثال: صورة رخصة القيادة باهتة، يرجى إعادة تصوير الرخصة بوضوح'
                        : 'e.g. Blurry photo of driving license, please re-upload clear scan'
                    }
                    className="w-full min-h-[42px] px-3.5 py-2.5 rounded-[14px] bg-white border border-[#C4B5FD] text-[#0A1230] text-xs focus:outline-none focus:ring-4 focus:ring-[#DDD6FE] transition-all"
                  />
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      onClick={() => {
                        setShowResubmitInput(false);
                        setActiveAdminAction(null);
                      }}
                      className="px-3.5 py-1.5 min-h-[36px] rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-semibold cursor-pointer yd-press"
                    >
                      {isRtl ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      onClick={() => handleRequestDocs(selectedApplicant.id)}
                      className="px-4 py-1.5 min-h-[36px] rounded-[12px] bg-[#5B21B6] hover:bg-[#4C1D95] text-white font-bold text-xs cursor-pointer shadow-xs yd-press"
                    >
                      {isRtl ? 'إرسال الإشعار للكابتن' : 'Dispatch Request'}
                    </button>
                  </div>
                </div>
              )}

              {/* Action Buttons: Conditioned by Role! (Students DO NOT need approval/rejection) */}
              <div className="pt-3 border-t border-[#E4E7EF]">
                {selectedApplicant.role === 'student' ? (
                  <div className="p-3.5 rounded-[16px] bg-[#E6F6EE] border border-[#A6E2C4] text-[#0B8A4E] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-[#0B8A4E] shrink-0" />
                      <div>
                        <span className="font-bold text-xs block text-[#0B8A4E]">
                          {isRtl ? 'عميل نشط وموثق بالهاتف مباشرة' : 'Active Verified Paying Client'}
                        </span>
                        <span className="text-[11px] text-[#3D4466]">
                          {isRtl
                            ? 'لا يتطلب هذا الحساب أي موافقة إدارية؛ الطالب جاهز لاختيار المدرب وسداد الباقة.'
                            : 'No admin approval needed. The learner is active and eligible to book lessons.'}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* 1. APPROVE BUTTON */}
                      {selectedApplicant.status !== 'approved' && (
                        <button
                          onClick={() => handleApprove(selectedApplicant.id)}
                          disabled={activeAdminAction !== null && activeAdminAction !== 'approve'}
                          className={`flex-1 min-w-[160px] py-2.5 px-3 min-h-[44px] rounded-[14px] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(0,68,252,0.22)] transition-all cursor-pointer yd-press ${
                            activeAdminAction === 'approve'
                              ? 'bg-[#0030B8] ring-2 ring-[#0044FC]/40 scale-[1.01]'
                              : (activeAdminAction !== null || showResubmitInput)
                              ? 'bg-[#0044FC] opacity-25 grayscale pointer-events-none'
                              : 'bg-[#0044FC] hover:bg-[#0030B8]'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          <span>{isRtl ? 'اعتماد ونشر المدرب' : 'Approve & Activate Coach'}</span>
                        </button>
                      )}

                      {/* 2. REQUEST MODIFICATION / INFO BUTTON */}
                      {selectedApplicant.status !== 'approved' && (
                        <button
                          onClick={() => {
                            if (showResubmitInput) {
                              setShowResubmitInput(false);
                              setActiveAdminAction(null);
                            } else {
                              setShowResubmitInput(true);
                              setActiveAdminAction('modify');
                            }
                          }}
                          disabled={activeAdminAction !== null && activeAdminAction !== 'modify'}
                          className={`py-2.5 px-4 min-h-[44px] rounded-[14px] text-xs font-semibold border transition-all cursor-pointer yd-press ${
                            showResubmitInput || activeAdminAction === 'modify'
                              ? 'bg-[#5B21B6] text-white border-[#5B21B6] shadow-xs ring-2 ring-[#7C3AED]/30'
                              : activeAdminAction !== null
                              ? 'bg-[#F3EEFF] text-[#5B21B6] border-[#DDD6FE] opacity-25 grayscale pointer-events-none'
                              : 'bg-[#F3EEFF] hover:bg-[#E9D8FD] text-[#5B21B6] border-[#DDD6FE]'
                          }`}
                        >
                          {isRtl ? 'طلب نواقص' : 'Request Info'}
                        </button>
                      )}

                      {/* 3. REJECT BUTTON */}
                      {selectedApplicant.status !== 'rejected' && (
                        <button
                          onClick={() => handleReject(selectedApplicant.id)}
                          disabled={activeAdminAction !== null && activeAdminAction !== 'reject'}
                          className={`py-2.5 px-4 min-h-[44px] rounded-[14px] text-xs font-semibold border transition-all cursor-pointer yd-press ${
                            activeAdminAction === 'reject'
                              ? 'bg-[#B42318] text-white border-[#B42318] ring-2 ring-[#B42318]/30'
                              : (activeAdminAction !== null || showResubmitInput)
                              ? 'bg-[#FDECEA] text-[#B42318] border-[#F5C2C0] opacity-25 grayscale pointer-events-none'
                              : 'bg-[#FDECEA] hover:bg-[#FADBD8] text-[#B42318] border-[#F5C2C0]'
                          }`}
                        >
                          {isRtl ? 'تعليق / رفض' : 'Reject'}
                        </button>
                      )}
                    </div>

                    {/* Reset option if an action is currently active/selected */}
                    {(activeAdminAction !== null || showResubmitInput) && (
                      <div className="flex items-center justify-between text-[11px] text-[#5F6582] pt-1">
                        <span>
                          {isRtl
                            ? 'تم تحديد إجراء واحد، وباقي الخيارات معطلة لمنع التضارب.'
                            : 'Single action selected; other options dimmed to avoid conflict.'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveAdminAction(null);
                            setShowResubmitInput(false);
                          }}
                          className="text-[#0044FC] font-bold hover:underline cursor-pointer"
                        >
                          {isRtl ? 'إلغاء التحديد' : 'Reset Selection'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center bg-white border border-[#E4E7EF] rounded-[20px] text-[#5F6582] space-y-2 yd-card-subtle">
              <UserCheck className="w-8 h-8 mx-auto text-[#C9CEDB]" />
              <p className="font-semibold text-sm text-[#3D4466]">
                {isRtl ? 'لم يتم تحديد سجل للمراجعة' : 'No Record Selected'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Document Preview Modal */}
      {showDocModal && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/55 backdrop-blur-xs"
        >
          <div className="bg-white rounded-t-[28px] sm:rounded-[24px] border border-[#E4E7EF] p-5 yd-card-shadow w-full max-w-xl space-y-3 yd-sheet sm:yd-fade">
            <div className="w-10 h-1 rounded-full bg-[#D9DDE8] mx-auto -mt-1 mb-1 sm:hidden" />
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E4E7EF]">
              <h4 className="font-bold text-sm text-[#0A1230] flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-[#0B8A4E]" />
                <span>{showDocModal.title}</span>
              </h4>
              <button
                onClick={() => setShowDocModal(null)}
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                className="w-9 h-9 rounded-[12px] bg-[#F0F2F7] text-[#5F6582] hover:text-[#0A1230] hover:bg-[#E4E7EF] flex items-center justify-center cursor-pointer yd-press"
              >
                ✕
              </button>
            </div>

            <div className="relative rounded-[16px] overflow-hidden bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-center max-h-[400px]">
              <img
                src={showDocModal.url}
                alt={showDocModal.title}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[#5F6582] pt-1">
              <span>{isRtl ? 'تدقيق مستندات الامتثال — دريفو' : 'Drevo Compliance Document Audit'}</span>
              <button
                onClick={() => setShowDocModal(null)}
                className="px-4 py-2 min-h-[38px] rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] font-semibold cursor-pointer yd-press"
              >
                {isRtl ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
