module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    ok: true,
    service: 'medicard',
    storage: 'client-local-only',
    region: process.env.VERCEL_REGION || 'local',
    timestamp: new Date().toISOString(),
  });
};
