import ProviderProfile from '../models/ProviderProfile.js';

/**
 * Restrict route access to users whose role is in allowedRoles.
 * @param  {...string} allowedRoles
 */
export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}

/**
 * Ensure the authenticated Provider has an Admin-verified ProviderProfile.
 */
export async function requireVerifiedProvider(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'Provider') {
      return res.status(403).json({ message: 'Provider role required.' });
    }

    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(403).json({
        message: 'Provider onboarding incomplete. Submit documents first.',
      });
    }

    if (profile.verificationStatus !== 'Verified') {
      return res.status(403).json({
        message: `Provider account is ${profile.verificationStatus}. Admin verification is required before performing this action.`,
      });
    }

    req.providerProfile = profile;
    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Check whether req.user owns or administers the target booking.
 * @param {object} booking
 * @param {object} user
 */
export function canAccessBooking(booking, user) {
  if (!booking || !user) return false;
  if (user.role === 'Admin') return true;
  const userId = String(user._id);
  const customerId = String(booking.customer?._id || booking.customer);
  const providerId = String(booking.provider?._id || booking.provider);
  return userId === customerId || userId === providerId;
}
