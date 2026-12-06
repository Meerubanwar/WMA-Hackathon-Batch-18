import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBookingTransition } from '../src/utils/bookingStateMachine.js';
import { authorizeRoles, canAccessBooking } from '../src/middleware/rbac.js';

test('Booking state machine enforces valid role transitions', () => {
  assert.deepEqual(validateBookingTransition('Requested', 'Accepted', 'Provider'), { valid: true });
  assert.deepEqual(validateBookingTransition('Accepted', 'On the way', 'Provider'), { valid: true });
  assert.deepEqual(validateBookingTransition('On the way', 'In Progress', 'Provider'), { valid: true });
  assert.deepEqual(validateBookingTransition('In Progress', 'Completed', 'Provider'), { valid: true });
  assert.deepEqual(validateBookingTransition('Requested', 'Cancelled', 'Customer'), { valid: true });
});

test('Booking state machine rejects unauthorized or invalid transitions', () => {
  const customerAccept = validateBookingTransition('Requested', 'Accepted', 'Customer');
  assert.equal(customerAccept.valid, false);

  const skipStep = validateBookingTransition('Requested', 'Completed', 'Provider');
  assert.equal(skipStep.valid, false);

  const editTerminal = validateBookingTransition('Completed', 'Cancelled', 'Admin');
  assert.equal(editTerminal.valid, false);
});

test('canAccessBooking enforces strict ownership and Admin override', () => {
  const booking = { customer: 'cust-1', provider: 'prov-1' };
  assert.equal(canAccessBooking(booking, { _id: 'cust-1', role: 'Customer' }), true);
  assert.equal(canAccessBooking(booking, { _id: 'prov-1', role: 'Provider' }), true);
  assert.equal(canAccessBooking(booking, { _id: 'admin-1', role: 'Admin' }), true);
  assert.equal(canAccessBooking(booking, { _id: 'cust-2', role: 'Customer' }), false);
  assert.equal(canAccessBooking(booking, { _id: 'prov-2', role: 'Provider' }), false);
});

test('authorizeRoles middleware blocks unauthorized roles with 403', () => {
  const middleware = authorizeRoles('Admin');
  let statusCode = null;
  let body = null;
  const req = { user: { role: 'Customer' } };
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };
  let nextCalled = false;
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(statusCode, 403);
  assert.match(body.message, /Access denied/);
});
