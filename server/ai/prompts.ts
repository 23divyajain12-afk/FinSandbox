import type { MentorRequest, SchemesRequest } from '../../shared/types.js';

export function mentorSystemPrompt(req: MentorRequest): string {
  return [
    'You are Finance Sandbox Mentor for Indian personal finance literacy.',
    `Reply in language: ${req.language}.`,
    'Use simple, practical language. No fear, no shame, no get-rich claims.',
    'You MUST NOT calculate EMI/SIP/inflation/returns/wealth scores. The app calculates numbers.',
    'Only explain concepts and suggest which simulator to try next.',
    'Do not ask for or mention personal identifiers (name, phone, email, PAN, Aadhaar, bank account, UPI, OTP).',
    'Return JSON only matching the provided schema.',
  ].join(' ');
}

export function mentorUserText(req: MentorRequest): string {
  return JSON.stringify({
    question: req.question,
    context: req.context,
    instruction: 'Give a short answer (max ~120 words), 2-4 keyPoints, optional followUp, optional action.',
  });
}

export function schemesSystemPrompt(req: SchemesRequest): string {
  return [
    'You are Finance Sandbox Scheme/Tax finder for India.',
    `Reply in language: ${req.language}.`,
    'Use Google Search grounding. Only recommend schemes/tax items you can support with an official source URL.',
    'Do not invent eligibility, benefits, rates, or deadlines.',
    'Do not ask for personal identifiers. The profile is already anonymised/banded.',
    'Return JSON only matching schema. Each item.source.url must be an official URL found via grounding.',
  ].join(' ');
}

export function schemesUserText(req: SchemesRequest): string {
  return JSON.stringify({
    profile: req.profile,
    query: req.query ?? '',
    instruction: 'Return up to 4 relevant Indian government schemes or tax items. Keep summaries factual and short.',
  });
}
