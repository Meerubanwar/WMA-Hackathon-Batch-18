import { getNextSequence } from '../models/Counter.js';

/**
 * Generate sequential booking tracking numbers formatted as SH-2026-0001.
 */
export async function generateTrackingNumber() {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`booking_${year}`);
  return `SH-${year}-${String(seq).padStart(4, '0')}`;
}

/**
 * Generate sequential wallet receipt numbers formatted as RCP-2026-0001.
 */
export async function generateReceiptNumber() {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`receipt_${year}`);
  return `RCP-${year}-${String(seq).padStart(4, '0')}`;
}
