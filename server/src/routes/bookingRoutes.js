import { Router } from 'express';
import {
  createBooking,
  getBookingById,
  listBookings,
  trackBookingPublic,
  updateBookingStatus,
} from '../controllers/bookingController.js';
import { protect } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';

const router = Router();

// Public QR tracking endpoint (limited info only)
router.get('/track/:trackingNumber', trackBookingPublic);

router.use(protect);
router.post('/', authorizeRoles('Customer'), createBooking);
router.get('/', authorizeRoles('Customer', 'Provider', 'Admin'), listBookings);
router.get('/:id', authorizeRoles('Customer', 'Provider', 'Admin'), getBookingById);
router.patch('/:id/status', authorizeRoles('Customer', 'Provider', 'Admin'), updateBookingStatus);

export default router;
