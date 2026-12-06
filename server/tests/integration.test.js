import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { connectDB, disconnectDB } from '../src/config/db.js';
import app from '../src/app.js';
import { initSocketIO } from '../src/sockets/socketHandler.js';
import { seedDatabase } from '../src/seed/seedData.js';
import Booking from '../src/models/Booking.js';

const runE2E = process.env.RUN_E2E === '1';

test(
  'End-to-end Sahulat API flow (requires live MongoDB with RUN_E2E=1)',
  { skip: !runE2E },
  async () => {
    await connectDB();
    await seedDatabase();

    const server = http.createServer(app);
    initSocketIO(server);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}/api`;

    const apiFetch = async (path, { method = 'GET', token, body, headers = {} } = {}) => {
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => null);
      return { status: res.status, data };
    };

    try {
      const custLogin = await apiFetch('/auth/login', {
        method: 'POST',
        body: { email: 'zainab@sahulat.pk', password: 'Sahulat@2026' },
      });
      assert.equal(custLogin.status, 200);

      const provLogin = await apiFetch('/auth/login', {
        method: 'POST',
        body: { email: 'tariq.ac@sahulat.pk', password: 'Sahulat@2026' },
      });
      assert.equal(provLogin.status, 200);

      const servicesRes = await apiFetch('/services');
      const acService = servicesRes.data.services.find((s) => s.category === 'Appliance & AC');
      assert.ok(acService);

      const slot = new Date();
      slot.setDate(slot.getDate() + ((8 - slot.getDay()) % 7 || 7));
      slot.setHours(11, 0, 0, 0);

      const createRes = await apiFetch('/bookings', {
        method: 'POST',
        token: custLogin.data.token,
        body: {
          serviceId: acService._id,
          area: 'DHA Phase 6',
          address: 'House 101, Street 12',
          scheduledAt: slot.toISOString(),
        },
      });
      assert.equal(createRes.status, 201);
      const booking = createRes.data.booking;

      for (const nextStatus of ['Accepted', 'On the way', 'In Progress', 'Completed']) {
        const stepRes = await apiFetch(`/bookings/${booking._id}/status`, {
          method: 'PATCH',
          token: provLogin.data.token,
          body: { status: nextStatus },
        });
        assert.equal(stepRes.status, 200);
      }

      const dbBooking = await Booking.findById(booking._id);
      assert.equal(dbBooking.statusHistory.length, 5);

      const idemKey = `test-idem-${Date.now()}`;
      const pay1 = await apiFetch(`/wallet/pay/${booking._id}`, {
        method: 'POST',
        token: custLogin.data.token,
        headers: { 'Idempotency-Key': idemKey },
      });
      assert.equal(pay1.status, 201);

      const pay2 = await apiFetch(`/wallet/pay/${booking._id}`, {
        method: 'POST',
        token: custLogin.data.token,
        headers: { 'Idempotency-Key': idemKey },
      });
      assert.equal(pay2.status, 200);
      assert.equal(pay2.data.idempotentReplay, true);
    } finally {
      await new Promise((resolve) => server.close(resolve));
      await disconnectDB();
    }
  }
);
