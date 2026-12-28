import type { IconName } from '../core/types/components';
import {
  Activity, AlertCircle, AlertOctagon, AlertTriangle, ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, Award, BarChart3, Battery, Bell, BellRing, BookOpen,
  Briefcase, Building, Building2, Calendar, CalendarCheck, CalendarDays, Car, CarFront, Check, CheckCheck, CheckCircle, CheckCircle2, ChevronLeft,
  ChevronDown, ChevronRight, ChevronUp, ClipboardCheck, ClipboardPaste, Clock, X, Compass, Copy, Cpu, CreditCard, Crosshair, Disc, DollarSign,
  Download, Edit2, Edit3, ExternalLink, Eye, EyeOff, FileCheck, FileDown, FileSpreadsheet, FileText, Film, Flag, Fuel, Gauge, Globe, GraduationCap,
  Heart, HelpCircle, Home, Image, Inbox, Info, KeyRound, Layers, Lightbulb, Link, Loader2, Lock, LogOut, Mail, Map, MapPin, MessageCircle,
  MessageSquare, Minus, Moon, Navigation, Package, Pause, PauseCircle, Percent, Phone, PhoneCall, PieChart, Play, PlayCircle, Plus, PlusCircle,
  PlusSquare, Power, Presentation, QrCode, Radio, Receipt, ReceiptText, RefreshCw, Repeat, RotateCcw, Save, Scale, ScanEye, ScanFace, Search, Send,
  Settings2, Share, Share2, ShieldAlert, ShieldCheck, SlidersHorizontal, Smartphone, Sparkles, Star, Sun, Sunset, Target, ThumbsUp, Trash2,
  TrendingUp, Truck, Upload, User, UserCheck, UserCircle2, UserPlus, Users, Volume2, VolumeX, Wallet, WifiOff, Wrench, XCircle, Zap,
  type LucideIcon,
} from 'lucide-react-native';

/** The only place that names icons of the library. Everything else uses <Icon name="..." />. */
export const icons: Record<IconName, LucideIcon> = {
  activity: Activity, alertCircle: AlertCircle, alertOctagon: AlertOctagon, alertTriangle: AlertTriangle, arrowBack: ArrowLeft,
  arrowDownLeft: ArrowDownLeft, arrowForward: ArrowRight, arrowUpRight: ArrowUpRight, award: Award, barChart3: BarChart3, battery: Battery, bell: Bell, bellRing: BellRing,
  bookOpen: BookOpen, briefcase: Briefcase, building: Building, building2: Building2, calendar: Calendar, calendarCheck: CalendarCheck,
  calendarDays: CalendarDays, car: Car, carFront: CarFront, check: Check, checkCheck: CheckCheck, checkCircle: CheckCircle,
  checkCircle2: CheckCircle2, chevronBack: ChevronLeft, chevronDown: ChevronDown, chevronForward: ChevronRight, chevronUp: ChevronUp,
  clipboardCheck: ClipboardCheck, clipboardPaste: ClipboardPaste, clock: Clock, close: X, compass: Compass, copy: Copy, cpu: Cpu,
  creditCard: CreditCard, crosshair: Crosshair, disc: Disc, dollarSign: DollarSign, download: Download, edit2: Edit2, edit3: Edit3,
  externalLink: ExternalLink, eye: Eye, eyeOff: EyeOff, fileCheck: FileCheck, fileDown: FileDown, fileSpreadsheet: FileSpreadsheet,
  fileText: FileText, film: Film, flag: Flag, fuel: Fuel, gauge: Gauge, globe: Globe, graduationCap: GraduationCap, heart: Heart,
  helpCircle: HelpCircle, home: Home, image: Image, inbox: Inbox, info: Info, keyRound: KeyRound, layers: Layers, lightbulb: Lightbulb, link: Link,
  loader2: Loader2, lock: Lock, logOut: LogOut, mail: Mail, map: Map, mapPin: MapPin, messageCircle: MessageCircle, messageSquare: MessageSquare,
  minus: Minus, moon: Moon, navigation: Navigation, package: Package, pause: Pause, pauseCircle: PauseCircle, percent: Percent, phone: Phone,
  phoneCall: PhoneCall, pieChart: PieChart, play: Play, playCircle: PlayCircle, plus: Plus, plusCircle: PlusCircle, plusSquare: PlusSquare,
  power: Power, presentation: Presentation, qrCode: QrCode, radio: Radio, receipt: Receipt, receiptText: ReceiptText, refreshCw: RefreshCw,
  repeat: Repeat, rotateCcw: RotateCcw, save: Save, scale: Scale, scanEye: ScanEye, scanFace: ScanFace, search: Search, send: Send,
  settings2: Settings2, share: Share, share2: Share2, shieldAlert: ShieldAlert, shieldCheck: ShieldCheck, slidersHorizontal: SlidersHorizontal,
  smartphone: Smartphone, sparkles: Sparkles, star: Star, sun: Sun, sunset: Sunset, target: Target, thumbsUp: ThumbsUp, trash2: Trash2,
  trendingUp: TrendingUp, truck: Truck, upload: Upload, user: User, userCheck: UserCheck, userCircle2: UserCircle2, userPlus: UserPlus, users: Users,
  volume2: Volume2, volumeX: VolumeX, wallet: Wallet, wifiOff: WifiOff, wrench: Wrench, xCircle: XCircle, zap: Zap,
};
