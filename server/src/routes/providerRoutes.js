import { Router } from 'express';
import {
  applyAsProvider,
  getMyProviderProfile,
  listVerifiedProviders,
  updateAvailability,
} from '../controllers/providerController.js';
import { protect } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';
import { uploadProviderDocs } from '../middleware/upload.js';

const router = Router();

router.get('/verified', listVerifiedProviders);
router.get('/me', protect, authorizeRoles('Provider'), getMyProviderProfile);
router.post(
  '/apply',
  protect,
  authorizeRoles('Provider'),
  uploadProviderDocs.array('documents', 5),
  applyAsProvider
);
router.put('/availability', protect, authorizeRoles('Provider'), updateAvailability);

export default router;
