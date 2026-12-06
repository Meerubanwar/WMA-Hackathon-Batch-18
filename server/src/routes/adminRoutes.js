import { Router } from 'express';
import {
  exportBookingsCsv,
  getAdminAnalytics,
  listAllBookingsForAdmin,
  listProvidersForAdmin,
  verifyOrRejectProvider,
} from '../controllers/adminController.js';
import { protect } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';

const router = Router();

router.use(protect, authorizeRoles('Admin'));
router.get('/analytics', getAdminAnalytics);
router.get('/providers', listProvidersForAdmin);
router.patch('/providers/:id/verify', verifyOrRejectProvider);
router.get('/bookings', listAllBookingsForAdmin);
router.get('/export/csv', exportBookingsCsv);

export default router;
