/**
 * Valid booking lifecycle transitions mapped by current status -> allowed next statuses and roles.
 */
const TRANSITION_RULES = {
  Requested: {
    Accepted: ['Provider'],
    Cancelled: ['Customer', 'Provider', 'Admin'],
  },
  Accepted: {
    'On the way': ['Provider'],
    Cancelled: ['Customer', 'Provider', 'Admin'],
  },
  'On the way': {
    'In Progress': ['Provider'],
  },
  'In Progress': {
    Completed: ['Provider'],
  },
  Completed: {},
  Cancelled: {},
};

/**
 * Validate whether an actor with actorRole can transition a booking from currentStatus to nextStatus.
 * @param {string} currentStatus
 * @param {string} nextStatus
 * @param {string} actorRole
 * @returns {{ valid: boolean, reason?: string }}
 */
export function validateBookingTransition(currentStatus, nextStatus, actorRole) {
  const allowedTargets = TRANSITION_RULES[currentStatus];
  if (!allowedTargets) {
    return { valid: false, reason: `Unknown current status: ${currentStatus}` };
  }

  const allowedRoles = allowedTargets[nextStatus];
  if (!allowedRoles) {
    return {
      valid: false,
      reason: `Cannot transition booking from "${currentStatus}" to "${nextStatus}".`,
    };
  }

  if (!allowedRoles.includes(actorRole)) {
    return {
      valid: false,
      reason: `Role "${actorRole}" is not authorized to change status to "${nextStatus}".`,
    };
  }

  return { valid: true };
}
