const buckets = new Map();

export function securityHeaders(req, res, next) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
}

export function createRateLimiter({ windowMs = 60_000, max = 60, name = "default" } = {}) {
    return (req, res, next) => {
        const forwarded = req.headers["x-forwarded-for"];
        const identity = `${name}:${req.userId || (Array.isArray(forwarded) ? forwarded[0] : forwarded || req.ip)}`;
        const now = Date.now();
        const current = buckets.get(identity);

        if (!current || now - current.startedAt >= windowMs) {
            buckets.set(identity, { startedAt: now, count: 1 });
            return next();
        }

        current.count += 1;
        if (current.count > max) {
            res.setHeader("Retry-After", Math.ceil((windowMs - (now - current.startedAt)) / 1000));
            return res.status(429).json({ message: "Too many requests. Please try again later." });
        }
        next();
    };
}

export function validateTaskFields(body = {}, { partial = true } = {}) {
    const allowed = ["title", "description", "priority", "dueDate", "source", "status", "snoozedUntil"];
    const unknown = Object.keys(body).filter((key) => !allowed.includes(key));
    if (unknown.length) return `Unknown task fields: ${unknown.join(", ")}`;

    if (!partial && (!body.title || typeof body.title !== "string" || !body.title.trim())) {
        return "Title is required";
    }
    if (body.title !== undefined && (typeof body.title !== "string" || body.title.length > 200)) {
        return "Title must be a string of at most 200 characters";
    }
    if (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 5000)) {
        return "Description must be a string of at most 5000 characters";
    }
    if (body.priority !== undefined && !["urgent", "medium", "low"].includes(body.priority)) {
        return "Invalid priority";
    }
    if (body.status !== undefined && !["pending", "completed", "missed", "archived"].includes(body.status)) {
        return "Invalid status";
    }
    for (const field of ["dueDate", "snoozedUntil"]) {
        if (body[field] !== undefined && body[field] !== null && Number.isNaN(Date.parse(body[field]))) {
            return `${field} must be a valid date`;
        }
    }
    return null;
}
