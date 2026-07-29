import type { TripTemplate, PopularDestination } from './types';

/**
 * Editorial, hand-authored trip templates.
 *
 * These are suggestions written by the team — not user-generated content and
 * not aggregates of anything. They deliberately carry no ratings or usage
 * counts: no user has rated or used a template, so any such number would be
 * invented.
 */
export const tripTemplates: TripTemplate[] = [
  {
    id: 'nashville-bachelor',
    title: 'Nashville Bachelor Party',
    description: '3 days of honky-tonks, hot chicken, and Broadway vibes',
    destination: { city: 'Nashville', country: 'USA' },
    duration: 3,
    estimatedBudget: { min: 600, max: 1200, currency: 'USD' },
    tags: ['bachelor', 'nightlife', 'music', 'food'],
    highlights: ['Broadway honky-tonks', 'Hot chicken crawl', 'TopGolf', 'Pedal tavern'],
    image: 'https://images.unsplash.com/photo-1545419913-775e5e0e5561?w=800',
  },
  {
    id: 'austin-music',
    title: 'Austin Music Weekend',
    description: '4 days of live music, legendary BBQ, and keeping it weird',
    destination: { city: 'Austin', country: 'USA' },
    duration: 4,
    estimatedBudget: { min: 500, max: 1000, currency: 'USD' },
    tags: ['music', 'food', 'adventure', 'nightlife'],
    highlights: ['6th Street live music', 'Franklin BBQ', 'Barton Springs', 'Rainey Street'],
    image: 'https://images.unsplash.com/photo-1531218150217-54595bc2b934?w=800',
  },
  {
    id: 'miami-beach',
    title: 'Miami Beach Getaway',
    description: '5 days of beach, art, and world-class nightlife',
    destination: { city: 'Miami', country: 'USA' },
    duration: 5,
    estimatedBudget: { min: 1000, max: 2500, currency: 'USD' },
    tags: ['beach', 'nightlife', 'cultural', 'relaxation'],
    highlights: ['South Beach', 'Wynwood Walls', 'LIV at night', 'Cuban food in Little Havana'],
    image: 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=800',
  },
  {
    id: 'scottsdale-spa',
    title: 'Scottsdale Spa Weekend',
    description: '3 days of desert relaxation, spa treatments, and brunches',
    destination: { city: 'Scottsdale', country: 'USA' },
    duration: 3,
    estimatedBudget: { min: 800, max: 1800, currency: 'USD' },
    tags: ['relaxation', 'girls-trip', 'food'],
    highlights: ['World-class spas', 'Desert hiking', 'Old Town shopping', 'Pool parties'],
    image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800',
  },
  {
    id: 'colorado-ski',
    title: 'Colorado Ski Adventure',
    description: '4-5 days shredding slopes and après-ski fun',
    destination: { city: 'Denver', country: 'USA' },
    duration: 5,
    estimatedBudget: { min: 1200, max: 3000, currency: 'USD' },
    tags: ['adventure', 'sports'],
    highlights: ['World-class skiing', 'Après-ski bars', 'Mountain views', 'Hot springs'],
    image: 'https://images.unsplash.com/photo-1551524559-8af4e6624178?w=800',
  },
  {
    id: 'nola-jazz',
    title: 'New Orleans Jazz Experience',
    description: '4 days of jazz, beignets, and Southern hospitality',
    destination: { city: 'New Orleans', country: 'USA' },
    duration: 4,
    estimatedBudget: { min: 600, max: 1400, currency: 'USD' },
    tags: ['music', 'cultural', 'food', 'nightlife'],
    highlights: ['French Quarter', 'Jazz on Frenchmen Street', 'Café Du Monde', 'Garden District'],
    image: 'https://images.unsplash.com/photo-1568454537842-d933259bb9db?w=800',
  },
  {
    id: 'vegas-birthday',
    title: 'Vegas Birthday Bash',
    description: '3 days of shows, clubs, and unforgettable moments',
    destination: { city: 'Las Vegas', country: 'USA' },
    duration: 3,
    estimatedBudget: { min: 800, max: 2500, currency: 'USD' },
    tags: ['bachelor', 'bachelorette', 'nightlife'],
    highlights: ['World-class shows', 'Rooftop pools', 'Fine dining', 'Nightclubs'],
    image: 'https://images.unsplash.com/photo-1605833556294-ea5c7a74f57d?w=800',
  },
  {
    id: 'charleston-getaway',
    title: 'Charleston Weekend',
    description: '3 days of Southern charm, history, and incredible food',
    destination: { city: 'Charleston', country: 'USA' },
    duration: 3,
    estimatedBudget: { min: 500, max: 1200, currency: 'USD' },
    tags: ['cultural', 'food', 'relaxation'],
    highlights: ['Historic District', 'Lowcountry cuisine', 'Beach day trips', 'Ghost tours'],
    image: 'https://images.unsplash.com/photo-1569880153113-76e33fc52d5f?w=800',
  },
];

/**
 * Curated destination suggestions used to seed the inspiration filters.
 * These are editorial picks — they carry no usage statistics, because the
 * product has none to report.
 */
export const popularDestinations: PopularDestination[] = [
  { city: 'Nashville', country: 'USA', topType: 'bachelor' },
  { city: 'Miami', country: 'USA', topType: 'beach' },
  { city: 'Austin', country: 'USA', topType: 'music' },
  { city: 'Las Vegas', country: 'USA', topType: 'nightlife' },
  { city: 'New Orleans', country: 'USA', topType: 'cultural' },
  { city: 'Denver', country: 'USA', topType: 'adventure' },
  { city: 'Scottsdale', country: 'USA', topType: 'relaxation' },
  { city: 'San Diego', country: 'USA', topType: 'beach' },
];

const suggestedItineraries: Record<
  string,
  Array<{ day: number; name: string; time: string; type: string }>
> = {
  'nashville-bachelor': [
    { day: 1, name: 'Arrive & settle in', time: '15:00', type: 'logistics' },
    { day: 1, name: 'Broadway bar crawl', time: '20:00', type: 'nightlife' },
    { day: 2, name: "Brunch at Hattie B's", time: '11:00', type: 'food' },
    { day: 2, name: 'TopGolf', time: '14:00', type: 'activity' },
    { day: 2, name: 'Pedal tavern tour', time: '17:00', type: 'activity' },
    { day: 2, name: "Kid Rock's Big Ass Honky Tonk", time: '21:00', type: 'nightlife' },
    { day: 3, name: 'Recovery brunch', time: '12:00', type: 'food' },
    { day: 3, name: 'Depart', time: '15:00', type: 'logistics' },
  ],
  'austin-music': [
    { day: 1, name: 'Check-in & explore downtown', time: '15:00', type: 'logistics' },
    { day: 1, name: 'Rainey Street', time: '20:00', type: 'nightlife' },
    { day: 2, name: 'Franklin BBQ (get there early!)', time: '09:00', type: 'food' },
    { day: 2, name: 'Barton Springs', time: '14:00', type: 'activity' },
    { day: 2, name: '6th Street live music', time: '21:00', type: 'entertainment' },
    { day: 3, name: 'Tacos & coffee', time: '10:00', type: 'food' },
    { day: 3, name: 'South Congress shopping', time: '13:00', type: 'activity' },
    { day: 3, name: 'Rooftop sunset drinks', time: '18:00', type: 'nightlife' },
    { day: 4, name: 'Brunch & depart', time: '11:00', type: 'food' },
  ],
  'miami-beach': [
    { day: 1, name: 'Hotel check-in', time: '14:00', type: 'logistics' },
    { day: 1, name: 'South Beach sunset', time: '18:00', type: 'activity' },
    { day: 1, name: 'Dinner in Wynwood', time: '20:00', type: 'food' },
    { day: 2, name: 'Beach morning', time: '09:00', type: 'activity' },
    { day: 2, name: 'Pool party', time: '14:00', type: 'nightlife' },
    { day: 2, name: 'LIV or E11even', time: '23:00', type: 'nightlife' },
    { day: 3, name: 'Recovery brunch', time: '12:00', type: 'food' },
    { day: 3, name: 'Wynwood Walls & galleries', time: '15:00', type: 'culture' },
    { day: 3, name: 'Little Havana dinner', time: '19:00', type: 'food' },
    { day: 4, name: 'Spa morning', time: '10:00', type: 'wellness' },
    { day: 4, name: 'Key Biscayne', time: '14:00', type: 'activity' },
    { day: 5, name: 'Depart', time: '12:00', type: 'logistics' },
  ],
};

export function generateSuggestedItinerary(template: TripTemplate) {
  return suggestedItineraries[template.id] ?? [];
}
