import { Router } from 'express';
import { createReview, getProviderReviews } from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';

const router = Router();

router.get('/provider/:providerId', getProviderReviews);
router.post('/', protect, authorizeRoles('Customer'), createReview);

export default router;
