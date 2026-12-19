import React, { useState } from "react";
import { motion as Motion } from "framer-motion";
import { RefreshCw, Settings2, CheckCircle2, AlertCircle } from "lucide-react";

const GmailLogo = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#EA4335" d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" />
    </svg>
);

const CalendarLogo = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z" />
        <path fill="#34A853" d="M7 11h5v5H7z" />
        <text x="12" y="18" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1967D2">31</text>
    </svg>
);

const WhatsAppLogo = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#25D366" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.81 14.12c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.91-1.26-4.81-4.2-4.96-4.39-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.51.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.45.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.15.48.22.55.34.07.12.07.7-.17 1.38z" />
    </svg>
);

export default function IntegrationsView({
    tasks,
    syncing,
    lastSync,
    whatsappStatus,
    waStatusLoading,
    onSync,
    onPairWhatsApp,
    onRefreshWhatsApp,
}) {
    const [waPhone, setWaPhone] = useState("");
    const [waPairingCode, setWaPairingCode] = useState("");
    const [waPairingLoading, setWaPairingLoading] = useState(false);
    const [managing, setManaging] = useState(null);

    const counts = {
        gmail: tasks.filter((t) => t.source === "gmail").length,
        calendar: tasks.filter((t) => t.source === "calendar").length,
        whatsapp: tasks.filter((t) => t.source === "whatsapp").length,
    };

    const waBadge = waStatusLoading
        ? { cls: "badge-medium", text: "Checking connection..." }
        : whatsappStatus.isReady
        ? { cls: "badge-low", text: "Connected" }
        : whatsappStatus.connectionState === "pairing_required"
        ? { cls: "badge-medium", text: "Pairing Required" }
        : whatsappStatus.connectionState === "restoring"
        ? { cls: "badge-medium", text: "Restoring session..." }
        : { cls: "badge-urgent", text: "Not Connected" };

    const handlePair = async () => {
        if (!waPhone.trim()) return;
        setWaPairingLoading(true);
        setWaPairingCode("");
        try {
            const code = await onPairWhatsApp(waPhone);
            if (code) setWaPairingCode(code);
        } finally {
            setWaPairingLoading(false);
        }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
                {/* Gmail Card */}
                <Motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="panel"
                    style={{ borderTop: "3px solid #EA4335", display: "flex", flexDirection: "column", gap: "12px" }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <GmailLogo />
                            <div>
                                <div style={{ fontWeight: 600, fontSize: "15px" }}>Gmail</div>
                                <div style={{ fontSize: "12px", color: "#64748B" }}>Email intelligence & deadline extraction</div>
                            </div>
                        </div>
                        <span className="badge badge-low">Connected</span>
                    </div>

                    <div style={{ fontSize: "12px", color: "#64748B", display: "flex", flexDirection: "column", gap: "4px", background: "#F5F7FA", padding: "10px 12px", borderRadius: "8px" }}>
                        <div><strong>Imported tasks:</strong> {counts.gmail}</div>
                        <div><strong>Last sync:</strong> {lastSync.gmail || "Sync history unavailable"}</div>
                    </div>

                    <div style={{ display: "flex", gap: "8px", marginTop: "auto" }}>
                        <button className="btn btn-primary" style={{ flex: 1, justifyContent: "center" }} onClick={() => onSync("gmail")} disabled={syncing.gmail}>
                            <RefreshCw size={13} /> {syncing.gmail ? "Syncing..." : "Sync Now"}
                        </button>
                        <button className="btn" onClick={() => setManaging(managing === "gmail" ? null : "gmail")}>
                            <Settings2 size={13} /> Manage
                        </button>
                    </div>
                    {managing === "gmail" && (
                        <div style={{ fontSize: "12px", color: "#64748B", borderTop: "1px solid #E2E8F0", paddingTop: "8px" }}>
                            Scope: Read-only Gmail access via Google OAuth 2.0.
                        </div>
                    )}
                </Motion.div>

                {/* Google Calendar Card */}
                <Motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: 0.05 }}
                    className="panel"
                    style={{ borderTop: "3px solid #2563EB", display: "flex", flexDirection: "column", gap: "12px" }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <CalendarLogo />
                            <div>
                                <div style={{ fontWeight: 600, fontSize: "15px" }}>Google Calendar</div>
                                <div style={{ fontSize: "12px", color: "#64748B" }}>Schedule intelligence & meeting sync</div>
                            </div>
                        </div>
                        <span className="badge badge-low">Connected</span>
                    </div>

                    <div style={{ fontSize: "12px", color: "#64748B", display: "flex", flexDirection: "column", gap: "4px", background: "#F5F7FA", padding: "10px 12px", borderRadius: "8px" }}>
                        <div><strong>Imported events:</strong> {counts.calendar}</div>
                        <div><strong>Last sync:</strong> {lastSync.calendar || "Sync history unavailable"}</div>
                    </div>

                    <div style={{ display: "flex", gap: "8px", marginTop: "auto" }}>
                        <button className="btn btn-primary" style={{ flex: 1, justifyContent: "center" }} onClick={() => onSync("calendar")} disabled={syncing.calendar}>
                            <RefreshCw size={13} /> {syncing.calendar ? "Syncing..." : "Sync Now"}
                        </button>
                        <button className="btn" onClick={() => setManaging(managing === "calendar" ? null : "calendar")}>
                            <Settings2 size={13} /> Manage
                        </button>
                    </div>
                    {managing === "calendar" && (
                        <div style={{ fontSize: "12px", color: "#64748B", borderTop: "1px solid #E2E8F0", paddingTop: "8px" }}>
                            Scope: Read-only Calendar events via Google OAuth 2.0.
                        </div>
                    )}
                </Motion.div>

                {/* WhatsApp Card */}
                <Motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: 0.1 }}
                    className="panel"
                    style={{ borderTop: "3px solid #16A34A", display: "flex", flexDirection: "column", gap: "12px" }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <WhatsAppLogo />
                            <div>
                                <div style={{ fontWeight: 600, fontSize: "15px" }}>WhatsApp</div>
                                <div style={{ fontSize: "12px", color: "#64748B" }}>Message intelligence via Baileys</div>
                            </div>
                        </div>
                        <span className={`badge ${waBadge.cls}`}>{waBadge.text}</span>
                    </div>

                    <div style={{ fontSize: "12px", color: "#64748B", display: "flex", flexDirection: "column", gap: "4px", background: "#F5F7FA", padding: "10px 12px", borderRadius: "8px" }}>
                        <div><strong>Imported tasks:</strong> {counts.whatsapp}</div>
                        <div><strong>Last sync:</strong> {lastSync.whatsapp || "Sync history unavailable"}</div>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                        <button
                            className="btn btn-primary"
                            style={{ flex: 1, justifyContent: "center" }}
                            onClick={() => onSync("whatsapp")}
                            disabled={syncing.whatsapp || !whatsappStatus.isReady}
                        >
                            <RefreshCw size={13} /> {syncing.whatsapp ? "Syncing..." : "Sync Now"}
                        </button>
                        <button className="btn" onClick={onRefreshWhatsApp} title="Refresh connection status">
                            <CheckCircle2 size={13} /> Check
                        </button>
                    </div>

                    {!whatsappStatus.isReady && !waStatusLoading && whatsappStatus.connectionState !== "restoring" && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px", borderTop: "1px solid #E2E8F0", paddingTop: "10px" }}>
                            <input
                                className="form-input"
                                placeholder="Phone with country code (e.g. 919876543210)"
                                value={waPhone}
                                onChange={(e) => setWaPhone(e.target.value)}
                            />
                            <button
                                className="btn"
                                disabled={waPairingLoading || !waPhone.trim()}
                                onClick={handlePair}
                            >
                                {waPairingLoading ? "Generating..." : "Link with Phone"}
                            </button>
                            {waPairingCode && (
                                <div style={{ fontSize: "13px", fontWeight: 700, color: "#16A34A" }}>
                                    Pairing Code: {waPairingCode}
                                </div>
                            )}
                        </div>
                    )}
                </Motion.div>
            </div>

            <div className="panel" style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", color: "#64748B" }}>
                <AlertCircle size={15} color="#2563EB" />
                <span>Aevora never stores your Google password. OAuth tokens and WhatsApp session keys remain server-side.</span>
            </div>
        </div>
    );
}
