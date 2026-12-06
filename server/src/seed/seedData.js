import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import ProviderProfile from '../models/ProviderProfile.js';
import Service from '../models/Service.js';
import Booking from '../models/Booking.js';
import WalletTransaction from '../models/WalletTransaction.js';
import Notification from '../models/Notification.js';
import Review from '../models/Review.js';
import Counter from '../models/Counter.js';

/**
 * Populate MongoDB with synthetic Pakistani customers, providers, services,
 * bookings, wallet receipts, reviews, and notifications.
 */
export async function seedDatabase() {
  console.log('[SEED] Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    ProviderProfile.deleteMany({}),
    Service.deleteMany({}),
    Booking.deleteMany({}),
    WalletTransaction.deleteMany({}),
    Notification.deleteMany({}),
    Review.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  const passwordHash = await User.hashPassword('Sahulat@2026');

  const [admin, customer1, customer2, customer3, prov1, prov2, prov3, prov4, provPending] =
    await User.insertMany([
      {
        name: 'Ayesha Siddiqui',
        email: 'admin@sahulat.pk',
        phone: '+92-300-1110001',
        passwordHash,
        role: 'Admin',
        area: 'Clifton',
        walletBalance: 0,
      },
      {
        name: 'Zainab Tariq',
        email: 'zainab@sahulat.pk',
        phone: '+92-321-2220001',
        passwordHash,
        role: 'Customer',
        area: 'Gulshan-e-Iqbal',
        walletBalance: 18500,
      },
      {
        name: 'Bilal Ahmed',
        email: 'bilal@sahulat.pk',
        phone: '+92-333-2220002',
        passwordHash,
        role: 'Customer',
        area: 'DHA Phase 6',
        walletBalance: 24000,
      },
      {
        name: 'Hira Mansoor',
        email: 'hira@sahulat.pk',
        phone: '+92-345-2220003',
        passwordHash,
        role: 'Customer',
        area: 'Johar Town',
        walletBalance: 15000,
      },
      {
        name: 'Ustad Tariq Mahmood',
        email: 'tariq.ac@sahulat.pk',
        phone: '+92-301-3330001',
        passwordHash,
        role: 'Provider',
        area: 'DHA Phase 6',
        walletBalance: 3500,
      },
      {
        name: 'Nurse Sadia Noreen',
        email: 'sadia.health@sahulat.pk',
        phone: '+92-302-3330002',
        passwordHash,
        role: 'Provider',
        area: 'Gulshan-e-Iqbal',
        walletBalance: 2500,
      },
      {
        name: 'Kamran Electrician',
        email: 'kamran.fix@sahulat.pk',
        phone: '+92-303-3330003',
        passwordHash,
        role: 'Provider',
        area: 'Johar Town',
        walletBalance: 0,
      },
      {
        name: 'Farhan Cleaning Crew',
        email: 'farhan.clean@sahulat.pk',
        phone: '+92-304-3330004',
        passwordHash,
        role: 'Provider',
        area: 'North Nazimabad',
        walletBalance: 0,
      },
      {
        name: 'Usman Raza (Pending)',
        email: 'usman.pending@sahulat.pk',
        phone: '+92-305-3330005',
        passwordHash,
        role: 'Provider',
        area: 'F-7 Markaz',
        walletBalance: 0,
      },
    ]);

  const sampleDoc = (name) => ({
    docType: 'CNIC & Trade License',
    originalName: name,
    fileUrl: 'https://placehold.co/600x380/0f766e/ffffff?text=Sahulat+Verified+Document',
    storageProvider: 'local',
    uploadedAt: new Date(),
  });

  await ProviderProfile.insertMany([
    {
      user: prov1._id,
      cnicNumber: '42301-7788991-1',
      serviceCategories: ['Appliance & AC', 'Electrical & Plumbing'],
      serviceAreas: ['DHA Phase 6', 'Clifton', 'Gulshan-e-Iqbal'],
      experienceYears: 8,
      bio: 'Certified inverter AC technician and home electrical specialist.',
      documents: [sampleDoc('tariq-cnic.pdf')],
      verificationStatus: 'Verified',
      verifiedBy: admin._id,
      verifiedAt: new Date(),
      ratingAvg: 5,
      ratingCount: 1,
    },
    {
      user: prov2._id,
      cnicNumber: '42101-4455662-2',
      serviceCategories: ['Health & Nursing'],
      serviceAreas: ['Gulshan-e-Iqbal', 'Clifton', 'DHA Phase 6'],
      experienceYears: 6,
      bio: 'PNC-registered home care nurse for vitals, drips, and post-op care.',
      documents: [sampleDoc('sadia-pnc-license.pdf')],
      verificationStatus: 'Verified',
      verifiedBy: admin._id,
      verifiedAt: new Date(),
      ratingAvg: 4.8,
      ratingCount: 0,
    },
    {
      user: prov3._id,
      cnicNumber: '35202-1122334-5',
      serviceCategories: ['Home Repair', 'Electrical & Plumbing'],
      serviceAreas: ['Johar Town', 'Model Town', 'Bahria Town'],
      experienceYears: 5,
      bio: 'UPS wiring, breaker box diagnostics, and plumbing leak repair.',
      documents: [sampleDoc('kamran-certificate.png')],
      verificationStatus: 'Verified',
      verifiedBy: admin._id,
      verifiedAt: new Date(),
      ratingAvg: 0,
      ratingCount: 0,
    },
    {
      user: prov4._id,
      cnicNumber: '42201-9988776-3',
      serviceCategories: ['Cleaning'],
      serviceAreas: ['North Nazimabad', 'Gulshan-e-Iqbal'],
      experienceYears: 4,
      bio: 'Deep sofa, water tank, and full-home sanitization team.',
      documents: [sampleDoc('farhan-id.png')],
      verificationStatus: 'Verified',
      verifiedBy: admin._id,
      verifiedAt: new Date(),
      ratingAvg: 0,
      ratingCount: 0,
    },
    {
      user: provPending._id,
      cnicNumber: '61101-5566778-9',
      serviceCategories: ['Tutoring'],
      serviceAreas: ['F-7 Markaz', 'Bahria Town'],
      experienceYears: 3,
      bio: 'O/A Levels Mathematics and Physics home tutor.',
      documents: [sampleDoc('usman-degree.pdf')],
      verificationStatus: 'Pending',
    },
  ]);

  const services = await Service.insertMany([
    {
      title: 'Split AC Master Service & Gas Check',
      category: 'Appliance & AC',
      description: 'Complete indoor/outdoor pressure wash, filter cleaning, and refrigerant check.',
      basePrice: 3500,
      durationMinutes: 90,
      provider: prov1._id,
      area: 'DHA Phase 6',
    },
    {
      title: 'UPS & Main DB Wiring Inspection',
      category: 'Electrical & Plumbing',
      description: 'Load balancing, breaker inspection, and inverter changeover troubleshooting.',
      basePrice: 1800,
      durationMinutes: 60,
      provider: prov1._id,
      area: 'Clifton',
    },
    {
      title: 'Home Nursing Visit (Vitals & Dressing)',
      category: 'Health & Nursing',
      description: 'Certified nurse visit for BP/sugar monitoring, IV cannula care, or wound dressing.',
      basePrice: 2500,
      durationMinutes: 45,
      provider: prov2._id,
      area: 'Gulshan-e-Iqbal',
    },
    {
      title: 'Senior Care & Physiotherapy Assist',
      category: 'Health & Nursing',
      description: '60-minute assisted mobility and daily vitals check for elderly family members.',
      basePrice: 3200,
      durationMinutes: 60,
      provider: prov2._id,
      area: 'Clifton',
    },
    {
      title: 'Plumbing Leak & Motor Pump Repair',
      category: 'Home Repair',
      description: 'Fix kitchen/washroom mixer leaks, water motor pressure switch, and valves.',
      basePrice: 2000,
      durationMinutes: 60,
      provider: prov3._id,
      area: 'Johar Town',
    },
    {
      title: 'Ceiling Fan & Switchboard Replacement',
      category: 'Electrical & Plumbing',
      description: 'Replace faulty dimmer switches, sockets, or ceiling fan capacitor.',
      basePrice: 1500,
      durationMinutes: 45,
      provider: prov3._id,
      area: 'Model Town',
    },
    {
      title: '5-Seater Sofa & Carpet Steam Clean',
      category: 'Cleaning',
      description: 'Eco-safe shampoo extraction and stain removal at your doorstep.',
      basePrice: 4000,
      durationMinutes: 120,
      provider: prov4._id,
      area: 'Gulshan-e-Iqbal',
    },
    {
      title: 'Underground Water Tank Sanitization',
      category: 'Cleaning',
      description: 'High-pressure dewatering, scrubbing, and anti-bacterial chlorine rinse.',
      basePrice: 4500,
      durationMinutes: 120,
      provider: prov4._id,
      area: 'North Nazimabad',
    },
  ]);

  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const tomorrow11am = new Date();
  tomorrow11am.setDate(tomorrow11am.getDate() + 1);
  tomorrow11am.setHours(11, 0, 0, 0);

  const dayAfter2pm = new Date();
  dayAfter2pm.setDate(dayAfter2pm.getDate() + 2);
  dayAfter2pm.setHours(14, 0, 0, 0);

  const [b1, b2, b3, b4] = await Booking.insertMany([
    {
      trackingNumber: 'SH-2026-0001',
      customer: customer2._id,
      provider: prov1._id,
      service: services[0]._id,
      category: services[0].category,
      area: 'DHA Phase 6',
      address: 'House 42-B, Street 8, Khayaban-e-Seher, DHA Phase 6',
      scheduledAt: new Date(now - 24 * hour),
      durationMinutes: 90,
      notes: '1.5 Ton Gree Inverter cooling low',
      amount: 3500,
      paymentStatus: 'Paid',
      status: 'Completed',
      statusHistory: [
        {
          status: 'Requested',
          changedBy: customer2._id,
          changedByRole: 'Customer',
          note: 'Booking requested by customer',
          changedAt: new Date(now - 28 * hour),
        },
        {
          status: 'Accepted',
          changedBy: prov1._id,
          changedByRole: 'Provider',
          note: 'Confirmed slot for afternoon visit',
          changedAt: new Date(now - 27 * hour),
        },
        {
          status: 'On the way',
          changedBy: prov1._id,
          changedByRole: 'Provider',
          note: 'Left workshop near Badar Commercial',
          changedAt: new Date(now - 25 * hour),
        },
        {
          status: 'In Progress',
          changedBy: prov1._id,
          changedByRole: 'Provider',
          note: 'Cleaning outdoor condenser coil',
          changedAt: new Date(now - 24 * hour),
        },
        {
          status: 'Completed',
          changedBy: prov1._id,
          changedByRole: 'Provider',
          note: 'Service completed and cooling verified',
          changedAt: new Date(now - 22.5 * hour),
        },
      ],
    },
    {
      trackingNumber: 'SH-2026-0002',
      customer: customer1._id,
      provider: prov2._id,
      service: services[2]._id,
      category: services[2].category,
      area: 'Gulshan-e-Iqbal',
      address: 'Flat 304, Block 13-D, Gulshan-e-Iqbal',
      scheduledAt: new Date(now + 2 * hour),
      durationMinutes: 45,
      notes: 'Evening vitals check for mother',
      amount: 2500,
      paymentStatus: 'Paid',
      status: 'On the way',
      statusHistory: [
        {
          status: 'Requested',
          changedBy: customer1._id,
          changedByRole: 'Customer',
          note: 'Booking requested by customer',
          changedAt: new Date(now - 3 * hour),
        },
        {
          status: 'Accepted',
          changedBy: prov2._id,
          changedByRole: 'Provider',
          note: 'Accepted visit',
          changedAt: new Date(now - 2 * hour),
        },
        {
          status: 'On the way',
          changedBy: prov2._id,
          changedByRole: 'Provider',
          note: 'En route via University Road',
          changedAt: new Date(now - 0.5 * hour),
        },
      ],
    },
    {
      trackingNumber: 'SH-2026-0003',
      customer: customer3._id,
      provider: prov3._id,
      service: services[4]._id,
      category: services[4].category,
      area: 'Johar Town',
      address: 'House 18, Block G-3, Johar Town',
      scheduledAt: tomorrow11am,
      durationMinutes: 60,
      notes: 'Kitchen sink trap leaking',
      amount: 2000,
      paymentStatus: 'Unpaid',
      status: 'Accepted',
      statusHistory: [
        {
          status: 'Requested',
          changedBy: customer3._id,
          changedByRole: 'Customer',
          note: 'Booking requested by customer',
          changedAt: new Date(now - 5 * hour),
        },
        {
          status: 'Accepted',
          changedBy: prov3._id,
          changedByRole: 'Provider',
          note: 'Will bring replacement PVC trap',
          changedAt: new Date(now - 4 * hour),
        },
      ],
    },
    {
      trackingNumber: 'SH-2026-0004',
      customer: customer1._id,
      provider: prov4._id,
      service: services[6]._id,
      category: services[6].category,
      area: 'Gulshan-e-Iqbal',
      address: 'House 91, Block 7, Gulshan-e-Iqbal',
      scheduledAt: dayAfter2pm,
      durationMinutes: 120,
      notes: 'Drawing room L-shape sofa',
      amount: 4000,
      paymentStatus: 'Unpaid',
      status: 'Requested',
      statusHistory: [
        {
          status: 'Requested',
          changedBy: customer1._id,
          changedByRole: 'Customer',
          note: 'Booking requested by customer',
          changedAt: new Date(now - 1 * hour),
        },
      ],
    },
  ]);

  const review1 = await Review.create({
    booking: b1._id,
    customer: customer2._id,
    provider: prov1._id,
    rating: 5,
    comment: 'Punctual, neat work, and explained the inverter pressure reading clearly.',
  });
  await Booking.findByIdAndUpdate(b1._id, { review: review1._id });

  await WalletTransaction.insertMany([
    {
      user: customer2._id,
      booking: b1._id,
      type: 'Debit',
      amount: 3500,
      balanceBefore: 27500,
      balanceAfter: 24000,
      idempotencyKey: 'seed-pay-sh-2026-0001',
      receiptNumber: 'RCP-2026-0001',
      description: 'Payment for SH-2026-0001 (Split AC Master Service & Gas Check)',
    },
    {
      user: prov1._id,
      booking: b1._id,
      type: 'Credit',
      amount: 3500,
      balanceBefore: 0,
      balanceAfter: 3500,
      description: 'Earnings for SH-2026-0001',
    },
    {
      user: customer1._id,
      booking: b2._id,
      type: 'Debit',
      amount: 2500,
      balanceBefore: 21000,
      balanceAfter: 18500,
      idempotencyKey: 'seed-pay-sh-2026-0002',
      receiptNumber: 'RCP-2026-0002',
      description: 'Payment for SH-2026-0002 (Home Nursing Visit)',
    },
    {
      user: prov2._id,
      booking: b2._id,
      type: 'Credit',
      amount: 2500,
      balanceBefore: 0,
      balanceAfter: 2500,
      description: 'Earnings for SH-2026-0002',
    },
  ]);

  await Notification.insertMany([
    {
      recipient: customer1._id,
      type: 'BOOKING_STATUS',
      title: 'SH-2026-0002 is now On the way',
      message: 'Nurse Sadia Noreen is on the way via University Road.',
      booking: b2._id,
      isRead: false,
    },
    {
      recipient: prov4._id,
      type: 'BOOKING_CREATED',
      title: 'New Job Alert: SH-2026-0004',
      message: 'Zainab Tariq requested "5-Seater Sofa & Carpet Steam Clean" in Gulshan-e-Iqbal.',
      booking: b4._id,
      isRead: false,
    },
    {
      recipient: admin._id,
      type: 'PROVIDER_VERIFICATION',
      title: 'Pending Provider Review',
      message: 'Usman Raza (Pending) submitted verification documents for Tutoring.',
      isRead: false,
    },
  ]);

  const year = new Date().getFullYear();
  await Counter.insertMany([
    { _id: `booking_${year}`, seq: 4 },
    { _id: `receipt_${year}`, seq: 2 },
  ]);

  console.log('[SEED] Successfully seeded Sahulat synthetic data!');
  console.log('[SEED] Demo logins (Password for all: Sahulat@2026):');
  console.log('  - Admin:    admin@sahulat.pk');
  console.log('  - Customer: zainab@sahulat.pk (Balance: PKR 18,500)');
  console.log('  - Customer: bilal@sahulat.pk  (Balance: PKR 24,000)');
  console.log('  - Provider: tariq.ac@sahulat.pk (Verified)');
  console.log('  - Provider: sadia.health@sahulat.pk (Verified)');
  console.log('  - Provider: farhan.clean@sahulat.pk (Verified)');
  console.log('  - Provider: usman.pending@sahulat.pk (Pending review)');
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => disconnectDB())
    .catch(async (err) => {
      console.error('[SEED] Failed:', err);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}
