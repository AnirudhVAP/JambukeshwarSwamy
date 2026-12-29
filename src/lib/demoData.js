// Sample content for DEMO MODE. Replace by connecting Supabase (see README).

const ART = {
  Temple: ['#2b1650', '#e0a43a'], 'Daily Pooja': ['#3a1030', '#ff9a3c'],
  Festivals: ['#0f2a4a', '#ffd36b'], Annadanam: ['#1f2d16', '#f2c14e'],
};
// Simple generated artwork so the demo has no external image dependency.
export function placeholder(category = 'Temple', label = '') {
  const [bg, fg] = ART[category] || ART.Temple;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 600'>
<defs><radialGradient id='r' cx='50%' cy='35%' r='75%'><stop offset='0' stop-color='${fg}' stop-opacity='.55'/><stop offset='1' stop-color='${bg}'/></radialGradient>
<linearGradient id='l' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff3cf'/><stop offset='1' stop-color='${fg}'/></linearGradient></defs>
<rect width='800' height='600' fill='url(#r)'/>
<g opacity='.9'><ellipse cx='400' cy='450' rx='190' ry='40' fill='url(#l)'/>
<path d='M330 450V300a70 70 0 0 1 140 0v150z' fill='url(#l)'/>
<path d='M355 285h90M355 302h90M355 319h90' stroke='${bg}' stroke-width='7' stroke-linecap='round'/>
<circle cx='400' cy='262' r='9' fill='#c2185b'/></g>
<text x='400' y='560' font-family='Georgia,serif' font-size='30' fill='#fff' fill-opacity='.85' text-anchor='middle'>${label}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

const iso = (y, m, d, h = 6, min = 0) => new Date(y, m - 1, d, h, min).toISOString();
const daysFromNow = (n, h = 10) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d.toISOString(); };
let n = 0; const id = () => `demo-${++n}`;

export function seed() {
  n = 0;
  const cats = ['Temple', 'Daily Pooja', 'Festivals', 'Annadanam'];
  return {
    settings: {
      id: 1,
      temple_name: 'Sri Jambukeswara Swamy Sivalayam',
      temple_name_te: 'శ్రీ జంబుకేశ్వర స్వామి శివాలయం',
      tagline: 'Om Namah Shivaya',
      village: 'Mangalam Gramam',
      address: 'Sri Jambukeswara Swamy Sivalayam, Mangalam Gramam, Andhra Pradesh',
      phone: '+91 9000919277',
      whatsapp: '+91 9000919277',
      email: '',
      map_lat: 13.65, map_lng: 79.42,
      about_history: 'Sri Jambukeswara Swamy Sivalayam is the spiritual heart of Mangalam Gramam. For generations the villagers have gathered here for abhishekam, festivals and annadanam. (Sample text: edit in Admin → Settings.)',
      about_features: 'Swayambhu Shiva Lingam\nWeekly Monday Rudrabhishekam\nPradosha poojas every fortnight\nGrand Maha Shivaratri celebrations\nAnnadanam on festival days',
      notice: 'For special pooja bookings, pay below and submit your details. The Alaya Committee will confirm.',
      devotees_count: '10000+',
      upi_id: 'templename@upi',
      payee_name: 'Sri Jambukeswara Swamy Alaya Committee',
      qr_image_url: '',
      bank_details: 'A/c Name: Sri Jambukeswara Swamy Alaya Committee\nA/c No: XXXXXXXXXXXX\nIFSC: XXXX0000000\nBank: (enter in Admin → Settings)',
      donation_note: 'Every offering supports daily poojas, annadanam and temple upkeep.',
      youtube_channel_id: '',
      youtube_channel_url: 'https://www.youtube.com/',
      instagram_url: 'https://www.instagram.com/',
      facebook_url: '',
    },
    timings: [
      { id: id(), label: 'Morning Darshan', days: [0, 1, 2, 3, 4, 5, 6], open_time: '06:00', close_time: '12:00', note: '', sort: 1 },
      { id: id(), label: 'Evening Darshan', days: [0, 1, 2, 3, 4, 5, 6], open_time: '17:00', close_time: '20:30', note: '', sort: 2 },
    ],
    poojas: [
      { id: id(), kind: 'donation', name: 'General Donation', description: '', schedule: '', days: [], amount: null, active: true, sort: 0 },
      { id: id(), kind: 'seva', name: 'Archana', description: 'Archana with Shiva Ashtottara namavali.', schedule: 'Daily during darshan', days: [0, 1, 2, 3, 4, 5, 6], amount: 51, active: true, sort: 1 },
      { id: id(), kind: 'seva', name: 'Rudrabhishekam', description: 'Abhishekam to Swamy with Sri Rudram chanting.', schedule: 'Every Monday, 6:30 AM', days: [1], amount: 501, active: true, sort: 2 },
      { id: id(), kind: 'seva', name: 'Pradosha Pooja', description: 'Special evening pooja on Trayodashi.', schedule: 'Pradosham days, 5:00 PM', days: [], amount: 251, active: true, sort: 3 },
      { id: id(), kind: 'seva', name: 'Chandi Homam', description: 'Homam for Goddess Chandika, by prior booking.', schedule: 'On request', days: [], amount: 5116, active: true, sort: 4 },
      { id: id(), kind: 'donation', name: 'Annadanam', description: 'Contribution towards free meals for devotees.', schedule: 'Festival days', days: [], amount: null, active: true, sort: 5 },
    ],
    events: [
      { id: id(), title: 'Masik Shivaratri', description: 'Monthly Shivaratri abhishekam and night pooja.', starts_at: iso(2026, 12, 7, 18), ends_at: iso(2026, 12, 7, 22), image_url: '', featured: false, published: true },
      { id: id(), title: 'Masik Shivaratri', description: 'Monthly Shivaratri abhishekam and night pooja.', starts_at: iso(2027, 1, 5, 18), ends_at: iso(2027, 1, 5, 22), image_url: '', featured: false, published: true },
      { id: id(), title: 'Rudrabhishekam (Special)', description: 'Ekadasa Rudrabhishekam by 11 ritviks for loka kalyanam.', starts_at: daysFromNow(5, 6), ends_at: daysFromNow(5, 10), image_url: '', featured: false, published: true },
      { id: id(), title: 'Maha Shivaratri 2027', description: 'Night-long abhishekam, Lingodbhava pooja at midnight, jagarana and annadanam.', starts_at: iso(2027, 3, 6, 18), ends_at: iso(2027, 3, 7, 6), image_url: placeholder('Festivals', 'Maha Shivaratri'), featured: true, published: true },
      { id: id(), title: 'Maha Shivaratri Homam', description: 'Rudra Homam on the morning after Shivaratri.', starts_at: iso(2027, 3, 7, 7), ends_at: iso(2027, 3, 7, 11), image_url: '', featured: false, published: true },
    ],
    gallery: Array.from({ length: 8 }, (_, i) => {
      const c = cats[i % 4];
      return { id: id(), image_url: placeholder(c, ''), caption: `${c} (sample photo)`, category: c, sort: i };
    }),
    posts: [],
    payments: [
      { id: id(), ref: 'SJS-261128-K3P9', payer_name: 'Ramesh Kumar', phone: '9876543210', email: '', gotram: 'Bharadwaja', amount: 501, purpose: 'Rudrabhishekam', method: 'UPI', txn_ref: '433812345678', paid_at: daysFromNow(-4, 9), pooja_date: '', screenshot_path: '', note: 'For family wellbeing', status: 'verified', admin_note: 'Received', created_at: daysFromNow(-4, 9) },
      { id: id(), ref: 'SJS-261201-M7QA', payer_name: 'Lakshmi Devi', phone: '9123456780', email: '', gotram: 'Kashyapa', amount: 1116, purpose: 'General Donation', method: 'QR', txn_ref: '433998877665', paid_at: daysFromNow(-1, 18), pooja_date: '', screenshot_path: '', note: '', status: 'pending', admin_note: null, created_at: daysFromNow(-1, 18) },
    ],
    youtube: {
      sample: true,
      latest: [1, 2, 3, 4].map((i) => ({ id: `sample${i}`, title: `Temple video ${i} (sample)`, thumb: placeholder(cats[i % 4], 'YouTube'), published: daysFromNow(-i * 3), likes: 40 * i, views: 900 * i, short: i % 2 === 0 })),
      popular: [1, 2, 3, 4].map((i) => ({ id: `pop${i}`, title: `Most liked video ${i} (sample)`, thumb: placeholder(cats[(i + 1) % 4], 'YouTube'), published: daysFromNow(-i * 30), likes: 900 - i * 100, views: 20000 - i * 2000, short: false })),
    },
  };
}
