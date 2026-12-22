import type { LocalAppState } from '@shared/types';

export const STORAGE_KEY = 'finance-sandbox:v1';

export const defaultState: LocalAppState = {
  schemaVersion: 1,
  profile: {
    ageBand: '25-34',
    monthlyIncomePaise: 6000000,   // ₹60,000
    monthlyExpensesPaise: 3500000, // ₹35,000
    emergencyFundPaise: 15000000,  // ₹1,50,000
    equityPaise: 20000000,         // ₹2,00,000
    debtPaise: 5000000,            // ₹50,000
    insuranceCoverPaise: 1000000000, // ₹1,00,00,000
    goals: [],
  },
  settings: {
    language: 'en-IN',
    voiceOutput: false,
    nudgesEnabled: true,
    reduceMotion: false,
  },
  sims: {},
  snapshots: [],
  nudgesDone: {},
  simLog: [],
  outboundLog: [],
  anonHandle: '',
};
