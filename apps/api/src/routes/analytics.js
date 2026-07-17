import express from 'express';
import logger from '../utils/logger.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Proxy sécurisé vers l'API Stats de Plausible (auto-hébergé).
// La clé API reste côté serveur — jamais exposée au frontend.
const PLAUSIBLE_URL     = (process.env.PLAUSIBLE_URL || 'https://stats.cpi-chues.com').replace(/\/$/, '');
const PLAUSIBLE_API_KEY = process.env.PLAUSIBLE_API_KEY || '';
const PLAUSIBLE_SITE_ID = process.env.PLAUSIBLE_SITE_ID || 'cpi-chues.com';

async function plausible(path, params) {
  const url = new URL(`${PLAUSIBLE_URL}/api/v1/stats/${path}`);
  url.searchParams.set('site_id', PLAUSIBLE_SITE_ID);
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  }
  const r = await fetch(url, { headers: { Authorization: `Bearer ${PLAUSIBLE_API_KEY}` } });
  const body = await r.text();
  if (!r.ok) {
    throw new Error(`Plausible ${r.status}: ${body}`);
  }
  return JSON.parse(body);
}

// Renvoie false + réponse 503 si la clé n'est pas configurée.
function ensureConfigured(res) {
  if (!PLAUSIBLE_API_KEY) {
    res.status(503).json({ error: 'analytics_not_configured', message: 'Clé API Plausible manquante côté serveur.' });
    return false;
  }
  return true;
}

const ALLOWED_PERIODS = ['day', '7d', '30d', '6mo', '12mo', 'month'];
function safePeriod(p) {
  return ALLOWED_PERIODS.includes(p) ? p : '30d';
}

// GET /analytics/summary?period=30d — KPIs agrégés + comparaison période précédente.
router.get('/summary', requireAuth, requireAdmin, async (req, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const period = safePeriod(req.query.period);
    const data = await plausible('aggregate', {
      period,
      metrics: 'visitors,visits,pageviews,bounce_rate,visit_duration',
      compare: 'previous_period',
    });
    res.json(data);
  } catch (e) {
    logger.error(`[analytics.summary] ${e.message}`);
    res.status(502).json({ error: 'plausible_error', message: e.message });
  }
});

// GET /analytics/timeseries?period=30d — visiteurs/pages vues dans le temps.
router.get('/timeseries', requireAuth, requireAdmin, async (req, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const period = safePeriod(req.query.period);
    const data = await plausible('timeseries', { period, metrics: 'visitors,pageviews' });
    res.json(data);
  } catch (e) {
    logger.error(`[analytics.timeseries] ${e.message}`);
    res.status(502).json({ error: 'plausible_error', message: e.message });
  }
});

// GET /analytics/breakdown?property=visit:source&period=30d&limit=8
const ALLOWED_PROPERTIES = [
  'event:page', 'visit:source', 'visit:country', 'visit:device',
  'visit:browser', 'visit:os', 'visit:referrer', 'event:name', 'visit:utm_source',
];
router.get('/breakdown', requireAuth, requireAdmin, async (req, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const period = safePeriod(req.query.period);
    const property = ALLOWED_PROPERTIES.includes(req.query.property) ? req.query.property : 'event:page';
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 30);
    const metrics = property === 'event:name' ? 'visitors,events' : 'visitors,pageviews';
    const data = await plausible('breakdown', { period, property, limit: String(limit), metrics });
    res.json(data);
  } catch (e) {
    logger.error(`[analytics.breakdown] ${e.message}`);
    res.status(502).json({ error: 'plausible_error', message: e.message });
  }
});

// GET /analytics/realtime — visiteurs actifs en ce moment.
router.get('/realtime', requireAuth, requireAdmin, async (req, res) => {
  if (!ensureConfigured(res)) return;
  try {
    const data = await plausible('realtime/visitors', {});
    res.json({ visitors: data });
  } catch (e) {
    logger.error(`[analytics.realtime] ${e.message}`);
    res.status(502).json({ error: 'plausible_error', message: e.message });
  }
});

export default router;
