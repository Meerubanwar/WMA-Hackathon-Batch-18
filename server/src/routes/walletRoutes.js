import { Router } from 'express';
import {
  getBookingReceipt,
  getWallet,
  payBookingFromWallet,
  topUpWallet,
} from '../controllers/walletController.js';
import { protect } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';

const router = Router();

router.use(protect);
router.get('/', getWallet);
router.post('/topup', authorizeRoles('Customer'), topUpWallet);
router.post('/pay/:bookingId', authorizeRoles('Customer'), payBookingFromWallet);
router.get('/receipt/:bookingId', authorizeRoles('Customer', 'Provider', 'Admin'), getBookingReceipt);

export default router;
