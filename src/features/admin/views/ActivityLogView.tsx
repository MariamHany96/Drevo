import React, { useCallback, useEffect, useState } from 'react';
import { ApiService } from '@core/api/apiService';
import { useApp } from '@core/store/AppContext';
import { Button, SkeletonList } from '@shared/ui';

/** Who changed what, and whether messages are being delivered. */
export const ActivityLogView: React.FC = () => {
  const { isRtl } = useApp();
  const [data, setData] = useState<{ log: any[]; delivery: any; reports: any[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    const [log, delivery, reports] = await Promise.all([ApiService.getAuditLog(), ApiService.getDeliveryStatus(), ApiService.getUserReports()]);
    if (!log || !delivery) { setFailed(true); return; }
    setFailed(false);
    setData({ log, delivery, reports: reports ?? [] });
  }, []);
  useEffect(() => { void load(); }, [load]);
  const t = (ar: string, en: string) => (isRtl ? ar : en);
  if (failed) return <div className="p-5 bg-white rounded-[20px] border border-[#E4E7EF] flex justify-between items-center text-sm"><span>{t('تعذر تحميل السجل.', 'Could not load the log.')}</span><Button size="sm" variant="outline" onClick={() => void load()}>{t('إعادة المحاولة', 'Try again')}</Button></div>;
  if (!data) return <SkeletonList rows={4} />;
  const card = 'bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle';
  const when = (d: string) => new Date(d).toLocaleString(isRtl ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo' });
  return (
    <div className="space-y-4 yd-rise">
      <div className={card}>
        <h2 className="text-lg font-extrabold text-[#0A1230]">{t('إرسال الرسائل', 'Message delivery')}</h2>
        <p className="text-xs text-[#5F6582] mt-1">{t(`${data.delivery.waiting} بانتظار الإرسال، ${data.delivery.failed} لم تُرسل`, `${data.delivery.waiting} waiting, ${data.delivery.failed} failed`)}</p>
      </div>
      <div className={card}>
        <h2 className="text-lg font-extrabold text-[#0A1230] mb-3">{t('بلاغات المستخدمين', 'User reports')}</h2>
        {data.reports.length === 0 ? <p className="text-xs text-[#5F6582]">{t('لا توجد بلاغات.', 'No reports.')}</p> : <ul className="space-y-2 text-xs">{data.reports.map((r) => <li key={r.id} className="p-3 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF]"><span className="text-[#5F6582]">{when(r.createdAt)}</span><p className="text-[#0A1230] mt-1 break-words">{r.reason}</p></li>)}</ul>}
      </div>
      <div className={card}>
        <h2 className="text-lg font-extrabold text-[#0A1230] mb-3">{t('سجل الإجراءات', 'Activity log')}</h2>
        <div className="overflow-x-auto"><table className="w-full text-xs text-start"><thead className="bg-[#F6F7FA] text-[#5F6582]"><tr>{[t('الوقت', 'Time'), t('المستخدم', 'Who'), t('الإجراء', 'Action'), t('العنصر', 'Item')].map((h) => <th key={h} className="p-2.5 text-start">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-[#E4E7EF]">{data.log.map((l, i) => <tr key={i}><td className="p-2.5 whitespace-nowrap">{when(l.createdAt)}</td><td className="p-2.5">{l.actorType}</td><td dir="ltr" className="p-2.5 font-mono">{l.action}</td><td dir="ltr" className="p-2.5 font-mono break-all">{l.targetType} {l.targetId}</td></tr>)}</tbody></table></div>
      </div>
    </div>
  );
};
