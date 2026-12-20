// Everything you are likely to want to change lives here or in your
// Netlify environment variables (see .env.example).

const env = import.meta.env;

export const config = {
  appName: 'EMA',
  tagline: 'Menopause support that fits your life',
  priceLabel: env.VITE_PRICE_LABEL || '$19.99 / month',
  priceShort: env.VITE_PRICE_SHORT || '$19.99',
  trialDays: Number(env.VITE_TRIAL_DAYS || 7),
  bookingUrl: env.VITE_BOOKING_URL || '',
};

// Clinic services shown in the app. No prices here on purpose:
// the "Book" button sends clients to your website for current prices.
export const services = [
  {
    name: 'Menopause consultation',
    description:
      'A full review of your symptoms, history and goals, with a personalised plan and options for treatment.',
  },
  {
    name: 'Follow-up review',
    description:
      'Check in on how your plan is working, adjust treatment and talk through anything new.',
  },
  {
    name: 'Telehealth appointment',
    description: 'See us from home by video, wherever you are.',
  },
  {
    name: 'Wellbeing and lifestyle support',
    description:
      'Practical help with sleep, nutrition, movement and stress alongside your medical care.',
  },
];
