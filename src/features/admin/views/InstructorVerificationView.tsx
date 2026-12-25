import React, { useEffect, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import { CenterPoint, Coordinates, Gender, Instructor, InstructorVideoReel, TransmissionType } from '@core/types';
import {
  CANONICAL_EGYPT_REGIONS,
  doesAreaMatch,
  resolveAreaBilingualLabels,
} from '@core/booking/areaMatcher';
import {
  SESSION_DURATION_PRESETS,
  normalizeSessionDurationMinutes,
  resolveSessionDurationMinutes,
  formatSessionDurationLabel,
} from '@core/booking/sessionDuration';
import { resolveHubCoordinatesForArea } from '@core/hooks/useStudentLocation';
import {
  ShieldCheck,
  Star,
  Car,
  XCircle,
  Edit3,
  Phone,
  Film,
  Image as ImageIcon,
  Plus,
  X,
  Clock,
  MapPin,
} from 'lucide-react';
import { Avatar, ErrorBanner, LogoUploadField, DriverMediaManager, LocationPointsEditor } from '@shared/ui';

interface Props {
  searchQuery?: string;
}

export const InstructorVerificationView: React.FC<Props> = ({ searchQuery = '' }) => {
  const { instructors, setInstructors, isRtl, setShowBookingSuccessToast, refreshAllDataFromDb } = useApp();

  const [selectedInstructor, setSelectedInstructor] = useState<Instructor | null>(instructors[0] || null);
  const [transmissionFilter, setTransmissionFilter] = useState<TransmissionType | 'all'>('all');
  const [areaFilter, setAreaFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [isEditingBadges, setIsEditingBadges] = useState(false);
  const [newBadgeText, setNewBadgeText] = useState('');

  // Admin Create / Edit Instructor Modal State
  const [showAddInstructorModal, setShowAddInstructorModal] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState<Instructor | null>(null);
  const [savingNewInstructor, setSavingNewInstructor] = useState(false);
  const [addInstructorError, setAddInstructorError] = useState<string | null>(null);
  const [instForm, setInstForm] = useState({
    name: '',
    nameAr: '',
    gender: 'male' as Gender,
    phone: '',
    vehicleModel: 'Hyundai Elantra CN7 2024 (Dual Controls)',
    vehicleYear: '2024',
    transmission: 'automatic' as TransmissionType,
    locationArea: CANONICAL_EGYPT_REGIONS[0].en,
    address: '',
    addressAr: '',
    coordinates: resolveHubCoordinatesForArea(CANONICAL_EGYPT_REGIONS[0].en) as Coordinates,
    points: [] as CenterPoint[],
    sessionDurationMinutes: 120,
    hourlyRateEgp: '350',
    experienceYears: '5',
    licenseNumber: '',
    nationalIdNumber: '',
    bio: 'Certified driving instructor specializing in Moroor test prep and Cairo highway confidence.',
    bioAr: 'مدرب قيادة معتمد متخصص في اجتياز اختبار المرور والقيادة الآمنة على المحاور السريعة.',
    avatar: '',
    galleryPhotos: [] as string[],
    videoReels: [] as InstructorVideoReel[],
    autoApproveActive: true,
  });

  const translateBadge = (badge: string): string => {
    if (!isRtl) return badge;
    const exactMap: Record<string, string> = {
      'Top Rated 2026': 'الأعلى تقييماً ٢٠٢٦',
      'Defensive Pro': 'قيادة وقائية محترفة',
      'Dual Pedal Certified': 'دواسات مزدوجة معتمدة',
      'Top Female Coach': 'أفضل مدربة قيادة',
      'Parking Specialist': 'متخصص الركن والاصطفاف',
      '100% Patience': 'صبر وهدوء ١٠٠٪',
      'Manual Clutch Pro': 'خبير دبرياج مانيوال',
      'Mechanical Insights': 'خبرة ميكانيكية',
      'Zayed Local': 'خبير الشيخ زايد',
      'Advanced Control': 'تحكم متقدم',
      'Night Driving Pro': 'محترف القيادة الليلية',
      'High Speed Control': 'تحكم السرعات العالية',
      'Madinaty Specialist': 'متخصص مدينتي',
      'Dense Traffic Pro': 'خبير الزحام الكثيف',
      'Downtown Expert': 'خبير وسط البلد',
      'Alex Local Lead': 'خبير الإسكندرية',
      'Manual Master': 'إتقان المانيوال',
      'Korba Specialist': 'خبير مصر الجديدة',
      'Calm Guidance': 'توجيه هادئ',
      'October Axis Pro': 'خبير محور أكتوبر',
      'Gentle Coach': 'تدريب هادئ ومبسط',
      'Zamalek Narrow Street Pro': 'خبير شوارع الزمالك',
      'Alex East Lead': 'خبير شرق الإسكندرية',
      'Moroor Prep Specialist': 'متخصص اختبار المرور',
      'Moroor Specialist': 'متخصص اختبار المرور',
    };
    if (exactMap[badge]) return exactMap[badge];
    if (badge.includes('Match')) return badge.replace('Match', 'تطابق');
    return badge;
  };

  useEffect(() => {
    if (instructors.length > 0 && (!selectedInstructor || !instructors.some((i) => i.id === selectedInstructor.id))) {
      setSelectedInstructor(instructors[0]);
    }
  }, [instructors]);


  const filteredInstructors = instructors.filter((inst) => {
    if (transmissionFilter !== 'all' && inst.transmission !== 'both' && inst.transmission !== transmissionFilter) return false;
    if (areaFilter !== 'all' && !doesAreaMatch([inst.locationArea, inst.locationAreaAr], [areaFilter])) return false;
    if (statusFilter !== 'all' && inst.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = inst.name.toLowerCase().includes(q) || inst.nameAr.includes(q);
      const matchCar = inst.vehicleModel.toLowerCase().includes(q);
      const matchArea = inst.locationArea.toLowerCase().includes(q) || inst.locationAreaAr.includes(q);
      const matchNid = inst.nationalIdNumber.includes(q);
      if (!matchName && !matchCar && !matchArea && !matchNid) return false;
    }
    return true;
  });

  const handleToggleStatus = async (id: string) => {
    const target = instructors.find((i) => i.id === id);
    if (!target) return;
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    const nextVerified = nextStatus === 'active';

    setInstructors((prev) =>
      prev.map((inst) =>
        inst.id === id ? { ...inst, status: nextStatus, verified: nextVerified } : inst
      )
    );

    if (selectedInstructor?.id === id) {
      setSelectedInstructor((prev) =>
        prev ? { ...prev, status: nextStatus, verified: nextVerified } : null
      );
    }

    await ApiService.updateInstructorStatus(id, nextStatus, nextVerified);
    setShowBookingSuccessToast(
      isRtl
        ? 'تم تحديث حالة تفعيل المدرب بنجاح وتوثيق التغيير في سجل النظام.'
        : 'Instructor status updated & logged to compliance ledger.'
    );
  };

  const handleAddBadge = () => {
    if (!newBadgeText.trim() || !selectedInstructor) return;
    const updatedBadges = [...selectedInstructor.badges, newBadgeText.trim()];

    setInstructors((prev) =>
      prev.map((inst) =>
        inst.id === selectedInstructor.id ? { ...inst, badges: updatedBadges } : inst
      )
    );

    setSelectedInstructor((prev) => (prev ? { ...prev, badges: updatedBadges } : null));
    setNewBadgeText('');
    setShowBookingSuccessToast(isRtl ? 'تمت إضافة وسام الاعتماد' : 'Badge awarded to coach profile');
  };

  const handleRemoveBadge = (badgeToRemove: string) => {
    if (!selectedInstructor) return;
    const updatedBadges = selectedInstructor.badges.filter((b) => b !== badgeToRemove);

    setInstructors((prev) =>
      prev.map((inst) =>
        inst.id === selectedInstructor.id ? { ...inst, badges: updatedBadges } : inst
      )
    );

    setSelectedInstructor((prev) => (prev ? { ...prev, badges: updatedBadges } : null));
  };

  const openCreateInstructorModal = () => {
    setEditingInstructor(null);
    setAddInstructorError(null);
    setInstForm({
      name: '',
      nameAr: '',
      gender: 'male',
      phone: '',
      vehicleModel: 'Hyundai Elantra CN7 2024 (Dual Controls)',
      vehicleYear: '2024',
      transmission: 'automatic',
      locationArea: CANONICAL_EGYPT_REGIONS[0].en,
      address: '',
      addressAr: '',
      coordinates: resolveHubCoordinatesForArea(CANONICAL_EGYPT_REGIONS[0].en),
      points: [],
      sessionDurationMinutes: 120,
      hourlyRateEgp: '350',
      experienceYears: '5',
      licenseNumber: '',
      nationalIdNumber: '',
      bio: 'Certified driving instructor specializing in Moroor test prep and Cairo highway confidence.',
      bioAr: 'مدرب قيادة معتمد متخصص في اجتياز اختبار المرور والقيادة الآمنة على المحاور السريعة.',
      avatar: '',
      galleryPhotos: [],
      videoReels: [],
      autoApproveActive: true,
    });
    setShowAddInstructorModal(true);
  };

  const openEditInstructorModal = (inst: Instructor) => {
    setEditingInstructor(inst);
    setAddInstructorError(null);
    const existingPhotos =
      inst.imageUrls && inst.imageUrls.length > 0
        ? inst.imageUrls
        : inst.galleryPhotos && inst.galleryPhotos.length > 0
        ? inst.galleryPhotos
        : [];
    const existingReels =
      inst.videoReels && inst.videoReels.length > 0
        ? inst.videoReels
        : (inst.videoLinks || []).map((url, idx) => ({
            id: `reel-${Date.now()}-${idx}`,
            title: `Training Clip #${idx + 1}`,
            titleAr: `مقطع شرح عملي #${idx + 1}`,
            duration: '0:45',
            thumbnail: existingPhotos[0] || inst.avatar || '',
            videoUrl: url,
            viewsCount: 0,
            topic: 'Vehicle Safety Tour',
            topicAr: 'جولة تجهيزات الأمان بالسيارة',
          }));
    const areaLabels = resolveAreaBilingualLabels(inst.locationArea || inst.locationAreaAr);
    const resolvedCoords =
      inst.coordinates ||
      (typeof inst.lat === 'number' && typeof inst.lng === 'number'
        ? { lat: inst.lat, lng: inst.lng }
        : resolveHubCoordinatesForArea(areaLabels.en, areaLabels.ar));
    setInstForm({
      name: inst.name || '',
      nameAr: inst.nameAr || '',
      gender: inst.gender === 'female' ? 'female' : 'male',
      phone: inst.phone || '',
      vehicleModel: inst.vehicleModel || 'Hyundai Elantra CN7 2024 (Dual Controls)',
      vehicleYear: String(inst.vehicleYear || 2024),
      transmission: inst.transmission || 'automatic',
      locationArea: areaLabels.en,
      address: inst.address || '',
      addressAr: inst.addressAr || '',
      coordinates: resolvedCoords,
      points: Array.isArray(inst.points) ? inst.points : [],
      sessionDurationMinutes: resolveSessionDurationMinutes(inst),
      hourlyRateEgp: String(inst.hourlyRateEgp || 350),
      experienceYears: String(inst.experienceYears || 5),
      licenseNumber: inst.licenseNumber || '',
      nationalIdNumber: inst.nationalIdNumber || '',
      bio: inst.bio || '',
      bioAr: inst.bioAr || '',
      avatar: inst.avatar || '',
      galleryPhotos: existingPhotos,
      videoReels: existingReels,
      autoApproveActive: inst.status === 'active' && Boolean(inst.verified),
    });
    setShowAddInstructorModal(true);
  };

  const handleSaveInstructorByAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddInstructorError(null);

    if (!instForm.name.trim() || !instForm.phone.trim() || !instForm.vehicleModel.trim()) {
      setAddInstructorError(
        isRtl
          ? 'اسم المدرب، رقم الهاتف، وموديل السيارة حقول مطلوبة.'
          : 'Instructor name, phone, and vehicle model are required.'
      );
      return;
    }

    setSavingNewInstructor(true);
    try {
      const areaLabels = resolveAreaBilingualLabels(instForm.locationArea);
      const videoLinks = instForm.videoReels.map((r) => r.videoUrl || r.thumbnail).filter(Boolean);
      const normalizedDuration = normalizeSessionDurationMinutes(instForm.sessionDurationMinutes, 120);

      if (editingInstructor) {
        const res = await ApiService.updateInstructorProfile(editingInstructor.id, {
          name: instForm.name.trim(),
          nameAr: instForm.nameAr.trim() || instForm.name.trim(),
          gender: instForm.gender,
          phone: instForm.phone.trim(),
          avatar: instForm.avatar.trim() || '',
          vehicleModel: instForm.vehicleModel.trim(),
          vehicleYear: Number(instForm.vehicleYear) || 2024,
          transmission: instForm.transmission,
          locationArea: areaLabels.en,
          locationAreaAr: areaLabels.ar,
          address: instForm.address.trim() || areaLabels.en,
          addressAr: instForm.addressAr.trim() || instForm.address.trim() || areaLabels.ar,
          coordinates: instForm.coordinates,
          lat: instForm.coordinates?.lat,
          lng: instForm.coordinates?.lng,
          points: instForm.points,
          sessionDurationMinutes: normalizedDuration,
          hourlyRateEgp: Number(instForm.hourlyRateEgp) || 350,
          experienceYears: Number(instForm.experienceYears) || 5,
          licenseNumber: instForm.licenseNumber.trim() || editingInstructor.licenseNumber,
          nationalIdNumber: instForm.nationalIdNumber.trim() || editingInstructor.nationalIdNumber,
          bio: instForm.bio.trim(),
          bioAr: instForm.bioAr.trim() || instForm.bio.trim(),
          verified: instForm.autoApproveActive,
          status: instForm.autoApproveActive ? 'active' : 'pending',
          imageUrls: instForm.galleryPhotos,
          galleryPhotos: instForm.galleryPhotos,
          videoLinks,
          videoReels: instForm.videoReels,
        });

        if (!res.success) {
          setAddInstructorError(
            isRtl ? 'تعذر حفظ تعديلات المدرب.' : res.error || 'Failed to update instructor profile.'
          );
          return;
        }

        await refreshAllDataFromDb();
        setShowAddInstructorModal(false);
        setShowBookingSuccessToast(
          isRtl
            ? `تم تحديث ملف ووسائط المدرب "${instForm.nameAr || instForm.name}" بنجاح!`
            : `Updated instructor "${instForm.name}" profile & media!`
        );
        return;
      }

      const newId = `inst-${Date.now()}`;
      const newInstructor: Partial<Instructor> = {
        id: newId,
        name: instForm.name.trim(),
        nameAr: instForm.nameAr.trim() || instForm.name.trim(),
        gender: instForm.gender,
        phone: instForm.phone.trim(),
        avatar: instForm.avatar.trim() || '',
        vehicleModel: instForm.vehicleModel.trim(),
        vehicleYear: Number(instForm.vehicleYear) || 2024,
        transmission: instForm.transmission,
        locationArea: areaLabels.en,
        locationAreaAr: areaLabels.ar,
        address: instForm.address.trim() || areaLabels.en,
        addressAr: instForm.addressAr.trim() || instForm.address.trim() || areaLabels.ar,
        coordinates: instForm.coordinates,
        lat: instForm.coordinates?.lat,
        lng: instForm.coordinates?.lng,
        points: instForm.points,
        sessionDurationMinutes: normalizedDuration,
        hourlyRateEgp: Number(instForm.hourlyRateEgp) || 350,
        licenseNumber: instForm.licenseNumber.trim() || `EG-DL-${Date.now().toString().slice(-6)}`,
        nationalIdNumber: instForm.nationalIdNumber.trim() || '29201010101234',
        rokhsaExpiry: '2028-06-30',
        criminalRecordChecked: true,
        bio: instForm.bio.trim(),
        bioAr: instForm.bioAr.trim() || instForm.bio.trim(),
        badges: ['Dual Pedal Certified', 'Moroor Specialist'],
        verified: instForm.autoApproveActive,
        status: instForm.autoApproveActive ? 'active' : 'pending',
        providerType: 'independent',
        experienceYears: Number(instForm.experienceYears) || 5,
        rating: 5.0,
        reviewsCount: 0,
        passRate: 0,
        cancellationRate: 0,
        completedLessons: 0,
        imageUrls: instForm.galleryPhotos,
        galleryPhotos: instForm.galleryPhotos,
        videoLinks,
        videoReels: instForm.videoReels,
      };

      const ok = await ApiService.createInstructor(newInstructor);
      if (!ok) {
        setAddInstructorError(
          isRtl ? 'تعذر حفظ المدرب الجديد في قاعدة البيانات.' : 'Failed to save new instructor to database.'
        );
        return;
      }

      await refreshAllDataFromDb();
      setShowAddInstructorModal(false);
      setShowBookingSuccessToast(
        instForm.autoApproveActive
          ? isRtl
            ? `تمت إضافة المدرب "${newInstructor.nameAr}" وتفعيله للطلاب فوراً!`
            : `Instructor "${newInstructor.name}" added & activated for students!`
          : isRtl
          ? `تم حفظ المدرب "${newInstructor.nameAr}" بانتظار المراجعة.`
          : `Instructor "${newInstructor.name}" saved as pending review.`
      );
    } finally {
      setSavingNewInstructor(false);
    }
  };

  return (
    <div className="space-y-5 yd-rise">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle">
        <div>
          <h2 className="text-lg font-extrabold text-[#0A1230] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0B8A4E]" />
            <span>{isRtl ? 'ملفات واعتماد مدربي القيادة' : 'Instructor Verification & Compliance Dossier'}</span>
          </h2>
          <p className="text-xs text-[#5F6582] mt-1">
            {isRtl
              ? 'إضافة المدربين المعتمدين، متابعة سجلاتهم، الدواسات المزدوجة، ومعدلات النجاح في المرور'
              : 'Add verified instructors, audit dual-pedal vehicles, Moroor pass rates, and compliance'}
          </p>
        </div>

        {/* Global Summary Metrics + Add Instructor Button */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="px-3.5 py-2 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] text-[#3D4466] flex items-center gap-2">
            <span className="text-[#5F6582]">{isRtl ? 'المدربون:' : 'Fleet:'}</span>
            <span className="font-mono tabular-nums font-bold text-[#0A1230]">{instructors.length}</span>
          </div>

          <button
            type="button"
            data-testid="admin-add-instructor-btn"
            onClick={openCreateInstructorModal}
            className="px-4 py-2 min-h-[42px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'إضافة مدرب جديد' : 'Add Instructor'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-3.5 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Transmission Filter */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E9ECF3] border border-[#E4E7EF] rounded-[14px] max-w-full">
            {(['all', 'automatic', 'manual'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTransmissionFilter(t)}
                className={`px-3 py-1.5 min-h-[34px] rounded-[10px] font-semibold transition-all cursor-pointer whitespace-nowrap yd-press ${
                  transmissionFilter === t
                    ? 'bg-white text-[#0044FC] font-bold shadow-xs'
                    : 'text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                {t === 'all'
                  ? isRtl ? 'كل النواقل' : 'All Transmissions'
                  : t === 'automatic'
                  ? isRtl ? 'أوتوماتيك' : 'Automatic'
                  : isRtl ? 'مانيوال' : 'Manual'}
              </button>
            ))}
          </div>

          {/* Area Filter (Canonical Student Regions) */}
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="px-3 py-1.5 min-h-[40px] rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#3D4466] text-xs focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] cursor-pointer transition-all"
          >
            <option value="all">{isRtl ? 'كل المناطق' : 'All Areas'}</option>
            {CANONICAL_EGYPT_REGIONS.map((reg) => (
              <option key={reg.key} value={reg.en}>
                {isRtl ? reg.ar : reg.en}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-1.5 min-h-[40px] rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#3D4466] text-xs focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] cursor-pointer transition-all"
          >
            <option value="all">{isRtl ? 'كافة الحالات' : 'All Status'}</option>
            <option value="active">{isRtl ? 'نشط ومعتمد' : 'Active Verified'}</option>
            <option value="suspended">{isRtl ? 'موقوف مؤقتاً' : 'Suspended'}</option>
          </select>
        </div>

        <span className="text-[#5F6582] font-mono tabular-nums text-[11px]">
          {filteredInstructors.length} {isRtl ? 'مدرب مسجل' : 'instructors listed'}
        </span>
      </div>

      {/* Main 2-Column Inspector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Coaches Directory (6 Cols) */}
        <div className="lg:col-span-6 space-y-3">
          <div className="rounded-[20px] bg-white border border-[#E4E7EF] overflow-hidden yd-card-subtle">
            <div className="p-3.5 bg-[#F6F7FA] border-b border-[#E4E7EF] flex items-center justify-between text-xs">
              <span className="font-bold text-[#0A1230] flex items-center gap-1.5">
                <Car className="w-4 h-4 text-[#0044FC]" />
                <span>{isRtl ? 'دليل المدربين المعتمدين' : 'Certified Instructors Directory'}</span>
              </span>
              <span className="text-[#5F6582] text-[11px] font-medium">
                {isRtl ? 'فحص جنائي ومروري كامل' : 'Background Verified'}
              </span>
            </div>

            <div className="divide-y divide-[#E4E7EF] overflow-y-auto max-h-[620px] no-scrollbar">
              {filteredInstructors.length === 0 ? (
                <div
                  data-testid="admin-no-instructors-empty"
                  className="p-8 text-center text-[#5F6582] space-y-2"
                >
                  <Car className="w-8 h-8 mx-auto text-[#C9CEDB]" />
                  <p className="text-xs font-bold text-[#3D4466]">
                    {isRtl ? 'لا يوجد مدربون مسجلون حالياً' : 'No instructors matching current filters'}
                  </p>
                  <p className="text-[11px] text-[#5F6582]">
                    {isRtl ? 'قم بتسجيل مدرب جديد من تطبيق المدربين أو تعديل الفلتر' : 'Register coaches from trainer onboarding or clear filters'}
                  </p>
                </div>
              ) : (
                filteredInstructors.map((inst) => {
                  const isSelected = selectedInstructor?.id === inst.id;
                  const isSuspended = inst.status === 'suspended';

                  return (
                    <div
                      key={inst.id}
                      data-testid={`admin-coach-card-${inst.id}`}
                      onClick={() => setSelectedInstructor(inst)}
                      className={`p-4 cursor-pointer transition-all flex items-start justify-between gap-3 ${
                        isSelected
                          ? 'bg-[#EBF0FF]/70 ring-1 ring-inset ring-[#0044FC]'
                          : 'hover:bg-[#F6F7FA]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative">
                          <Avatar
                            src={inst.avatar}
                            name={isRtl ? inst.nameAr : inst.name}
                            size="md"
                            verified={!isSuspended && Boolean(inst.verified)}
                          />
                          {isSuspended && (
                            <div className="absolute inset-0 bg-[#0A1230]/60 rounded-2xl flex items-center justify-center">
                              <XCircle className="w-5 h-5 text-[#FDECEA]" />
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-sm text-[#0A1230]">
                              {isRtl ? inst.nameAr : inst.name}
                            </h4>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-md font-bold border ${
                                isSuspended
                                  ? 'bg-[#FDECEA] border-[#F5C2C0] text-[#B42318]'
                                  : 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B8A4E]'
                              }`}
                            >
                              {isSuspended ? (isRtl ? 'موقوف' : 'Suspended') : (isRtl ? 'معتمد' : 'Active')}
                            </span>
                          </div>

                          <p className="text-xs text-[#3D4466] mt-0.5">
                            {inst.vehicleModel}
                          </p>

                          <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-[#5F6582] flex-wrap font-mono tabular-nums">
                            <span className="text-[#7A4D00] font-bold inline-flex items-center gap-0.5">
                              <Star className="w-3 h-3 fill-[#FFB547] text-[#FFB547]" /> {inst.rating}
                            </span>
                            <span>·</span>
                            <span>{inst.completedLessons} {isRtl ? 'حصة' : 'lessons'}</span>
                            <span>·</span>
                            <span className={inst.cancellationRate > 1.5 ? 'text-[#B42318] font-semibold' : 'text-[#5F6582]'}>
                              {inst.cancellationRate}% {isRtl ? 'إلغاء' : 'cancel'}
                            </span>
                            <span>·</span>
                            <span className="text-[#0044FC] font-semibold inline-flex items-center gap-0.5">
                              <Clock className="w-3 h-3" />
                              {formatSessionDurationLabel(resolveSessionDurationMinutes(inst), isRtl, true)}
                            </span>
                            {inst.points && inst.points.length > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-[#0B8A4E] font-semibold inline-flex items-center gap-0.5">
                                  <MapPin className="w-3 h-3" />
                                  {inst.points.length} {isRtl ? 'نقاط' : 'pts'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-end shrink-0">
                        <span className="font-mono tabular-nums text-xs font-bold text-[#0044FC] block">
                          {inst.hourlyRateEgp} <span className="text-[10px] text-[#5F6582] font-sans">{isRtl ? 'ج.م' : 'EGP'}</span>
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Instructor Compliance Dossier (6 Cols) */}
        <div className="lg:col-span-6">
          {selectedInstructor ? (
            <div className="rounded-[20px] bg-white border border-[#E4E7EF] p-5 space-y-4 yd-card-subtle sticky top-20">
              {/* Profile Card Header */}
              <div className="flex flex-wrap items-start justify-between pb-3 border-b border-[#E4E7EF] gap-3">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={selectedInstructor.avatar}
                    name={isRtl ? selectedInstructor.nameAr : selectedInstructor.name}
                    size="lg"
                    verified={Boolean(selectedInstructor.verified)}
                    ring
                  />
                  <div>
                    <h3 className="font-extrabold text-base text-[#0A1230] flex items-center gap-2 flex-wrap">
                      <span>{isRtl ? selectedInstructor.nameAr : selectedInstructor.name}</span>
                    </h3>
                    <p className="text-xs text-[#5F6582] mt-0.5">
                      {isRtl ? selectedInstructor.locationAreaAr : selectedInstructor.locationArea}
                    </p>
                    <p className="text-[11px] text-[#3D4466] flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-[#0B8A4E]" />
                      <span dir="ltr" className="font-mono tabular-nums">{selectedInstructor.phone}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid={`admin-edit-instructor-btn-${selectedInstructor.id}`}
                    onClick={() => openEditInstructorModal(selectedInstructor)}
                    className="px-3 py-1.5 min-h-[36px] rounded-[12px] bg-[#EBF0FF] hover:bg-[#DCE6FF] text-[#0044FC] border border-[#D6E0FF] font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap yd-press"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'تعديل والوسائط' : 'Edit & Media'}</span>
                  </button>
                  <button
                    onClick={() => handleToggleStatus(selectedInstructor.id)}
                    className={`px-3 py-1.5 min-h-[36px] rounded-[12px] font-bold text-xs transition-all cursor-pointer whitespace-nowrap yd-press ${
                      selectedInstructor.status === 'active'
                        ? 'bg-[#FDECEA] hover:bg-[#FADBD8] text-[#B42318] border border-[#F5C2C0]'
                        : 'bg-[#0B8A4E] hover:bg-[#08703E] text-white'
                    }`}
                  >
                    {selectedInstructor.status === 'active'
                      ? isRtl ? 'إيقاف مؤقت' : 'Suspend Coach'
                      : isRtl ? 'إعادة التفعيل' : 'Re-Activate'}
                  </button>
                </div>
              </div>

              {/* Verified Egyptian Regulatory Compliance Specs */}
              <div className="space-y-2 text-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5F6582] block">
                  {isRtl ? 'بيانات الاعتماد المرورية والرقم القومي' : 'Official Credentials & Moroor Verification'}
                </span>

                <div className="p-3.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="text-[#5F6582] text-[10px] block">{isRtl ? 'الرقم القومي:' : 'National ID:'}</span>
                      <span dir="ltr" className="font-mono tabular-nums font-bold text-[#0A1230] text-xs inline-block">{selectedInstructor.nationalIdNumber}</span>
                    </div>

                    <div>
                      <span className="text-[#5F6582] text-[10px] block">{isRtl ? 'رخصة القيادة المهنية:' : 'Driving License:'}</span>
                      <span dir="ltr" className="font-mono tabular-nums font-bold text-[#0A1230] text-xs inline-block">{selectedInstructor.licenseNumber}</span>
                    </div>

                    <div>
                      <span className="text-[#5F6582] text-[10px] block">{isRtl ? 'انتهاء رخصة التسيير:' : 'Rokhsa Expiry:'}</span>
                      <span dir="ltr" className="font-mono tabular-nums text-[#3D4466] text-xs inline-block">{selectedInstructor.rokhsaExpiry}</span>
                    </div>

                    <div>
                      <span className="text-[#5F6582] text-[10px] block">{isRtl ? 'الفيش الجنائي:' : 'Criminal Record:'}</span>
                      <span className="text-[#0B8A4E] font-bold text-xs">{isRtl ? '✓ خالي من السوابق' : '✓ Clean Verified'}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E4E7EF] flex items-center justify-between text-xs">
                    <span className="text-[#5F6582]">{isRtl ? 'المركبة التدريبية:' : 'Training Vehicle:'}</span>
                    <span className="text-[#0A1230] font-semibold">{selectedInstructor.vehicleModel}</span>
                  </div>

                  <div className="pt-2 border-t border-[#E4E7EF] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#5F6582] inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                      {isRtl ? 'مدة الحصة المعتمدة:' : 'Session Duration:'}
                    </span>
                    <span className="font-bold text-[#0044FC]">
                      {formatSessionDurationLabel(resolveSessionDurationMinutes(selectedInstructor), isRtl)}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-[#E4E7EF] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#5F6582] inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0B8A4E]" />
                      {isRtl ? 'خرائط جوجل ونقاط التجمع:' : 'Google Maps & Pickup Points:'}
                    </span>
                    <span className="font-semibold text-[#0A1230] truncate max-w-[260px]">
                      {(isRtl ? selectedInstructor.addressAr || selectedInstructor.address : selectedInstructor.address) ||
                        (isRtl ? selectedInstructor.locationAreaAr : selectedInstructor.locationArea)}
                      {selectedInstructor.points && selectedInstructor.points.length > 0
                        ? ` · ${selectedInstructor.points.length} ${isRtl ? 'نقاط' : 'pts'}`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* Reliability & Penalty Analytics Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
<div className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] text-center">
                  <span className="text-[10px] text-[#5F6582] block">{isRtl ? 'معدل الإلغاء' : 'Cancel Rate'}</span>
                  <span className="font-mono tabular-nums text-base font-bold text-[#B42318] block mt-0.5">
                    {selectedInstructor.cancellationRate}%
                  </span>
                  <span className="text-[10px] text-[#858BA3]">{isRtl ? 'الهدف < ٢.٠٪' : '< 2.0% goal'}</span>
                </div>

                <div className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] text-center">
                  <span className="text-[10px] text-[#5F6582] block">{isRtl ? 'الغرامات' : 'Levied Fines'}</span>
                  <span className="font-mono tabular-nums text-base font-bold text-[#7A4D00] block mt-0.5">
                    {selectedInstructor.penaltyFinesTotalEgp} {isRtl ? 'ج.م' : 'EGP'}
                  </span>
                  <span className="text-[10px] text-[#858BA3]">{isRtl ? 'محتجز بالحساب' : 'Ledger held'}</span>
                </div>
              </div>

              {/* Media Assets Overview */}
              <div className="p-3 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#3D4466]">
                  {isRtl ? 'وسائط المعرض والشرح:' : 'Showcase Media Assets:'}
                </span>
                <div className="flex items-center gap-3 font-mono tabular-nums text-[#3D4466]">
                  <span className="inline-flex items-center gap-1">
                    <Film className="w-3.5 h-3.5 text-[#0044FC]" />
                    {(selectedInstructor.videoReels?.length || selectedInstructor.videoLinks?.length || 0)} {isRtl ? 'فيديو' : 'reels'}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-[#0B8A4E]" />
                    {(selectedInstructor.imageUrls?.length || selectedInstructor.galleryPhotos?.length || 0)} {isRtl ? 'صور' : 'photos'}
                  </span>
                </div>
              </div>

              {/* Badges Management */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5F6582]">
                    {isRtl ? 'أوسمة الاعتماد والشارات الرسمية' : 'Accredited Badges & Skills'}
                  </span>
                  <button
                    onClick={() => setIsEditingBadges(!isEditingBadges)}
                    className="text-[#0044FC] hover:underline text-[11px] flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{isEditingBadges ? (isRtl ? 'إنهاء' : 'Done') : (isRtl ? 'تعديل' : 'Edit')}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF]">
                  {selectedInstructor.badges.map((badge) => (
                    <span
                      key={badge}
                      className="px-2.5 py-1 rounded-lg bg-white text-[#3D4466] text-xs font-semibold flex items-center gap-1.5 border border-[#E4E7EF]"
                    >
                      <span>{translateBadge(badge)}</span>
                      {isEditingBadges && (
                        <button
                          onClick={() => handleRemoveBadge(badge)}
                          className="hover:text-[#B42318] font-bold ms-1 cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </span>
                  ))}

                  {isEditingBadges && (
                    <div className="flex items-center gap-1.5 mt-1 w-full pt-2 border-t border-[#E4E7EF]">
                      <input
                        type="text"
                        value={newBadgeText}
                        onChange={(e) => setNewBadgeText(e.target.value)}
                        placeholder={isRtl ? 'اسم الشارة الجديدة...' : 'New badge name...'}
                        className="flex-1 min-h-[36px] px-3 py-1.5 rounded-[12px] bg-white border border-[#C9CEDB] text-[#0A1230] text-xs focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                      />
                      <button
                        onClick={handleAddBadge}
                        className="px-3.5 py-1.5 min-h-[36px] rounded-[12px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs cursor-pointer yd-press"
                      >
                        {isRtl ? 'إضافة' : 'Add'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Bio & Approach */}
              <div className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] text-xs space-y-1">
                <span className="text-[#5F6582] font-bold block text-[10px] uppercase">
                  {isRtl ? 'منهجية التدريب' : 'Teaching Philosophy:'}
                </span>
                <p className="text-[#3D4466] leading-relaxed text-[11px]">
                  {isRtl ? selectedInstructor.bioAr : selectedInstructor.bio}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-white border border-[#E4E7EF] rounded-[20px] text-[#5F6582] yd-card-subtle">
              <Car className="w-8 h-8 mx-auto mb-2 text-[#C9CEDB]" />
              <p className="text-xs font-semibold text-[#3D4466]">
                {isRtl ? 'اختر مدرباً لعرض ملف الاعتماد الكامل' : 'Select an instructor to view compliance dossier'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Admin Direct Create / Edit Instructor Modal */}
      {showAddInstructorModal && (
        <div
          data-testid="admin-add-instructor-modal"
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/55 backdrop-blur-xs overflow-y-auto"
        >
          <form
            onSubmit={handleSaveInstructorByAdmin}
            className="w-full max-w-2xl bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow space-y-4 my-auto max-h-[92vh] overflow-y-auto yd-sheet sm:yd-fade"
          >
            <div className="w-10 h-1 rounded-full bg-[#D9DDE8] mx-auto -mt-1 mb-1 sm:hidden" />
            <div className="flex items-center justify-between border-b border-[#E4E7EF] pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-[#0044FC]" />
                  <span>
                    {editingInstructor
                      ? isRtl
                        ? 'تعديل بيانات المدرب والصور والفيديوهات'
                        : 'Edit Instructor Profile, Photos & Videos'
                      : isRtl
                      ? 'إضافة مدرب قيادة جديد من لوحة الإدارة'
                      : 'Add New Driving Instructor (Admin)'}
                  </span>
                </h3>
                <p className="text-[11px] text-[#5F6582] mt-0.5">
                  {isRtl
                    ? 'سجّل بيانات المدرب، الشعار/الصورة، والصور أو الفيديوهات التعليمية لإظهاره في تطبيق المتدرب.'
                    : 'Enter coach credentials, logo/avatar, vehicle photos, and teaching videos shown to learners.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddInstructorModal(false)}
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                className="w-9 h-9 rounded-[12px] bg-[#F0F2F7] text-[#5F6582] hover:text-[#0A1230] hover:bg-[#E4E7EF] flex items-center justify-center cursor-pointer yd-press"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addInstructorError && <ErrorBanner message={addInstructorError} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'الاسم (بالإنجليزية) *' : 'Instructor Name (EN) *'}
                </label>
                <input
                  type="text"
                  required
                  value={instForm.name}
                  onChange={(e) => setInstForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder={isRtl ? 'كابتن كريم منصور' : 'Captain Karim Mansour'}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'الاسم (بالعربية)' : 'Instructor Name (AR)'}
                </label>
                <input
                  type="text"
                  value={instForm.nameAr}
                  onChange={(e) => setInstForm((f) => ({ ...f, nameAr: e.target.value }))}
                  placeholder="كابتن كريم منصور"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'رقم الهاتف *' : 'Mobile Phone *'}
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={instForm.phone}
                  onChange={(e) => setInstForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+20 100 777 8899"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'موديل السيارة *' : 'Vehicle Model *'}
                </label>
                <input
                  type="text"
                  required
                  value={instForm.vehicleModel}
                  onChange={(e) => setInstForm((f) => ({ ...f, vehicleModel: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'ناقل الحركة' : 'Transmission'}
                </label>
                <select
                  value={instForm.transmission}
                  onChange={(e) => setInstForm((f) => ({ ...f, transmission: e.target.value as TransmissionType }))}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                >
                  <option value="automatic">{isRtl ? 'أوتوماتيك' : 'Automatic'}</option>
                  <option value="manual">{isRtl ? 'مانيوال' : 'Manual'}</option>
                  <option value="both">{isRtl ? 'أوتوماتيك ومانيوال' : 'Both'}</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'منطقة التدريب (نفس مناطق المتدرب)' : 'Location Area (Matches Student)'}
                </label>
                <select
                  value={instForm.locationArea}
                  onChange={(e) => setInstForm((f) => ({ ...f, locationArea: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] cursor-pointer focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                >
                  {CANONICAL_EGYPT_REGIONS.map((reg) => (
                    <option key={reg.key} value={reg.en}>
                      {isRtl ? reg.ar : reg.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'النوع' : 'Coach Gender'}
                </label>
                <select
                  value={instForm.gender}
                  onChange={(e) => setInstForm((f) => ({ ...f, gender: e.target.value as Gender }))}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                >
                  <option value="male">{isRtl ? 'مدرب (ذكر)' : 'Male Coach'}</option>
                  <option value="female">{isRtl ? 'مدربة (أنثى)' : 'Female Coach'}</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'سنوات الخبرة' : 'Experience Years'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={instForm.experienceYears}
                  onChange={(e) => setInstForm((f) => ({ ...f, experienceYears: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'سعر الساعة (ج.م)' : 'Hourly Rate (EGP)'}
                </label>
                <input
                  type="number"
                  value={instForm.hourlyRateEgp}
                  onChange={(e) => setInstForm((f) => ({ ...f, hourlyRateEgp: e.target.value }))}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3D4466] mb-1">
                  {isRtl ? 'رقم الرخصة المهنية' : 'Driving License #'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={instForm.licenseNumber}
                  onChange={(e) => setInstForm((f) => ({ ...f, licenseNumber: e.target.value }))}
                  placeholder="EGY-DL-881203"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] transition-all"
                />
              </div>

              <div className="sm:col-span-2 p-3.5 rounded-[16px] bg-[#F6F7FA] border border-[#D6E0FF] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#0A1230] flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#0044FC]" />
                    <span>{isRtl ? 'مدة الحصة التدريبية للمدرب:' : 'Coach Session Duration:'}</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EBF0FF] border border-[#D6E0FF] text-[#0044FC] font-mono font-bold text-[11px]">
                    {formatSessionDurationLabel(instForm.sessionDurationMinutes, isRtl)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {SESSION_DURATION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setInstForm((f) => ({ ...f, sessionDurationMinutes: preset }))}
                      className={`min-h-[34px] px-2.5 py-1 rounded-[10px] border text-[11px] font-bold cursor-pointer ${
                        instForm.sessionDurationMinutes === preset
                          ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                          : 'bg-white border-[#C9CEDB] text-[#3D4466] hover:border-[#0044FC]'
                      }`}
                    >
                      {formatSessionDurationLabel(preset, isRtl, true)}
                    </button>
                  ))}
                  <div className="flex items-center gap-1.5 ms-auto">
                    <span className="text-[11px] font-semibold text-[#5F6582]">
                      {isRtl ? 'مخصص:' : 'Custom:'}
                    </span>
                    <input
                      type="number"
                      min={15}
                      max={240}
                      step={5}
                      value={instForm.sessionDurationMinutes}
                      onChange={(e) =>
                        setInstForm((f) => ({
                          ...f,
                          sessionDurationMinutes: normalizeSessionDurationMinutes(Number(e.target.value), 120),
                        }))
                      }
                      className="w-16 min-h-[34px] px-2 py-1 rounded-[10px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-xs text-center focus:outline-none focus:border-[#0044FC]"
                    />
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2">
                <LocationPointsEditor
                  compact
                  showArabicAddress
                  title={isRtl ? 'موقع المدرب على خرائط جوجل ونقاط التجمع' : 'Coach Google Maps Pin & Pickup Points'}
                  entityName={instForm.nameAr || instForm.name || (isRtl ? 'كابتن مدرب' : 'Instructor')}
                  locationArea={instForm.locationArea}
                  address={instForm.address}
                  addressAr={instForm.addressAr}
                  coordinates={instForm.coordinates}
                  points={instForm.points}
                  onChangeAddress={(addr, addrAr) =>
                    setInstForm((f) => ({
                      ...f,
                      address: addr,
                      addressAr: addrAr !== undefined ? addrAr : f.addressAr,
                    }))
                  }
                  onChangeCoordinates={(coordinates) => setInstForm((f) => ({ ...f, coordinates }))}
                  onChangePoints={(points) => setInstForm((f) => ({ ...f, points }))}
                  isRtl={isRtl}
                />
              </div>

              <div className="sm:col-span-2">
                <LogoUploadField
                  label={isRtl ? 'صورة / لوجو الكابتن (رابط أو رفع صورة)' : 'Driver Logo / Avatar (URL or Upload Image)'}
                  value={instForm.avatar}
                  onChange={(val) => setInstForm((f) => ({ ...f, avatar: val }))}
                  presets={[]}
                  isRtl={isRtl}
                />
              </div>
              <div className="sm:col-span-2">
                <DriverMediaManager
                  isRtl={isRtl}
                  photos={instForm.galleryPhotos}
                  onPhotosChange={(photos) => setInstForm((f) => ({ ...f, galleryPhotos: photos }))}
                  reels={instForm.videoReels}
                  onReelsChange={(reels) => setInstForm((f) => ({ ...f, videoReels: reels }))}
                  fallbackThumbnail={instForm.avatar || ''}
                />
              </div>
              <div className="sm:col-span-2 flex items-center gap-2 p-3 rounded-[14px] bg-[#E6F6EE] border border-[#A6E2C4]">
                <input
                  id="autoApproveInstCheckbox"
                  type="checkbox"
                  checked={instForm.autoApproveActive}
                  onChange={(e) => setInstForm((f) => ({ ...f, autoApproveActive: e.target.checked }))}
                  className="w-4 h-4 accent-[#0B8A4E]"
                />
                <label htmlFor="autoApproveInstCheckbox" className="text-xs font-bold text-[#0B8A4E] cursor-pointer">
                  {isRtl
                    ? 'اعتماد وتفعيل المدرب فوراً ليظهر في تطبيق الطالب'
                    : 'Auto-approve & activate instructor immediately for Student App'}
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E7EF]">
              <button
                type="button"
                onClick={() => setShowAddInstructorModal(false)}
                className="px-4 py-2 min-h-[44px] rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-bold cursor-pointer yd-press"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={savingNewInstructor}
                data-testid="submit-admin-add-instructor-btn"
                className="px-5 py-2 min-h-[44px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 text-white text-xs font-bold cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
              >
                {savingNewInstructor
                  ? isRtl
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : editingInstructor
                  ? isRtl
                    ? 'حفظ التعديلات'
                    : 'Save Changes'
                  : isRtl
                  ? 'حفظ وإضافة المدرب'
                  : 'Save & Add Instructor'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

