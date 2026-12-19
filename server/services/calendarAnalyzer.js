const CATEGORY_RULES = [
    { category: "Internship Interviews", priority: "urgent", keywords: ["interview", "shortlisted", "hr round", "technical round"] },
    { category: "Examinations", priority: "urgent", keywords: ["exam", "examination", "midterm", "final", "test", "viva"] },
    { category: "Assignment Deadlines", priority: "urgent", keywords: ["assignment", "submission", "due", "deadline", "submit"] },
    { category: "College Meetings", priority: "urgent", keywords: ["meeting", "faculty", "hod", "mentor", "standup", "sync"] },
    { category: "Hackathons", priority: "medium", keywords: ["hackathon", "ideathon", "buildathon"] },
    { category: "Coding Contests", priority: "medium", keywords: ["contest", "codeforces", "leetcode", "codechef", "competition", "round"] },
    { category: "Career Activities", priority: "medium", keywords: ["internship", "career", "placement", "resume", "application", "workshop"] },
    { category: "Project Work", priority: "medium", keywords: ["project", "milestone", "sprint", "demo", "review"] },
    { category: "Certification Preparation", priority: "medium", keywords: ["certification", "certificate", "oracle", "aws", "course", "prep"] },
    { category: "College Classes", priority: "low", keywords: ["class", "lecture", "lab", "tutorial", "seminar"] },
    { category: "Personal Reminders", priority: "low", keywords: ["reminder", "personal", "call", "appointment", "birthday"] },
];

/**
 * Categorize a Google Calendar event and determine its priority.
 */
export function analyzeCalendarEvent(event) {
    const title = event.summary || "Calendar Event";
    const description = event.description || "";
    const location = event.location || "";
    const text = `${title} ${description}`.toLowerCase();

    const matched = CATEGORY_RULES.find((rule) =>
        rule.keywords.some((kw) => text.includes(kw))
    );

    const category = matched ? matched.category : "Other";
    let priority = matched ? matched.priority : "low";

    const startTime = new Date(event.start);
    const hoursDiff = (startTime - new Date()) / (1000 * 60 * 60);
    if (hoursDiff < 24 && priority !== "urgent") {
        priority = "urgent";
    } else if (hoursDiff < 72 && priority === "low") {
        priority = "medium";
    }

    const parts = [`[${category}]`];
    if (description) parts.push(description.slice(0, 180));
    if (location) parts.push(`Location: ${location}`);

    return {
        category,
        priority,
        description: parts.join(" • "),
    };
}
