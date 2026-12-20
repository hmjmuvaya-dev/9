import { Router } from 'express';
import { createLocalSessionHandler, isPasscodeRequired, requireAuth } from '../middleware/auth.ts';
import adminRoutes from './routes/adminRoutes.ts';
import catalogRoutes from './routes/catalogRoutes.ts';
import posRoutes from './routes/posRoutes.ts';
import inventoryFinanceRoutes from './routes/inventoryFinanceRoutes.ts';
import procurementRoutes from './routes/procurementRoutes.ts';
import warehouseProductionRoutes from './routes/warehouseProductionRoutes.ts';
import hrWorkforceOpsRoutes from './routes/hrWorkforceOpsRoutes.ts';
import accountingRoutes from './routes/accountingRoutes.ts';
import payrollCrmRoutes from './routes/payrollCrmRoutes.ts';
import roasteryBiRoutes from './routes/roasteryBiRoutes.ts';
import enterprisePlatformRoutes from './routes/enterprisePlatformRoutes.ts';
import docAnalysisRoutes from './routes/docAnalysisRoutes.ts';
import demoRoutes from './routes/demoRoutes.ts';

const apiRouter = Router();

apiRouter.get('/auth/mode', (_req, res) => {
  res.json({
    mode: 'local',
    requiresPasscode: isPasscodeRequired(),
  });
});
apiRouter.post('/auth/local-session', createLocalSessionHandler);

apiRouter.use(requireAuth);
apiRouter.use(adminRoutes);
apiRouter.use(catalogRoutes);
apiRouter.use(posRoutes);
apiRouter.use(inventoryFinanceRoutes);
apiRouter.use(procurementRoutes);
apiRouter.use(warehouseProductionRoutes);
apiRouter.use(hrWorkforceOpsRoutes);
apiRouter.use(accountingRoutes);
apiRouter.use(payrollCrmRoutes);
apiRouter.use(roasteryBiRoutes);
apiRouter.use(enterprisePlatformRoutes);
apiRouter.use(docAnalysisRoutes);
apiRouter.use(demoRoutes);

export default apiRouter;

