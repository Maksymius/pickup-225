/**
 * Vercel Serverless Function: GET /api/jar-status
 * Fetches live Monobank Jar balance when MONO_TOKEN & MONO_JAR_ID are set in Vercel Env.
 * Falls back to demo state when env vars are not configured.
 */

let cachedResponse = null;
let lastFetchTs = 0;
const CACHE_TTL_MS = 60_000; // Monobank allows /personal/client-info once per 60s

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = process.env.MONO_TOKEN;
  const jarId = process.env.MONO_JAR_ID;
  const goalUah = Number(process.env.GOAL_UAH || 380000);

  if (!token || !jarId) {
    return res.status(200).json({
      source: 'demo',
      goal: goalUah,
      raised: 214500,
      updatedAt: new Date().toISOString(),
    });
  }

  const now = Date.now();
  if (cachedResponse && now - lastFetchTs < CACHE_TTL_MS) {
    return res.status(200).json(cachedResponse);
  }

  try {
    const monoRes = await fetch('https://api.monobank.ua/personal/client-info', {
      headers: { 'X-Token': token },
    });

    if (!monoRes.ok) {
      throw new Error(`Monobank API responded with ${monoRes.status}`);
    }

    const clientData = await monoRes.json();
    const jar = (clientData.jars || []).find((j) => j.id === jarId || j.sendId === jarId);

    if (!jar) {
      return res.status(404).json({ error: 'Jar not found for provided MONO_JAR_ID' });
    }

    cachedResponse = {
      source: 'monobank',
      title: jar.title,
      goal: jar.goal ? Math.round(jar.goal / 100) : goalUah,
      raised: Math.round((jar.balance || 0) / 100),
      updatedAt: new Date().toISOString(),
    };
    lastFetchTs = now;

    return res.status(200).json(cachedResponse);
  } catch (err) {
    if (cachedResponse) {
      return res.status(200).json(cachedResponse);
    }
    return res.status(502).json({ error: 'Failed to fetch Monobank status', details: err.message });
  }
}
