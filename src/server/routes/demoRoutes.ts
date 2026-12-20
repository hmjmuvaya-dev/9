import { Router } from 'express';
import { requirePermission, type AuthRequest } from '../../middleware/auth.ts';
import { clearDemoData, getDemoStatus, seedFullDemoData } from '../demoSeeder.ts';

const router = Router();

router.get('/demo/status', requirePermission('dashboard.view'), async (_req, res) => {
  try {
    const status = await getDemoStatus();
    res.json(status);
  } catch (err) {
    console.error('GET /demo/status error:', err);
    res.status(500).json({ error: 'Gagal memeriksa status data demo.' });
  }
});

router.post('/demo/seed', requirePermission('outlet.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const status = await seedFullDemoData(user.id, user.email, req.ip);
    res.json({
      ok: true,
      message: 'Data demo penuh untuk seluruh modul berhasil dimuat.',
      ...status,
    });
  } catch (err) {
    console.error('POST /demo/seed error:', err);
    res.status(500).json({ error: 'Gagal memuat data demo. Periksa log server untuk detail.' });
  }
});

router.post('/demo/clear', requirePermission('outlet.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const status = await clearDemoData(user.id, user.email, req.ip);
    res.json({
      ok: true,
      message: 'Seluruh data demo berhasil dihapus dengan aman.',
      ...status,
    });
  } catch (err) {
    console.error('POST /demo/clear error:', err);
    res.status(500).json({ error: 'Gagal menghapus data demo. Periksa log server untuk detail.' });
  }
});

export default router;
