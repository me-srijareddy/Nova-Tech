/* ============================================================
   RAITHU SANKALP AI — Voice-First Orchestrator Client + UI
   Includes:
     - Language toggle (English / Telugu) & IVR reference panels
     - Continuous Voice-First Call Flow:
       START CALL -> Telugu Greeting -> Auto Listen ->
       POST /api/voice/orchestrate -> Routed Agent Reply ->
       Spoken TTS Answer -> Follow-up Loop -> END CALL
     - Microphone permission handling, loading/listening/speaking
       indicators, error recovery & retry, and text fallback.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- UI Copy & Assistant Content (English & Telugu) ---------- */
  const I18N = {
    en: {
      pageTitle: "RAITHU SANKALP AI — When the soil speaks, we listen.",
      "nav.skip": "Skip to main content",
      "brand.sub": "Voice Assistant for Farmers",
      "nav.home": "Home",
      "nav.about": "About",

      "hero.eyebrow": "AI-Powered Agricultural Voice Helpline",
      "hero.titleStart": "When the soil speaks,",
      "hero.titleHighlight": "we listen.",
      "hero.subtitle": "Smart farming assistance through one simple voice call.",
      "hero.chooseLanguage": "Choose response language",
      "hero.startCall": "Start Call",
      "hero.endCall": "End Call",
      "hero.demoNote": "Voice-first AI call — tap Start Call and just speak in Telugu or English. No manual menu selection needed.",

      "trust.noApp": "No app install required",
      "trust.languages": "Speaks English, Telugu & Tenglish",
      "trust.farmers": "Built for Indian farmers",

      "console.promptLabel": "Voice Assistant Prompt",
      "console.selectedLanguage": "Output language: English",
      "status.idle": "Ready to Connect",
      "status.connecting": "Starting Voice Call...",
      "status.greeting": "Playing greeting...",
      "status.listening": "Listening...",
      "status.thinking": "Routing to Agent...",
      "status.speaking": "Speaking...",
      "status.active": "Call Active",
      "status.ended": "Call Ended",
      "status.error": "Needs Attention",

      "voice.retry": "Retry",
      "voice.tapToSpeak": "Tap to Speak",
      "voice.stopListening": "Pause Mic",
      "voice.stopSpeaking": "Stop Speaking",
      "voice.repeatAnswer": "Repeat Answer",
      "voice.typeInstead": "Type Instead",
      "voice.hideTyping": "Hide Typing",
      "voice.send": "Ask",
      "voice.placeholder": "Ask in English, Telugu, or Tenglish...",

      "tts.teluguServiceFailed": "Telugu audio generation failed. Check that the backend is running, gTTS is installed, and the backend has internet access. The answer remains available as text; Telugu will not be read with an English voice.",
      "tts.noEnglishVoice": "No installed English browser voice is available. Install an English voice or continue with the text answer.",
      "tts.playback": "The browser could not start or complete speech. Check device audio and retry.",

      "prompt.idle": "“Tap Start Call to hear the greeting and farming options in your selected response language.”",
      "prompt.connecting": "Starting voice call and requesting microphone access...",
      "prompt.active": "Call active! Speak naturally in Telugu or English about crop health, weather, government schemes, or market prices.",
      "prompt.ended": "Call ended ({duration}). Tap Start Call anytime to speak with RAITHU SANKALP AI again.",

      "quick.1": "1 Crop",
      "quick.2": "2 Weather",
      "quick.3": "3 Schemes",
      "quick.4": "4 Market",

      "services.kicker": "Voice Assistant Services",
      "services.titleStart": "Four essential pillars,",
      "services.titleHighlight": "one call away",
      "services.desc": "Get timely, practical guidance spoken clearly in your language — tailored for crops, seasons, and local markets across India.",

      "common.press": "Press",

      "card1.title": "Crop Health",
      "card1.sub": "పంట ఆరోగ్యం",
      "card1.desc": "Identify leaf diseases, pest attacks, and nutrient gaps early with clear, step-by-step organic and chemical treatment advice.",
      "card1.sample": "“My paddy leaves are turning yellow…”",
      "card1.tag": "Diagnostics & Care",

      "card2.title": "Weather",
      "card2.sub": "వాతావరణం",
      "card2.desc": "Receive village-level rain forecasts, heatwave alerts, wind updates, and the best windows for sowing, spraying, and irrigation.",
      "card2.sample": "“Will it rain here in the next 3 days?”",
      "card2.tag": "Forecasts & Alerts",

      "card3.title": "Government Schemes",
      "card3.sub": "ప్రభుత్వ పథకాలు",
      "card3.desc": "Understand eligibility, required documents, and deadlines for PM-KISAN, Rythu Bharosa, crop insurance, and equipment subsidies.",
      "card3.sample": "“How do I check my PM-KISAN status?”",
      "card3.tag": "Subsidies & Support",

      "card4.title": "Market Prices",
      "card4.sub": "మార్కెట్ ధరలు",
      "card4.desc": "Check daily mandi rates, Minimum Support Price (MSP) updates, and price trends so you sell your harvest at the right place and time.",
      "card4.sample": "“What is today’s cotton rate at Warangal?”",
      "card4.tag": "Mandi & MSP Rates",

      "ivr.kicker": "Simple Keypad Navigation",
      "ivr.titleStart": "Clear IVR Menu —",
      "ivr.titleHighlight": "Press 1, 2, 3, 4",
      "ivr.desc": "Designed for effortless use on any feature phone or smartphone. Click any keypad option to view its dedicated assistant panel, description, and sample farmer questions.",
      "ivr.tipBadge": "Tip",
      "ivr.tipText": "Works smoothly in both English and తెలుగు. Switch languages at the top anytime — even while viewing a menu.",
      "ivr.panelHeader": "Interactive Voice Response (IVR)",
      "ivr.press1": "Press 1",
      "ivr.press2": "Press 2",
      "ivr.press3": "Press 3",
      "ivr.press4": "Press 4",

      "detail.back": "Back to IVR",
      "detail.questionsLabel": "Sample Farmer Questions",
      "detail.demoNote": "UI preview panel — live voice recognition and AI responses will be connected by Team B.",

      "about.kicker": "About RAITHU SANKALP AI",
      "about.titleStart": "Empowering Indian farmers through",
      "about.titleHighlight": "voice-first AI",
      "about.lead": "Millions of farmers do not need another complicated app or English-heavy dashboard. They need trustworthy answers they can hear right when they are standing in the field.",
      "about.text": "RAITHU SANKALP AI bridges the gap between modern agricultural intelligence and everyday rural connectivity. With simple English and Telugu voice support and a clear 1–4 IVR flow, farmers can ask questions naturally and act with confidence.",
      "about.stat1": "Simple voice call — zero downloads, zero typing",
      "about.stat2": "Languages supported — English & తెలుగు",
      "about.stat3": "Dedicated farm services via instant IVR keys",

      "footer.tagline": "When the soil speaks, we listen.",
      "footer.services": "Services",
      "footer.ivr": "IVR Menu",
      "footer.copyright": "© 2026 RAITHU SANKALP AI. Built for Indian Farmers.",
      "footer.badge": "Hackathon Prototype • Voice-First AgriTech"
    },

    te: {
      pageTitle: "రైతు సంకల్ప AI — మట్టి మాట్లాడినప్పుడు, మేము వింటాము.",
      "nav.skip": "ప్రధాన విషయానికి వెళ్ళండి",
      "brand.sub": "రైతుల కోసం వాయిస్ అసిస్టెంట్",
      "nav.home": "హోమ్",
      "nav.about": "మా గురించి",

      "hero.eyebrow": "AI ఆధారిత వ్యవసాయ వాయిస్ హెల్ప్‌లైన్",
      "hero.titleStart": "మట్టి మాట్లాడినప్పుడు,",
      "hero.titleHighlight": "మేము వింటాము.",
      "hero.subtitle": "ఒక్క సాధారణ వాయిస్ కాల్ ద్వారా స్మార్ట్ వ్యవసాయ సహాయం.",
      "hero.chooseLanguage": "సమాధాన భాషను ఎంచుకోండి",
      "hero.startCall": "కాల్ ప్రారంభించండి",
      "hero.endCall": "కాల్ ముగించండి",
      "hero.demoNote": "వాయిస్-ఫస్ట్ AI కాల్ — ‘కాల్ ప్రారంభించండి’ నొక్కి తెలుగు లేదా ఇంగ్లీష్‌లో మాట్లాడండి. ఏజెంట్‌ను మాన్యువల్‌గా ఎంచుకోవాల్సిన అవసరం లేదు.",

      "trust.noApp": "యాప్ ఇన్‌స్టాల్ చేయాల్సిన అవసరం లేదు",
      "trust.languages": "ఇంగ్లీష్, తెలుగు & Tenglish‌లో సమాచారం",
      "trust.farmers": "భారతీయ రైతుల కోసం రూపొందించబడింది",

      "console.promptLabel": "వాయిస్ అసిస్టెంట్ సూచన",
      "console.selectedLanguage": "ఎంచుకున్న సమాధాన భాష: తెలుగు",
      "status.idle": "కనెక్ట్ చేయడానికి సిద్ధం",
      "status.connecting": "కాల్ ప్రారంభమవుతోంది...",
      "status.greeting": "స్వాగత సందేశం వినిపిస్తోంది...",
      "status.listening": "వింటోంది...",
      "status.thinking": "సరైన ఏజెంట్‌ను ఎంచుకుంటోంది...",
      "status.speaking": "మాట్లాడుతోంది...",
      "status.active": "కాల్ కొనసాగుతోంది",
      "status.ended": "కాల్ ముగిసింది",
      "status.error": "సమస్య ఎదురైంది",

      "voice.retry": "మళ్ళీ ప్రయత్నించండి",
      "voice.tapToSpeak": "మాట్లాడటానికి నొక్కండి",
      "voice.stopListening": "మైక్ ఆపండి",
      "voice.stopSpeaking": "మాట్లాడటం ఆపండి",
      "voice.repeatAnswer": "మళ్ళీ వినండి",
      "voice.typeInstead": "టైప్ చేయండి",
      "voice.hideTyping": "టైపింగ్ దాచు",
      "voice.send": "అడగండి",
      "voice.placeholder": "తెలుగు, Tenglish లేదా ఇంగ్లీష్‌లో అడగండి...",

      "tts.teluguServiceFailed": "తెలుగు ఆడియో రూపొందించలేకపోయింది. Backend నడుస్తోందో, gTTS ఇన్‌స్టాల్ అయిందో, backend‌కు internet ఉందో తనిఖీ చేయండి. సమాధానం టెక్స్ట్‌గా అందుబాటులో ఉంటుంది; తెలుగు వాక్యాలను English voice‌తో చదవదు.",
      "tts.noEnglishVoice": "పరికరంలో English browser voice లేదు. English voice ఇన్‌స్టాల్ చేయండి లేదా సమాధానాన్ని టెక్స్ట్‌గా చదవండి.",
      "tts.playback": "బ్రౌజర్ వాయిస్ ప్రారంభించలేకపోయింది లేదా పూర్తి చేయలేకపోయింది. పరికర ఆడియో తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి.",

      "prompt.idle": "“మీరు ఎంచుకున్న సమాధాన భాషలో స్వాగతం మరియు వ్యవసాయ ఎంపికలు వినడానికి కాల్ ప్రారంభించండి నొక్కండి.”",
      "prompt.connecting": "వాయిస్ కాల్ ప్రారంభమవుతోంది, మైక్రోఫోన్ అనుమతి కోరుతోంది...",
      "prompt.active": "కాల్ కొనసాగుతోంది! పంట ఆరోగ్యం, వాతావరణం, ప్రభుత్వ పథకాలు లేదా మార్కెట్ ధరల గురించి సహజంగా మాట్లాడండి.",
      "prompt.ended": "కాల్ ముగిసింది ({duration}). మళ్ళీ మాట్లాడటానికి ఎప్పుడైనా కాల్ ప్రారంభించండి నొక్కండి.",

      "quick.1": "1 పంట",
      "quick.2": "2 వాతావరణం",
      "quick.3": "3 పథకాలు",
      "quick.4": "4 ధరలు",

      "services.kicker": "వాయిస్ అసిస్టెంట్ సేవలు",
      "services.titleStart": "నాలుగు ప్రధాన సేవలు,",
      "services.titleHighlight": "ఒకే కాల్ దూరంలో",
      "services.desc": "పంటలు, సీజన్లు మరియు స్థానిక మార్కెట్లకు అనుగుణంగా మీ భాషలో స్పష్టమైన, ఉపయోగకరమైన వ్యవసాయ సూచనలను పొందండి.",

      "common.press": "నొక్కండి",

      "card1.title": "పంట ఆరోగ్యం",
      "card1.sub": "Crop Health",
      "card1.desc": "ఆకు తెగుళ్లు, పురుగుల దాడి మరియు పోషకాల లోపాలను ముందుగానే గుర్తించి సేంద్రియ మరియు రసాయన నివారణ సూచనలు పొందండి.",
      "card1.sample": "“నా వరి ఆకులు పసుపు రంగులోకి మారుతున్నాయి…”",
      "card1.tag": "నిర్ధారణ & సంరక్షణ",

      "card2.title": "వాతావరణం",
      "card2.sub": "Weather",
      "card2.desc": "మీ గ్రామ వర్షపాత సూచనలు, ఎండ తీవ్రత హెచ్చరికలు, గాలి వేగం మరియు విత్తనం, పిచికారీ, నీటిపారుదల కోసం సరైన సమయాలను తెలుసుకోండి.",
      "card2.sample": "“వచ్చే 3 రోజుల్లో మా ఊరిలో వర్షం పడుతుందా?”",
      "card2.tag": "సూచనలు & హెచ్చరికలు",

      "card3.title": "ప్రభుత్వ పథకాలు",
      "card3.sub": "Government Schemes",
      "card3.desc": "PM-KISAN, రైతు భరోసా, పంట బీమా మరియు పరికరాల సబ్సిడీలకు అర్హత, అవసరమైన పత్రాలు మరియు గడువు తేదీలను సులభంగా తెలుసుకోండి.",
      "card3.sample": "“PM-KISAN స్టేటస్ ఎలా చెక్ చేయాలి?”",
      "card3.tag": "సబ్సిడీలు & సహాయం",

      "card4.title": "మార్కెట్ ధరలు",
      "card4.sub": "Market Prices",
      "card4.desc": "రోజువారీ మండి ధరలు, కనీస మద్దతు ధర (MSP) వివరాలు మరియు ధరల సరళిని చూసి మీ పంటను సరైన సమయంలో అమ్మండి.",
      "card4.sample": "“వరంగల్ మార్కెట్‌లో ఈరోజు పత్తి ధర ఎంత?”",
      "card4.tag": "మండి & MSP ధరలు",

      "ivr.kicker": "సులభమైన కీప్యాడ్ నావిగేషన్",
      "ivr.titleStart": "స్పష్టమైన IVR మెనూ —",
      "ivr.titleHighlight": "1, 2, 3, 4 నొక్కండి",
      "ivr.desc": "ఏ ఫీచర్ ఫోన్ లేదా స్మార్ట్‌ఫోన్‌లోనైనా సులభంగా వాడేందుకు రూపొందించబడింది. ఏ కీప్యాడ్ ఎంపికను క్లిక్ చేసినా దాని వివరాలు మరియు నమూనా ప్రశ్నలు కనిపిస్తాయి.",
      "ivr.tipBadge": "సూచన",
      "ivr.tipText": "ఇంగ్లీష్ మరియు తెలుగు రెండింటిలోనూ సులభంగా పనిచేస్తుంది. మెనూ చూస్తున్నప్పుడు కూడా భాషను మార్చవచ్చు.",
      "ivr.panelHeader": "ఇంటరాక్టివ్ వాయిస్ రెస్పాన్స్ (IVR)",
      "ivr.press1": "1 నొక్కండి",
      "ivr.press2": "2 నొక్కండి",
      "ivr.press3": "3 నొక్కండి",
      "ivr.press4": "4 నొక్కండి",

      "detail.back": "IVR మెనూకు తిరిగి వెళ్ళండి",
      "detail.questionsLabel": "రైతుల నమూనా ప్రశ్నలు",
      "detail.demoNote": "UI ప్రివ్యూ ప్యానెల్ — లైవ్ వాయిస్ రికగ్నిషన్ మరియు AI సమాధానాలను Team B కలుపుతారు.",

      "about.kicker": "రైతు సంకల్ప AI గురించి",
      "about.titleStart": "భారతీయ రైతులకు శక్తినిచ్చే",
      "about.titleHighlight": "వాయిస్-ఫస్ట్ AI",
      "about.lead": "కోట్లాది రైతులకు మరొక సంక్లిష్టమైన యాప్ లేదా ఇంగ్లీష్ డ్యాష్‌బోర్డ్ అవసరం లేదు. పొలంలో నుంచున్నప్పుడే వినేలా నమ్మకమైన సమాధానాలు కావాలి.",
      "about.text": "రైతు సంకల్ప AI ఆధునిక వ్యవసాయ సమాచారాన్ని గ్రామీణ ఫోన్ కనెక్టివిటీతో కలుపుతుంది. సులభమైన ఇంగ్లీష్, తెలుగు భాషలు మరియు 1–4 IVR మెనూతో రైతులు ఆత్మవిశ్వాసంతో నిర్ణయాలు తీసుకోవచ్చు.",
      "about.stat1": "ఒక్క సాధారణ వాయిస్ కాల్ — డౌన్‌లోడ్ లేదా టైపింగ్ అవసరం లేదు",
      "about.stat2": "మద్దతు గల భాషలు — ఇంగ్లీష్ & తెలుగు",
      "about.stat3": "తక్షణ IVR కీల ద్వారా 4 ప్రత్యేక వ్యవసాయ సేవలు",

      "footer.tagline": "మట్టి మాట్లాడినప్పుడు, మేము వింటాము.",
      "footer.services": "సేవలు",
      "footer.ivr": "IVR మెనూ",
      "footer.copyright": "© 2026 రైతు సంకల్ప AI. భారతీయ రైతుల కోసం రూపొందించబడింది.",
      "footer.badge": "హ్యాకథాన్ ప్రోటోటైప్ • వాయిస్-ఫస్ట్ అగ్రిటెక్"
    }
  };

  /* ---------- Assistant Panel Data (Keys 1–4) ---------- */
  const ASSISTANT_MENUS = {
    "1": {
      iconSvg:
        '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M14 23V11"/>' +
        '<path d="M14 15C9 15 6 11.8 6 7C10.8 7 14 10.2 14 15Z"/>' +
        '<path d="M14 12.5C18.5 12.5 21.8 9.6 22 5C17.2 5.2 14 8.2 14 12.5Z"/>' +
        '<path d="M9.5 23H18.5"/>' +
        "</svg>",
      en: {
        badge: "Press 1 • Assistant",
        title: "Crop Health",
        subtitle: "పంట ఆరోగ్యం",
        description:
          "Get practical guidance on recognizing leaf spots, fungal blight, stem borers, and soil nutrient deficiencies. Receive clear preventive steps and safe organic or recommended treatment guidance.",
        questions: [
          "My paddy leaves are turning yellow at the tips — what should I check first?",
          "How can I control whiteflies in my cotton crop without harming beneficial insects?",
          "What are the early signs of blight in chilli and tomato plants?",
          "Which micronutrients help improve flowering during the kharif season?"
        ],
        consolePrompt: "Selected 1 — Crop Health: Ask about yellowing leaves, pests, diseases, or safe treatments."
      },
      te: {
        badge: "1 నొక్కండి • సహాయకుడు",
        title: "పంట ఆరోగ్యం",
        subtitle: "Crop Health",
        description:
          "ఆకు మచ్చలు, ఫంగల్ తెగుళ్లు, కాండం తొలుచు పురుగులు మరియు మట్టి పోషకాల లోపాలను గుర్తించడానికి స్పష్టమైన సూచనలు పొందండి. సేంద్రియ మరియు సురక్షిత నివారణ పద్ధతులను తెలుసుకోండి.",
        questions: [
          "నా వరి ఆకుల చివర్లు పసుపు రంగులోకి మారుతున్నాయి — ముందుగా ఏమి పరిశీలించాలి?",
          "పత్తి పంటలో తెల్లదోమను సురక్షితంగా ఎలా నియంత్రించాలి?",
          "మిరప, టమాటా మొక్కలలో తెగులు ప్రారంభ లక్షణాలు ఏమిటి?",
          "ఖరీఫ్ సీజన్‌లో పూత మెరుగుపడటానికి ఏ సూక్ష్మ పోషకాలు అవసరం?"
        ],
        consolePrompt: "ఎంచుకున్నారు 1 — పంట ఆరోగ్యం: ఆకు పసుపు, పురుగులు, తెగుళ్లు లేదా నివారణ గురించి అడగండి."
      }
    },

    "2": {
      iconSvg:
        '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M18.5 10.5A4.5 4.5 0 0 0 11 7.2"/>' +
        '<path d="M22.5 14.5h1.5"/>' +
        '<path d="M20.5 7.5l1-1"/>' +
        '<path d="M14.5 4v1.5"/>' +
        '<path d="M7.5 19.5h11a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 8.5 12.5 3.5 3.5 0 0 0 7.5 19.5Z"/>' +
        '<path d="M9.5 22.5l-1 2"/>' +
        '<path d="M14.5 22.5l-1 2"/>' +
        "</svg>",
      en: {
        badge: "Press 2 • Assistant",
        title: "Weather",
        subtitle: "వాతావరణం",
        description:
          "Stay ahead of sudden rain showers, high winds, humidity spikes, and heatwaves. Plan your sowing, fertilizer application, pesticide spraying, and harvesting around clear local forecasts.",
        questions: [
          "Will it rain in my mandal over the next 3 days?",
          "Is tomorrow morning wind speed safe for spraying pesticides?",
          "Should I delay irrigation if light showers are expected this evening?",
          "How should I protect young seedlings during a heatwave?"
        ],
        consolePrompt: "Selected 2 — Weather: Ask about rain alerts, spraying windows, wind speed, or irrigation timing."
      },
      te: {
        badge: "2 నొక్కండి • సహాయకుడు",
        title: "వాతావరణం",
        subtitle: "Weather",
        description:
          "ఆకస్మిక వర్షాలు, బలమైన గాలులు, తేమ మార్పులు మరియు వడగాలుల గురించి ముందస్తుగా తెలుసుకోండి. విత్తనాలు నాటడం, ఎరువులు వేయడం, పిచికారీ మరియు కోతలను సరైన సమయానికి ప్లాన్ చేయండి.",
        questions: [
          "వచ్చే 3 రోజుల్లో మా మండలంలో వర్షం పడే అవకాశం ఉందా?",
          "రేపు ఉదయం మందు పిచికారీ చేయడానికి గాలి వేగం అనుకూలంగా ఉందా?",
          "ఈ సాయంత్రం తేలికపాటి వర్షం ఉంటే నీటిపారుదలను ఆపాలా?",
          "ఎండ తీవ్రత ఎక్కువగా ఉన్నప్పుడు లేత మొక్కలను ఎలా రక్షించుకోవాలి?"
        ],
        consolePrompt: "ఎంచుకున్నారు 2 — వాతావరణం: వర్ష హెచ్చరికలు, పిచికారీ సమయం, గాలి లేదా నీటిపారుదల గురించి అడగండి."
      }
    },

    "3": {
      iconSvg:
        '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M4 11L14 5L24 11H4Z"/>' +
        '<path d="M7 11V20"/>' +
        '<path d="M14 11V20"/>' +
        '<path d="M21 11V20"/>' +
        '<path d="M4 20H24"/>' +
        '<path d="M3 23H25"/>' +
        "</svg>",
      en: {
        badge: "Press 3 • Assistant",
        title: "Government Schemes",
        subtitle: "ప్రభుత్వ పథకాలు",
        description:
          "Explore central and state farmer welfare programs in plain language — including PM-KISAN, Rythu Bharosa, PMFBY crop insurance, solar pump subsidies, and soil health card benefits.",
        questions: [
          "How do I check my latest PM-KISAN installment status?",
          "Which documents are required to apply for crop insurance (PMFBY)?",
          "Am I eligible for drip irrigation or solar pump subsidies?",
          "Where should I complete e-KYC for farmer welfare schemes?"
        ],
        consolePrompt: "Selected 3 — Government Schemes: Ask about PM-KISAN, Rythu Bharosa, crop insurance, or subsidies."
      },
      te: {
        badge: "3 నొక్కండి • సహాయకుడు",
        title: "ప్రభుత్వ పథకాలు",
        subtitle: "Government Schemes",
        description:
          "PM-KISAN, రైతు భరోసా, PMFBY పంట బీమా, సోలార్ పంప్ సబ్సిడీలు మరియు సాయిల్ హెల్త్ కార్డ్ ప్రయోజనాల వంటి కేంద్ర, రాష్ట్ర పథకాల వివరాలను సరళమైన భాషలో తెలుసుకోండి.",
        questions: [
          "నా PM-KISAN విడత డబ్బుల స్టేటస్ ఎలా చెక్ చేసుకోవాలి?",
          "పంట బీమా (PMFBY) దరఖాస్తుకు ఏ పత్రాలు అవసరం?",
          "డ్రిప్ ఇరిగేషన్ లేదా సోలార్ పంప్ సబ్సిడీకి నేను అర్హుడినా?",
          "రైతు పథకాల కోసం e-KYC ఎక్కడ పూర్తి చేయాలి?"
        ],
        consolePrompt: "ఎంచుకున్నారు 3 — ప్రభుత్వ పథకాలు: PM-KISAN, రైతు భరోసా, పంట బీమా లేదా సబ్సిడీల గురించి అడగండి."
      }
    },

    "4": {
      iconSvg:
        '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M5 22H23"/>' +
        '<path d="M7 18V14"/>' +
        '<path d="M12.5 18V10"/>' +
        '<path d="M18 18V12"/>' +
        '<path d="M22 7L17.5 11.5L13 8.5L7 13"/>' +
        '<path d="M18.5 7H22V10.5"/>' +
        "</svg>",
      en: {
        badge: "Press 4 • Assistant",
        title: "Market Prices",
        subtitle: "మార్కెట్ ధరలు",
        description:
          "Compare nearby mandi rates, understand official Minimum Support Price (MSP) benchmarks, and spot recent price trends so you can decide when and where to sell your harvest.",
        questions: [
          "What is today’s modal price for cotton at Warangal market?",
          "How does the current mandi rate compare to the official MSP for paddy?",
          "Which nearby market is offering the best rate for red chilli this week?",
          "Is it better to sell maize now or store it for a few weeks?"
        ],
        consolePrompt: "Selected 4 — Market Prices: Ask about mandi rates, MSP updates, or nearby selling markets."
      },
      te: {
        badge: "4 నొక్కండి • సహాయకుడు",
        title: "మార్కెట్ ధరలు",
        subtitle: "Market Prices",
        description:
          "సమీప మండి ధరలను పోల్చి చూడండి, అధికారిక కనీస మద్దతు ధర (MSP) వివరాలను తెలుసుకోండి మరియు పంటను ఎప్పుడు, ఎక్కడ అమ్మితే లాభమో నిర్ణయించుకోండి.",
        questions: [
          "వరంగల్ మార్కెట్‌లో ఈరోజు పత్తి మధ్యస్థ ధర ఎంత?",
          "ప్రస్తుత వరి మండి ధర అధికారిక MSP తో పోలిస్తే ఎలా ఉంది?",
          "ఈ వారం ఎండుమిర్చికి ఏ సమీప మార్కెట్‌లో మంచి ధర వస్తోంది?",
          "మొక్కజొన్నను ఇప్పుడే అమ్మడం మంచిదా లేక కొద్ది వారాలు నిల్వ చేయాలా?"
        ],
        consolePrompt: "ఎంచుకున్నారు 4 — మార్కెట్ ధరలు: మండి రేట్లు, MSP అప్‌డేట్లు లేదా సమీప మార్కెట్ల గురించి అడగండి."
      }
    }
  };

  /* ---------- Voice-First Orchestrator Config ---------- */
  function resolveApiBase() {
    if (typeof window.RAITHU_API_BASE === "string" && window.RAITHU_API_BASE.trim()) {
      return window.RAITHU_API_BASE.trim().replace(/\/+$/, "");
    }
    const proto = window.location.protocol;
    const host = window.location.hostname;
    const port = window.location.port;

    // Opened directly as index.html (file://)
    if (proto === "file:") {
      return "http://localhost:3000";
    }

    // Opened from VS Code Live Server (e.g. :5500) or any other local port than :3000
    if ((host === "localhost" || host === "127.0.0.1") && port !== "3000") {
      return "http://" + host + ":3000";
    }

    // Served directly from Express backend (http://localhost:3000) or production origin
    return "";
  }

  const API_BASE = resolveApiBase();

  function getApiCandidateBases() {
    const primary = API_BASE;
    const list = [primary];

    const host = window.location.hostname;
    const isLocalPage =
      window.location.protocol === "file:" ||
      host === "localhost" ||
      host === "127.0.0.1";

    if (isLocalPage) {
      ["http://localhost:3000", "http://127.0.0.1:3000"].forEach(function (alt) {
        if (!list.includes(alt)) list.push(alt);
      });
    }
    return list;
  }

  async function fetchApiWithFallback(endpoint, options, timeoutMs) {
    const bases = getApiCandidateBases();
    let lastError = null;

    for (let i = 0; i < bases.length; i += 1) {
      const url = bases[i] + endpoint;
      const controller = new AbortController();
      const timeoutId = window.setTimeout(function () {
        controller.abort();
      }, timeoutMs || 15000);

      try {
        const resp = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
        window.clearTimeout(timeoutId);

        // If a non-backend dev server returned 404/405 for /api/*, try the next local backend base
        if ((resp.status === 404 || resp.status === 405) && i < bases.length - 1) {
          lastError = new Error("HTTP " + resp.status + " from " + url);
          continue;
        }
        return { resp: resp, url: url };
      } catch (err) {
        window.clearTimeout(timeoutId);
        lastError = err;
        // On timeout, don't wait through multiple hosts unnecessarily
        if (err && err.name === "AbortError") {
          break;
        }
      }
    }

    throw lastError || new Error("Network request failed for " + endpoint);
  }

  const DEFAULT_TELUGU_GREETING = {
    welcomeText: "నమస్కారం! రైతు సంకల్ప AI కు స్వాగతం.",
    optionsText:
      "నేను మీకు పంట ఆరోగ్యం మరియు తెగుళ్లు, వాతావరణం మరియు వర్షపాతం, ప్రభుత్వ పథకాలు మరియు కొత్త పథకాల ప్రకటనలు, అలాగే వ్యవసాయ మార్కెట్ ధరల గురించి సహాయం చేయగలను. మీకు ఏమి సహాయం కావాలి? మీ సమస్య చెప్పండి.",
    spokenText:
      "నమస్కారం! రైతు సంకల్ప AI కు స్వాగతం. నేను మీకు పంట ఆరోగ్యం మరియు తెగుళ్లు, వాతావరణం మరియు వర్షపాతం, ప్రభుత్వ పథకాలు మరియు కొత్త పథకాల ప్రకటనలు, అలాగే వ్యవసాయ మార్కెట్ ధరల గురించి సహాయం చేయగలను. మీకు ఏమి సహాయం కావాలి? మీ సమస్య చెప్పండి.",
    displayText:
      "నమస్కారం! రైతు సంకల్ప AI కు స్వాగతం. పంట ఆరోగ్యం, వాతావరణం, ప్రభుత్వ పథకాలు, మార్కెట్ ధరల గురించి నేను సహాయం చేయగలను. — \"Meeku emi sahayam kavali? Mee samasya cheppandi.\"",
    speechLang: "te-IN"
  };
  const DEFAULT_ENGLISH_GREETING = {
    welcomeText: "Hello! Welcome to Raithu Sankalp AI.",
    optionsText:
      "I can help with crop health and pests, weather and rainfall, government schemes, and agricultural market prices. Tell me what you need.",
    spokenText:
      "Hello! Welcome to Raithu Sankalp AI. I can help with crop health and pests, weather and rainfall, government schemes, and agricultural market prices. Tell me what you need.",
    displayText:
      "Hello! Welcome to Raithu Sankalp AI. I can help with crop health, weather, government schemes, and market prices.",
    speechLang: "en-IN",
    language: "en",
    outputLanguage: "en"
  };
  const DEFAULT_TENGLISH_GREETING = {
    welcomeText: "Namaskaaram! Raithu Sankalp AI ki swaagatham.",
    optionsText:
      "Panta aarogyam mariyu tegullu, vaataavaranam mariyu varsham, prabhutva pathakaalu, market dharala gurinchi nenu meeku sahayam chestaanu. Meeku emi sahaayam kaavaali?",
    spokenText:
      "Namaskaaram! Raithu Sankalp AI ki swaagatham. Panta aarogyam mariyu tegullu, vaataavaranam mariyu varsham, prabhutva pathakaalu, market dharala gurinchi nenu meeku sahayam chestaanu. Meeku emi sahaayam kaavaali?",
    displayText:
      "Namaskaaram! Panta aarogyam, vaataavaranam, prabhutva pathakaalu, market dharala gurinchi adugandi.",
    speechLang: "en-IN",
    language: "tenglish",
    outputLanguage: "tenglish"
  };

  const AGENT_TO_CARD_KEY = {
    crop_health: "1",
    weather: "2",
    gov_schemes: "3",
    market_prices: "4"
  };

  const SpeechRecognitionCtor =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;

  /* ---------- UI & Voice Session State ---------- */
  const state = {
    lang: "te",
    outputLanguage: "te",
    callStatus: "idle", // "idle" | "connecting" | "greeting" | "listening" | "thinking" | "speaking" | "active" | "ended" | "error"
    callId: 0,
    secondsElapsed: 0,
    lastDuration: "00:00",
    activeMenu: null,   // "1" | "2" | "3" | "4" | null
    routedAgentId: null,
    routedAgentLabel: "",
    lastFocusedKey: null,
    connectTimerId: null,
    callIntervalId: null,
    ttsSafetyTimerId: null,
    ttsKeepAliveId: null,
    speechStartTimerId: null,
    listenRestartTimerId: null,
    speakToken: 0,
    isSpeaking: false,
    activeUtterance: null,
    activeAudio: null,
    audioObjectUrl: null,
    lastTtsError: "",
    cachedVoices: [],
    voicesListenerAttached: false,
    lastAiReply: null,   // { text, speechLang, agentLabel }
    micStream: null,
    micPermissionGranted: false,
    recognition: null,
    recognitionLang: "te-IN",
    isListening: false,
    isPausedByUser: false,
    consecutiveNoSpeech: 0,
    lastFailedTranscript: "",
    lastErrorType: null, // "mic" | "network" | "unsupported" | null
    conversationHistory: [],
    textFallbackOpen: false
  };

  /* ---------- DOM References ---------- */
  const langRadios = document.querySelectorAll('input[name="language"]');
  const startCallBtn = document.getElementById("start-call-btn");
  const endCallBtn = document.getElementById("end-call-btn");
  const voiceConsole = document.getElementById("voice-console");
  const statusTextEl = document.getElementById("status-text");
  const callTimerEl = document.getElementById("call-timer");
  const activeLanguageEl = document.getElementById("active-language");
  const ivrDisplayEl = document.getElementById("ivr-display");

  const activeAgentPillEl = document.getElementById("active-agent-pill");
  const activeAgentTextEl = document.getElementById("active-agent-text");
  const interimTranscriptEl = document.getElementById("interim-transcript");
  const voiceErrorBannerEl = document.getElementById("voice-error-banner");
  const voiceErrorTextEl = document.getElementById("voice-error-text");
  const retryVoiceBtn = document.getElementById("retry-voice-btn");
  const conversationLogEl = document.getElementById("conversation-log");
  const voiceLiveControlsEl = document.getElementById("voice-live-controls");
  const speakNowBtn = document.getElementById("speak-now-btn");
  const stopSpeakingBtn = document.getElementById("stop-speaking-btn");
  const repeatAnswerBtn = document.getElementById("repeat-answer-btn");
  const toggleTextInputBtn = document.getElementById("toggle-text-input-btn");
  const voiceTextForm = document.getElementById("voice-text-form");
  const voiceTextInput = document.getElementById("voice-text-input");

  const ivrMenuSection = document.getElementById("ivr-menu");
  const ivrKeypadView = document.getElementById("ivr-keypad-view");
  const ivrDetailPanel = document.getElementById("ivr-detail-panel");
  const backToIvrBtn = document.getElementById("back-to-ivr-btn");

  const detailIconEl = document.getElementById("detail-icon");
  const detailBadgeEl = document.getElementById("detail-badge");
  const detailTitleEl = document.getElementById("detail-title");
  const detailSubtitleEl = document.getElementById("detail-subtitle");
  const detailDescEl = document.getElementById("detail-desc");
  const detailQuestionsEl = document.getElementById("detail-questions");

  const ivrKeyButtons = document.querySelectorAll(".ivr-key[data-key]");
  const miniKeyButtons = document.querySelectorAll(".mini-key[data-mini-key]");
  const quickKeyButtons = document.querySelectorAll(".quick-key-btn[data-menu-trigger]");
  const menuTriggers = document.querySelectorAll("[data-menu-trigger]");
  const i18nNodes = document.querySelectorAll("[data-i18n]");

  /* ---------- Helpers ---------- */
  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || "";
  }

  function getOutputLanguageLabel(outputLanguage) {
    const selected = outputLanguage || state.outputLanguage;
    if (selected === "tenglish") {
      return state.lang === "te"
        ? "ఎంచుకున్న సమాధాన భాష: Tenglish"
        : "Output language: Tenglish";
    }
    return selected === "en"
      ? I18N.en["console.selectedLanguage"]
      : I18N.te["console.selectedLanguage"];
  }

  function getDefaultGreetingForPreference() {
    if (state.outputLanguage === "en") return DEFAULT_ENGLISH_GREETING;
    if (state.outputLanguage === "tenglish") return DEFAULT_TENGLISH_GREETING;
    return DEFAULT_TELUGU_GREETING;
  }

  function formatTime(totalSeconds) {
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");
    return mins + ":" + secs;
  }

  function clearCallTimers() {
    if (state.connectTimerId !== null) {
      window.clearTimeout(state.connectTimerId);
      state.connectTimerId = null;
    }
    if (state.callIntervalId !== null) {
      window.clearInterval(state.callIntervalId);
      state.callIntervalId = null;
    }
    clearTtsTimers();
    if (state.listenRestartTimerId !== null) {
      window.clearTimeout(state.listenRestartTimerId);
      state.listenRestartTimerId = null;
    }
  }

  function isCallInProgress() {
    return (
      state.callStatus !== "idle" &&
      state.callStatus !== "ended"
    );
  }

  function showVoiceError(message, errorType) {
    state.lastErrorType = errorType || null;
    if (voiceErrorBannerEl && voiceErrorTextEl) {
      voiceErrorTextEl.textContent = message;
      voiceErrorBannerEl.hidden = false;
    }
  }

  function clearVoiceError() {
    state.lastErrorType = null;
    if (voiceErrorBannerEl && voiceErrorTextEl) {
      voiceErrorTextEl.textContent = "";
      voiceErrorBannerEl.hidden = true;
    }
  }

  function setInterimTranscript(text) {
    if (!interimTranscriptEl) return;
    if (text) {
      interimTranscriptEl.textContent = text;
      interimTranscriptEl.hidden = false;
    } else {
      interimTranscriptEl.textContent = "";
      interimTranscriptEl.hidden = true;
    }
  }

  function setActiveAgentBadge(agentId, label) {
    state.routedAgentId = agentId || null;
    state.routedAgentLabel = label || "";

    if (activeAgentPillEl && activeAgentTextEl) {
      if (label && agentId && agentId !== "orchestrator") {
        activeAgentTextEl.textContent =
          (state.lang === "te" ? "ఏజెంట్: " : "Routed to: ") + label;
        activeAgentPillEl.hidden = false;
      } else if (label && isCallInProgress()) {
        activeAgentTextEl.textContent = label;
        activeAgentPillEl.hidden = false;
      } else {
        activeAgentPillEl.hidden = true;
      }
    }

    // Subtle highlight on corresponding IVR card/button for judge visibility (no forced click)
    const mappedKey = AGENT_TO_CARD_KEY[agentId] || null;
    if (mappedKey && !state.activeMenu) {
      ivrKeyButtons.forEach(function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-key") === mappedKey);
      });
      quickKeyButtons.forEach(function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-menu-trigger") === mappedKey);
      });
    }
  }

  function appendChatBubble(role, text, metaLabel) {
    if (!conversationLogEl || !text) return;
    conversationLogEl.hidden = false;

    const bubble = document.createElement("div");
    bubble.className =
      "chat-bubble " + (role === "user" ? "chat-bubble-user" : "chat-bubble-assistant");

    if (metaLabel) {
      const meta = document.createElement("span");
      meta.className = "chat-bubble-meta";
      meta.textContent = metaLabel;
      bubble.appendChild(meta);
    }

    const body = document.createElement("span");
    body.textContent = text;
    bubble.appendChild(body);

    conversationLogEl.appendChild(bubble);
    conversationLogEl.scrollTop = conversationLogEl.scrollHeight;
  }

  function updateVoiceControlsUI() {
    if (voiceLiveControlsEl) {
      voiceLiveControlsEl.hidden = !isCallInProgress() && !state.lastAiReply;
    }
    if (speakNowBtn) {
      speakNowBtn.textContent = state.isListening
        ? t("voice.stopListening")
        : t("voice.tapToSpeak");
      speakNowBtn.disabled = !isCallInProgress();
    }
    if (stopSpeakingBtn) {
      stopSpeakingBtn.textContent = t("voice.stopSpeaking");
      stopSpeakingBtn.disabled = !state.isSpeaking;
    }
    if (repeatAnswerBtn) {
      repeatAnswerBtn.textContent = t("voice.repeatAnswer");
      repeatAnswerBtn.disabled = !state.lastAiReply || !state.lastAiReply.text;
    }
    if (toggleTextInputBtn) {
      toggleTextInputBtn.textContent = state.textFallbackOpen
        ? t("voice.hideTyping")
        : t("voice.typeInstead");
    }
    if (voiceTextForm) {
      voiceTextForm.hidden = !state.textFallbackOpen || !isCallInProgress();
    }
    if (voiceTextInput) {
      voiceTextInput.placeholder = t("voice.placeholder");
    }
  }

  /* ---------- Render Functions ---------- */
  function renderCallUI() {
    if (!voiceConsole || !statusTextEl || !callTimerEl || !startCallBtn || !endCallBtn) {
      return;
    }

    voiceConsole.classList.remove(
      "is-connecting",
      "is-greeting",
      "is-listening",
      "is-thinking",
      "is-speaking",
      "is-calling",
      "is-ended",
      "is-error"
    );

    const inCall = isCallInProgress();
    startCallBtn.disabled = inCall;
    endCallBtn.disabled = !inCall;

    if (state.callStatus === "connecting") {
      voiceConsole.classList.add("is-connecting");
      statusTextEl.textContent = t("status.connecting");
    } else if (state.callStatus === "greeting") {
      voiceConsole.classList.add("is-speaking");
      statusTextEl.textContent = t("status.greeting");
    } else if (state.callStatus === "listening") {
      voiceConsole.classList.add("is-listening");
      statusTextEl.textContent = t("status.listening");
    } else if (state.callStatus === "thinking") {
      voiceConsole.classList.add("is-thinking");
      statusTextEl.textContent = t("status.thinking");
    } else if (state.callStatus === "speaking") {
      voiceConsole.classList.add("is-speaking");
      statusTextEl.textContent = t("status.speaking");
    } else if (state.callStatus === "active") {
      voiceConsole.classList.add("is-calling");
      statusTextEl.textContent = t("status.active");
    } else if (state.callStatus === "error") {
      voiceConsole.classList.add("is-error");
      statusTextEl.textContent = t("status.error");
    } else if (state.callStatus === "ended") {
      voiceConsole.classList.add("is-ended");
      statusTextEl.textContent = t("status.ended");
    } else {
      statusTextEl.textContent = t("status.idle");
    }

    const displaySeconds =
      state.callStatus === "ended" ? state.lastDuration : formatTime(state.secondsElapsed);
    callTimerEl.textContent = displaySeconds;

    if (activeLanguageEl) {
      activeLanguageEl.textContent = getOutputLanguageLabel();
    }

    if (ivrDisplayEl && !inCall) {
      if (state.activeMenu && ASSISTANT_MENUS[state.activeMenu]) {
        ivrDisplayEl.textContent = ASSISTANT_MENUS[state.activeMenu][state.lang].consolePrompt;
      } else if (state.callStatus === "ended") {
        ivrDisplayEl.textContent = t("prompt.ended").replace("{duration}", state.lastDuration);
      } else {
        ivrDisplayEl.textContent = t("prompt.idle");
      }
    }

    updateVoiceControlsUI();
  }

  function renderActiveMenuPanel() {
    if (!state.activeMenu || !ASSISTANT_MENUS[state.activeMenu]) {
      return;
    }

    const menu = ASSISTANT_MENUS[state.activeMenu];
    const copy = menu[state.lang];

    if (detailIconEl) {
      detailIconEl.innerHTML = menu.iconSvg;
    }
    if (detailBadgeEl) {
      detailBadgeEl.textContent = copy.badge;
    }
    if (detailTitleEl) {
      detailTitleEl.textContent = copy.title;
    }
    if (detailSubtitleEl) {
      detailSubtitleEl.textContent = copy.subtitle;
      detailSubtitleEl.setAttribute("lang", state.lang === "en" ? "te" : "en");
    }
    if (detailDescEl) {
      detailDescEl.textContent = copy.description;
    }
    if (detailQuestionsEl) {
      detailQuestionsEl.textContent = "";
      copy.questions.forEach(function (question) {
        const li = document.createElement("li");
        li.textContent = question;
        detailQuestionsEl.appendChild(li);
      });
    }

    updateActiveKeyIndicators();
  }

  function updateActiveKeyIndicators() {
    ivrKeyButtons.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-key") === state.activeMenu);
    });
    miniKeyButtons.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-mini-key") === state.activeMenu);
    });
    quickKeyButtons.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-menu-trigger") === state.activeMenu);
    });
  }

  function applyLanguage(lang) {
    state.outputLanguage =
      lang === "en" || lang === "tenglish" || lang === "te" ? lang : "te";
    state.lang = state.outputLanguage === "en" ? "en" : "te";
    document.documentElement.lang = state.lang;
    document.title = t("pageTitle");

    i18nNodes.forEach(function (node) {
      const key = node.getAttribute("data-i18n");
      if (!key) return;
      const value = t(key);
      if (value) {
        node.textContent = value;
      }
    });

    // Keep card Telugu/English secondary subtitle language tag accurate
    document.querySelectorAll(".card-telugu, .key-sub").forEach(function (el) {
      el.setAttribute("lang", state.lang === "en" ? "te" : "en");
    });

    // Sync radio buttons cleanly in case called programmatically
    langRadios.forEach(function (radio) {
      radio.checked = radio.value === state.outputLanguage;
    });

    if (state.activeMenu) {
      renderActiveMenuPanel();
    }
    renderCallUI();

    document.dispatchEvent(
      new CustomEvent("raithu:languagechange", {
        detail: { language: state.lang, outputLanguage: state.outputLanguage }
      })
    );
  }

  /* ---------- Interactive IVR Navigation ---------- */
  function openMenu(key, options) {
    if (!ASSISTANT_MENUS[key]) return;
    const opts = options || {};

    state.activeMenu = key;
    if (opts.sourceKeyBtn) {
      state.lastFocusedKey = opts.sourceKeyBtn;
    }

    renderActiveMenuPanel();

    if (ivrKeypadView) ivrKeypadView.hidden = true;
    if (ivrDetailPanel) {
      ivrDetailPanel.hidden = false;
      // Restart subtle entrance animation cleanly
      ivrDetailPanel.style.animation = "none";
      void ivrDetailPanel.offsetWidth;
      ivrDetailPanel.style.animation = "";
    }

    renderCallUI();

    if (opts.scrollToMenu && ivrMenuSection) {
      ivrMenuSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (opts.focusBack && backToIvrBtn) {
      backToIvrBtn.focus({ preventScroll: Boolean(opts.scrollToMenu) });
    }

    document.dispatchEvent(
      new CustomEvent("raithu:menuselect", {
        detail: { key: key, language: state.lang }
      })
    );
  }

  function backToIvr() {
    state.activeMenu = null;
    updateActiveKeyIndicators();

    if (ivrDetailPanel) ivrDetailPanel.hidden = true;
    if (ivrKeypadView) ivrKeypadView.hidden = false;

    renderCallUI();

    if (state.lastFocusedKey && typeof state.lastFocusedKey.focus === "function") {
      state.lastFocusedKey.focus();
    }

    document.dispatchEvent(
      new CustomEvent("raithu:menuclose", { detail: { language: state.lang } })
    );
  }

  /* ---------- Speech Synthesis (TTS — Telugu & English) ---------- */
  const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;

  function loadAvailableVoices() {
    if (!("speechSynthesis" in window)) {
      console.warn("[RAITHU TTS] Browser does not support window.speechSynthesis.");
      return [];
    }
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length) {
      const changed = voices.length !== state.cachedVoices.length;
      state.cachedVoices = voices;
      if (changed) {
        console.log(
          "[RAITHU TTS] Loaded " + voices.length + " browser voices. Telugu available:",
          voices.some(function (v) {
            return (v.lang || "").toLowerCase().startsWith("te") || /telugu|తెలుగు/i.test(v.name || "");
          })
        );
      }
    }
    return state.cachedVoices.length ? state.cachedVoices : voices;
  }

  function waitForAvailableVoices(timeoutMs) {
    const voices = loadAvailableVoices();
    if (voices.length || !("speechSynthesis" in window)) {
      return Promise.resolve(voices);
    }

    return new Promise(function (resolve) {
      let pollId = null;
      const finish = function () {
        if (pollId !== null) window.clearInterval(pollId);
        window.clearTimeout(timeoutId);
        resolve(loadAvailableVoices());
      };
      const timeoutId = window.setTimeout(finish, timeoutMs || 1800);
      pollId = window.setInterval(function () {
        if (loadAvailableVoices().length) finish();
      }, 100);
    });
  }

  function unlockSpeechSynthesis() {
    if (!("speechSynthesis" in window)) return;
    try {
      loadAvailableVoices();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch (err) {
      console.warn("[RAITHU TTS] Unlock warning:", err);
    }
  }

  function resolveSpeechLang(preferredLang) {
    const norm = String(preferredLang || "").toLowerCase();
    if (norm.startsWith("te")) return "te-IN";
    if (norm.startsWith("en")) return "en-IN";
    return "te-IN";
  }

  function pickVoice(speechLang) {
    const voices = loadAvailableVoices();
    if (!voices.length) {
      return { voice: null, isFallback: true, reason: "no-voices-loaded" };
    }

    const target = (speechLang || "te-IN").toLowerCase();
    const baseLang = target.split("-")[0];

    // Prefer the requested locale; Telugu must never resolve to an English voice.
    let match = voices.find(function (v) {
      return (v.lang || "").toLowerCase() === target;
    });
    if (match) return { voice: match, isFallback: false };

    if (baseLang === "te") {
      match = voices.find(function (v) {
        const voiceLang = (v.lang || "").toLowerCase();
        return voiceLang === "te" || voiceLang.startsWith("te-");
      });
      if (match) return { voice: match, isFallback: false };

      return { voice: null, isFallback: true, reason: "missing-telugu-voice" };
    }

    match = voices.find(function (v) {
      const voiceLang = (v.lang || "").toLowerCase();
      return voiceLang === "en" || voiceLang.startsWith("en-");
    });
    return match
      ? { voice: match, isFallback: true, reason: "english-locale-fallback" }
      : { voice: null, isFallback: true, reason: "missing-english-voice" };
  }

  function clearTtsTimers() {
    if (state.ttsSafetyTimerId !== null) {
      window.clearTimeout(state.ttsSafetyTimerId);
      state.ttsSafetyTimerId = null;
    }
    if (state.ttsKeepAliveId !== null) {
      window.clearInterval(state.ttsKeepAliveId);
      state.ttsKeepAliveId = null;
    }
    if (state.speechStartTimerId !== null) {
      window.clearTimeout(state.speechStartTimerId);
      state.speechStartTimerId = null;
    }
  }

  function stopSpeaking() {
    state.speakToken += 1;
    state.isSpeaking = false;
    state.activeUtterance = null;
    clearTtsTimers();
    if (state.activeAudio) {
      state.activeAudio.onended = null;
      state.activeAudio.onerror = null;
      state.activeAudio.pause();
      state.activeAudio.removeAttribute("src");
      state.activeAudio.load();
      state.activeAudio = null;
    }
    if (state.audioObjectUrl) {
      URL.revokeObjectURL(state.audioObjectUrl);
      state.audioObjectUrl = null;
    }

    if ("speechSynthesis" in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          console.log("[RAITHU TTS] Cancelling active speech.");
          window.speechSynthesis.cancel();
        }
      } catch (err) {
        console.warn("[RAITHU TTS] cancel() error:", err);
      }
    }
    updateVoiceControlsUI();
  }

  function speakText(text, speechLang, activeCallId, onDone) {
    const cleanSpoken = String(text || "").trim();
    state.lastTtsError = "";
    if (!cleanSpoken) {
      if (typeof onDone === "function") onDone(false);
      return;
    }

    const wasActive = state.isSpeaking ||
      ("speechSynthesis" in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending));
    stopSpeaking();
    const token = state.speakToken;
    const resolvedLang = resolveSpeechLang(speechLang);
    const language = resolvedLang.startsWith("te") ? "te" : "en";
    let finished = false;

    function finishOnce(succeeded) {
      if (finished || token !== state.speakToken) return;
      finished = true;
      state.isSpeaking = false;
      state.activeUtterance = null;
      clearTtsTimers();
      if (state.activeAudio) {
        state.activeAudio.onended = null;
        state.activeAudio.onerror = null;
        state.activeAudio.pause();
        state.activeAudio.removeAttribute("src");
        state.activeAudio.load();
        state.activeAudio = null;
      }
      if (state.audioObjectUrl) {
        URL.revokeObjectURL(state.audioObjectUrl);
        state.audioObjectUrl = null;
      }
      updateVoiceControlsUI();
      if (activeCallId === state.callId && typeof onDone === "function") {
        onDone(Boolean(succeeded));
      }
    }

    function reportUnavailable(message) {
      state.lastTtsError = message;
      showVoiceError(message, "tts");
    }

    async function useBrowserVoice() {
      const hasSpeechApi =
        "speechSynthesis" in window &&
        typeof window.SpeechSynthesisUtterance === "function";
      if (!hasSpeechApi) {
        reportUnavailable(t("tts.noEnglishVoice"));
        finishOnce(false);
        return;
      }

      await waitForAvailableVoices(1800);
      if (token !== state.speakToken) return;
      const voicePick = pickVoice(resolvedLang);
      if (language === "en" && (!voicePick.voice ||
          !(voicePick.voice.lang || "").toLowerCase().startsWith("en"))) {
        console.warn("[RAITHU TTS] No English browser voice is available.");
        reportUnavailable(t("tts.noEnglishVoice"));
        finishOnce(false);
        return;
      }

      const utterance = new window.SpeechSynthesisUtterance(cleanSpoken);
      utterance.lang = resolvedLang;
      utterance.voice = voicePick.voice;
      utterance.rate = 0.98;
      utterance.pitch = 1;
      utterance.volume = 1;
      state.activeUtterance = utterance;
      utterance.onstart = function () {
        console.info("[RAITHU TTS] Browser voice playback started | language=" + language);
      };
      utterance.onend = function () {
        console.info("[RAITHU TTS] Browser voice playback finished | language=" + language);
        finishOnce(true);
      };
      utterance.onerror = function (event) {
        if (token !== state.speakToken) return;
        console.warn("[RAITHU TTS] Browser speech synthesis failed:", event && event.error);
        reportUnavailable(t("tts.playback"));
        finishOnce(false);
      };
      const startBrowserUtterance = function () {
        if (token !== state.speakToken) return;
        try {
          window.speechSynthesis.speak(utterance);
        } catch (err) {
          console.warn("[RAITHU TTS] Browser speech synthesis could not start:", err && err.name);
          reportUnavailable(t("tts.playback"));
          finishOnce(false);
        }
      };
      if (wasActive) {
        state.speechStartTimerId = window.setTimeout(startBrowserUtterance, 80);
      } else {
        startBrowserUtterance();
      }
    }

    async function useTeluguBackendVoice() {
      try {
        const { resp } = await fetchApiWithFallback(
          "/api/voice/synthesize",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: cleanSpoken, language: "te" })
          },
          35000
        );
        if (token !== state.speakToken) return;
        if (!resp.ok) {
          let message = "";
          try {
            const errorBody = await resp.json();
            message = errorBody && errorBody.message ? errorBody.message : "";
          } catch {
            message = "";
          }
          throw new Error(message || t("tts.teluguServiceFailed"));
        }
        const contentType = (resp.headers.get("content-type") || "").toLowerCase();
        if (!contentType.startsWith("audio/")) {
          throw new Error(t("tts.teluguServiceFailed"));
        }

        const audioBlob = await resp.blob();
        if (!audioBlob.size || token !== state.speakToken) {
          if (token === state.speakToken) throw new Error(t("tts.teluguServiceFailed"));
          return;
        }
        const objectUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(objectUrl);
        state.audioObjectUrl = objectUrl;
        state.activeAudio = audio;
        audio.onended = function () {
          console.info("[RAITHU TTS] Backend Telugu audio playback finished.");
          finishOnce(true);
        };
        audio.onerror = function () {
          if (token !== state.speakToken) return;
          console.warn("[RAITHU TTS] Backend Telugu audio playback failed.");
          reportUnavailable(t("tts.playback"));
          finishOnce(false);
        };
        audio.onplay = function () {
          console.info("[RAITHU TTS] Backend Telugu audio playback started.");
        };
        await audio.play();
      } catch (err) {
        if (token !== state.speakToken) return;
        console.warn("[RAITHU TTS] Telugu backend playback failed:", err && err.name);
        reportUnavailable(
          err && err.message && err.message !== "Failed to fetch"
            ? err.message
            : t("tts.teluguServiceFailed")
        );
        finishOnce(false);
      }
    }

    state.isSpeaking = true;
    updateVoiceControlsUI();
    if (language === "te") {
      useTeluguBackendVoice();
    } else {
      useBrowserVoice();
    }
  }

  /* ---------- Microphone & Continuous Speech Recognition ---------- */
  function releaseMicrophone() {
    if (state.micStream) {
      state.micStream.getTracks().forEach(function (track) {
        track.stop();
      });
      state.micStream = null;
    }
  }

  function stopListening() {
    if (state.listenRestartTimerId !== null) {
      window.clearTimeout(state.listenRestartTimerId);
      state.listenRestartTimerId = null;
    }
    state.isListening = false;
    setInterimTranscript("");

    if (state.recognition) {
      const rec = state.recognition;
      state.recognition = null;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.stop();
      } catch {
        // Already stopped
      }
    }
    updateVoiceControlsUI();
  }

  async function requestMicrophonePermission() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return { ok: false, reason: "unsupported" };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Release probe stream immediately so Windows/Bluetooth headsets do not mute TTS speaker output
      stream.getTracks().forEach(function (track) {
        track.stop();
      });
      state.micStream = null;
      return { ok: true };
    } catch (err) {
      const denied =
        err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
      return { ok: false, reason: denied ? "denied" : "unavailable" };
    }
  }

  function startListening(activeCallId) {
    if (activeCallId !== state.callId || !isCallInProgress() || state.isPausedByUser) {
      return;
    }

    stopSpeaking();
    stopListening();
    clearVoiceError();

    if (!SpeechRecognitionCtor) {
      state.textFallbackOpen = true;
      state.callStatus = "active";
      showVoiceError(
        state.lang === "te"
          ? "ఈ బ్రౌజర్ వాయిస్ రికగ్నిషన్‌కు మద్దతు ఇవ్వదు. దయచేసి Chrome/Edge వాడండి లేదా కింద టైప్ చేసి అడగండి."
          : "This browser does not support speech recognition. Use Chrome/Edge or type your question below.",
        "unsupported"
      );
      renderCallUI();
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    state.recognition = recognition;
    state.isListening = true;
    state.callStatus = "listening";
    recognition.lang = state.recognitionLang || "te-IN";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    let finalTranscript = "";

    recognition.onresult = function (event) {
      if (activeCallId !== state.callId) return;
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += chunk + " ";
        } else {
          interim += chunk;
        }
      }
      setInterimTranscript((finalTranscript + interim).trim());
    };

    recognition.onerror = function (event) {
      if (activeCallId !== state.callId) return;
      const errCode = event && event.error;

      if (errCode === "not-allowed" || errCode === "service-not-allowed") {
        state.isListening = false;
        state.recognition = null;
        state.textFallbackOpen = true;
        state.callStatus = "error";
        showVoiceError(
          state.lang === "te"
            ? "మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇచ్చి Retry నొక్కండి లేదా కింద టైప్ చేయండి."
            : "Microphone permission was denied. Allow mic access in browser settings and tap Retry, or type below.",
          "mic"
        );
        renderCallUI();
        return;
      }

      if (errCode === "no-speech") {
        state.consecutiveNoSpeech += 1;
        return;
      }

      if (errCode !== "aborted") {
        state.textFallbackOpen = true;
        showVoiceError(
          state.lang === "te"
            ? "స్పీచ్ గుర్తించడంలో సమస్య వచ్చింది. దయచేసి మళ్ళీ ప్రయత్నించండి లేదా కింద టైప్ చేయండి."
            : "Could not hear clearly due to a mic error. Tap Retry to speak again or type below.",
          "mic"
        );
      }
    };

    recognition.onend = function () {
      if (activeCallId !== state.callId) return;
      state.isListening = false;
      state.recognition = null;

      const spoken = finalTranscript.trim();
      setInterimTranscript("");

      if (spoken) {
        state.consecutiveNoSpeech = 0;
        handleFarmerUtterance(spoken, activeCallId);
        return;
      }

      // If no speech detected, gently continue listening up to 3 times before pausing
      if (isCallInProgress() && !state.isPausedByUser && state.callStatus === "listening") {
        if (state.consecutiveNoSpeech < 3) {
          state.recognitionLang = state.recognitionLang === "te-IN" ? "en-IN" : "te-IN";
          state.listenRestartTimerId = window.setTimeout(function () {
            startListening(activeCallId);
          }, 450);
        } else {
          state.callStatus = "active";
          if (ivrDisplayEl) {
            ivrDisplayEl.textContent =
              state.lang === "te"
                ? "మీరు మాట్లాడటానికి సిద్ధంగా ఉన్నప్పుడు ‘మాట్లాడటానికి నొక్కండి’ బటన్ నొక్కండి."
                : "Whenever you are ready, tap “Tap to Speak” and ask your question.";
          }
          renderCallUI();
        }
      }
    };

    renderCallUI();

    try {
      recognition.start();
    } catch (err) {
      state.isListening = false;
      state.recognition = null;
      state.textFallbackOpen = true;
      state.callStatus = "active";
      console.warn(
        "[RAITHU Voice] Speech recognition could not start:",
        err && err.name ? err.name : "unknown error"
      );
      showVoiceError(
        state.lang === "te"
          ? "వాయిస్ రికగ్నిషన్ ప్రారంభం కాలేదు. Retry నొక్కండి లేదా కింద టైప్ చేసి అడగండి."
          : "Speech recognition could not start. Tap Retry or type your question below.",
        "mic"
      );
      renderCallUI();
    }
  }

  /* ---------- Central Backend Orchestrator Integration ---------- */
  async function fetchGreeting() {
    try {
      const endpoint =
        "/api/voice/greeting?outputLanguage=" +
        encodeURIComponent(state.outputLanguage);
      const { resp } = await fetchApiWithFallback(endpoint, { method: "GET" }, 3500);
      if (!resp.ok) return getDefaultGreetingForPreference();
      const data = await resp.json();
      if (data && data.spokenText) return data;
      return getDefaultGreetingForPreference();
    } catch (err) {
      console.warn("[RAITHU Voice API] Greeting fallback used:", err);
      return getDefaultGreetingForPreference();
    }
  }

  async function handleFarmerUtterance(transcript, activeCallId) {
    const cleanText = String(transcript || "").trim();
    if (!cleanText || activeCallId !== state.callId) return;
    const requestedOutputLanguage = state.outputLanguage;

    stopListening();
    stopSpeaking();
    clearVoiceError();
    state.lastFailedTranscript = "";

    appendChatBubble(
      "user",
      cleanText,
      state.lang === "te" ? "రైతు" : "Farmer"
    );

    state.callStatus = "thinking";
    if (ivrDisplayEl) {
      ivrDisplayEl.textContent =
        state.lang === "te"
          ? "మీ ప్రశ్నను సరైన వ్యవసాయ ఏజెంట్‌కు పంపుతున్నాను..."
          : "Understanding your question and routing to the right farming agent...";
    }
    renderCallUI();

    const historySnapshot = state.conversationHistory.slice(-8);
    state.conversationHistory.push({ role: "user", text: cleanText });

    try {
      const { resp, url } = await fetchApiWithFallback(
        "/api/voice/orchestrate",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript: cleanText,
            conversationHistory: historySnapshot,
            outputLanguage: requestedOutputLanguage
          })
        },
        15000
      );

      if (!resp.ok) {
        let serverMsg = "";
        try {
          const errBody = await resp.json();
          serverMsg = errBody && errBody.message ? errBody.message : "";
        } catch {
          serverMsg = "";
        }
        const httpErr = new Error(
          "Backend returned HTTP " + resp.status + " from " + url + (serverMsg ? ": " + serverMsg : "")
        );
        httpErr.isHttpError = true;
        httpErr.status = resp.status;
        httpErr.serverMsg = serverMsg;
        throw httpErr;
      }

      const data = await resp.json();
      if (activeCallId !== state.callId) return;

      const replyText = data.reply || "";
      const responseOutputLanguage =
        data.outputLanguage || requestedOutputLanguage;
      const speechLang =
        data.speechLang || (responseOutputLanguage === "te" ? "te-IN" : "en-IN");
      state.recognitionLang = data.language === "en" ? "en-IN" : "te-IN";
      const agentLabel = data.agentLabel || "RAITHU SANKALP AI";

      if (activeLanguageEl) {
        activeLanguageEl.textContent = getOutputLanguageLabel(responseOutputLanguage);
      }

      state.conversationHistory.push({
        role: "assistant",
        agentId: data.agentId || "orchestrator",
        text: replyText
      });

      setActiveAgentBadge(data.agentId, agentLabel);

      if (ivrDisplayEl) {
        ivrDisplayEl.textContent = replyText;
      }

      state.lastAiReply = {
        text: replyText,
        speechLang: speechLang,
        agentLabel: agentLabel,
        outputLanguage: responseOutputLanguage
      };

      appendChatBubble("assistant", replyText, agentLabel);

      state.callStatus = "speaking";
      renderCallUI();

      speakText(replyText, speechLang, activeCallId, function () {
        if (activeCallId !== state.callId) return;
        if (state.micPermissionGranted && SpeechRecognitionCtor) {
          state.isPausedByUser = false;
          startListening(activeCallId);
          if (state.lastTtsError) {
            showVoiceError(state.lastTtsError, "tts");
          }
        } else {
          state.callStatus = "active";
          renderCallUI();
        }
      });
    } catch (err) {
      if (activeCallId !== state.callId) return;
      console.error("[RAITHU Voice API] Orchestrate failed:", err);
      state.lastFailedTranscript = cleanText;
      state.callStatus = "error";
      state.textFallbackOpen = true;

      let errMsgEn;
      let errMsgTe;
      const targetDisplay = API_BASE || window.location.origin;

      if (err && err.name === "AbortError") {
        errMsgEn = "The backend took too long to respond (" + targetDisplay + "). Please tap Retry.";
        errMsgTe = "సర్వర్ నుండి సమాధానం ఆలస్యమైంది (" + targetDisplay + "). దయచేసి Retry నొక్కండి.";
      } else if (err && err.isHttpError && err.status === 404) {
        errMsgEn = "Voice API route missing on port 3000 (HTTP 404). Stop the old server.js and restart with `node server.js`.";
        errMsgTe = "పోర్ట్ 3000లో Voice API లేదు (HTTP 404). పాత server.js ఆపి మళ్ళీ `node server.js` రన్ చేయండి.";
      } else if (err && err.isHttpError) {
        errMsgEn = err.serverMsg || ("Backend returned an error (HTTP " + err.status + "). Tap Retry.");
        errMsgTe = err.serverMsg || ("సర్వర్‌లో లోపం వచ్చింది (HTTP " + err.status + "). Retry నొక్కండి.");
      } else {
        errMsgEn = "Could not reach backend at " + (API_BASE || "http://localhost:3000") + ". Ensure `node server.js` is running, then tap Retry.";
        errMsgTe = (API_BASE || "http://localhost:3000") + " వద్ద సర్వర్ అందుబాటులో లేదు. `node server.js` రన్ అవుతుందో లేదో చూసి Retry నొక్కండి.";
      }

      showVoiceError(state.lang === "te" ? errMsgTe : errMsgEn, "network");
      if (ivrDisplayEl) {
        ivrDisplayEl.textContent =
          state.lang === "te"
            ? "సమాధానం పొందడంలో సమస్య వచ్చింది. Retry నొక్కి మళ్ళీ ప్రయత్నించండి."
            : "Sorry, I had trouble reaching the assistant. Tap Retry to try again.";
      }
      renderCallUI();
    }
  }

  /* ---------- Start / End Voice-First Call Controls ---------- */
  async function startVoiceCall() {
    if (isCallInProgress()) {
      return;
    }

    clearCallTimers();
    unlockSpeechSynthesis();
    stopSpeaking();
    stopListening();
    releaseMicrophone();
    clearVoiceError();

    state.callId += 1;
    const activeCallId = state.callId;

    state.secondsElapsed = 0;
    state.consecutiveNoSpeech = 0;
    state.recognitionLang = "te-IN";
    state.isPausedByUser = false;
    state.conversationHistory = [];
    state.lastFailedTranscript = "";
    state.callStatus = "connecting";

    if (conversationLogEl) {
      conversationLogEl.textContent = "";
      conversationLogEl.hidden = true;
    }

    if (activeLanguageEl) {
      activeLanguageEl.textContent = getOutputLanguageLabel();
    }
    if (ivrDisplayEl) {
      ivrDisplayEl.textContent = t("prompt.connecting");
    }
    setActiveAgentBadge("orchestrator", "Voice Orchestrator");
    renderCallUI();

    document.dispatchEvent(
      new CustomEvent("raithu:callstatechange", {
        detail: { status: "connecting", language: state.outputLanguage }
      })
    );

    state.micPermissionGranted = false;
    const micResultPromise = requestMicrophonePermission();

    // Start live call duration timer
    state.callIntervalId = window.setInterval(function () {
      state.secondsElapsed += 1;
      if (callTimerEl) {
        callTimerEl.textContent = formatTime(state.secondsElapsed);
      }
    }, 1000);

    // Fetch and speak the greeting in the selected output language.
    const greeting = await fetchGreeting();
    if (activeCallId !== state.callId) return;
    const openingText =
      greeting.welcomeText && greeting.optionsText
        ? greeting.welcomeText + " " + greeting.optionsText
        : greeting.spokenText;

    state.callStatus = "greeting";
    if (ivrDisplayEl) {
      ivrDisplayEl.textContent = openingText;
    }
    state.lastAiReply = {
      text: openingText,
      speechLang: greeting.speechLang || "te-IN",
      agentLabel: "RAITHU SANKALP AI",
      outputLanguage: greeting.outputLanguage || state.outputLanguage
    };
    appendChatBubble(
      "assistant",
      openingText,
      "RAITHU SANKALP AI"
    );
    state.conversationHistory.push({
      role: "assistant",
      agentId: "orchestrator",
      text: openingText
    });

    renderCallUI();

    document.dispatchEvent(
      new CustomEvent("raithu:callstatechange", {
        detail: { status: "active", language: state.outputLanguage }
      })
    );

    speakText(openingText, greeting.speechLang || "te-IN", activeCallId, async function () {
      if (activeCallId !== state.callId) return;
      const micResult = await micResultPromise;
      if (activeCallId !== state.callId) return;
      state.micPermissionGranted = micResult.ok;
      if (!micResult.ok) {
        state.textFallbackOpen = true;
        if (state.lastErrorType !== "tts") {
          showVoiceError(
            micResult.reason === "denied"
              ? "మైక్రోఫోన్ అనుమతి ఇవ్వలేదు — కింద టైప్ చేసి మాట్లాడవచ్చు లేదా అనుమతి ఇచ్చి Retry నొక్కండి."
              : "Microphone not detected — you can type your question below to test the Voice Orchestrator.",
            "mic"
          );
        }
      }
      if (micResult.ok && SpeechRecognitionCtor) {
        startListening(activeCallId);
        if (state.lastTtsError) {
          showVoiceError(state.lastTtsError, "tts");
        }
      } else if (!micResult.ok || !SpeechRecognitionCtor) {
        state.textFallbackOpen = true;
        state.callStatus = "active";
        renderCallUI();
        if (voiceTextInput) voiceTextInput.focus();
      } else {
        state.callStatus = "active";
        renderCallUI();
      }
    });
  }

  function endVoiceCall() {
    if (!isCallInProgress()) {
      return;
    }

    state.callId += 1;
    state.lastDuration = formatTime(state.secondsElapsed);
    clearCallTimers();
    unlockSpeechSynthesis();
    stopSpeaking();
    stopListening();
    releaseMicrophone();
    state.micPermissionGranted = false;
    clearVoiceError();

    state.callStatus = "ended";
    state.isPausedByUser = false;
    setActiveAgentBadge(null, "");
    renderCallUI();

    document.dispatchEvent(
      new CustomEvent("raithu:callstatechange", {
        detail: {
          status: "ended",
          duration: state.lastDuration,
          language: state.lang
        }
      })
    );
  }

  /* ---------- Event Listeners ---------- */
  langRadios.forEach(function (radio) {
    radio.addEventListener("change", function () {
      if (radio.checked) {
        applyLanguage(radio.value);
      }
    });
  });

  if (startCallBtn) {
    startCallBtn.addEventListener("click", startVoiceCall);
  }

  if (endCallBtn) {
    endCallBtn.addEventListener("click", endVoiceCall);
  }

  if (speakNowBtn) {
    speakNowBtn.addEventListener("click", function () {
      if (!isCallInProgress()) return;
      if (state.isListening) {
        state.isPausedByUser = true;
        stopListening();
        state.callStatus = "active";
        renderCallUI();
      } else {
        stopSpeaking();
        state.isPausedByUser = false;
        state.consecutiveNoSpeech = 0;
        startListening(state.callId);
      }
    });
  }

  if (stopSpeakingBtn) {
    stopSpeakingBtn.addEventListener("click", function () {
      stopSpeaking();
      if (isCallInProgress() && (state.callStatus === "speaking" || state.callStatus === "greeting")) {
        state.isPausedByUser = true;
        state.callStatus = "active";
        renderCallUI();
      }
    });
  }

  if (repeatAnswerBtn) {
    repeatAnswerBtn.addEventListener("click", function () {
      if (!state.lastAiReply || !state.lastAiReply.text) return;
      stopListening();
      unlockSpeechSynthesis();
      const replayCallId = state.callId;
      if (isCallInProgress()) {
        state.isPausedByUser = false;
        state.callStatus = "speaking";
        renderCallUI();
      }
      speakText(
        state.lastAiReply.text,
        state.lastAiReply.speechLang,
        replayCallId,
        function () {
          if (replayCallId !== state.callId) return;
          if (isCallInProgress()) {
            if (state.micPermissionGranted && SpeechRecognitionCtor) {
              state.isPausedByUser = false;
              startListening(replayCallId);
            } else {
              state.callStatus = "active";
              renderCallUI();
            }
          }
          if (!state.isSpeaking && state.lastTtsError) {
            showVoiceError(state.lastTtsError, "tts");
          }
        }
      );
    });
  }

  if (retryVoiceBtn) {
    retryVoiceBtn.addEventListener("click", async function () {
      if (!isCallInProgress()) {
        startVoiceCall();
        return;
      }
      if (state.lastErrorType === "tts") {
        if (state.lastAiReply && state.lastAiReply.text && repeatAnswerBtn) {
          repeatAnswerBtn.click();
          return;
        }
        clearVoiceError();
        return;
      }
      if (state.lastErrorType === "network" && state.lastFailedTranscript) {
        handleFarmerUtterance(state.lastFailedTranscript, state.callId);
        return;
      }
      clearVoiceError();
      const micCheck = await requestMicrophonePermission();
      if (micCheck.ok) {
        state.isPausedByUser = false;
        state.consecutiveNoSpeech = 0;
        startListening(state.callId);
      } else {
        state.textFallbackOpen = true;
        showVoiceError(
          state.lang === "te"
            ? "మైక్రోఫోన్ అందుబాటులో లేదు. దయచేసి కింద టైప్ చేసి అడగండి."
            : "Microphone is still unavailable. Please type your question below.",
          "mic"
        );
        updateVoiceControlsUI();
      }
    });
  }

  if (toggleTextInputBtn) {
    toggleTextInputBtn.addEventListener("click", function () {
      state.textFallbackOpen = !state.textFallbackOpen;
      updateVoiceControlsUI();
      if (state.textFallbackOpen && voiceTextInput) {
        voiceTextInput.focus();
      }
    });
  }

  if (voiceTextForm) {
    voiceTextForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!voiceTextInput) return;
      const typed = voiceTextInput.value.trim();
      if (!typed) return;
      voiceTextInput.value = "";
      if (!isCallInProgress()) return;
      handleFarmerUtterance(typed, state.callId);
    });
  }

  ivrKeyButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      openMenu(btn.getAttribute("data-key"), {
        sourceKeyBtn: btn,
        focusBack: true,
        scrollToMenu: false
      });
    });
  });

  miniKeyButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const key = btn.getAttribute("data-mini-key");
      const targetKeyBtn = document.getElementById("ivr-key-" + key);
      openMenu(key, {
        sourceKeyBtn: targetKeyBtn,
        focusBack: false,
        scrollToMenu: false
      });
    });
  });

  menuTriggers.forEach(function (el) {
    el.addEventListener("click", function () {
      const key = el.getAttribute("data-menu-trigger");
      const targetKeyBtn = document.getElementById("ivr-key-" + key);
      openMenu(key, {
        sourceKeyBtn: targetKeyBtn,
        focusBack: true,
        scrollToMenu: true
      });
    });

    if (el.tagName !== "BUTTON") {
      el.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          const key = el.getAttribute("data-menu-trigger");
          const targetKeyBtn = document.getElementById("ivr-key-" + key);
          openMenu(key, {
            sourceKeyBtn: targetKeyBtn,
            focusBack: true,
            scrollToMenu: true
          });
        }
      });
    }
  });

  if (backToIvrBtn) {
    backToIvrBtn.addEventListener("click", backToIvr);
  }

  // Allow Escape key to return to the IVR keypad while viewing a detail panel
  if (ivrDetailPanel) {
    ivrDetailPanel.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && state.activeMenu) {
        backToIvr();
      }
    });
  }

  // Preload browser speech voices once for reliable Telugu/English selection
  if ("speechSynthesis" in window && !state.voicesListenerAttached) {
    state.voicesListenerAttached = true;
    loadAvailableVoices();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", loadAvailableVoices);
    } else if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadAvailableVoices;
    }
  }

  // Expose clean UI & voice orchestration hooks
  window.RAITHU_UI = {
    getLanguage: function () { return state.lang; },
    getOutputLanguage: function () { return state.outputLanguage; },
    getCallState: function () { return state.callStatus; },
    getActiveMenu: function () { return state.activeMenu; },
    getRoutedAgent: function () { return state.routedAgentId; },
    isSpeaking: function () { return state.isSpeaking; },
    setLanguage: applyLanguage,
    startCall: startVoiceCall,
    endCall: endVoiceCall,
    stopSpeaking: stopSpeaking,
    repeatAnswer: function () {
      if (repeatAnswerBtn && !repeatAnswerBtn.disabled) {
        repeatAnswerBtn.click();
      }
    },
    askText: function (text) {
      if (isCallInProgress()) handleFarmerUtterance(text, state.callId);
    },
    openMenu: function (key) { openMenu(String(key), { scrollToMenu: true }); },
    backToIvr: backToIvr
  };

  /* ---------- Initialize ---------- */
  const checkedLang = document.querySelector('input[name="language"]:checked');
  applyLanguage(checkedLang ? checkedLang.value : "te");
})();
