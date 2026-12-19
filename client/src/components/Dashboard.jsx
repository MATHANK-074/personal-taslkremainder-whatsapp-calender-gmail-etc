import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import {
    LayoutDashboard, Inbox, Calendar as CalendarIcon, CheckCircle2, Clock,
    ListTodo, Plug, Settings, Search, Plus, Bell, Bot, PanelLeftClose,
    PanelLeftOpen, Mail, MessageSquare, RefreshCw, AlarmClock, Trash2,
    Check, AlertTriangle, Columns3, List, LogOut, Sparkles, MoreHorizontal,
    RotateCcw, Archive, Edit3, X, ExternalLink
} from "lucide-react";
import AIChat from "./AIChat";
import CalendarView from "./CalendarView";
import IntegrationsView from "./IntegrationsView";
import { getDailyQuote } from "../utils/quotes";
import { enablePushNotifications } from "../utils/pushNotifications";
import { API_BASE } from "../utils/api";

export default function Dashboard() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [jarvisOpen, setJarvisOpen] = useState(false);
    const [activeSection, setActiveSection] = useState("today");
    const [viewMode, setViewMode] = useState("list");
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("dueDate"); // dueDate | priority

    // Popovers, Menus, Drawers, Toasts
    const [notifOpen, setNotifOpen] = useState(false);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [selectedTask, setSelectedTask] = useState(null);
    const [toast, setToast] = useState(null); // { message, undoTask }

    // Integrations & Sync
    const [syncing, setSyncing] = useState({ gmail: false, calendar: false, whatsapp: false });
    const [lastSync, setLastSync] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("aevora_last_sync")) || { gmail: null, calendar: null, whatsapp: null };
        } catch {
            return { gmail: null, calendar: null, whatsapp: null };
        }
    });
    const [whatsappStatus, setWhatsappStatus] = useState({ isReady: false, connectionState: "restoring", qrCode: null });
    const [waStatusLoading, setWaStatusLoading] = useState(true);
    const [waPhone, setWaPhone] = useState("");
    const [waPairingCode, setWaPairingCode] = useState("");
    const [waPairingLoading, setWaPairingLoading] = useState(false);

    // New / Edit Task Modal
    const [showTaskModal, setShowTaskModal] = useState(false);
    const [editingTaskId, setEditingTaskId] = useState(null);
    const [taskForm, setTaskForm] = useState({ title: "", description: "", priority: "medium", dueDate: "" });

    const fetchTasks = async () => {
        try {
            setError("");
            const res = await fetch(`${API_BASE}/api/tasks`, { credentials: "include" });
            if (res.status === 401) {
                window.location.href = "/";
                return;
            }
            if (!res.ok) throw new Error("Failed to load tasks");
            const data = await res.json();
            setTasks(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const fetchWhatsAppStatus = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/tasks/whatsapp-status`, { credentials: "include" });
            if (res.ok) setWhatsappStatus(await res.json());
        } catch {
            // ignore
        } finally {
            setWaStatusLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
        fetchWhatsAppStatus();
        const interval = setInterval(fetchWhatsAppStatus, 10000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const onKeyDown = (e) => {
            const tag = document.activeElement?.tagName?.toLowerCase();
            const isTyping = tag === "input" || tag === "textarea" || tag === "select";

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                document.getElementById("global-search-input")?.focus();
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j") {
                e.preventDefault();
                setJarvisOpen((o) => !o);
            } else if (!isTyping && e.key.toLowerCase() === "n") {
                e.preventDefault();
                setEditingTaskId(null);
                setTaskForm({ title: "", description: "", priority: "medium", dueDate: "" });
                setShowTaskModal(true);
            } else if (e.key === "Escape") {
                setShowTaskModal(false);
                setSelectedTask(null);
                setNotifOpen(false);
                setOpenMenuId(null);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const showUndoToast = (message, undoTask) => {
        setToast({ message, undoTask });
        setTimeout(() => {
            setToast((curr) => (curr?.undoTask?._id === undoTask?._id ? null : curr));
        }, 5000);
    };

    const updateTaskStatus = async (task, nextStatus) => {
        const previousTasks = tasks;
        const optimistic = tasks.map((t) =>
            t._id === task._id
                ? { ...t, status: nextStatus, completedAt: nextStatus === "completed" ? new Date().toISOString() : null }
                : t
        );
        setTasks(optimistic);
        setOpenMenuId(null);

        try {
            const res = await fetch(`${API_BASE}/api/tasks/${task._id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ status: nextStatus }),
            });
            if (!res.ok) throw new Error("Failed to update task");
            const updated = await res.json();
            setTasks((curr) => curr.map((t) => (t._id === updated._id ? updated : t)));
            if (selectedTask?._id === updated._id) setSelectedTask(updated);

            if (nextStatus === "completed") {
                showUndoToast(`Completed "${task.title}"`, task);
            } else if (nextStatus === "pending") {
                showUndoToast(`Reopened "${task.title}"`, null);
            }
        } catch (err) {
            setTasks(previousTasks); // Rollback optimistic UI
            alert(err.message);
        }
    };

    const deleteTask = async (id) => {
        const previousTasks = tasks;
        setTasks((curr) => curr.filter((t) => t._id !== id));
        setOpenMenuId(null);
        if (selectedTask?._id === id) setSelectedTask(null);

        try {
            const res = await fetch(`${API_BASE}/api/tasks/${id}`, {
                method: "DELETE",
                credentials: "include",
            });
            if (!res.ok) throw new Error("Failed to delete task");
        } catch (err) {
            setTasks(previousTasks);
            alert(err.message);
        }
    };

    const handleSaveTask = async (e) => {
        e.preventDefault();
        if (!taskForm.title.trim()) return;
        try {
            const url = editingTaskId ? `${API_BASE}/api/tasks/${editingTaskId}` : `${API_BASE}/api/tasks`;
            const method = editingTaskId ? "PUT" : "POST";
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    ...taskForm,
                    dueDate: taskForm.dueDate ? new Date(taskForm.dueDate).toISOString() : null,
                }),
            });
            if (!res.ok) throw new Error("Failed to save task");
            setShowTaskModal(false);
            setEditingTaskId(null);
            setTaskForm({ title: "", description: "", priority: "medium", dueDate: "" });
            fetchTasks();
        } catch (err) {
            alert(err.message);
        }
    };

    const handleSync = async (type) => {
        setSyncing((prev) => ({ ...prev, [type]: true }));
        try {
            const endpoint =
                type === "gmail"
                    ? "/api/tasks/sync-gmail"
                    : type === "calendar"
                    ? "/api/tasks/sync-calendar"
                    : "/api/tasks/sync-whatsapp";
            const res = await fetch(`${API_BASE}${endpoint}`, { method: "GET", credentials: "include" });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || `${type} sync failed`);
            const nextSync = {
                ...lastSync,
                [type]: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
            };
            setLastSync(nextSync);
            localStorage.setItem("aevora_last_sync", JSON.stringify(nextSync));
            await fetchTasks();
        } catch (err) {
            showUndoToast(err.message, null);
        } finally {
            setSyncing((prev) => ({ ...prev, [type]: false }));
        }
    };

    const handlePairWhatsApp = async (phoneNumber) => {
        try {
            const res = await fetch(`${API_BASE}/api/tasks/whatsapp/pair`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ phoneNumber }),
            });
            const data = await res.json();
            if (!res.ok) {
                if (data.message?.toLowerCase().includes("already connected")) {
                    await fetchWhatsAppStatus();
                    showUndoToast("WhatsApp is already connected. Your workspace is ready to sync.", null);
                    return null;
                }
                throw new Error(data.message || "Pairing failed");
            }
            return data.pairingCode;
        } catch (err) {
            showUndoToast(err.message, null);
            return null;
        }
    };

    const handleLogout = async () => {
        await fetch(`${API_BASE}/api/auth/logout`, { method: "POST", credentials: "include" });
        window.location.href = "/";
    };

    const stats = useMemo(() => {
        const nonArchived = tasks.filter((t) => t.status !== "archived");
        const pending = nonArchived.filter((t) => t.status !== "completed");
        return {
            total: nonArchived.length,
            urgent: pending.filter((t) => t.priority === "urgent").length,
            medium: pending.filter((t) => t.priority === "medium").length,
            low: pending.filter((t) => t.priority === "low").length,
            completed: nonArchived.filter((t) => t.status === "completed").length,
        };
    }, [tasks]);

    const filteredTasks = useMemo(() => {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);
        const prioWeight = { urgent: 0, medium: 1, low: 2 };

        return tasks
            .filter((t) => {
                if (t.status === "archived") return false;
                if (searchQuery.trim()) {
                    const q = searchQuery.toLowerCase();
                    const match =
                        t.title?.toLowerCase().includes(q) ||
                        t.description?.toLowerCase().includes(q) ||
                        t.source?.toLowerCase().includes(q);
                    if (!match) return false;
                }
                if (activeSection === "completed") return t.status === "completed";
                if (activeSection === "inbox") return t.status !== "completed" && t.source && t.source !== "manual";
                if (activeSection === "today") {
                    if (t.status === "completed" || !t.dueDate) return false;
                    const d = new Date(t.dueDate);
                    return d >= startOfToday && d < endOfToday;
                }
                if (activeSection === "upcoming") {
                    return t.status !== "completed" && t.dueDate && new Date(t.dueDate) >= now;
                }
                if (activeSection === "overview") return t.status !== "completed";
                return true; // all
            })
            .sort((a, b) => {
                if (sortBy === "priority") {
                    return (prioWeight[a.priority] ?? 2) - (prioWeight[b.priority] ?? 2);
                }
                return new Date(a.dueDate || "9999-12-31") - new Date(b.dueDate || "9999-12-31");
            });
    }, [tasks, searchQuery, activeSection, sortBy]);

    const upcomingDeadlines = useMemo(() => {
        return tasks
            .filter((t) => t.status !== "completed" && t.status !== "archived" && t.dueDate)
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .slice(0, 5);
    }, [tasks]);

    const urgentNotifications = useMemo(() => {
        return tasks.filter((t) => t.status === "pending" && t.priority === "urgent").slice(0, 6);
    }, [tasks]);

    const formatDue = (dueDate) => {
        if (!dueDate) return "No due date";
        return new Date(dueDate).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning, Mathan." : hour < 17 ? "Good afternoon, Mathan." : "Good evening, Mathan.";
    const completionPct = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
    const todayLabel = new Date().toLocaleDateString("en-IN", {
        month: "long",
        day: "numeric",
    });

    const navItems = [
        { id: "overview", label: "Aevora Workspace", icon: LayoutDashboard },
        { id: "inbox", label: "Aevora Inbox", icon: Inbox },
        { id: "today", label: "Today", icon: Clock },
        { id: "upcoming", label: "Upcoming", icon: CalendarIcon },
        { id: "all", label: "All Tasks", icon: ListTodo },
        { id: "completed", label: "Completed", icon: CheckCircle2 },
        { id: "calendar", label: "Aevora Calendar", icon: CalendarIcon },
        { id: "integrations", label: "Integrations", icon: Plug },
        { id: "settings", label: "Settings", icon: Settings },
    ];

    return (
        <MotionConfig reducedMotion="user">
            <div className="workspace-shell">
                {/* Collapsible Left Sidebar */}
                <motion.aside
                    className="sidebar"
                    animate={{ width: sidebarCollapsed ? 64 : 236 }}
                    transition={{ type: "spring", stiffness: 320, damping: 30 }}
                >
                    <div className="sidebar-header">
                        {!sidebarCollapsed && (
                            <div className="brand">
                                <img src="/aevora-logo.svg" alt="Aevora Logo" style={{ width: 22, height: 22 }} />
                                <span style={{ fontWeight: 700, letterSpacing: "-0.02em" }}>aevora.</span>
                            </div>
                        )}
                        <button
                            className="btn-icon"
                            onClick={() => setSidebarCollapsed((c) => !c)}
                            aria-label="Toggle sidebar"
                        >
                            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
                        </button>
                    </div>

                    <nav className="sidebar-nav" aria-label="Primary Navigation">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <button
                                    key={item.id}
                                    className={`nav-item ${activeSection === item.id ? "active" : ""}`}
                                    onClick={() => {
                                        setActiveSection(item.id);
                                        if (item.id === "calendar") setViewMode("calendar");
                                        else if (viewMode === "calendar") setViewMode("list");
                                    }}
                                    title={item.label}
                                >
                                    <Icon size={16} />
                                    {!sidebarCollapsed && <span>{item.label}</span>}
                                </button>
                            );
                        })}
                    </nav>
                </motion.aside>

                {/* Main Column */}
                <div className="main-column">
                    {/* Minimal Top Navigation */}
                    <header className="topbar">
                        <div className="search-box">
                            <Search size={14} color="#64748B" />
                            <input
                                type="text"
                                placeholder="Search tasks, emails, or sources..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                aria-label="Search tasks"
                            />
                        </div>

                        <div className="topbar-actions" style={{ position: "relative" }}>
                            {activeSection !== "integrations" && activeSection !== "settings" && (
                                <div style={{ display: "flex", border: "1px solid #E5E7EB", borderRadius: "8px", overflow: "hidden" }}>
                                    {[
                                        { id: "list", icon: List, label: "List" },
                                        { id: "kanban", icon: Columns3, label: "Board" },
                                        { id: "calendar", icon: CalendarIcon, label: "Calendar" },
                                    ].map((v) => {
                                        const Icon = v.icon;
                                        return (
                                            <button
                                                key={v.id}
                                                className="btn-icon"
                                                style={{
                                                    borderRadius: 0,
                                                    background: viewMode === v.id ? "rgba(99,102,241,0.1)" : "transparent",
                                                    color: viewMode === v.id ? "#6366F1" : "#64748B",
                                                }}
                                                onClick={() => setViewMode(v.id)}
                                                title={`${v.label} view`}
                                                aria-label={`${v.label} view`}
                                            >
                                                <Icon size={15} />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            <button
                                className="btn btn-primary"
                                onClick={() => {
                                    setEditingTaskId(null);
                                    setTaskForm({ title: "", description: "", priority: "medium", dueDate: "" });
                                    setShowTaskModal(true);
                                }}
                            >
                                <Plus size={14} />
                                <span>New Task</span>
                            </button>

                            <button
                                className="btn-icon"
                                onClick={() => setNotifOpen((o) => !o)}
                                aria-label="Notifications"
                                style={{ position: "relative" }}
                            >
                                <Bell size={16} />
                                {urgentNotifications.length > 0 && (
                                    <span style={{ position: "absolute", top: 4, right: 4, width: 7, height: 7, borderRadius: "50%", background: "#DC2626" }} />
                                )}
                            </button>

                            <AnimatePresence>
                                {notifOpen && (
                                    <motion.div
                                        className="notif-popover"
                                        initial={{ opacity: 0, y: -6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -6 }}
                                        transition={{ duration: 0.16 }}
                                        role="dialog"
                                        aria-label="Urgent Notifications"
                                    >
                                        <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <span>Aevora Pulse ({urgentNotifications.length})</span>
                                            <button className="btn-icon" onClick={() => setNotifOpen(false)} style={{ padding: 2 }}><X size={14} /></button>
                                        </div>
                                        {urgentNotifications.length === 0 ? (
                                            <p style={{ fontSize: "12px", color: "#64748B" }}>You're all caught up.</p>
                                        ) : (
                                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                                {urgentNotifications.map((n) => (
                                                    <div key={n._id} style={{ padding: "8px 10px", borderRadius: "8px", background: "#F7F8FA", border: "1px solid #E5E7EB", fontSize: "12px" }}>
                                                        <div style={{ fontWeight: 600, color: "#DC2626" }}>{n.title}</div>
                                                        <div style={{ color: "#64748B", marginTop: "2px" }}>{formatDue(n.dueDate)}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <button
                                className="btn"
                                onClick={() => setJarvisOpen((o) => !o)}
                                style={{ borderColor: jarvisOpen ? "#6366F1" : "#E5E7EB", color: jarvisOpen ? "#6366F1" : "#172033" }}
                            >
                                <Bot size={14} />
                                <span>Aevora AI</span>
                            </button>

                            <button className="btn-icon" onClick={handleLogout} title="Logout" aria-label="Logout">
                                <LogOut size={16} />
                            </button>
                        </div>
                    </header>

                    {/* Central Workspace */}
                    <main className="workspace-content">
                        {activeSection === "integrations" ? (
                            <div>
                                <h1 style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em" }}>Connected workspace</h1>
                                <p style={{ fontSize: "13px", color: "#64748B" }}>Bring your conversations, schedules and priorities together.</p>
                            </div>
                        ) : activeSection === "today" || activeSection === "overview" ? (
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "8px" }}>
                                <div>
                                    <motion.h1
                                        initial={{ opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.22 }}
                                        style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "-0.02em", color: "#10243D" }}
                                    >
                                        "{getDailyQuote()}"
                                    </motion.h1>
                                    <p style={{ fontSize: "13px", color: "#64748B", marginTop: "2px" }}>
                                        {todayLabel} · {stats.total - stats.completed} active · {stats.completed} completed
                                    </p>
                                </div>
                                <select
                                    className="form-input"
                                    style={{ width: "auto", padding: "6px 10px" }}
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    aria-label="Sort tasks"
                                >
                                    <option value="dueDate">Sort by Due Date</option>
                                    <option value="priority">Sort by Priority</option>
                                </select>
                            </div>
                        ) : null}

                        {/* 5 Compact Stats Cards (hidden on Integrations & Settings) */}
                        {activeSection !== "integrations" && activeSection !== "settings" && (
                        <section className="stats-row" aria-label="Task Statistics">
                            {[
                                { label: "Total Tasks", value: stats.total, color: "#172033", icon: ListTodo, iconColor: "#6366F1" },
                                { label: "Urgent", value: stats.urgent, color: "#DC2626", icon: AlertTriangle, iconColor: "#DC2626" },
                                { label: "Medium", value: stats.medium, color: "#D97706", icon: Clock, iconColor: "#D97706" },
                                { label: "Low", value: stats.low, color: "#16A34A", icon: CheckCircle2, iconColor: "#16A34A" },
                                { label: "Completed", value: stats.completed, color: "#64748B", icon: Check, iconColor: "#64748B" },
                            ].map((s) => {
                                const Icon = s.icon;
                                return (
                                    <div key={s.label} className="stat-card">
                                        <div className="stat-label"><span>{s.label}</span><Icon size={14} color={s.iconColor} /></div>
                                        <motion.div
                                            key={s.value}
                                            initial={{ opacity: 0.6, y: 2 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.2 }}
                                            className="stat-value"
                                            style={{ color: s.color }}
                                        >
                                            {s.value}
                                        </motion.div>
                                    </div>
                                );
                            })}
                        </section>
                        )}

                        {activeSection === "settings" ? (
                            <section className="panel">
                                <div className="panel-header">
                                    <div className="panel-title"><Settings size={16} color="#6366F1" /> Settings</div>
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <div>
                                            <div style={{ fontWeight: 600 }}>Browser Push Notifications</div>
                                            <div style={{ color: "#64748B", fontSize: "12px" }}>Receive real-time alerts for upcoming deadlines.</div>
                                        </div>
                                        <button
                                            className="btn"
                                            onClick={async () => {
                                                try {
                                                    await enablePushNotifications();
                                                    alert("Push notifications enabled!");
                                                } catch (err) {
                                                    alert(err.message);
                                                }
                                            }}
                                        >
                                            <AlarmClock size={14} /> Enable Push
                                        </button>
                                    </div>
                                </div>
                            </section>
                        ) : activeSection === "integrations" ? (
                            <IntegrationsView
                                tasks={tasks}
                                syncing={syncing}
                                lastSync={lastSync}
                                whatsappStatus={whatsappStatus}
                                waStatusLoading={waStatusLoading}
                                onSync={handleSync}
                                onPairWhatsApp={handlePairWhatsApp}
                                onRefreshWhatsApp={fetchWhatsAppStatus}
                            />
                        ) : (
                            <>
                                {/* Daily Briefing & Upcoming Deadlines */}
                                {activeSection === "overview" && (
                                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
                                        <section className="panel">
                                            <div className="panel-header">
                                                <div className="panel-title"><Sparkles size={15} color="#6366F1" /> Aevora Brief</div>
                                            </div>
                                            <p style={{ fontSize: "13px", color: "#64748B" }}>
                                                You have <strong style={{ color: "#172033" }}>{stats.urgent}</strong> urgent,{" "}
                                                <strong style={{ color: "#172033" }}>{stats.medium}</strong> medium, and{" "}
                                                <strong style={{ color: "#172033" }}>{stats.low}</strong> low-priority pending tasks.
                                                {upcomingDeadlines[0]
                                                    ? ` Next deadline: "${upcomingDeadlines[0].title}" (${formatDue(upcomingDeadlines[0].dueDate)}).`
                                                    : " No upcoming deadlines scheduled."}
                                            </p>
                                        </section>

                                        <section className="panel">
                                            <div className="panel-header">
                                                <div className="panel-title"><Clock size={15} color="#D97706" /> Upcoming Deadlines</div>
                                            </div>
                                            {upcomingDeadlines.length === 0 ? (
                                                <p style={{ fontSize: "12px", color: "#64748B" }}>No upcoming deadlines.</p>
                                            ) : (
                                                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                                    {upcomingDeadlines.map((t) => (
                                                        <div key={t._id} style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                                                            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "65%" }}>{t.title}</span>
                                                            <span style={{ color: "#64748B" }}>{formatDue(t.dueDate)}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </section>
                                    </div>
                                )}

                                {/* Task Views */}
                                {loading ? (
                                    <div className="panel" style={{ color: "#64748B", fontSize: "13px" }}>Loading tasks...</div>
                                ) : error ? (
                                    <div className="panel" style={{ color: "#DC2626", fontSize: "13px" }}>Error: {error}</div>
                                ) : filteredTasks.length === 0 ? (
                                    <div className="panel" style={{ textAlign: "center", padding: "36px", color: "#64748B", fontSize: "13px" }}>
                                        No tasks in this view.
                                    </div>
                                ) : viewMode === "list" ? (
                                    <div className="task-table">
                                        <div className="task-table-head">
                                            <span />
                                            <span>Task</span>
                                            <span>Priority</span>
                                            <span className="hide-sm">Due Date</span>
                                            <span className="hide-sm">Source</span>
                                            <span style={{ textAlign: "right" }}>Actions</span>
                                        </div>
                                        <AnimatePresence initial={false}>
                                            {filteredTasks.map((task) => {
                                                const isDone = task.status === "completed";
                                                return (
                                                    <motion.div
                                                        key={task._id}
                                                        layout
                                                        initial={{ opacity: 0, y: 4 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={{ opacity: 0, height: 0 }}
                                                        transition={{ duration: 0.18 }}
                                                        className="task-row"
                                                    >
                                                        <button
                                                            type="button"
                                                            className={`circle-check ${isDone ? "checked" : ""}`}
                                                            onClick={() => updateTaskStatus(task, isDone ? "pending" : "completed")}
                                                            aria-label={isDone ? `Reopen ${task.title}` : `Complete ${task.title}`}
                                                        >
                                                            {isDone && (
                                                                <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ duration: 0.15 }}>
                                                                    <Check size={12} strokeWidth={3} />
                                                                </motion.span>
                                                            )}
                                                        </button>

                                                        <div
                                                            style={{ minWidth: 0, cursor: "pointer" }}
                                                            onClick={() => setSelectedTask(task)}
                                                        >
                                                            <div
                                                                style={{
                                                                    fontWeight: 500,
                                                                    textDecoration: isDone ? "line-through" : "none",
                                                                    color: isDone ? "#94A3B8" : "#172033",
                                                                    overflow: "hidden",
                                                                    textOverflow: "ellipsis",
                                                                    whiteSpace: "nowrap",
                                                                }}
                                                            >
                                                                {task.title}
                                                            </div>
                                                            {task.description && (
                                                                <div style={{ fontSize: "12px", color: "#64748B", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                                    {task.description}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <span className={`badge badge-${task.priority || "low"}`}>{task.priority || "low"}</span>
                                                        <span className="hide-sm" style={{ fontSize: "12px", color: "#64748B" }}>{formatDue(task.dueDate)}</span>
                                                        <span className="hide-sm badge badge-accent">{task.source || "manual"}</span>

                                                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                                                            <button
                                                                className="btn-icon"
                                                                onClick={() => setOpenMenuId(openMenuId === task._id ? null : task._id)}
                                                                aria-label="Task actions"
                                                            >
                                                                <MoreHorizontal size={16} />
                                                            </button>
                                                        </div>

                                                        {openMenuId === task._id && (
                                                            <div className="action-menu" role="menu">
                                                                <button
                                                                    className="action-menu-item"
                                                                    onClick={() => {
                                                                        setEditingTaskId(task._id);
                                                                        setTaskForm({
                                                                            title: task.title,
                                                                            description: task.description || "",
                                                                            priority: task.priority || "medium",
                                                                            dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : "",
                                                                        });
                                                                        setShowTaskModal(true);
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                >
                                                                    <Edit3 size={13} /> Edit
                                                                </button>
                                                                <button
                                                                    className="action-menu-item"
                                                                    onClick={() => updateTaskStatus(task, isDone ? "pending" : "completed")}
                                                                >
                                                                    {isDone ? <RotateCcw size={13} /> : <Check size={13} />}
                                                                    {isDone ? "Reopen" : "Complete"}
                                                                </button>
                                                                <button
                                                                    className="action-menu-item"
                                                                    onClick={() => updateTaskStatus(task, "archived")}
                                                                >
                                                                    <Archive size={13} /> Archive
                                                                </button>
                                                                <button
                                                                    className="action-menu-item"
                                                                    style={{ color: "#DC2626" }}
                                                                    onClick={() => deleteTask(task._id)}
                                                                >
                                                                    <Trash2 size={13} /> Delete
                                                                </button>
                                                            </div>
                                                        )}
                                                    </motion.div>
                                                );
                                            })}
                                        </AnimatePresence>
                                    </div>
                                ) : viewMode === "kanban" ? (
                                    <div className="kanban-grid">
                                        {["urgent", "medium", "low"].map((prio) => (
                                            <div key={prio} className="kanban-col">
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px", fontWeight: 600 }}>
                                                    <span className={`badge badge-${prio}`}>{prio}</span>
                                                    <span style={{ color: "#64748B" }}>
                                                        {filteredTasks.filter((t) => (t.priority || "low") === prio).length}
                                                    </span>
                                                </div>
                                                {filteredTasks
                                                    .filter((t) => (t.priority || "low") === prio)
                                                    .map((task) => (
                                                        <div key={task._id} className="kanban-card" onClick={() => setSelectedTask(task)} style={{ cursor: "pointer" }}>
                                                            <div style={{ fontSize: "13px", fontWeight: 500 }}>{task.title}</div>
                                                            <div style={{ fontSize: "11px", color: "#64748B" }}>{formatDue(task.dueDate)}</div>
                                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                                <span className="badge badge-accent">{task.source || "manual"}</span>
                                                                <button
                                                                    className="btn-icon"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        updateTaskStatus(task, task.status === "completed" ? "pending" : "completed");
                                                                    }}
                                                                    title="Toggle complete"
                                                                >
                                                                    <Check size={14} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <CalendarView
                                        tasks={tasks}
                                        onSelectTask={(t) => setSelectedTask(t)}
                                        onCreateForDate={(dateKey) => {
                                            setEditingTaskId(null);
                                            setTaskForm({ title: "", description: "", priority: "medium", dueDate: `${dateKey}T09:00` });
                                            setShowTaskModal(true);
                                        }}
                                    />
                                )}
                            </>
                        )}
                    </main>
                </div>

                {/* Collapsible JARVIS Panel */}
                <AIChat isOpen={jarvisOpen} onClose={() => setJarvisOpen(false)} onTaskCreated={fetchTasks} />

                {/* Task Details Side Drawer */}
                <AnimatePresence>
                    {selectedTask && (
                        <motion.div
                            className="drawer-backdrop"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedTask(null)}
                        >
                            <motion.div
                                className="drawer-panel"
                                initial={{ x: 320 }}
                                animate={{ x: 0 }}
                                exit={{ x: 320 }}
                                transition={{ duration: 0.2 }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <span className={`badge badge-${selectedTask.priority || "low"}`}>{selectedTask.priority || "low"}</span>
                                    <button className="btn-icon" onClick={() => setSelectedTask(null)}><X size={16} /></button>
                                </div>
                                <h2 style={{ fontSize: "18px", fontWeight: 600 }}>{selectedTask.title}</h2>
                                <p style={{ fontSize: "13px", color: "#64748B", whiteSpace: "pre-wrap" }}>
                                    {selectedTask.description || "No description provided."}
                                </p>
                                <div style={{ fontSize: "12px", color: "#64748B", display: "flex", flexDirection: "column", gap: "6px", borderTop: "1px solid #E5E7EB", paddingTop: "12px" }}>
                                    <div><strong>Status:</strong> {selectedTask.status}</div>
                                    <div><strong>Due:</strong> {formatDue(selectedTask.dueDate)}</div>
                                    <div><strong>Source:</strong> {selectedTask.source || "manual"}</div>
                                    {selectedTask.completedAt && (
                                        <div><strong>Completed:</strong> {formatDue(selectedTask.completedAt)}</div>
                                    )}
                                </div>
                                <div style={{ display: "flex", gap: "8px", marginTop: "auto", flexWrap: "wrap" }}>
                                    {selectedTask.source === "gmail" && (
                                        selectedTask.sourceId ? (
                                            <a
                                                href={`https://mail.google.com/mail/u/0/#all/${selectedTask.sourceId}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn"
                                                style={{ textDecoration: "none" }}
                                            >
                                                <ExternalLink size={14} /> View Original Email
                                            </a>
                                        ) : (
                                            <span style={{ fontSize: "12px", color: "#64748B", alignSelf: "center" }}>
                                                Original email link unavailable
                                            </span>
                                        )
                                    )}
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => updateTaskStatus(selectedTask, selectedTask.status === "completed" ? "pending" : "completed")}
                                    >
                                        {selectedTask.status === "completed" ? "Reopen Task" : "Mark Completed"}
                                    </button>
                                    <button className="btn" style={{ color: "#DC2626" }} onClick={() => deleteTask(selectedTask._id)}>
                                        Delete
                                    </button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* New / Edit Task Modal */}
                <AnimatePresence>
                    {showTaskModal && (
                        <motion.div
                            className="modal-backdrop"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            role="dialog"
                            aria-modal="true"
                        >
                            <motion.form
                                className="modal-card"
                                initial={{ scale: 0.96, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.96, opacity: 0 }}
                                transition={{ duration: 0.16 }}
                                onSubmit={handleSaveTask}
                            >
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 600 }}>
                                    <span>{editingTaskId ? "Edit Task" : "New Task"}</span>
                                    <button type="button" className="btn-icon" onClick={() => setShowTaskModal(false)}><X size={16} /></button>
                                </div>
                                <input
                                    className="form-input"
                                    placeholder="Task title"
                                    value={taskForm.title}
                                    onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                                    required
                                />
                                <textarea
                                    className="form-input"
                                    placeholder="Description (optional)"
                                    rows={3}
                                    value={taskForm.description}
                                    onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                                />
                                <div style={{ display: "flex", gap: "10px" }}>
                                    <select
                                        className="form-input"
                                        value={taskForm.priority}
                                        onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                                    >
                                        <option value="urgent">Urgent</option>
                                        <option value="medium">Medium</option>
                                        <option value="low">Low</option>
                                    </select>
                                    <input
                                        className="form-input"
                                        type="datetime-local"
                                        value={taskForm.dueDate}
                                        onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                                    />
                                </div>
                                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                                    <button type="button" className="btn" onClick={() => setShowTaskModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary">{editingTaskId ? "Save Changes" : "Create Task"}</button>
                                </div>
                            </motion.form>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Undo Toast */}
                <AnimatePresence>
                    {toast && (
                        <motion.div
                            className="toast-container"
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 16 }}
                            transition={{ duration: 0.18 }}
                        >
                            <span>{toast.message}</span>
                            {toast.undoTask && (
                                <button
                                    type="button"
                                    className="btn"
                                    style={{ padding: "3px 10px", fontSize: "12px", background: "#6366F1", color: "#FFFFFF", border: "none" }}
                                    onClick={() => {
                                        const t = toast.undoTask;
                                        setToast(null);
                                        updateTaskStatus(t, "pending");
                                    }}
                                >
                                    Undo
                                </button>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </MotionConfig>
    );
}
