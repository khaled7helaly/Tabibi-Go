/**
 * Test data for the dashboard (clearly labelled "Test data" on screen). It is used only while the real
 * answer from the API is empty, and it disappears by itself once real requests, visits or notifications exist.
 * To hide it completely, set NEXT_PUBLIC_PATIENT_DEMO=0 in .env.local and restart the dev server.
 * Dates are relative to now, so the page always looks current.
 */
export const DEMO_ENABLED = process.env.NEXT_PUBLIC_PATIENT_DEMO !== '0';

const DAY = 86_400_000;
const iso = (offsetMs) => new Date(Date.now() + offsetMs).toISOString();

const TEXT = {
  en: {
    wound: 'Home wound dressing',
    physio: 'Post-surgery physiotherapy',
    iv: 'IV infusion therapy',
    nadia: 'Nurse Nadia El-Sayed',
    karim: 'Dr. Karim Mansour',
    mona: 'Nurse Mona Abdelrahman',
    onWay: 'Your provider is on the way',
    confirmed: 'Booking confirmed',
    offer: 'A provider sent you an offer',
    created: 'New care request created',
  },
  ar: {
    wound: 'تغيير جروح في البيت',
    physio: 'علاج طبيعي بعد الجراحة',
    iv: 'محاليل وريدية',
    nadia: 'ممرضة نادية السيد',
    karim: 'د. كريم منصور',
    mona: 'ممرضة منى عبد الرحمن',
    onWay: 'مقدم الرعاية في الطريق إليك',
    confirmed: 'تم تأكيد الحجز',
    offer: 'مقدم رعاية أرسل لك عرضًا',
    created: 'تم إنشاء طلب رعاية جديد',
  },
};

/** Everything the dashboard shows, in the same shape the real API adapters produce. */
export function buildDemo(locale) {
  const x = TEXT[locale === 'ar' ? 'ar' : 'en'];
  return {
    requests: [
      { id: 'demo-r1', status: 'open', offersCount: 2, createdAt: iso(-2 * DAY) },
      { id: 'demo-r2', status: 'open', offersCount: 1, createdAt: iso(-3 * DAY) },
    ],
    bookings: [
      {
        id: 'demo-b0',
        status: 'confirmed',
        scheduledAt: iso(DAY),
        price: 350,
        provider: { id: 'demo-p1', fullName: x.nadia, photoUrl: null },
        service: { id: 'demo-s1', title: x.wound },
      },
      {
        id: 'demo-b1',
        status: 'completed',
        scheduledAt: iso(-5 * DAY),
        price: 350,
        provider: { id: 'demo-p1', fullName: x.nadia, photoUrl: null },
        service: { id: 'demo-s1', title: x.wound },
      },
      {
        id: 'demo-b2',
        status: 'completed',
        scheduledAt: iso(-12 * DAY),
        price: 550,
        provider: { id: 'demo-p2', fullName: x.karim, photoUrl: null },
        service: { id: 'demo-s2', title: x.physio },
      },
      {
        id: 'demo-b3',
        status: 'completed',
        scheduledAt: iso(-19 * DAY),
        price: 400,
        provider: { id: 'demo-p3', fullName: x.mona, photoUrl: null },
        service: { id: 'demo-s3', title: x.iv },
      },
    ],
    notifications: {
      unreadCount: 4,
      items: [
        { id: 'demo-n1', type: 'visit_on_the_way', title: x.onWay, body: '', referenceType: 'booking', isRead: false, createdAt: iso(-5 * 60_000) },
        { id: 'demo-n2', type: 'booking_confirmed', title: x.confirmed, body: '', referenceType: 'booking', isRead: false, createdAt: iso(-2 * 3_600_000) },
        { id: 'demo-n3', type: 'offer_received', title: x.offer, body: '', referenceType: 'offer', isRead: false, createdAt: iso(-26 * 3_600_000) },
        { id: 'demo-n4', type: 'request_created', title: x.created, body: '', referenceType: 'request', isRead: true, createdAt: iso(-50 * 3_600_000) },
      ],
    },
    services: [
      { id: 'demo-s1', title: x.wound, price: 350, currency: 'EGP', ratingAvg: 4.9, art: 'wound' },
      { id: 'demo-s2', title: x.physio, price: 550, currency: 'EGP', ratingAvg: 4.8, art: 'physio' },
    ],
    unreadMessages: 4,
    providers: [
      { id: 'demo-p1', name: x.nadia },
      { id: 'demo-p2', name: x.karim },
      { id: 'demo-p3', name: x.mona },
    ],
  };
}
