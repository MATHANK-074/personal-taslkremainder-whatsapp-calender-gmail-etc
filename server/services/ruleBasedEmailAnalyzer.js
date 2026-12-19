const IMPORTANT_DOMAINS = [
    "kongu.edu",
    "codeforces.com",
    "github.com",
    "google.com",
    "oracle.com",
    "credly.com",
    "career-shaper.com",
    "kotak.com",
    "kotak.bank.in",
];

const NOISE_DOMAINS = [
    "instagram.com",
    "youtube.com",
    "email.openai.com",
    "team.mongodb.com",
    "render.com",
    "leetcode.com",
];

const NOISE_KEYWORDS = [
    "newsletter",
    "promotion",
    "discover",
    "suggested",
    "product update",
    "unsubscribe",
];

const HIGH_PRIORITY_KEYWORDS = [
    "interview",
    "offer letter",
    "offer",
    "shortlisted",
    "deadline",
    "due date",
    "last date",
    "expires",
    "exam",
    "examination",
    "urgent",
    "security alert",
    "payment failed",
    "failed payment",
];

const MEDIUM_PRIORITY_KEYWORDS = [
    "contest",
    "challenge",
    "competition",
    "hackathon",
    "register",
    "internship",
    "application",
    "recruiter",
    "certification",
    "registration",
    "assignment",
    "submission",
    "assessment",
    "meeting",
    "attend",
    "tomorrow",
    "reminder",
    "appointment",
    "submit",
    "scheduled",
];

const LOW_ACTION_KEYWORDS = [
    "payment",
    "transaction",
    "debit",
    "refund",
    "statement",
];

function extractDomain(from = "") {
    const match = from.toLowerCase().match(/@([a-z0-9.-]+)/);
    return match ? match[1] : "";
}

function hasAnyKeyword(text, keywords) {
    return keywords.some((kw) => text.includes(kw));
}

function formatDateYYYYMMDD(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function extractDueDate(text) {
    const now = new Date();
    const lower = text.toLowerCase();

    if (lower.includes("tomorrow")) {
        const d = new Date(now);
        d.setDate(d.getDate() + 1);
        return formatDateYYYYMMDD(d);
    }

    if (lower.includes("today")) {
        return formatDateYYYYMMDD(now);
    }

    const weekdayMap = {
        sunday: 0,
        monday: 1,
        tuesday: 2,
        wednesday: 3,
        thursday: 4,
        friday: 5,
        saturday: 6,
    };
    const nextDayMatch = lower.match(/\b(next|this)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
    if (nextDayMatch) {
        const targetDay = weekdayMap[nextDayMatch[2]];
        const d = new Date(now);
        let diff = (targetDay - d.getDay() + 7) % 7;
        if (diff === 0 || nextDayMatch[1] === "next") diff += 7;
        d.setDate(d.getDate() + diff);
        return formatDateYYYYMMDD(d);
    }

    // ISO: YYYY-MM-DD
    const isoMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
    if (isoMatch) return isoMatch[1];

    // DD/MM/YYYY or DD-MM-YYYY
    const dmyFull = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
    if (dmyFull) {
        const [, dd, mm, yyyy] = dmyFull;
        return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
    }

    // DD-MMM-YY or DD MMM YYYY (e.g., 15-Dec-26 or Dec 15, 2026)
    const months = {
        jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
        jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
    };
    const dMonY = lower.match(/\b(\d{1,2})[-\s](jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[-\s](\d{2,4})\b/);
    if (dMonY) {
        const dd = dMonY[1].padStart(2, "0");
        const mm = months[dMonY[2]];
        const yyyy = dMonY[3].length === 2 ? `20${dMonY[3]}` : dMonY[3];
        return `${yyyy}-${mm}-${dd}`;
    }

    const monDY = lower.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2}),?\s+(\d{4})\b/);
    if (monDY) {
        const mm = months[monDY[1]];
        const dd = monDY[2].padStart(2, "0");
        const yyyy = monDY[3];
        return `${yyyy}-${mm}-${dd}`;
    }

    return null;
}

/**
 * Rule-based email intelligence analyzer (0 MB, no API key required).
 */
export function analyzeEmailRuleBased(emailContent) {
    const subject = emailContent.subject || "";
    const from = emailContent.from || "";
    const snippet = emailContent.snippet || "";
    const combined = `${subject} ${snippet}`.toLowerCase();
    const domain = extractDomain(from);

    // Skip routine OTPs unless it's a security alert
    const isOtpOnly = /\botp\b|verification code|one-time password/.test(combined) && !combined.includes("security alert");
    if (isOtpOnly) {
        return { isActionable: false };
    }

    const isHigh = hasAnyKeyword(combined, HIGH_PRIORITY_KEYWORDS);
    const isMedium = hasAnyKeyword(combined, MEDIUM_PRIORITY_KEYWORDS);
    const isLowAction = hasAnyKeyword(combined, LOW_ACTION_KEYWORDS);
    const isImportantDomain = IMPORTANT_DOMAINS.some((d) => domain.endsWith(d));
    const isNoiseDomain = NOISE_DOMAINS.some((d) => domain.endsWith(d));
    const isNoise = hasAnyKeyword(combined, NOISE_KEYWORDS);

    if ((isNoiseDomain || isNoise) && !isHigh && !isMedium) {
        return { isActionable: false };
    }

    if (!isHigh && !isMedium && !isLowAction && !isImportantDomain) {
        return { isActionable: false };
    }

    const priority = isHigh ? "urgent" : isMedium ? "medium" : "low";
    const dueDate = extractDueDate(`${subject} ${snippet}`);

    return {
        isActionable: true,
        title: subject.slice(0, 100) || "Actionable Email",
        description: snippet.slice(0, 220) || `From: ${from}`,
        priority,
        dueDate,
    };
}
