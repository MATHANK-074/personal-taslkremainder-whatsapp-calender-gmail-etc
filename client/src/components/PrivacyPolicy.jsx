import React from "react";
import { Link } from "react-router-dom";

const CONTACT_EMAIL = "mathankumark.28aid@gmail.com";

function Section({ title, children }) {
    return (
        <section>
            <h2 style={{ fontSize: "16px", fontWeight: 650, color: "#172033", marginBottom: "6px" }}>
                {title}
            </h2>
            <div>{children}</div>
        </section>
    );
}

export default function PrivacyPolicy() {
    return (
        <main style={{ minHeight: "100vh", background: "#F7F8FA", color: "#172033", padding: "40px 20px" }}>
            <article style={{ maxWidth: "780px", margin: "0 auto", background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: "12px", padding: "36px" }}>
                <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", marginBottom: "28px", borderBottom: "1px solid #E5E7EB", paddingBottom: "16px" }}>
                    <Link to="/" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none", color: "#172033" }}>
                        <img src="/aevora-logo.svg" alt="Aevora" width="28" height="28" />
                        <span style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "-0.03em" }}>aevora.</span>
                    </Link>
                    <Link to="/" style={{ fontSize: "13px", color: "#2563EB", textDecoration: "none", fontWeight: 600 }}>
                        Back to home
                    </Link>
                </header>

                <h1 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em", marginBottom: "8px" }}>
                    Aevora Privacy Policy
                </h1>
                <p style={{ fontSize: "13px", color: "#64748B", marginBottom: "24px" }}>
                    Effective date: December 19, 2026 · Contact: {" "}
                    <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: "#2563EB" }}>{CONTACT_EMAIL}</a>
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "18px", fontSize: "14px", lineHeight: 1.7, color: "#334155" }}>
                    <p>
                        This Privacy Policy explains how Aevora collects, uses, stores, and protects information when you use the Aevora personal productivity workspace. Aevora is operated as a student project and is intended for personal productivity use.
                    </p>

                    <Section title="1. Information we collect">
                        <p>When you sign in with Google, we receive your Google account identifier, name, email address, and profile image. We also receive the authorization required for the Google services you choose to connect.</p>
                        <p>When you use Aevora, we collect tasks, titles, descriptions, priorities, due dates, completion status, synchronization state, and push-notification subscription data that you create or authorize.</p>
                    </Section>

                    <Section title="2. Gmail and Google Calendar access">
                        <p>Aevora requests read-only Gmail and Google Calendar access to identify actionable messages, upcoming events, and deadlines. Aevora uses this information only to provide task, calendar, reminder, and synchronization features requested by you.</p>
                        <p>Aevora does not sell Google user data. Its use and transfer of information received from Google APIs complies with the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" style={{ color: "#2563EB" }}>Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
                    </Section>

                    <Section title="3. WhatsApp integration">
                        <p>WhatsApp is an optional, owner-restricted integration powered by Baileys. Message text that you choose to synchronize may be converted into tasks. WhatsApp authentication records are stored server-side in encrypted MongoDB records and are not stored in the frontend.</p>
                        <p>Only the configured WhatsApp owner may request pairing, view connection status, or synchronize WhatsApp messages.</p>
                    </Section>

                    <Section title="4. AI processing">
                        <p>Aevora may send chat prompts, task context, or selected email snippets to configured AI providers such as Google Gemini or Groq to provide AI responses or optional task extraction. Rule-based processing is used when AI email analysis is disabled, unavailable, or over quota.</p>
                        <p>Do not submit sensitive information to AI features unless you are comfortable with that information being processed by the configured provider.</p>
                    </Section>

                    <Section title="5. Storage and security">
                        <p>User records, tasks, synchronization metadata, and push subscriptions are stored in MongoDB Atlas. Google OAuth tokens are encrypted by the backend before persistence. WhatsApp authentication credentials and keys are encrypted before persistence and are scoped to the configured owner.</p>
                        <p>Authentication uses an HTTP-only cookie. No security measure is perfect, so you should protect your Google account, revoke access when needed, and report suspected unauthorized access promptly.</p>
                    </Section>

                    <Section title="6. Service providers and sharing">
                        <p>Aevora uses hosting, database, Google API, push-notification, and optional AI providers to operate the service. Information is shared with those providers only as needed to provide the features you request. Aevora does not sell or rent personal information.</p>
                    </Section>

                    <Section title="7. Retention, deletion, and access revocation">
                        <p>Information is retained while your workspace and connected features are in use. You may revoke Aevora's Google access from your <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" style={{ color: "#2563EB" }}>Google Account permissions</a> page.</p>
                        <p>To request deletion of your account and associated application data, contact <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: "#2563EB" }}>{CONTACT_EMAIL}</a>. We may retain limited information where required for security, legal, or operational purposes.</p>
                    </Section>

                    <Section title="8. Changes and contact">
                        <p>We may update this policy when the service or its data practices change. The effective date at the top of this page identifies the current version. Questions or privacy requests can be sent to <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: "#2563EB" }}>{CONTACT_EMAIL}</a>.</p>
                    </Section>
                </div>

                <footer style={{ marginTop: "28px", paddingTop: "16px", borderTop: "1px solid #E5E7EB", fontSize: "13px" }}>
                    <Link to="/terms" style={{ color: "#2563EB", marginRight: "16px" }}>Terms of Service</Link>
                    <Link to="/" style={{ color: "#2563EB" }}>Home</Link>
                </footer>
            </article>
        </main>
    );
}
