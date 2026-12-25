import crypto from 'node:crypto';
import { db } from '../db/client.ts';
import { access, type Api } from '../http/router.ts';
import { badRequest } from '../http/errors.ts';
import { audit } from '../http/session.ts';

function checkPackage(p: any) {
  if (!Number.isInteger(Number(p?.hours)) || Number(p.hours) < 1 || Number(p.hours) > 200) throw badRequest('Hours must be a whole number from 1 to 200.', 'عدد الساعات يجب أن يكون من ١ إلى ٢٠٠.');
  if (!(Number(p.priceEgp) >= 1) || Number(p.priceEgp) > 500000) throw badRequest('Price must be between 1 and 500,000 EGP.', 'السعر يجب أن يكون بين ١ و٥٠٠٬٠٠٠ ج.م.');
}

export function registerPackageRoutes(api: Api) {
api.get('/api/packages', access.public, async (req, res) => {
  const activeOnly = req.query.activeOnly === 'true';
  const regionFilter = String(req.query.region || '').trim();
  let sql = 'SELECT * FROM packages WHERE 1=1';
  const params: any[] = [];
  if (activeOnly) {
    sql += ' AND active = 1';
  }
  if (regionFilter && regionFilter !== 'all') {
    sql += " AND (LOWER(COALESCE(region, 'all')) = LOWER(?) OR COALESCE(region, 'all') = 'all')";
    params.push(regionFilter);
  }
  sql += ' ORDER BY hours ASC, price_egp ASC';
  const rows = await db.prepare(sql).all(...params) as any[];
  const pkgs = rows.map((r) => ({
    id: r.id,
    title: r.title,
    titleAr: r.title_ar,
    hours: r.hours,
    priceEgp: r.price_egp,
    region: r.region || 'all',
    regionAr: r.region_ar || 'كل المناطق',
    description: r.description || '',
    descriptionAr: r.description_ar || '',
    features: JSON.parse(r.features_json || '[]'),
    featuresAr: JSON.parse(r.features_ar_json || '[]'),
    targetLessons: r.target_lessons,
    isPopular: Boolean(r.is_recommended),
    isRecommended: Boolean(r.is_recommended),
    active: Boolean(r.active),
    createdAt: r.created_at,
  }));
  res.json(pkgs);
});

api.post('/api/packages', access.admin, async (req, res) => {
  const p = req.body;
  const id = `pkg-${crypto.randomUUID().slice(0, 12)}`;
  checkPackage(p);
  const hours = Number(p.hours) || 10;
  const targetLessons = Number(p.targetLessons) || Math.max(1, Math.round(hours / 2));
  await db.prepare(`
    INSERT INTO packages (
      id, title, title_ar, hours, price_egp, region, region_ar, description, description_ar,
      features_json, features_ar_json, target_lessons, is_recommended, active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    p.title || 'Driving Package',
    p.titleAr || p.title || 'باقة تدريب قيادة',
    hours,
    Math.round(Number(p.priceEgp)),
    p.region || 'all',
    p.regionAr || (p.region && p.region !== 'all' ? p.region : 'كل المناطق'),
    p.description || '',
    p.descriptionAr || '',
    JSON.stringify(p.features || []),
    JSON.stringify(p.featuresAr || []),
    targetLessons,
    p.isRecommended ? 1 : 0,
    p.active !== false ? 1 : 0
  );
  await audit(req.actor!, 'package.create', 'package', id, { priceEgp: p.priceEgp });
  res.json({ success: true, id });
});

api.put('/api/packages/:id', access.admin, async (req, res) => {
  const p = req.body;
  const current = await db.prepare('SELECT * FROM packages WHERE id = ?').get(req.params.id) as any;
  if (!current) return res.status(404).json({ error: 'Package not found' });

  checkPackage({ hours: current.hours, priceEgp: current.price_egp, ...p });
  const title = p.title !== undefined ? p.title : current.title;
  const titleAr = p.titleAr !== undefined ? p.titleAr : current.title_ar;
  const hours = p.hours !== undefined ? Number(p.hours) : current.hours;
  const priceEgp = p.priceEgp !== undefined ? Number(p.priceEgp) : current.price_egp;
  const region = p.region !== undefined ? p.region : (current.region || 'all');
  const regionAr = p.regionAr !== undefined ? p.regionAr : (current.region_ar || 'كل المناطق');
  const description = p.description !== undefined ? p.description : current.description;
  const descriptionAr = p.descriptionAr !== undefined ? p.descriptionAr : current.description_ar;
  const featuresJson = p.features !== undefined ? JSON.stringify(p.features) : current.features_json;
  const featuresArJson = p.featuresAr !== undefined ? JSON.stringify(p.featuresAr) : current.features_ar_json;
  const targetLessons = p.targetLessons !== undefined ? Number(p.targetLessons) : current.target_lessons;
  const isRecommended = p.isRecommended !== undefined ? (p.isRecommended ? 1 : 0) : current.is_recommended;
  const active = p.active !== undefined ? (p.active ? 1 : 0) : current.active;

  await db.prepare(`
    UPDATE packages SET
      title = ?, title_ar = ?, hours = ?, price_egp = ?, region = ?, region_ar = ?, description = ?,
      description_ar = ?, features_json = ?, features_ar_json = ?,
      target_lessons = ?, is_recommended = ?, active = ?
    WHERE id = ?
  `).run(
    title, titleAr, hours, priceEgp, region, regionAr, description, descriptionAr,
    featuresJson, featuresArJson, targetLessons, isRecommended, active,
    req.params.id
  );

  await audit(req.actor!, 'package.update', 'package', req.params.id, { priceEgp });
  res.json({ success: true, id: req.params.id });
});

api.delete('/api/packages/:id', access.admin, async (req, res) => {
  await audit(req.actor!, 'package.delete', 'package', req.params.id);
  await db.prepare('DELETE FROM packages WHERE id = ?').run(req.params.id);
  res.json({ success: true, id: req.params.id });
});
}
