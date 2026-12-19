import React from "react";
import { Link } from "react-router-dom";

export default function TermsOfService() {
    return (
        <div style={{ minHeight: "100vh", background: "#F7F8FA", color: "#172033", padding: "40px 20px" }}>
            <div style={{ maxWidth: "780px", margin: "0 auto", background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: "12px", padding: "36px" }}>
                <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "28px", borderBottom: "1px solid #E5E7EB", paddingBottom: "16px" }}>
                    <Link to="/" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none", color: "#172033" }}>
                        <img src="/aevora-logo.svg" alt="Aevora" width="28" height="28" />
                        <span style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "-0.03em" }}>aevora.</span>
                    </Link>
                    <Link to="/" style={{ fontSize: "13px", color: "#2563EB", textDecoration: "none", fontWeight: 500 }}>
                        Back to Home
                    </Link>
                </header>

                <h1 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", marginBottom: "8px" }}>Terms of Service</h1>
                <p style={{ fontSize: "13px", color: "#64748B", marginBottom: "24px" }}>
                    Effective Date: December 19, 2026 · Contact: <a href="mailto:mathankumark.28aid@gmail.com" style={{ color: "#2563EB" }}>mathankumark.28aid@gmail.com</a>
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "18px", fontSize: "14px", lineHeight: 1.7, color: "#334155" }}>
                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>1. Acceptance of Terms</h2>
                        <p>By accessing or using Aevora, you agree to be bound by these Terms of Service and our <Link to="/privacy" style={{ color: "#2563EB" }}>Privacy Policy</Link>.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>2. Description of Service</h2>
                        <p>Aevora is a personal productivity workspace that helps you organize tasks, deadlines, calendar events, and notifications.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>3. User Responsibilities</h2>
                        <p>You are responsible for maintaining the security of your Google account and for all activities that occur under your workspace session.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>4. Disclaimer</h2>
                        <p>Aevora is provided "as is" without warranties of any kind. Automated task extraction and AI suggestions are provided for convenience and should be reviewed for accuracy.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>5. Contact</h2>
                        <p>Questions about these Terms may be directed to <a href="mailto:mathankumark.28aid@gmail.com" style={{ color: "#2563EB" }}>mathankumark.28aid@gmail.com</a>.</p>
                    </section>
                </div>
            </div>
        </div>
    );
}
