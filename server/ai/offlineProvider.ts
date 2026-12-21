import type { AIProvider, Language, MentorRequest, MentorResponse, SchemesRequest, SchemesResponse } from '../../shared/types.js';
import fallback from '../../shared/data/schemes.fallback.json' with { type: 'json' };

const DISCLAIMER = 'Informational only. Verify eligibility, rates, and deadlines on the official source before acting.';

export class OfflineProvider implements AIProvider {
  async mentor(req: MentorRequest): Promise<MentorResponse> {
    const messages: Record<Language, string> = {
      'en-IN': "I'm in offline mode right now, so I can't generate a personalised explanation. You can still use the Time Travel, Crash Test, and Micro-Sim tools — their results are calculated locally on your device.",
      'hi-IN': "मैं अभी ऑफ़लाइन मोड में हूँ, इसलिए व्यक्तिगत explanation नहीं दे सकता/सकती। आप Time Travel, Crash Test और Micro-Sim अभी भी इस्तेमाल कर सकते हैं — उनके नतीजे आपके डिवाइस पर ही निकाले जाते हैं।",
      'mr-IN': "मी सध्या ऑफलाइन मोडमध्ये आहे, त्यामुळे वैयक्तिक स्पष्टीकरण देऊ शकत नाही. तुम्ही Time Travel, Crash Test आणि Micro-Sim वापरू शकता — त्यांचे निकाल तुमच्या डिव्हाइसवरच काढले जातात.",
      'ta-IN': "நான் இப்போது ஆஃப்லைன் நிலையில் உள்ளேன், எனவே தனிப்பயன் விளக்கத்தை உருவாக்க முடியாது. Time Travel, Crash Test, Micro-Sim கருவிகளை நீங்கள் இன்னும் பயன்படுத்தலாம் — அவற்றின் முடிவுகள் உங்கள் சாதனத்திலேயே கணக்கிடப்படுகின்றன.",
    };
    return {
      answer: messages[req.language] ?? messages['en-IN'],
      keyPoints: [
        'Use Time Travel to see inflation-adjusted outcomes.',
        'Try the 60s Crash Test to practice decisions.',
        'No personal data was sent for this reply.',
      ],
      followUp: req.language === 'en-IN' ? 'Want to open Time Travel?' : undefined,
      action: { kind: 'open-mode', mode: 'time-travel', label: 'Open Time Travel' },
      meta: { provider: 'offline', language: req.language },
    };
  }

  async schemes(req: SchemesRequest): Promise<SchemesResponse> {
    const items = (fallback as { items: SchemesResponse['items'] }).items.slice(0, 6);
    return {
      items,
      disclaimer: (fallback as { disclaimer?: string }).disclaimer || DISCLAIMER,
      meta: {
        provider: 'offline',
        grounded: false,
        language: req.language,
        fetchedAt: new Date().toISOString(),
        fallback: true,
        dataVerifiedAt: (fallback as { version?: string }).version,
      },
    };
  }
}
