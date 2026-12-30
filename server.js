const express = require("express");
const cors = require("cors");
const path = require("path");
const { spawn } = require("child_process");
require("dotenv").config();

const app = express();

app.use(cors({
    origin: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "64kb" }));

// Block sensitive server/config files from static hosting
const BLOCKED_STATIC_PATHS = new Set([
    "/server.js",
    "/package.json",
    "/package-lock.json",
    "/.env",
    "/.env.example",
    "/gtts_worker.py",
    "/requirements.txt"
]);

app.use((req, res, next) => {
    const normalized = (req.path || "").toLowerCase();
    if (
        BLOCKED_STATIC_PATHS.has(normalized) ||
        normalized.startsWith("/.") ||
        normalized.includes("/node_modules/")
    ) {
        return res.status(404).end();
    }
    return next();
});

app.use(express.static(path.resolve(__dirname)));

/* ============================================================
   RAITHU SANKALP AI — Central Voice Orchestrator & 4 Agents
   Agents:
     A. crop_health   — Crop Health Agent
     B. weather       — Weather Agent
     C. gov_schemes   — Government Schemes Agent
     D. market_prices — Market Prices Agent
   ============================================================ */

const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
const AZURE_SPEECH_KEY = (process.env.AZURE_SPEECH_KEY || "").trim();
const AZURE_SPEECH_REGION = (process.env.AZURE_SPEECH_REGION || "").trim();
const GTTS_PYTHON = (process.env.TTS_PYTHON || "python").trim();
const AZURE_SPEECH_VOICES = {
    te: { locale: "te-IN", name: "te-IN-ShrutiNeural" },
    en: { locale: "en-IN", name: "en-IN-NeerjaNeural" }
};
const speechRequestWindows = new Map();
const MAX_TTS_AUDIO_BYTES = 8 * 1024 * 1024;

function synthesizeTeluguWithGTTS(text) {
    return new Promise((resolve, reject) => {
        const workerPath = path.join(__dirname, "gtts_worker.py");
        const worker = spawn(
            GTTS_PYTHON,
            ["-u", workerPath],
            { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] }
        );
        const audioChunks = [];
        let audioBytes = 0;
        let stderr = "";
        let settled = false;

        const finish = (error, audio) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            if (error) reject(error);
            else resolve(audio);
        };

        const timeout = setTimeout(() => {
            worker.kill();
            const error = new Error("gTTS request timed out.");
            error.code = "GTTS_TIMEOUT";
            finish(error);
        }, 30000);

        worker.stdout.on("data", (chunk) => {
            audioBytes += chunk.length;
            if (audioBytes > MAX_TTS_AUDIO_BYTES) {
                worker.kill();
                const error = new Error("gTTS audio exceeded the size limit.");
                error.code = "GTTS_AUDIO_TOO_LARGE";
                finish(error);
                return;
            }
            audioChunks.push(chunk);
        });

        worker.stderr.on("data", (chunk) => {
            if (stderr.length < 2000) {
                stderr += chunk.toString("utf8").slice(0, 2000 - stderr.length);
            }
        });

        worker.on("error", (cause) => {
            const error = new Error("Unable to start the gTTS Python worker.");
            error.code = cause.code === "ENOENT"
                ? "GTTS_PYTHON_NOT_FOUND"
                : "GTTS_WORKER_FAILED";
            finish(error);
        });

        worker.on("close", (code) => {
            if (settled) return;
            if (code !== 0 || !audioBytes) {
                const error = new Error("The gTTS service returned no audio.");
                error.code = stderr.trim() === "ModuleNotFoundError"
                    ? "GTTS_PACKAGE_NOT_INSTALLED"
                    : "GTTS_SERVICE_FAILED";
                finish(error);
                return;
            }
            finish(null, Buffer.concat(audioChunks, audioBytes));
        });

        worker.stdin.on("error", () => {
            const error = new Error("Unable to send text to the gTTS worker.");
            error.code = "GTTS_WORKER_FAILED";
            finish(error);
        });
        worker.stdin.end(JSON.stringify({ text }), "utf8");
    });
}

function isAzureSpeechConfigured() {
    return Boolean(
        AZURE_SPEECH_KEY &&
        /^[a-z0-9-]+$/i.test(AZURE_SPEECH_REGION)
    );
}

function escapeXml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

const GREETING_PAYLOAD = {
    language: "te",
    speechLang: "te-IN",
    agentId: "orchestrator",
    agentLabel: {
        en: "Voice Orchestrator",
        te: "వాయిస్ ఆర్కెస్ట్రేటర్"
    },
    welcomeText: "నమస్కారం! రైతు సంకల్ప AI కు స్వాగతం.",
    optionsText:
        "నేను మీకు పంట ఆరోగ్యం మరియు తెగుళ్లు, వాతావరణం మరియు వర్షపాతం, ప్రభుత్వ పథకాలు మరియు కొత్త పథకాల ప్రకటనలు, అలాగే వ్యవసాయ మార్కెట్ ధరల గురించి సహాయం చేయగలను. మీకు ఏమి సహాయం కావాలి? మీ సమస్య చెప్పండి.",
    spokenText:
        "నమస్కారం! రైతు సంకల్ప AI కు స్వాగతం. నేను మీకు పంట ఆరోగ్యం మరియు తెగుళ్లు, వాతావరణం మరియు వర్షపాతం, ప్రభుత్వ పథకాలు మరియు కొత్త పథకాల ప్రకటనలు, అలాగే వ్యవసాయ మార్కెట్ ధరల గురించి సహాయం చేయగలను. మీకు ఏమి సహాయం కావాలి? మీ సమస్య చెప్పండి.",
    displayText:
        "నమస్కారం! రైతు సంకల్ప AI కు స్వాగతం. పంట ఆరోగ్యం, వాతావరణం, ప్రభుత్వ పథకాలు, మార్కెట్ ధరల గురించి నేను సహాయం చేయగలను. — \"Meeku emi sahayam kavali? Mee samasya cheppandi.\""
};

function getGreetingPayload(outputLanguage) {
    const selectedLanguage = normalizeOutputLanguage(outputLanguage);
    if (selectedLanguage === "te") {
        return { ...GREETING_PAYLOAD, outputLanguage: selectedLanguage };
    }

    if (selectedLanguage === "tenglish") {
        const welcomeText = transliterateTeluguToLatin(GREETING_PAYLOAD.welcomeText);
        const optionsText = transliterateTeluguToLatin(GREETING_PAYLOAD.optionsText);
        return {
            ...GREETING_PAYLOAD,
            language: selectedLanguage,
            outputLanguage: selectedLanguage,
            speechLang: "en-IN",
            welcomeText,
            optionsText,
            spokenText: welcomeText + " " + optionsText,
            displayText: transliterateTeluguToLatin(GREETING_PAYLOAD.displayText)
        };
    }

    const welcomeText = "Hello! Welcome to Raithu Sankalp AI.";
    const optionsText =
        "I can help with crop health and pests, weather and rainfall, government schemes, and agricultural market prices. Tell me what you need.";
    return {
        ...GREETING_PAYLOAD,
        language: selectedLanguage,
        outputLanguage: selectedLanguage,
        speechLang: "en-IN",
        welcomeText,
        optionsText,
        spokenText: welcomeText + " " + optionsText,
        displayText: welcomeText + " " + optionsText
    };
}

const AGENT_META = {
    orchestrator: {
        id: "orchestrator",
        label: { en: "Voice Orchestrator", te: "వాయిస్ ఆర్కెస్ట్రేటర్" },
        shortLabel: { en: "Assistant", te: "సహాయకుడు" }
    },
    crop_health: {
        id: "crop_health",
        label: { en: "Crop Health Agent", te: "పంట ఆరోగ్య ఏజెంట్" },
        shortLabel: { en: "Crop Health", te: "పంట ఆరోగ్యం" }
    },
    weather: {
        id: "weather",
        label: { en: "Weather Agent", te: "వాతావరణ ఏజెంట్" },
        shortLabel: { en: "Weather", te: "వాతావరణం" }
    },
    gov_schemes: {
        id: "gov_schemes",
        label: { en: "Government Schemes Agent", te: "ప్రభుత్వ పథకాల ఏజెంట్" },
        shortLabel: { en: "Gov Schemes", te: "ప్రభుత్వ పథకాలు" }
    },
    market_prices: {
        id: "market_prices",
        label: { en: "Market Prices Agent", te: "మార్కెట్ ధరల ఏజెంట్" },
        shortLabel: { en: "Market Prices", te: "మార్కెట్ ధరలు" }
    }
};

/* ---------- Language Detection (Telugu script, Tenglish, English) ---------- */
const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;

const TENGLISH_MARKERS = [
    "meeku", "naaku", "naku", "naa", "maa", "emi", "emiti", "ela", "eppudu", "ekkada",
    "entha", "enthaku", "cheppandi", "sahayam", "kavali", "samasya", "panta", "pantalu",
    "vari", "patti", "mirchi", "aaku", "aakulu", "pasupu", "purugu", "purugulu", "thegulu",
    "tegulu", "mandu", "mandulu", "eruvu", "eruvulu", "varsham", "vatavaranam", "vaathavaranam",
    "enda", "gaali", "neeru", "repu", "ellundi", "ivala", "eeroju", "dhara", "dharalu",
    "retu", "pathakam", "pathakalu", "prabhutva", "prabhutvam", "rythu", "raithu", "bharosa",
    "bandhu", "runam", "kotta", "marina", "vachindi", "padutunda", "paduthunda", "undaa",
    "unda", "unnai", "undi", "ammakam", "bhumi", "bhoomi", "vithanam", "vithanalu", "telladoma",
    "kotha", "poota", "pandlu", "naku", "namaskaram", "dhanyavadalu", "apandi", "malli"
];

function detectLanguage(text) {
    const input = String(text || "").trim();
    if (!input) {
        return "en";
    }

    const hasTeluguScript = TELUGU_SCRIPT_RE.test(input);
    const tokens = input.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
    let tenglishHits = 0;
    for (const token of tokens) {
        if (TENGLISH_MARKERS.includes(token)) {
            tenglishHits += 1;
        }
    }

    const englishHints = new Set([
        "a", "an", "and", "are", "about", "can", "could", "do", "does", "for", "from",
        "help", "how", "i", "in", "is", "it", "me", "my", "of", "on", "please", "tell",
        "the", "to", "today", "tomorrow", "what", "when", "where", "which", "why", "will",
        "you", "your", "rain", "weather", "price", "prices", "rate", "crop", "leaf", "leaves",
        "disease", "pest", "scheme", "schemes", "government", "subsidy", "market", "mandi",
        "yellow", "turning", "apply", "status", "thank", "bye", "stop", "cotton", "paddy",
        "rice", "chilli", "tomato", "maize", "wheat", "fertilizer", "spray", "water",
        "irrigation", "insurance", "loan", "selling", "fungus", "seed"
    ]);
    const englishHits = tokens.filter((token) => englishHints.has(token)).length;
    if (hasTeluguScript) return "te";

    const hasTelugu = tenglishHits >= 2 || (tokens.length <= 4 && tenglishHits >= 1);
    if (tenglishHits >= 2) return "te";
    if (hasTelugu && englishHits <= tenglishHits) return "te";
    return "en";
}

function normalizeOutputLanguage(language) {
    const normalized = String(language || "").trim().toLowerCase();
    if (normalized === "en" || normalized === "english") return "en";
    if (normalized === "tenglish") return "tenglish";
    return "te";
}

const TELUGU_INDEPENDENT_VOWELS = {
    "అ": "a", "ఆ": "aa", "ఇ": "i", "ఈ": "ee", "ఉ": "u", "ఊ": "oo",
    "ఋ": "ru", "ౠ": "roo", "ఌ": "lu", "ౡ": "loo", "ఎ": "e", "ఏ": "ee",
    "ఐ": "ai", "ఒ": "o", "ఓ": "o", "ఔ": "au"
};
const TELUGU_CONSONANTS = {
    "క": "k", "ఖ": "kh", "గ": "g", "ఘ": "gh", "ఙ": "ng",
    "చ": "ch", "ఛ": "chh", "జ": "j", "ఝ": "jh", "ఞ": "ny",
    "ట": "t", "ఠ": "th", "డ": "d", "ఢ": "dh", "ణ": "n",
    "త": "t", "థ": "th", "ద": "d", "ధ": "dh", "న": "n",
    "ప": "p", "ఫ": "ph", "బ": "b", "భ": "bh", "మ": "m",
    "య": "y", "ర": "r", "ఱ": "r", "ల": "l", "ళ": "l",
    "వ": "v", "శ": "sh", "ష": "sh", "స": "s", "హ": "h"
};
const TELUGU_VOWEL_SIGNS = {
    "ా": "aa", "ి": "i", "ీ": "ee", "ు": "u", "ూ": "oo",
    "ృ": "ru", "ౄ": "roo", "ె": "e", "ే": "ee", "ై": "ai",
    "ొ": "o", "ో": "o", "ౌ": "au", "ౢ": "lu", "ౣ": "loo"
};
const TELUGU_VIRAMA = "్";

function transliterateTeluguToLatin(text) {
    const characters = Array.from(String(text || ""));
    let result = "";

    for (let index = 0; index < characters.length; index += 1) {
        const character = characters[index];
        if (TELUGU_CONSONANTS[character]) {
            result += TELUGU_CONSONANTS[character];
            const next = characters[index + 1];
            if (TELUGU_VOWEL_SIGNS[next]) {
                result += TELUGU_VOWEL_SIGNS[next];
                index += 1;
            } else if (next === TELUGU_VIRAMA) {
                index += 1;
            } else {
                result += "a";
            }
        } else if (TELUGU_INDEPENDENT_VOWELS[character]) {
            result += TELUGU_INDEPENDENT_VOWELS[character];
        } else if (character === "ం" || character === "ఁ") {
            const next = characters[index + 1];
            result += next && TELUGU_CONSONANTS[next]
                ? (["ప", "ఫ", "బ", "భ", "మ"].includes(next) ? "m" : "n")
                : "m";
        } else if (character === "ః") {
            result += "h";
        } else if (character >= "౦" && character <= "౯") {
            result += String(character.charCodeAt(0) - "౦".charCodeAt(0));
        } else {
            result += character;
        }
    }

    return result;
}

function replyMatchesLanguage(text, language) {
    const letters = Array.from(String(text || "")).filter((character) => /\p{L}/u.test(character));
    if (!letters.length) return false;

    const teluguCount = letters.filter((character) => /[\u0C00-\u0C7F]/u.test(character)).length;
    const unsupportedScript = letters.some(
        (character) =>
            !/[\u0C00-\u0C7F]/u.test(character) &&
            !/\p{Script=Latin}/u.test(character)
    );
    if (unsupportedScript) return false;

    if (language === "te") {
        return teluguCount > 0 && teluguCount / letters.length >= 0.8;
    }
    if (language === "tenglish") {
        return (
            teluguCount === 0 &&
            letters.some((character) => /\p{Script=Latin}/u.test(character)) &&
            /\b(?:namaskaaram|namaskaram|nenu|meeku|meeru|mee|naaku|naku|panta|cheppandi|andi|undi|unnayi|avuthundi|kavali|emi|ela|ekkada|eppudu|entha|sahayam|samasya|varsham|dhara|pathakam|rythu|vari|patti|pasupu|purugu)\b/i.test(text)
        );
    }
    return language === "en" && teluguCount === 0;
}

/* ---------- Intent Classification & Routing ---------- */
const INTENT_KEYWORDS = {
    crop_health: {
        weight: 1,
        phrases: [
            "crop health", "leaf disease", "leaves turning yellow", "turning yellow", "yellow leaves",
            "white fly", "stem borer", "root rot", "leaf spot", "pest attack", "nutrient deficiency",
            "pesticide spray", "fungal infection", "crop disease", "plant disease", "bacterial blight",
            "పంట ఆరోగ్యం", "ఆకు తెగులు", "పసుపు రంగు", "పురుగుల దాడి", "కాండం తొలుచు",
            "aaku pasupu", "panta thegulu", "panta rog", "tegul", "yellowing"
        ],
        words: [
            "crop", "crops", "disease", "diseases", "pest", "pests", "insect", "insects", "bug",
            "worm", "worms", "larva", "fungus", "fungal", "blight", "wilt", "rust", "mildew",
            "rot", "spot", "spots", "yellow", "brown", "dry", "drying", "curling", "curl",
            "leaf", "leaves", "stem", "root", "flower", "flowering", "fruit", "seed", "seedling",
            "whitefly", "whiteflies", "aphid", "aphids", "thrips", "mite", "mites", "borer", "bollworm",
            "pesticide", "insecticide", "fungicide", "medicine", "spray", "treatment", "remedy",
            "organic", "neem", "fertilizer", "urea", "dap", "potash", "nitrogen", "zinc", "soil",
            "nutrient", "deficiency", "health", "damage", "dying", "infection",
            "పంట", "పంటలు", "ఆకు", "ఆకులు", "తెగులు", "తెగుళ్లు", "పురుగు", "పురుగులు",
            "మచ్చ", "మచ్చలు", "పసుపు", "తెల్లదోమ", "దోమ", "ముడత", "కుళ్ళు", "ఎరువు", "ఎరువులు",
            "మందు", "మందులు", "పిచికారీ", "వేరు", "కాండం", "పూత", "విత్తనం", "మట్టి", "రోగం",
            "panta", "aaku", "aakulu", "thegulu", "tegulu", "purugu", "purugulu", "pasupu",
            "telladoma", "mandu", "mandulu", "eruvu", "eruvulu", "pichikari", "vithanam", "rogam"
        ]
    },
    weather: {
        weight: 1,
        phrases: [
            "will it rain", "rain forecast", "next 3 days", "weather report", "weather forecast",
            "heavy rain", "light rain", "wind speed", "heat wave", "safe to spray", "spray tomorrow",
            "when to irrigate", "monsoon update", "today weather", "tomorrow weather",
            "వర్షం పడుతుందా", "వాతావరణ సమాచారం", "వడగాలులు", "గాలి వేగం",
            "varsham padutunda", "varsham paduthunda", "repu varsham", "today rain"
        ],
        words: [
            "weather", "rain", "rains", "raining", "rainfall", "shower", "showers", "drizzle",
            "storm", "storms", "cyclone", "monsoon", "cloud", "clouds", "cloudy", "sun", "sunny",
            "heat", "heatwave", "hot", "cold", "cool", "temperature", "temp", "humidity", "humid",
            "wind", "winds", "windy", "forecast", "climate", "drought", "flood", "hail", "hailstorm",
            "fog", "dew", "irrigation", "irrigate", "watering",
            "వాతావరణం", "వర్షం", "వర్షాలు", "వర్షపాతం", "ఎండ", "వేడి", "వడగాలి", "గాలి",
            "తుఫాను", "మేఘాలు", "ఉష్ణోగ్రత", "తేమ", "చలి", "మంచు", "నీటిపారుదల", "కరువు", "వరద",
            "varsham", "varshalu", "vatavaranam", "vaathavaranam", "enda", "gaali", "tuphanu",
            "thuphanu", "meghalu", "neeti", "chali", "vedi"
        ]
    },
    gov_schemes: {
        weight: 1.05,
        phrases: [
            "government scheme", "government schemes", "gov scheme", "new scheme", "scheme announcement",
            "pm kisan", "pm-kisan", "rythu bharosa", "raithu bharosa", "rythu bandhu", "raithu bandhu",
            "crop insurance", "pmfby", "kisan credit card", "solar pump", "drip irrigation subsidy",
            "soil health card", "loan waiver", "e-kyc", "ekyc", "installment status", "how to apply",
            "farmer scheme", "welfare scheme", "equipment subsidy", "tractor subsidy",
            "ప్రభుత్వ పథకాలు", "ప్రభుత్వ పథకం", "కొత్త పథకం", "కొత్త పథకాల ప్రకటన", "రైతు భరోసా",
            "రైతు బంధు", "పంట బీమా", "సబ్సిడీ", "రుణమాఫీ", "అర్హత", "దరఖాస్తు",
            "prabhutva pathakam", "prabhutva pathakalu", "kotta pathakam", "rythu bharosa", "panta bima"
        ],
        words: [
            "scheme", "schemes", "government", "govt", "gov", "subsidy", "subsidies", "pmkisan",
            "kisan", "pmfby", "insurance", "bharosa", "bandhu", "yojana", "kcc", "loan", "waiver",
            "benefit", "benefits", "installment", "eligibility", "eligible", "document", "documents",
            "apply", "application", "registration", "register", "portal", "deadline", "announcement",
            "announcements", "pension", "mandhan", "solar", "drip", "tractor", "grant", "welfare",
            "ekyc", "kyc", "aadhaar", "aadhar", "status", "money", "fund", "assistance",
            "ప్రభుత్వ", "పథకం", "పథకాలు", "సబ్సిడీ", "సబ్సిడీలు", "బీమా", "భరోసా", "బంధు",
            "రుణం", "రుణమాఫీ", "అర్హత", "దరఖాస్తు", "నమోదు", "ప్రకటన", "పత్రాలు", "డబ్బులు",
            "విడత", "పెన్షన్", "యంత్రం", "ట్రాక్టర్", "కిసాన్", "పథకాన్ని",
            "pathakam", "pathakalu", "prabhutva", "prabhutvam", "subsidy", "bima", "beema",
            "bharosa", "bandhu", "runam", "runamafi", "arha", "dharakhasthu", "yojana", "kisan"
        ]
    },
    market_prices: {
        weight: 1.05,
        phrases: [
            "market price", "market prices", "mandi price", "mandi rate", "mandi rates",
            "today rate", "today price", "current price", "support price", "minimum support price",
            "selling price", "best market", "where to sell", "when to sell", "per quintal", "per kg",
            "మార్కెట్ ధర", "మార్కెట్ ధరలు", "మండి ధర", "మండి రేటు", "కనీస మద్దతు ధర",
            "ఈరోజు ధర", "cotton rate", "paddy rate", "chilli rate", "maize rate", "turmeric rate",
            "market dhara", "mandi dhara", "eeroju dhara", "ivala dhara"
        ],
        words: [
            "price", "prices", "rate", "rates", "cost", "value", "mandi", "market", "markets",
            "msp", "sell", "selling", "sale", "buy", "buyer", "buyers", "quintal", "tonne", "ton",
            "kilo", "kg", "rupees", "rs", "profit", "trend", "trends", "auction", "yard",
            "agmarknet", "enam", "warangal", "guntur", "khammam", "hyderabad", "nizamabad",
            "kurnool", "vijayawada", "karimnagar", "adilabad", "nanded", "bellary", "raichur",
            "ధర", "ధరలు", "మార్కెట్", "మండి", "రేటు", "రేట్లు", "అమ్మకం", "అమ్మడం",
            "కొనుగోలు", "క్వింటాల్", "మద్దతు", "లాభం", "రూపాయలు", "బజార్", "ధర ఎంత",
            "dhara", "dharalu", "retu", "retlu", "mandi", "market", "bazar", "bazaar",
            "ammakam", "ammali", "quintal", "rupayalu", "msp"
        ]
    }
};

const EXIT_PATTERNS = [
    /\b(end call|stop call|hang up|goodbye|bye bye|bye|quit|exit|disconnect|no more questions|that's all|thats all|nothing else|thank you bye)\b/i,
    /(కాల్ ముగించండి|కాల్ కట్|ఆపండి|వీడ్కోలు|వెళ్తున్నా|సరే వెళ్ళండి|చాలు|అంతే)/
];

const GREETING_ONLY_PATTERNS = [
    /^(hi|hello|hey|namaste|namaskaram|good morning|good afternoon|good evening|vanakkam|హలో|నమస్కారం|నమస్తే)[\s!.,?]*$/i
];

const REPEAT_OR_HELP_PATTERNS = [
    /\b(help|what can you do|menu|options|repeat|say again|didn't understand|pardon|sahayam)\b/i,
    /(సహాయం|ఏం చేయగలవు|మళ్ళీ చెప్పండి|ఇంకోసారి|అర్థం కాలేదు)/
];

const FOLLOWUP_HINT_RE = /\b(more|also|again|what about|how much|how many|tomorrow|today|next|this|that|it|they|medicine|dose|dosage|organic|chemical|documents|apply|where|when|why|check|compare|status|cost|details|explain|inka|inkaa|malli|mari|adhe|adi|ela|eppudu|ekkada|entha|details)\b|(మరి|ఇంకా|మళ్ళీ|ఎంత|ఎప్పుడు|ఎక్కడ|ఎలా|వివరాలు|అది|దాని)/i;

// Location extractor for Weather Agent (common Indian agricultural districts/cities)
const KNOWN_LOCATIONS = {
    warangal: { name: "Warangal", te: "వరంగల్", lat: 17.9784, lon: 79.5941 },
    hyderabad: { name: "Hyderabad", te: "హైదరాబాద్", lat: 17.385, lon: 78.4867 },
    khammam: { name: "Khammam", te: "ఖమ్మం", lat: 17.2473, lon: 80.1514 },
    nizamabad: { name: "Nizamabad", te: "నిజామాబాద్", lat: 18.6725, lon: 78.0941 },
    karimnagar: { name: "Karimnagar", te: "కరీంనగర్", lat: 18.4386, lon: 79.1288 },
    nalgonda: { name: "Nalgonda", te: "నల్గొండ", lat: 17.0575, lon: 79.2684 },
    adilabad: { name: "Adilabad", te: "ఆదిలాబాద్", lat: 19.6641, lon: 78.532 },
    mahabubnagar: { name: "Mahabubnagar", te: "మహబూబ్‌నగర్", lat: 16.7488, lon: 78.0035 },
    guntur: { name: "Guntur", te: "గుంటూరు", lat: 16.3067, lon: 80.4365 },
    vijayawada: { name: "Vijayawada", te: "విజయవాడ", lat: 16.5062, lon: 80.648 },
    kurnool: { name: "Kurnool", te: "కర్నూలు", lat: 15.8281, lon: 78.0373 },
    tirupati: { name: "Tirupati", te: "తిరుపతి", lat: 13.6288, lon: 79.4192 },
    visakhapatnam: { name: "Visakhapatnam", te: "విశాఖపట్నం", lat: 17.6868, lon: 83.2185 },
    nellore: { name: "Nellore", te: "నెల్లూరు", lat: 14.4426, lon: 79.9865 },
    anantapur: { name: "Anantapur", te: "అనంతపురం", lat: 14.6819, lon: 77.6006 },
    rajahmundry: { name: "Rajahmundry", te: "రాజమండ్రి", lat: 17.0005, lon: 81.804 },
    pune: { name: "Pune", te: "పుణె", lat: 18.5204, lon: 73.8567 },
    nagpur: { name: "Nagpur", te: "నాగ్‌పూర్", lat: 21.1458, lon: 79.0882 },
    nashik: { name: "Nashik", te: "నాసిక్", lat: 19.9975, lon: 73.7898 },
    bengaluru: { name: "Bengaluru", te: "బెంగళూరు", lat: 12.9716, lon: 77.5946 },
    chennai: { name: "Chennai", te: "చెన్నై", lat: 13.0827, lon: 80.2707 }
};

function findLocation(text) {
    const lower = String(text || "").toLowerCase();
    for (const [key, info] of Object.entries(KNOWN_LOCATIONS)) {
        if (lower.includes(key) || lower.includes(info.te)) {
            return info;
        }
    }
    return null;
}

function getLastRoutedAgent(history) {
    if (!Array.isArray(history)) return null;
    for (let i = history.length - 1; i >= 0; i -= 1) {
        const item = history[i];
        if (item && item.agentId && INTENT_KEYWORDS[item.agentId]) {
            return item.agentId;
        }
    }
    return null;
}

function classifyIntent(transcript, history) {
    const text = String(transcript || "").trim();
    const lower = text.toLowerCase();

    if (!text) {
        return { intent: "unclear", agentId: "orchestrator", confidence: 0, isFollowUp: false };
    }

    // Exit / End call intent
    if (EXIT_PATTERNS.some((re) => re.test(text))) {
        return { intent: "exit", agentId: "orchestrator", confidence: 0.95, isFollowUp: false };
    }

    // Pure greeting
    if (GREETING_ONLY_PATTERNS.some((re) => re.test(text))) {
        return { intent: "greeting", agentId: "orchestrator", confidence: 0.9, isFollowUp: false };
    }

    // Score all four specialized agents
    const tokens = lower.replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter(Boolean);
    const scores = { crop_health: 0, weather: 0, gov_schemes: 0, market_prices: 0 };

    for (const [agentId, cfg] of Object.entries(INTENT_KEYWORDS)) {
        let raw = 0;

        for (const phrase of cfg.phrases) {
            if (lower.includes(phrase.toLowerCase())) {
                raw += 3.0;
            }
        }

        for (const word of cfg.words) {
            const wLower = word.toLowerCase();
            if (TELUGU_SCRIPT_RE.test(wLower)) {
                if (lower.includes(wLower)) raw += 2.0;
            } else if (tokens.includes(wLower)) {
                raw += 1.6;
            }
        }

        // Disambiguate "cotton rate" / "paddy price" cleanly toward market_prices over crop_health
        scores[agentId] = raw * cfg.weight;
    }

    // Boost market_prices when crop name + price/rate/mandi words co-occur
    if (scores.market_prices > 0 && /(price|rate|mandi|msp|sell|quintal|ధర|రేటు|మండి|మార్కెట్|dhara|retu)/i.test(lower)) {
        scores.market_prices += 2.0;
    }

    // Boost gov_schemes when scheme / subsidy / insurance words appear strongly
    if (scores.gov_schemes > 0 && /(scheme|subsidy|insurance|bharosa|bandhu|kisan|pmfby|పథకం|సబ్సిడీ|బీమా|భరోసా|pathakam)/i.test(lower)) {
        scores.gov_schemes += 2.0;
    }

    // Boost weather when rain / forecast / spray-timing words appear
    if (/(will it rain|rain today|rain tomorrow|rainfall|weather|forecast|వర్షం పడుతుందా|వాతావరణం|varsham)/i.test(lower)) {
        scores.weather += 2.2;
    }

    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const [topAgent, topScore] = ranked[0];
    const [, secondScore] = ranked[1];

    if (topScore >= 1.5) {
        const confidence = Math.min(0.98, 0.55 + (topScore - secondScore) * 0.12 + topScore * 0.04);
        return { intent: topAgent, agentId: topAgent, confidence: Number(confidence.toFixed(2)), isFollowUp: false };
    }

    // Help / repeat request
    if (REPEAT_OR_HELP_PATTERNS.some((re) => re.test(text))) {
        return { intent: "help", agentId: "orchestrator", confidence: 0.85, isFollowUp: false };
    }

    // Follow-up context routing: reuse last specialized agent for short follow-up questions
    const lastAgent = getLastRoutedAgent(history);
    if (lastAgent && FOLLOWUP_HINT_RE.test(text) && tokens.length <= 12) {
        return { intent: lastAgent, agentId: lastAgent, confidence: 0.65, isFollowUp: true };
    }

    return { intent: "unclear", agentId: "orchestrator", confidence: 0.2, isFollowUp: false };
}

/* ---------- Optional Live Weather Fetch (Open-Meteo, No API Key Required) ---------- */
async function fetchLiveWeather(location) {
    if (!location) return null;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
        const url =
            `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}` +
            "&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m" +
            "&daily=precipitation_probability_max,temperature_2m_max,temperature_2m_min" +
            "&timezone=Asia%2FKolkata&forecast_days=3";
        const resp = await fetch(url, { signal: controller.signal });
        if (!resp.ok) return null;
        const data = await resp.json();
        if (!data || !data.current || !data.daily) return null;
        return {
            location,
            tempC: Math.round(data.current.temperature_2m),
            humidity: Math.round(data.current.relative_humidity_2m),
            windKmh: Math.round(data.current.wind_speed_10m),
            rainProbToday: data.daily.precipitation_probability_max?.[0] ?? null,
            rainProbTomorrow: data.daily.precipitation_probability_max?.[1] ?? null,
            maxTempToday: Math.round(data.daily.temperature_2m_max?.[0] ?? data.current.temperature_2m),
            minTempToday: Math.round(data.daily.temperature_2m_min?.[0] ?? data.current.temperature_2m)
        };
    } catch {
        return null;
    } finally {
        clearTimeout(timeout);
    }
}

/* ---------- Optional Secure Gemini LLM Enhancement (Backend Only) ---------- */
const AGENT_SYSTEM_PROMPTS = {
    crop_health:
        "You are the Crop Health Agent inside RAITHU SANKALP AI, a friendly voice assistant for Indian farmers. Give clear, safe, practical advice on crop diseases, pests, yellowing leaves, nutrients, and organic/recommended treatments. Keep answers concise (2 to 4 short spoken sentences, no markdown bullets, no asterisks). Remind farmers to check label dosage and consult local agriculture officers for severe outbreaks.",
    weather:
        "You are the Weather Agent inside RAITHU SANKALP AI, a friendly voice assistant for Indian farmers. Advise on rain, spraying timing, wind, heatwaves, and irrigation. Keep answers concise (2 to 4 short spoken sentences, no markdown bullets). Never invent live weather numbers unless explicitly supplied in context.",
    gov_schemes:
        "You are the Government Schemes Agent inside RAITHU SANKALP AI, a friendly voice assistant for Indian farmers. Help with PM-KISAN, Rythu Bharosa, PMFBY crop insurance, Kisan Credit Card, solar pump/drip subsidies, documents, and new scheme announcements. Keep answers concise (2 to 4 short spoken sentences, no markdown bullets). Advise confirming current deadlines at the local Rythu Vedika / CSC or official government portal.",
    market_prices:
        "You are the Market Prices Agent inside RAITHU SANKALP AI, a friendly voice assistant for Indian farmers. Discuss mandi selling strategies, MSP benchmarks, grading, and moisture checks. Keep answers concise (2 to 4 short spoken sentences, no markdown bullets). NEVER fabricate today's exact live mandi price numbers; honestly guide the farmer to verify today's rate on e-NAM or Agmarknet."
};

async function callGeminiIfConfigured(
    agentId,
    transcript,
    lang,
    history,
    extraContext,
    outputLanguage
) {
    if (!GEMINI_API_KEY) return null;

    const selectedOutputLanguage = normalizeOutputLanguage(outputLanguage || lang);
    const langInstruction = selectedOutputLanguage === "te"
        ? "Selected output language: Telugu. Reply entirely in fluent, natural conversational Telugu using native Telugu script that farmers in Andhra Pradesh and Telangana understand. Do not switch to English or mix English sentences into the reply. Keep only unavoidable official names or standard abbreviations. End with a short follow-up question in Telugu."
        : selectedOutputLanguage === "tenglish"
        ? "Selected output language: Tenglish. Reply in natural Telugu wording and grammar, but write every Telugu word using the Latin alphabet. Do not write Telugu-script characters and do not translate the answer into English. Keep only unavoidable official names or standard abbreviations in English. Include natural Telugu forms such as 'meeku', 'panta', or 'cheppandi' where appropriate, and end with a short follow-up question in Tenglish."
        : "Selected output language: English. Reply entirely in clear, natural English that an Indian farmer can easily understand. Do not switch to Telugu or include Telugu sentences. End with a short follow-up question in English.";

    const recentTurns = Array.isArray(history)
        ? history
            .slice(-6)
            .filter((h) => h && h.text)
            .map((h) => `${h.role === "user" ? "Farmer" : "Assistant"}: ${String(h.text).slice(0, 260)}`)
            .join("\n")
        : "";

    const promptParts = [
        AGENT_SYSTEM_PROMPTS[agentId] || AGENT_SYSTEM_PROMPTS.crop_health,
        langInstruction,
        extraContext ? `Verified context: ${extraContext}` : "",
        recentTurns ? `Recent conversation:\n${recentTurns}` : "",
        `Farmer just said: "${transcript}"`
    ].filter(Boolean);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            GEMINI_MODEL
        )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

        const resp = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: promptParts.join("\n\n") }] }],
                generationConfig: {
                    temperature: 0.4,
                    maxOutputTokens: 220
                }
            })
        });

        if (!resp.ok) {
            console.warn(
                "[RAITHU Gemini] API returned HTTP " + resp.status + "; using built-in response."
            );
            return null;
        }
        const data = await resp.json();
        const candidateText = data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || "")
            .join(" ")
            .replace(/[*#_`]+/g, "")
            .replace(/\s+/g, " ")
            .trim();

        if (!candidateText || !replyMatchesLanguage(candidateText, selectedOutputLanguage)) {
            console.warn("[RAITHU Gemini] Reply did not match the requested language; using built-in response.");
            return null;
        }
        return candidateText;
    } catch (err) {
        console.warn(
            "[RAITHU Gemini] Request failed (" +
                (err && err.name ? err.name : "unknown error") +
                "); using built-in response."
        );
        return null;
    } finally {
        clearTimeout(timeout);
    }
}

/* ---------- Four Specialized Agent Handlers ---------- */
async function handleCropHealthAgent({ transcript, lang, history, outputLanguage }) {
    const lower = transcript.toLowerCase();

    const llmReply = await callGeminiIfConfigured(
        "crop_health",
        transcript,
        lang,
        history,
        undefined,
        outputLanguage
    );
    if (llmReply) return { text: llmReply, usedLlm: true };

    // Rich bilingual domain fallback (always helpful, safe, voice-friendly)
    const isYellow = /(yellow|పసుపు|pasupu)/i.test(lower);
    const isWhitefly = /(whitefly|whiteflies|తెల్లదోమ|telladoma|aphid|thrips)/i.test(lower);
    const isBlightOrSpot = /(blight|spot|fungus|మచ్చ|మచ్చలు|తెగులు|thegulu|tegulu)/i.test(lower);
    const isPaddy = /(paddy|rice|వరి|vari)/i.test(lower);
    const isCotton = /(cotton|పత్తి|patti)/i.test(lower);
    const isChilli = /(chilli|chili|tomato|మిరప|టమాటా|mirchi)/i.test(lower);

    if (lang === "te") {
        if (isWhitefly) {
            return {
                text: "తెల్లదోమ లేదా రసం పీల్చే పురుగుల నియంత్రణ కోసం ముందుగా ఎకరాకు పసుపు జిగురు అట్టలు 6 నుండి 8 వరకు పెట్టండి. వేప నూనె ద్రావణాన్ని ఉదయం లేదా సాయంత్రం చల్లటి వేళల్లో పిచికారీ చేయడం సురక్షితంగా ఉంటుంది. పురుగు తీవ్రత ఎక్కువగా ఉంటే మీ సమీప వ్యవసాయ అధికారిని సంప్రదించి సిఫార్సు చేసిన మందును వాడండి. మీది ఏ పంట మరియు ఎంత వయసులో ఉంది?",
                usedLlm: false
            };
        }
        if (isYellow && isPaddy) {
            return {
                text: "వరి ఆకులు పసుపు రంగులోకి మారడానికి సాధారణంగా నత్రజని లోపం, ఇనుము లోపం లేదా నీటి నిల్వ సమస్య కారణం కావచ్చు. ముందుగా పొలంలో అధిక నీటిని తీసివేసి, కొత్త ఆకులా పాత ఆకులా పసుపుగా మారుతున్నాయో గమనించండి. యూరియాను ఒకేసారి కాకుండా విడతలుగా వేయండి, అవసరమైతే జింక్ లేదా సూక్ష్మ పోషకాల పిచికారీ గురించి స్థానిక వ్యవసాయ అధికారిని అడగండి. ఆకులపై మచ్చలు కూడా కనిపిస్తున్నాయా?",
                usedLlm: false
            };
        }
        if (isYellow) {
            return {
                text: "ఆకులు పసుపు రంగులోకి మారడం పోషకాల లోపం, ఎక్కువ నీరు లేదా వేరు తెగులు వల్ల కావచ్చు. ముందుగా నేలలో తేమను పరిశీలించి, కింది ఆకులా లేక పై కొత్త ఆకులా పసుపుగా ఉన్నాయో చూడండి. పాత ఆకులు అయితే నత్రజని లోపం కావచ్చు, కొత్త ఆకులు అయితే ఇనుము లేదా జింక్ లోపం కావచ్చు. మీది ఏ పంటలో ఈ సమస్య ఉంది?",
                usedLlm: false
            };
        }
        if (isBlightOrSpot || isChilli) {
            return {
                text: "ఆకు మచ్చలు లేదా తెగులు వ్యాపించకుండా ఉండటానికి బాగా దెబ్బతిన్న ఆకులను తొలగించి, మొక్కల మధ్య గాలి ఆడేలా చూడండి. సాయంత్రం సమయంలో నీటిని ఆకులపై తడపకుండా వేరు దగ్గరే ఇవ్వండి. ముందు జాగ్రత్తగా వేప ఆధారిత పిచికారీ వాడవచ్చు, కానీ తీవ్రమైన ఫంగల్ తెగులుకు స్థానిక రైతు వేదిక లేదా వ్యవసాయ అధికారి సిఫార్సు చేసిన ఫంగిసైడ్ వాడటం మంచిది. మచ్చలు ఏ రంగులో ఉన్నాయి?",
                usedLlm: false
            };
        }
        if (isCotton) {
            return {
                text: "పత్తి పంటలో ఆరోగ్యంగా ఉంచడానికి ప్రతి వారం ఆకుల కింది భాగాన్ని తనిఖీ చేసి రసం పీల్చే పురుగులు లేదా కాయతొలుచు పురుగు ఉన్నాయేమో చూడండి. పొలంలో ఫెరోమోన్ ట్రాప్‌లు మరియు పసుపు జిగురు అట్టలు వాడితే పురుగుల ఉధృతిని ముందే గుర్తించవచ్చు. మీ పత్తి మొక్కలలో ఏ లక్షణాలు కనిపిస్తున్నాయి?",
                usedLlm: false
            };
        }
        return {
            text: "పంట ఆరోగ్యం గురించి నేను సహాయం చేయగలను. ఆకుల రంగు మారడం, మచ్చలు, వాడటం లేదా పురుగుల దాడి వంటి లక్షణాలు ఏమిటో చెప్పండి. పంట పేరు కూడా చెబితే, మీకు మరింత సరిగ్గా నివారణ సూచనలు ఇస్తాను.",
            usedLlm: false
        };
    }

    // English responses
    if (isWhitefly) {
        return {
            text: "To manage whiteflies and sucking pests, place 6 to 8 yellow sticky traps per acre and check the undersides of leaves regularly. A neem oil spray during early morning or evening hours is a safe first step. If infestation is severe, consult your local agriculture officer for the exact recommended dosage. Which crop is affected?",
            usedLlm: false
        };
    }
    if (isYellow && isPaddy) {
        return {
            text: "Yellowing paddy leaves are commonly caused by nitrogen deficiency, zinc or iron deficiency, or excess standing water. Drain stagnant water if needed and check whether older lower leaves or new upper leaves are turning yellow. Apply urea in split doses rather than all at once, and ask your local agriculture officer before spraying micronutrients. Are you seeing any brown spots on the leaves as well?",
            usedLlm: false
        };
    }
    if (isYellow) {
        return {
            text: "Yellowing leaves usually point to nutrient deficiency, overwatering, or early root stress. Check soil moisture first and notice whether older lower leaves or fresh top leaves are turning yellow. Lower leaf yellowing often suggests low nitrogen, while newer leaf yellowing can mean iron or zinc deficiency. Which crop are you growing?",
            usedLlm: false
        };
    }
    if (isBlightOrSpot || isChilli) {
        return {
            text: "To stop leaf spots or blight from spreading, remove heavily infected leaves and keep good airflow between plants. Avoid wetting foliage late in the evening and water near the roots instead. Preventive neem spray can help early, while serious fungal blight should be treated with a fungicide recommended by your local agriculture officer. What color are the spots?",
            usedLlm: false
        };
    }
    if (isCotton) {
        return {
            text: "For cotton crop health, inspect leaf undersides weekly for whiteflies, aphids, or bollworm eggs. Installing pheromone traps and yellow sticky traps helps detect pests early before heavy damage starts. What exact symptoms are you noticing on your cotton plants?",
            usedLlm: false
        };
    }
    return {
        text: "I can help with crop health and pest management. Please tell me your crop name and what symptoms you see — such as yellowing leaves, spots, wilting, or insects — so I can give more specific guidance.",
        usedLlm: false
    };
}

async function handleWeatherAgent({ transcript, lang, history, outputLanguage }) {
    const location = findLocation(transcript);
    const liveWeather = await fetchLiveWeather(location);

    let weatherContext = "";
    if (liveWeather) {
        weatherContext =
            `Live Open-Meteo data for ${liveWeather.location.name}: ` +
            `Current temp ${liveWeather.tempC}C, humidity ${liveWeather.humidity}%, wind ${liveWeather.windKmh} km/h, ` +
            `today max ${liveWeather.maxTempToday}C / min ${liveWeather.minTempToday}C, ` +
            `today rain chance ${liveWeather.rainProbToday ?? "unknown"}%, tomorrow rain chance ${liveWeather.rainProbTomorrow ?? "unknown"}%.`;
    }

    const llmReply = await callGeminiIfConfigured(
        "weather",
        transcript,
        lang,
        history,
        weatherContext,
        outputLanguage
    );
    if (llmReply) return { text: llmReply, usedLlm: true, liveWeather: Boolean(liveWeather) };

    const isSpray = /(spray|pesticide|పిచికారీ|pichikari)/i.test(transcript);
    const isIrrigation = /(irrigat|water|నీటిపారుదల|neeru|neeti)/i.test(transcript);

    if (liveWeather) {
        const locName = lang === "te" ? liveWeather.location.te : liveWeather.location.name;
        const rainToday = liveWeather.rainProbToday !== null ? liveWeather.rainProbToday : 0;
        const rainTomorrow = liveWeather.rainProbTomorrow !== null ? liveWeather.rainProbTomorrow : 0;
        const sprayAdviceTe =
            liveWeather.windKmh > 15 || rainToday >= 50
                ? "గాలి లేదా వర్షం అవకాశం ఉన్నందున ఈరోజు పిచికారీని వాయిదా వేయడం మంచిది."
                : "ప్రస్తుతం గాలి సాధారణంగా ఉంది, ఉదయం లేదా సాయంత్రం చల్లటి వేళల్లో పిచికారీ చేయవచ్చు.";
        const sprayAdviceEn =
            liveWeather.windKmh > 15 || rainToday >= 50
                ? "Because wind or rain chance is high, it is safer to delay spraying today."
                : "Wind is calm right now, so early morning or evening is a good window for spraying.";

        if (lang === "te") {
            return {
                text: `${locName} ప్రస్తుత వాతావరణం: ఉష్ణోగ్రత ${liveWeather.tempC} డిగ్రీలు, తేమ ${liveWeather.humidity} శాతం, గాలి వేగం గంటకు ${liveWeather.windKmh} కిలోమీటర్లు. ఈరోజు వర్షం అవకాశం ${rainToday} శాతం, రేపు ${rainTomorrow} శాతం ఉంది. ${sprayAdviceTe} ఇంకేదైనా ఊరి వాతావరణం తెలుసుకోవాలా?`,
                usedLlm: false,
                liveWeather: true
            };
        }
        return {
            text: `Current live weather for ${locName}: ${liveWeather.tempC} degrees Celsius, ${liveWeather.humidity} percent humidity, and wind at ${liveWeather.windKmh} km per hour. Rain chance is ${rainToday} percent today and ${rainTomorrow} percent tomorrow. ${sprayAdviceEn} Would you like to check another district?`,
            usedLlm: false,
            liveWeather: true
        };
    }

    // Honest non-fabricated fallback when no city was named or Open-Meteo is unreachable
    if (lang === "te") {
        if (isSpray) {
            return {
                text: "పిచికారీ చేయడానికి గాలి తక్కువగా ఉండి, వచ్చే 4 నుండి 6 గంటల్లో వర్షం లేని ఉదయం లేదా సాయంత్రం సమయం ఉత్తమం. మీ జిల్లా లేదా నగరం పేరు చెబితే నేను తాజా వాతావరణ వివరాలు చూసి చెబుతాను.",
                usedLlm: false
            };
        }
        if (isIrrigation) {
            return {
                text: "మీ ప్రాంతంలో వర్షం పడే అవకాశం ఉంటే నీటిపారుదలను ఒక రోజు వాయిదా వేయడం వల్ల నీరు మరియు ఖర్చు ఆదా అవుతాయి. ఖచ్చితమైన వర్షపాత సూచన కోసం మీ జిల్లా పేరు చెప్పండి.",
                usedLlm: false
            };
        }
        return {
            text: "వాతావరణం మరియు వర్షపాత వివరాలు చెప్పగలను. మీ జిల్లా లేదా సమీప నగరం పేరు — ఉదాహరణకు వరంగల్, గుంటూరు, కరీంనగర్ లేదా హైదరాబాద్ — చెబితే నేను తాజా సూచనలు చూస్తాను.",
            usedLlm: false
        };
    }

    if (isSpray) {
        return {
            text: "For safe spraying, choose early morning or late afternoon when wind speed is low and no rain is expected for at least 4 to 6 hours. Tell me your district or city name — like Warangal, Guntur, or Hyderabad — and I will check the live forecast.",
            usedLlm: false
        };
    }
    if (isIrrigation) {
        return {
            text: "If rainfall is expected within the next 24 hours, delaying irrigation helps save water and avoids waterlogging. Tell me your district or city name and I can check the live rain chance for you.",
            usedLlm: false
        };
    }
    return {
        text: "I can help with live weather, rainfall chances, spraying windows, and irrigation timing. Please tell me your district or nearby city name, such as Warangal, Guntur, Khammam, or Hyderabad.",
        usedLlm: false
    };
}

async function handleGovSchemesAgent({ transcript, lang, history, outputLanguage }) {
    const lower = transcript.toLowerCase();

    const llmReply = await callGeminiIfConfigured(
        "gov_schemes",
        transcript,
        lang,
        history,
        undefined,
        outputLanguage
    );
    if (llmReply) return { text: llmReply, usedLlm: true };

    const isPmKisan = /(pm[- ]?kisan|pmkisan|installment|విడత|కిసాన్)/i.test(lower);
    const isInsurance = /(insurance|pmfby|bima|beema|బీమా)/i.test(lower);
    const isRythu = /(rythu|raithu|bharosa|bandhu|భరోసా|బంధు)/i.test(lower);
    const isSubsidy = /(solar|drip|tractor|equipment|subsidy|సబ్సిడీ|సోలార్|డ్రిప్|ట్రాక్టర్)/i.test(lower);
    const isNewScheme = /(new scheme|announcement|latest|కొత్త పథకం|కొత్త పథకాలు|ప్రకటన|kotta)/i.test(lower);

    if (lang === "te") {
        if (isPmKisan) {
            return {
                text: "PM-KISAN కింద అర్హులైన రైతు కుటుంబాలకు ఏడాదికి మూడు విడతల్లో ఆర్థిక సహాయం అందుతుంది. మీ విడత స్థితిని అధికారిక pmkisan.gov.in పోర్టల్‌లో ఆధార్ లేదా రిజిస్ట్రేషన్ నంబర్‌తో చెక్ చేయవచ్చు. e-KYC మరియు బ్యాంక్ ఆధార్ సీడింగ్ పూర్తయిందో లేదో తప్పకుండా చూసుకోండి. కొత్త దరఖాస్తు వివరాల కోసం కూడా అడగవచ్చు.",
                usedLlm: false
            };
        }
        if (isInsurance) {
            return {
                text: "PMFBY పంట బీమా పథకం ప్రకృతి వైపరీత్యాలు, తెగుళ్లు లేదా వర్షాభావంతో జరిగే పంట నష్టానికి రక్షణ కల్పిస్తుంది. దరఖాస్తు కోసం ఆధార్ కార్డ్, భూమి పాస్‌బుక్ లేదా కౌలు పత్రం, బ్యాంక్ ఖాతా వివరాలు మరియు విత్తనం వేసిన ధృవీకరణ అవసరం. గడువు తేదీలోగా మీ సమీప బ్యాంక్, CSC కేంద్రం లేదా రైతు వేదికలో నమోదు చేసుకోండి.",
                usedLlm: false
            };
        }
        if (isRythu) {
            return {
                text: "రైతు భరోసా మరియు రాష్ట్ర రైతు పెట్టుబడి సహాయ పథకాల ద్వారా పంట సాగు ఖర్చులకు ఆర్థిక సహాయం అందించబడుతుంది. అర్హత, భూమి రికార్డుల అప్‌డేట్ మరియు తాజా చెల్లింపుల స్థితిని మీ గ్రామ రైతు వేదిక లేదా మండల వ్యవసాయ అధికారి కార్యాలయంలో ధృవీకరించుకోవచ్చు. మీకు ఇంకా ఏ పథకం గురించి తెలుసుకోవాలి?",
                usedLlm: false
            };
        }
        if (isSubsidy) {
            return {
                text: "డ్రిప్ ఇరిగేషన్, సోలార్ పంపులు మరియు వ్యవసాయ యంత్రాలపై కేంద్ర, రాష్ట్ర ప్రభుత్వాలు సబ్సిడీలు అందిస్తున్నాయి. దీని కోసం ఆధార్, భూమి పత్రాలు, బ్యాంక్ ఖాతా వివరాలు సిద్ధంగా ఉంచి మీ సమీప హార్టికల్చర్ లేదా వ్యవసాయ శాఖ కార్యాలయంలో దరఖాస్తు చేసుకోవచ్చు. మీరు ఏ పరికరం గురించి అడుగుతున్నారు?",
                usedLlm: false
            };
        }
        if (isNewScheme) {
            return {
                text: "ప్రస్తుతం రైతులకు PM-KISAN, PMFBY పంట బీమా, కిసాన్ క్రెడిట్ కార్డ్, సోలార్ పంప్ మరియు డ్రిప్ ఇరిగేషన్ సబ్సిడీలతో పాటు రాష్ట్ర రైతు సంక్షేమ పథకాలు అందుబాటులో ఉన్నాయి. కొత్త పథకాల ప్రకటనలు మరియు తాజా గడువు తేదీలను ధృవీకరించడానికి మీ సమీప రైతు వేదిక లేదా అధికారిక ప్రభుత్వ పోర్టల్‌ను చూడండి. ఏ పథకం గురించి వివరాలు కావాలి?",
                usedLlm: false
            };
        }
        return {
            text: "ప్రభుత్వ పథకాలలో నేను PM-KISAN, రైతు భరోసా, పంట బీమా, కిసాన్ క్రెడిట్ కార్డ్ మరియు సోలార్ లేదా డ్రిప్ సబ్సిడీల గురించి సహాయం చేయగలను. మీకు ఏ పథకం లేదా కొత్త ప్రకటన గురించి వివరాలు కావాలి?",
            usedLlm: false
        };
    }

    // English responses
    if (isPmKisan) {
        return {
            text: "Under PM-KISAN, eligible farmer families receive financial support directly in three installments each year. You can check your installment status on the official pmkisan.gov.in portal using your Aadhaar or registration number. Please ensure your e-KYC and Aadhaar bank seeding are completed. Would you like to know about required documents?",
            usedLlm: false
        };
    }
    if (isInsurance) {
        return {
            text: "PMFBY crop insurance protects farmers against losses from natural calamities, pests, and weather damage. Keep your Aadhaar card, land passbook or lease proof, bank account details, and sowing certificate ready. Register before the seasonal cutoff date at your bank, CSC center, or local agriculture office.",
            usedLlm: false
        };
    }
    if (isRythu) {
        return {
            text: "State investment-support programs like Rythu Bharosa help cover seasonal cultivation expenses for eligible farmers. For the latest eligibility updates, land record verification, and payment announcements, check with your local Rythu Vedika or mandal agriculture office. Which detail would you like help with?",
            usedLlm: false
        };
    }
    if (isSubsidy) {
        return {
            text: "Central and state governments offer subsidies for drip irrigation, solar water pumps, and farm machinery. Keep your Aadhaar, land documents, and bank passbook ready, and apply through your district agriculture or horticulture office or official state portal. Which equipment subsidy are you interested in?",
            usedLlm: false
        };
    }
    if (isNewScheme) {
        return {
            text: "Key farmer programs include PM-KISAN, PMFBY crop insurance, Kisan Credit Card, solar pump and drip subsidies, and state welfare schemes. Because new announcements and cutoff dates update frequently, please confirm the latest active notifications at your local Rythu Vedika, CSC center, or official government portal. Which scheme should I explain first?",
            usedLlm: false
        };
    }
    return {
        text: "I can help with PM-KISAN, Rythu Bharosa, PMFBY crop insurance, Kisan Credit Card, and drip or solar pump subsidies. Which scheme or new announcement would you like to hear about?",
        usedLlm: false
    };
}

async function handleMarketPricesAgent({ transcript, lang, history, outputLanguage }) {
    const location = findLocation(transcript);
    const locText = location ? (lang === "te" ? location.te : location.name) : null;

    const llmReply = await callGeminiIfConfigured(
        "market_prices",
        transcript,
        lang,
        history,
        undefined,
        outputLanguage
    );
    if (llmReply) return { text: llmReply, usedLlm: true };

    // Never fabricate fake today's live mandi prices — be honest & practical!
    const cropEn = /(cotton|పత్తి|patti)/i.test(transcript)
        ? "cotton"
        : /(paddy|rice|వరి|vari)/i.test(transcript)
            ? "paddy"
            : /(chilli|chili|మిరప|mirchi)/i.test(transcript)
                ? "chilli"
                : /(maize|corn|మొక్కజొన్న)/i.test(transcript)
                    ? "maize"
                    : /(turmeric|పసుపు)/i.test(transcript)
                        ? "turmeric"
                        : null;

    const cropTeMap = {
        cotton: "పత్తి",
        paddy: "వరి",
        chilli: "మిరప",
        maize: "మొక్కజొన్న",
        turmeric: "పసుపు"
    };

    if (lang === "te") {
        const cropLabel = cropEn ? cropTeMap[cropEn] : "మీ పంట";
        const wherePhrase = locText ? `${locText} మార్కెట్‌లో ` : "మీ సమీప మార్కెట్‌లో ";
        return {
            text: `${wherePhrase}${cropLabel} నేటి ప్రత్యక్ష మండి ధర నాకు ప్రస్తుతం లైవ్‌గా కనెక్ట్ కాలేదు, కాబట్టి నేను తప్పుడు ధరను చెప్పను. ఖచ్చితమైన ఈరోజు ధరను అధికారిక e-NAM యాప్, Agmarknet వెబ్‌సైట్ లేదా మీ సమీప మార్కెట్ యార్డ్‌లో చెక్ చేయండి. అమ్మే ముందు పంటలో తేమ శాతం తక్కువగా ఉంచి నాణ్యత వారీగా గ్రేడింగ్ చేస్తే మంచి ధర వస్తుంది. మీరు ఇంకా ఏ పంట గురించి తెలుసుకోవాలి?`,
            usedLlm: false
        };
    }

    const cropLabelEn = cropEn || "your crop";
    const wherePhraseEn = locText ? `at ${locText} market ` : "at your nearby mandi ";
    return {
        text: `Live daily mandi rate feeds are not connected right now, so I will not guess today's exact price for ${cropLabelEn} ${wherePhraseEn}. Please check the verified rate on the official e-NAM portal, Agmarknet, or your local market yard notice board before selling. To get a better price, keep grain moisture low, grade your produce cleanly, and compare at least two nearby mandis. Would you like selling tips for a specific crop?`,
        usedLlm: false
    };
}

/* ---------- Central Orchestrator ---------- */
async function orchestrateMessage({ transcript, conversationHistory, outputLanguage }) {
    const cleanText = String(transcript || "").trim();
    const detectedLang = detectLanguage(cleanText);
    const selectedOutputLanguage = normalizeOutputLanguage(outputLanguage);
    const replyLang = selectedOutputLanguage === "en" ? "en" : "te";
    const speechLang = selectedOutputLanguage === "te" ? "te-IN" : "en-IN";
    const formatResponse = (response) => {
        const formatted = {
            ...response,
            outputLanguage: selectedOutputLanguage,
            speechLang,
            reply: selectedOutputLanguage === "tenglish"
                ? transliterateTeluguToLatin(response.reply)
                : response.reply
        };
        if (selectedOutputLanguage === "tenglish") {
            formatted.agentLabel = transliterateTeluguToLatin(formatted.agentLabel);
            formatted.agentShortLabel =
                transliterateTeluguToLatin(formatted.agentShortLabel);
        }
        return formatted;
    };
    const routing = classifyIntent(cleanText, conversationHistory);

    if (routing.intent === "exit") {
        return formatResponse({
            agentId: "orchestrator",
            agentLabel: AGENT_META.orchestrator.label[replyLang],
            agentShortLabel: AGENT_META.orchestrator.shortLabel[replyLang],
            intent: "exit",
            confidence: routing.confidence,
            language: detectedLang,
            usedLlm: false,
            shouldEndCall: true,
            reply:
                replyLang === "te"
                    ? "ధన్యవాదాలు రైతు మిత్రుడా! మీ పంటలు బాగా పండాలని కోరుకుంటున్నాను. ఎప్పుడైనా సహాయం కావాలంటే మళ్ళీ కాల్ చేయండి. నమస్కారం!"
                    : "Thank you for calling RAITHU SANKALP AI. Wishing you a healthy and profitable harvest. Call again anytime you need help!"
        });
    }

    if (routing.intent === "greeting" || routing.intent === "help") {
        return formatResponse({
            agentId: "orchestrator",
            agentLabel: AGENT_META.orchestrator.label[replyLang],
            agentShortLabel: AGENT_META.orchestrator.shortLabel[replyLang],
            intent: routing.intent,
            confidence: routing.confidence,
            language: detectedLang,
            usedLlm: false,
            shouldEndCall: false,
            reply:
                replyLang === "te"
                    ? "నమస్కారం! నేను మీకు పంట ఆరోగ్యం మరియు తెగుళ్లు, వాతావరణం మరియు వర్షపాతం, ప్రభుత్వ పథకాలు, మరియు మార్కెట్ ధరల గురించి సహాయం చేయగలను. మీకు ఏమి సహాయం కావాలి? మీ సమస్య చెప్పండి."
                    : "Namaste! I can help you with crop health and diseases, weather and rainfall, government schemes and announcements, and agricultural market prices. What help do you need today?"
        });
    }

    if (routing.intent === "unclear") {
        return formatResponse({
            agentId: "orchestrator",
            agentLabel: AGENT_META.orchestrator.label[replyLang],
            agentShortLabel: AGENT_META.orchestrator.shortLabel[replyLang],
            intent: "unclear",
            confidence: routing.confidence,
            language: detectedLang,
            usedLlm: false,
            shouldEndCall: false,
            needsClarification: true,
            reply:
                replyLang === "te"
                    ? "క్షమించండి, మీ సమస్య స్పష్టంగా అర్థం కాలేదు. దయచేసి మళ్ళీ ఒక్కసారి చెప్పగలరా? మీరు పంట ఆరోగ్యం, వాతావరణం, ప్రభుత్వ పథకాలు లేదా మార్కెట్ ధరల గురించి అడగవచ్చు."
                    : "Sorry, I did not catch that clearly. Could you please explain your question again? You can ask about crop health, weather, government schemes, or market prices."
        });
    }

    // Route to the selected specialized agent
    const agentPayload = {
        transcript: cleanText,
        lang: replyLang,
        history: conversationHistory,
        outputLanguage: selectedOutputLanguage
    };

    let result;
    switch (routing.agentId) {
        case "crop_health":
            result = await handleCropHealthAgent(agentPayload);
            break;
        case "weather":
            result = await handleWeatherAgent(agentPayload);
            break;
        case "gov_schemes":
            result = await handleGovSchemesAgent(agentPayload);
            break;
        case "market_prices":
            result = await handleMarketPricesAgent(agentPayload);
            break;
        default:
            result = {
                text:
                    replyLang === "te"
                        ? "దయచేసి మీ సమస్యను మళ్ళీ చెప్పండి."
                        : "Please explain your question again.",
                usedLlm: false
            };
    }

    const meta = AGENT_META[routing.agentId] || AGENT_META.orchestrator;
    return formatResponse({
        agentId: routing.agentId,
        agentLabel: meta.label[replyLang],
        agentLabelEn: meta.label.en,
        agentShortLabel: meta.shortLabel[replyLang],
        intent: routing.intent,
        confidence: routing.confidence,
        isFollowUp: routing.isFollowUp,
        language: detectedLang,
        usedLlm: Boolean(result.usedLlm),
        liveWeather: Boolean(result.liveWeather),
        shouldEndCall: false,
        reply: result.text
    });
}

/* ---------- API Routes ---------- */
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "RAITHU SANKALP AI Backend is running",
        orchestrator: "ready",
        llmConfigured: Boolean(GEMINI_API_KEY),
        neuralTtsConfigured: isAzureSpeechConfigured(),
        teluguTtsProvider: "gTTS",
        agents: ["crop_health", "weather", "gov_schemes", "market_prices"]
    });
});

app.post("/api/voice/synthesize", async (req, res) => {
    const body = req.body || {};
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const language = body.language === "te" || body.language === "en" ? body.language : null;

    if (!text || !language) {
        return res.status(400).json({
            status: "error",
            message: "Provide non-empty text and language 'te' or 'en'."
        });
    }

    if (text.length > 1200) {
        return res.status(413).json({
            status: "error",
            message: "Speech text is too long."
        });
    }

    const now = Date.now();
    const clientIp = req.ip || (req.socket && req.socket.remoteAddress) || "unknown";
    const requestTimes = (speechRequestWindows.get(clientIp) || []).filter(
        (timestamp) => now - timestamp < 60000
    );
    if (requestTimes.length >= 12) {
        const retryAfter = Math.max(1, Math.ceil((requestTimes[0] + 60000 - now) / 1000));
        res.set("Retry-After", String(retryAfter));
        return res.status(429).json({
            status: "error",
            message: "Speech request limit reached. Please try again shortly."
        });
    }
    requestTimes.push(now);
    speechRequestWindows.set(clientIp, requestTimes);
    if (speechRequestWindows.size > 1000) {
        speechRequestWindows.forEach((timestamps, ip) => {
            if (!timestamps.length || now - timestamps[timestamps.length - 1] >= 60000) {
                speechRequestWindows.delete(ip);
            }
        });
    }

    if (language === "te") {
        try {
            const audio = await synthesizeTeluguWithGTTS(text);
            res.set("Cache-Control", "no-store");
            res.type("audio/mpeg").send(audio);
        } catch (err) {
            const isTimeout = err && err.code === "GTTS_TIMEOUT";
            const isMissingPython = err && err.code === "GTTS_PYTHON_NOT_FOUND";
            const isMissingPackage = err && err.code === "GTTS_PACKAGE_NOT_INSTALLED";
            console.warn(
                "[RAITHU TTS] gTTS Telugu synthesis failed (" +
                    (err && err.code ? err.code : "unknown error") +
                    ")."
            );
            return res.status(
                isTimeout ? 504 : (isMissingPython || isMissingPackage) ? 503 : 502
            ).json({
                status: "error",
                code: err && err.code ? err.code.toLowerCase() : "gtts_failed",
                message: isMissingPython || isMissingPackage
                    ? "Python or gTTS is not installed. Install Python and run `python -m pip install -r requirements.txt`."
                    : isTimeout
                    ? "Telugu speech generation timed out. Check the backend internet connection."
                    : "Telugu speech generation failed. Check the backend internet connection and gTTS installation."
            });
        }
        return;
    }

    if (!isAzureSpeechConfigured()) {
        return res.status(503).json({
            status: "error",
            code: "neural_tts_not_configured",
            message: "Neural English speech synthesis is not configured."
        });
    }

    const voice = AZURE_SPEECH_VOICES[language];
    const ssml =
        `<speak version="1.0" xml:lang="${voice.locale}">` +
        `<voice name="${voice.name}"><prosody rate="-4%">${escapeXml(text)}</prosody></voice>` +
        "</speak>";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
        const speechResponse = await fetch(
            `https://${AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/ssml+xml",
                    "Ocp-Apim-Subscription-Key": AZURE_SPEECH_KEY,
                    "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3"
                },
                body: ssml,
                signal: controller.signal
            }
        );

        if (!speechResponse.ok) {
            const upstreamStatus = speechResponse.status;
            const errorCode = upstreamStatus === 401 || upstreamStatus === 403
                ? "azure_speech_auth_failed"
                : upstreamStatus === 400
                ? "azure_speech_request_rejected"
                : upstreamStatus === 429
                ? "azure_speech_rate_limited"
                : "azure_speech_failed";
            console.warn(
                "[RAITHU TTS] Azure Speech returned HTTP " + upstreamStatus + "."
            );
            return res.status(502).json({
                status: "error",
                code: errorCode,
                message: "Neural speech synthesis failed."
            });
        }

        const upstreamContentType = speechResponse.headers.get("content-type") || "";
        if (!upstreamContentType.toLowerCase().startsWith("audio/")) {
            console.warn("[RAITHU TTS] Azure Speech returned a non-audio response.");
            return res.status(502).json({
                status: "error",
                code: "azure_speech_invalid_audio",
                message: "Neural speech synthesis returned an invalid audio response."
            });
        }

        const audio = Buffer.from(await speechResponse.arrayBuffer());
        if (!audio.length) {
            return res.status(502).json({
                status: "error",
                message: "Neural speech synthesis returned empty audio."
            });
        }

        res.set("Cache-Control", "no-store");
        res.type("audio/mpeg").send(audio);
    } catch (err) {
        console.warn(
            "[RAITHU TTS] Azure Speech request failed (" +
                (err && err.name ? err.name : "unknown error") +
                ")."
        );
        return res.status(err && err.name === "AbortError" ? 504 : 502).json({
            status: "error",
            message: "Neural speech service is unavailable."
        });
    } finally {
        clearTimeout(timeout);
    }
});

app.get("/api/voice/greeting", (req, res) => {
    res.json({
        status: "success",
        ...getGreetingPayload(req.query.outputLanguage),
        agents: Object.values(AGENT_META).filter((a) => a.id !== "orchestrator")
    });
});

app.post("/api/voice/orchestrate", async (req, res) => {
    try {
        const body = req.body || {};
        const transcript = typeof body.transcript === "string" ? body.transcript.trim() : "";
        const outputLanguage = normalizeOutputLanguage(body.outputLanguage);
        const conversationHistory = Array.isArray(body.conversationHistory)
            ? body.conversationHistory.slice(-10)
            : [];

        if (!transcript) {
            return res.status(400).json({
                status: "error",
                message: "Please provide a spoken or typed question."
            });
        }

        if (transcript.length > 1000) {
            return res.status(400).json({
                status: "error",
                message: "Question is too long. Please keep it short and clear."
            });
        }

        const result = await orchestrateMessage({
            transcript,
            conversationHistory,
            outputLanguage
        });

        return res.json({
            status: "success",
            timestamp: new Date().toISOString(),
            ...result
        });
    } catch (err) {
        console.error("Voice orchestrator error:", err);
        return res.status(500).json({
            status: "error",
            message: "Unable to process your question right now. Please try again."
        });
    }
});

// Return clear JSON 404 for unknown API routes
app.use("/api", (req, res) => {
    return res.status(404).json({
        status: "error",
        message: "API endpoint not found: " + req.method + " " + req.originalUrl
    });
});

const PORT = Number(process.env.PORT) || 3000;

if (require.main === module) {
    const server = app.listen(PORT, (err) => {
        if (err) {
            if (err.code === "EADDRINUSE") {
                console.error(
                    "ERROR: Port " + PORT + " is already in use (likely an older server.js). Stop the old process and restart."
                );
            } else {
                console.error("ERROR: Failed to start backend:", err.message);
            }
            process.exit(1);
        }
        console.log("Backend running at http://localhost:" + PORT);
        console.log(
            "Voice Orchestrator ready (Gemini LLM: " + (GEMINI_API_KEY ? "enabled" : "built-in agricultural mode") + ")"
        );
    });

    server.on("error", (err) => {
        if (err.code === "EADDRINUSE") {
            console.error(
                "ERROR: Port " + PORT + " is already in use (likely an older server.js). Stop the old process and restart."
            );
        } else {
            console.error("Server error:", err.message);
        }
        process.exit(1);
    });
}

module.exports = {
    app,
    detectLanguage,
    normalizeOutputLanguage,
    transliterateTeluguToLatin,
    replyMatchesLanguage,
    getGreetingPayload,
    classifyIntent,
    orchestrateMessage,
    GREETING_PAYLOAD
};
