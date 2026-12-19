import React from "react";
import { Link } from "react-router-dom";

export default function PrivacyPolicy() {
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

                <h1 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", marginBottom: "8px" }}>Privacy Policy</h1>
                <p style={{ fontSize: "13px", color: "#64748B", marginBottom: "24px" }}>
                    Effective Date: December 19, 2026 · Contact: <a href="mailto:mathankumark.28aid@gmail.com" style={{ color: "#2563EB" }}>mathankumark.28aid@gmail.com</a>
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "18px", fontSize: "14px", lineHeight: 1.7, color: "#334155" }}>
                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>1. Google Account Information Collected</h2>
                        <p>When you sign in with Google OAuth 2.0, Aevora collects your Google profile ID, name, email address, and profile avatar URL to create and authenticate your workspace account.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>2. Gmail &amp; Google Calendar Data</h2>
                        <p>Aevora requests read-only access to Gmail and Google Calendar to identify actionable tasks, deadlines, and upcoming events. In the current production configuration, <code>EMAIL_AI_ANALYSIS</code> is disabled—email task extraction uses a local rule-based analyzer rather than sending email bodies to third-party AI models.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>3. WhatsApp Integration</h2>
                        <p>WhatsApp integration is an owner-only, optional feature powered by Baileys on the backend server. Session credentials remain server-side.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>4. Data Storage &amp; OAuth Tokens</h2>
                        <p>User profiles, tasks, and OAuth tokens (<code>accessToken</code> and <code>refreshToken</code>) are stored in MongoDB Atlas. Note: application-level field encryption for OAuth tokens is not currently enabled in the database schema.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>5. AI Processing (Optional)</h2>
                        <p>When you interact with Aevora Intelligence chat, your chat prompt and pending task titles/due dates are sent to Google Gemini (<code>gemini-3.8-flash</code>) to generate responses.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>6. Google API Services User Data Policy (Limited Use)</h2>
                        <p>Aevora's use and transfer to any other app of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" style={{ color: "#2563EB" }}>Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: "16px", fontWeight: 600, color: "#172033", marginBottom: "6px" }}>7. Data Retention, Deletion &amp; Revocation</h2>
                        <p>You may revoke Aevora's access at any time via <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" style={{ color: "#2563EB" }}>Google Account Permissions</a>. To request account and data deletion, email <a href="mailto:mathankumark.28aid@gmail.com" style={{ color: "#2563EB" }}>mathankumark.28aid@gmail.com</a>.</p>
                    </section>
                </div>
            </div>
        </div>
    );
}
