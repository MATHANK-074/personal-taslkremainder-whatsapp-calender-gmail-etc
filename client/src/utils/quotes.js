const QUOTES = [
    "Small steps today. Extraordinary results tomorrow.",
    "Focus on progress, not perfection.",
    "Make time for what truly matters.",
    "Discipline today creates freedom tomorrow.",
    "Less distraction. More direction.",
    "A fresh week. A better you.",
    "Every focused hour is an investment in your future.",
    "Clarity precedes mastery.",
    "Do fewer things, with greater intention.",
    "Momentum is built one completed task at a time.",
    "Protect your attention like your most valuable asset.",
    "Start where you are. Use what you have. Do what you can.",
    "Simplicity is the ultimate sophistication.",
    "Consistency beats intensity over the long run.",
    "Plan your work, then work your plan.",
    "Calm minds produce their best work.",
    "Turn intention into action before the day slips away.",
    "One meaningful priority beats ten half-finished ones.",
    "Your future self will thank you for finishing today.",
    "Deep work is a superpower in a noisy world.",
    "Finish what you start.",
    "Energy flows where attention goes.",
    "Order in your workspace brings order to your mind.",
    "Today's effort is tomorrow's ease.",
    "Move with purpose, not just speed.",
    "Great days are built in the first focused hour.",
    "Eliminate the non-essential.",
    "Action cures anxiety.",
    "Keep your commitments to yourself.",
    "Quiet focus. Measurable impact.",
];

export function getDailyQuote(date = new Date()) {
    const key = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
    return QUOTES[key % QUOTES.length];
}
