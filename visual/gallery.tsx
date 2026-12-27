import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/index.css';
import {
  Alert, AppImage, AppText, Avatar, Badge, Button, Card, Checkbox, Chip, Divider, EmptyState, ErrorState, GlobalLoader, Header, Icon, IconButton, Link, ListItem, Loader, Modal, OTPInput,
  PasswordInput, PhoneInput, SearchBar, Select, Skeleton, Switch, Table, Tabs, TermsAndConditions, TextInput, Title, Toast,
} from '@components/index';
import { withLoading } from '@core/client/loadingStore';
import type { ButtonVariant, Tone } from '@core/types/components';
import { setTextLanguage } from '@helpers/translate';

const language = new URLSearchParams(location.search).get('l') === 'ar' ? 'ar' : 'en';
setTextLanguage(language);
document.documentElement.lang = language;
document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
const w = (en: string, ar: string) => (language === 'ar' ? ar : en);
const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'muted', 'outline', 'text', 'danger', 'success', 'dark', 'accent', 'dangerOutline'];
const TONES: Tone[] = ['neutral', 'primary', 'success', 'warning', 'danger'];

function Gallery() {
  const [text, setText] = useState(''), [password, setPassword] = useState(''), [phone, setPhone] = useState(''), [code, setCode] = useState(['', '', '', '']);
  const [on, setOn] = useState(false), [checked, setChecked] = useState(false), [area, setArea] = useState('a'), [tab, setTab] = useState<'one' | 'two'>('one');
  const [open, setOpen] = useState<'modal' | 'alert' | null>(null), [log, setLog] = useState('');
  return (
    <main className="max-w-xl mx-auto p-4 space-y-4 bg-canvas">
      <Header title={w('Header', 'العنوان')} subtitle={w('Subtitle', 'عنوان فرعي')} onBack={() => setLog('back')} end={<IconButton icon="bell" size={36} accessibilityLabel={w('Notifications', 'الإشعارات')} onPress={() => setLog('bell')} />} />
      <Title title={w('Buttons', 'الأزرار')} subTitle={w('Every variant', 'كل الأشكال')} />
      <div className="flex flex-wrap gap-2">{VARIANTS.map((v) => <Button key={v} variant={v} size="small" text={v} onPress={() => setLog(v)} />)}</div>
      <div className="p-3 bg-cobalt rounded-tile"><Button variant="glass" size="small" text="glass" startIcon="globe" /></div>
      <Button text={w('Loading', 'تحميل')} loading fullWidth testId="busy" onPress={() => setLog('pressed while busy')} />
      <Tabs label={w('Sections', 'الأقسام')} activeTab={tab} onChange={setTab} tabs={[{ value: 'one', text: w('First', 'الأول'), icon: 'home' }, { value: 'two', text: w('Second', 'الثاني') }]} />
      <TextInput label={w('Name', 'الاسم')} value={text} onChange={setText} error={text === 'x' ? w('Too short', 'قصير جداً') : null} startIcon="user" />
      <PasswordInput label={w('Password', 'كلمة المرور')} value={password} onChange={setPassword} />
      <PhoneInput label={w('Phone', 'الهاتف')} value={phone} onChange={setPhone} />
      <OTPInput value={code} onChange={setCode} testId="digit" />
      <SearchBar value={text} onChange={setText} onClear={() => setText('')} placeholder={w('Search', 'بحث')} />
      <Select label={w('Area', 'المنطقة')} value={area} onChange={setArea} options={[{ value: 'a', text: w('Maadi', 'المعادي') }, { value: 'b', text: w('Dokki', 'الدقي') }]} />
      <div className="flex items-center gap-4"><Checkbox label={w('Agree', 'أوافق')} checked={checked} onChange={setChecked} /><Switch label={w('Alerts', 'التنبيهات')} value={on} onChange={setOn} /><Chip text={w('Chip', 'خيار')} selected={on} onPress={() => setOn(!on)} icon="mapPin" /></div>
      <div className="flex flex-wrap gap-2">{TONES.map((t) => <Badge key={t} tone={t} text={t} icon="check" />)}</div>
      <Card onPress={() => setLog('card')} accessibilityLabel={w('Open card', 'افتح البطاقة')}><AppText text={w('A card that can be pressed, with words long enough to be cut after a single line on this page', 'بطاقة يمكن الضغط عليها وفيها كلام طويل يكفي ليُقطع بعد سطر واحد في هذه الصفحة')} numberOfLines={1} /></Card>
      <Card padding="none"><ListItem title={w('Lessons', 'الحصص')} subtitle="3" icon="calendar" onPress={() => setLog('row')} /><Divider /><ListItem title={w('Plain', 'عادي')} /></Card>
      <Table label={w('Payments', 'المدفوعات')} emptyState={<AppText text="-" />} rows={[{ id: '1', name: 'Mona', sum: 300 }]} columns={[{ key: 'n', title: w('Name', 'الاسم'), render: (r) => r.name }, { key: 's', title: w('Sum', 'المبلغ'), render: (r) => r.sum }]} />
      <EmptyState icon="inbox" title={w('Nothing here', 'لا يوجد شيء')} description={w('Try later', 'حاول لاحقاً')} actionText={w('Reload', 'إعادة التحميل')} onAction={() => setLog('empty')} />
      <ErrorState message={w('It failed', 'فشل')} onRetry={() => setLog('retry')} />
      <Skeleton rows={1} /><Skeleton height={20} />
      <div className="flex items-center gap-3"><Loader color="cobalt" /><Avatar name="Mona Hassan" size="sm" /><Icon name="arrowForward" label={w('Forward', 'التالي')} /><AppImage source="/icon.svg" label="Drevo" width={24} height={24} radius="badge" /><Link text={w('A link', 'رابط')} onPress={() => setLog('link')} /></div>
      <TermsAndConditions termsUrl="https://example.com/terms" privacyUrl="https://example.com/privacy" />
      <Button text={w('Open window', 'افتح النافذة')} onPress={() => setOpen('modal')} /><Button text={w('Open question', 'افتح السؤال')} variant="outline" onPress={() => setOpen('alert')} />
      <Modal isOpen={open === 'modal'} onClose={() => setOpen(null)} title={w('Window', 'نافذة')}><AppText text={w('Inside', 'المحتوى')} /></Modal>
      <Alert isOpen={open === 'alert'} title={w('Sure?', 'متأكد؟')} message={w('This cannot be undone.', 'لا يمكن التراجع.')} confirmText={w('Delete', 'حذف')} cancelText={w('Keep', 'إبقاء')} danger onConfirm={() => { setOpen(null); setLog('deleted'); }} onCancel={() => setOpen(null)} />
      <Toast text={log === 'link' ? w('Saved', 'تم الحفظ') : null} />
      <output data-testid="log">{log}</output>
      <GlobalLoader />
    </main>
  );
}
const requests: Array<() => void> = [];
Object.assign(window, { startRequest: () => void withLoading(() => new Promise<void>((done) => { requests.push(done); })), endRequest: () => requests.shift()?.() });
createRoot(document.getElementById('root')!).render(<Gallery />);
