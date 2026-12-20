// The symptoms clients log each day. Add or remove items here and in
// supabase/schema.sql to change what is tracked.
export const COUNT_FIELDS = [
  { key: 'hot_flushes', label: 'Hot flushes', help: 'How many today?', max: 30 },
  { key: 'night_sweats', label: 'Night sweats', help: 'How many last night?', max: 15 },
];

// 0-10 scales. "goodHigh" means a higher number is better.
export const SCALE_FIELDS = [
  { key: 'sleep_quality', label: 'Sleep quality', low: 'Very poor', high: 'Excellent', goodHigh: true },
  { key: 'mood', label: 'Mood', low: 'Very low', high: 'Very good', goodHigh: true },
  { key: 'energy', label: 'Energy', low: 'Exhausted', high: 'Full of energy', goodHigh: true },
  { key: 'brain_fog', label: 'Brain fog', low: 'None', high: 'Severe', goodHigh: false },
  { key: 'aches', label: 'Joint and muscle aches', low: 'None', high: 'Severe', goodHigh: false },
];

export const ALL_FIELDS = [...COUNT_FIELDS, ...SCALE_FIELDS];

export function emptyLog(dateStr) {
  return {
    log_date: dateStr,
    hot_flushes: 0,
    night_sweats: 0,
    sleep_quality: 5,
    mood: 5,
    energy: 5,
    brain_fog: 0,
    aches: 0,
    bleeding: false,
    notes: '',
  };
}
