import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion as Motion, AnimatePresence, MotionConfig } from "framer-motion";
import { ShieldCheck, CheckCircle2, Pause, Play } from "lucide-react";
import { API_BASE } from "../utils/api";

const DEMO_TASKS = [
    { id: 1, title: "Review internship application", priority: "Urgent", color: "#FB7185" },
    { id: 2, title: "Attend team meeting at 4:30 PM", priority: "Medium", color: "#FBBF24" },
    { id: 3, title: "Complete daily coding practice", priority: "Low", color: "#34D399" },
];

export default function Login() {
    const [redirecting, setRedirecting] = useState(false);
    const [stage, setStage] = useState(0); // 0:Gmail, 1:Calendar, 2:WhatsApp, 3:AI, 4:Organise, 5:Complete
    const [paused, setPaused] = useState(false);
    const [parallax, setParallax] = useState({ x: 0, y: 0 });

    useEffect(() => {
        if (paused) return;
        const timer = setInterval(() => {
            if (document.visibilityState === "visible") {
                setStage((s) => (s + 1) % 6);
            }
        }, 3000);
        return () => clearInterval(timer);
    }, [paused]);

    const handleMouseMove = (e) => {
        const x = ((e.clientX / window.innerWidth) - 0.5) * 14;
        const y = ((e.clientY / window.innerHeight) - 0.5) * 14;
        setParallax({ x, y });
    };

    const handleGoogleLogin = () => {
        setRedirecting(true);
        window.location.href = `${API_BASE}/api/auth/google`;
    };

    return (
        <MotionConfig reducedMotion="user">
            <div className="login-cinematic" onMouseMove={handleMouseMove}>
                {/* Full-Screen Background Artwork */}
                <Motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6 }}
                    style={{
                        position: "absolute",
                        inset: 0,
                        backgroundImage: "url('/aevora-tech-hero.jpg')",
                        backgroundSize: "cover",
                        backgroundPosition: "85% center",
                        pointerEvents: "none",
                    }}
                />

                {/* Left-Weighted Scrim (keeps right side clear) */}
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        background:
                            "linear-gradient(90deg, #081426 0%, rgba(8,20,38,0.92) 34%, rgba(8,20,38,0.52) 62%, rgba(8,20,38,0.28) 100%)",
                        pointerEvents: "none",
                    }}
                />

                {/* Left 35-40%: Authentication */}
                <div className="login-auth-col">
                    <Motion.header
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25 }}
                        style={{ display: "flex", alignItems: "center", gap: "12px" }}
                    >
                        <svg width="34" height="34" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                            <path d="M32 8L10 56H20.5L32 29.5L43.5 56H54L32 8Z" fill="#F8FAFC" />
                            <circle cx="32" cy="46" r="5" fill="#3B82F6" />
                        </svg>
                        <span style={{ fontSize: "24px", fontWeight: 700, letterSpacing: "-0.03em", color: "#F8FAFC" }}>
                            aevora.
                        </span>
                    </Motion.header>

                    <Motion.main
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.08 }}
                        style={{ maxWidth: "400px", display: "flex", flexDirection: "column", gap: "22px" }}
                    >
                        <span style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.14em", color: "#93C5FD", textTransform: "uppercase" }}>
                            The Intelligent Workspace
                        </span>

                        <div>
                            <h1 style={{ fontSize: "clamp(36px, 4.2vw, 50px)", fontWeight: 700, letterSpacing: "-0.035em", lineHeight: 1.06, color: "#F8FAFC" }}>
                                Less noise.
                                <br />
                                <span style={{ color: "#3B82F6" }}>More clarity.</span>
                            </h1>
                            <p style={{ fontSize: "15px", color: "#B8C5D6", marginTop: "14px", lineHeight: 1.6 }}>
                                Gmail, Calendar, and WhatsApp—unified into one calm workspace powered by Aevora Intelligence.
                            </p>
                        </div>

                        <Motion.button
                            type="button"
                            className="btn-google"
                            onClick={handleGoogleLogin}
                            disabled={redirecting}
                            id="google-login-btn"
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.99 }}
                        >
                            <span className="btn-google-icon">
                                <img
                                    src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                                    alt="Google"
                                    width="18"
                                    height="18"
                                />
                            </span>
                            <span>{redirecting ? "Signing in to Aevora..." : "Continue with Google"}</span>
                            {redirecting && (
                                <Motion.span
                                    animate={{ rotate: 360 }}
                                    transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
                                    style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.35)", borderTopColor: "#FFFFFF", borderRadius: "50%", display: "inline-block" }}
                                />
                            )}
                        </Motion.button>

                        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#B8C5D6" }}>
                            <ShieldCheck size={14} color="#34D399" />
                            <span>Secure Google OAuth 2.0 · Zero password storage</span>
                        </div>
                    </Motion.main>

                    <footer style={{ display: "flex", gap: "20px", fontSize: "12px", color: "#B8C5D6" }}>
                        <span>© {new Date().getFullYear()} Aevora</span>
                        <Link to="/privacy" style={{ color: "#B8C5D6", textDecoration: "none" }}>Privacy Policy</Link>
                        <Link to="/terms" style={{ color: "#B8C5D6", textDecoration: "none" }}>Terms</Link>
                    </footer>
                </div>

                {/* Right 60-65%: Interactive AI Ecosystem */}
                <div className="login-eco-col">
                    <div className="eco-stage">
                        {/* SVG Connection Paths */}
                        <svg
                            viewBox="0 0 620 320"
                            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "320px", pointerEvents: "none" }}
                            aria-hidden="true"
                        >
                            <path d="M125 80 Q 210 120 310 165" stroke={stage === 0 || stage === 3 ? "#3B82F6" : "rgba(147,197,253,0.28)"} strokeWidth="1.5" strokeDasharray="4 5" fill="none" />
                            <path d="M495 80 Q 410 120 310 165" stroke={stage === 1 || stage === 3 ? "#3B82F6" : "rgba(147,197,253,0.28)"} strokeWidth="1.5" strokeDasharray="4 5" fill="none" />
                            <path d="M495 190 Q 400 180 310 165" stroke={stage === 2 || stage === 3 ? "#34D399" : "rgba(147,197,253,0.28)"} strokeWidth="1.5" strokeDasharray="4 5" fill="none" />
                            <path d="M310 210 L 310 295" stroke={stage >= 4 ? "#34D399" : "rgba(147,197,253,0.28)"} strokeWidth="1.5" strokeDasharray="4 5" fill="none" />
                        </svg>

                        {/* Gmail Module — Upper Left */}
                        <Motion.div
                            className={`eco-node ${stage === 0 ? "active" : ""}`}
                            style={{ top: 18, left: 12 }}
                            animate={{ y: stage === 0 ? -3 : 0 }}
                            transition={{ duration: 0.25 }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "12px", fontWeight: 600 }}>
                                <svg width="14" height="14" viewBox="0 0 24 24"><path fill="#EA4335" d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" /></svg>
                                <span>Gmail</span>
                            </div>
                            <div style={{ fontSize: "11px", color: "#B8C5D6", marginTop: 4 }}>Important email detected</div>
                            <div style={{ fontSize: "11px", color: "#93C5FD" }}>Internship application deadline</div>
                        </Motion.div>

                        {/* Google Calendar Module — Upper Right */}
                        <Motion.div
                            className={`eco-node ${stage === 1 ? "active" : ""}`}
                            style={{ top: 18, right: 12 }}
                            animate={{ y: stage === 1 ? -3 : 0 }}
                            transition={{ duration: 0.25 }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "12px", fontWeight: 600 }}>
                                <svg width="14" height="14" viewBox="0 0 24 24"><path fill="#4285F4" d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z" /><path fill="#34A853" d="M7 11h5v5H7z" /></svg>
                                <span>Google Calendar</span>
                            </div>
                            <div style={{ fontSize: "11px", color: "#B8C5D6", marginTop: 4 }}>Upcoming meeting</div>
                            <div style={{ fontSize: "11px", color: "#93C5FD" }}>4:30 PM</div>
                        </Motion.div>

                        {/* WhatsApp Module — Middle Right */}
                        <Motion.div
                            className={`eco-node ${stage === 2 ? "active" : ""}`}
                            style={{ top: 142, right: 12 }}
                            animate={{ y: stage === 2 ? -3 : 0 }}
                            transition={{ duration: 0.25 }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "12px", fontWeight: 600 }}>
                                <svg width="14" height="14" viewBox="0 0 24 24"><path fill="#25D366" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.81 14.12c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.91-1.26-4.81-4.2-4.96-4.39-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.51.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.45.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.15.48.22.55.34.07.12.07.7-.17 1.38z" /></svg>
                                <span>WhatsApp</span>
                            </div>
                            <div style={{ fontSize: "11px", color: "#B8C5D6", marginTop: 4 }}>Actionable message detected</div>
                            <div style={{ fontSize: "11px", color: "#34D399" }}>Meeting reminder</div>
                        </Motion.div>

                        {/* Central Aevora Intelligence Core */}
                        <Motion.div
                            animate={{ x: parallax.x, y: parallax.y }}
                            transition={{ type: "spring", stiffness: 120, damping: 20 }}
                            style={{ position: "relative", marginTop: "116px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}
                        >
                            <Motion.div
                                animate={{
                                    scale: stage === 3 ? [1, 1.08, 1] : [1, 1.03, 1],
                                    boxShadow: stage === 3
                                        ? "0 0 42px rgba(59, 130, 246, 0.55)"
                                        : "0 0 24px rgba(59, 130, 246, 0.25)",
                                }}
                                transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                                style={{
                                    width: 72,
                                    height: 72,
                                    borderRadius: "50%",
                                    background: "radial-gradient(circle at 35% 35%, #93C5FD, #10243D 72%)",
                                    border: "1px solid rgba(147, 197, 253, 0.45)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                <svg width="26" height="26" viewBox="0 0 64 64" fill="none">
                                    <path d="M32 8L10 56H20.5L32 29.5L43.5 56H54L32 8Z" fill="#F8FAFC" />
                                    <circle cx="32" cy="46" r="5" fill="#3B82F6" />
                                </svg>
                            </Motion.div>
                            <span style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.08em", color: "#93C5FD", textTransform: "uppercase" }}>
                                Aevora Intelligence
                            </span>
                        </Motion.div>

                        {/* Floating Aevora Daily Focus Preview */}
                        <Motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3 }}
                            style={{
                                width: "100%",
                                maxWidth: "440px",
                                background: "rgba(16, 36, 61, 0.88)",
                                backdropFilter: "blur(14px)",
                                border: "1px solid rgba(147, 197, 253, 0.22)",
                                borderRadius: "12px",
                                padding: "14px 16px",
                                boxShadow: "0 18px 40px rgba(8, 20, 38, 0.55)",
                                display: "flex",
                                flexDirection: "column",
                                gap: "10px",
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
                                <span style={{ fontWeight: 600, color: "#F8FAFC" }}>Aevora Daily Focus</span>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <span style={{ color: "#93C5FD", fontSize: "11px" }}>
                                        {stage === 5 ? "1 / 3 completed" : "Illustrative demo"}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setPaused((p) => !p)}
                                        aria-label={paused ? "Play demonstration" : "Pause demonstration"}
                                        style={{ background: "transparent", border: "none", color: "#B8C5D6", cursor: "pointer", display: "inline-flex" }}
                                    >
                                        {paused ? <Play size={13} /> : <Pause size={13} />}
                                    </button>
                                </div>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                {DEMO_TASKS.map((t, idx) => {
                                    const completed = stage === 5 && idx === 0;
                                    return (
                                        <div
                                            key={t.id}
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "space-between",
                                                padding: "7px 10px",
                                                borderRadius: "8px",
                                                background: "rgba(8, 20, 38, 0.55)",
                                                fontSize: "12px",
                                            }}
                                        >
                                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                                <CheckCircle2 size={14} color={completed ? "#34D399" : "#64748B"} />
                                                <span style={{ textDecoration: completed ? "line-through" : "none", color: completed ? "#94A3B8" : "#F8FAFC" }}>
                                                    {t.title}
                                                </span>
                                            </div>
                                            <span style={{ fontSize: "11px", fontWeight: 600, color: t.color }}>{t.priority}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </Motion.div>
                    </div>
                </div>
            </div>
        </MotionConfig>
    );
}
