import React, { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toLocalDateKey(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function CalendarView({ tasks, onSelectTask, onCreateForDate }) {
    const today = new Date();
    const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
    const [selectedKey, setSelectedKey] = useState(toLocalDateKey(today));

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const { byDate, unscheduled } = useMemo(() => {
        const map = {};
        const noDate = [];
        for (const t of tasks) {
            if (t.status === "archived") continue;
            if (!t.dueDate) {
                noDate.push(t);
                continue;
            }
            const key = toLocalDateKey(t.dueDate);
            if (!map[key]) map[key] = [];
            map[key].push(t);
        }
        return { byDate: map, unscheduled: noDate };
    }, [tasks]);

    const selectedTasks = byDate[selectedKey] || [];
    const todayKey = toLocalDateKey(today);

    return (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.5fr) minmax(260px, 1fr)", gap: "16px" }}>
            <div className="panel">
                <div className="panel-header">
                    <div className="panel-title">
                        {viewDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                    </div>
                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <button
                            className="btn"
                            style={{ padding: "4px 10px", fontSize: "12px" }}
                            onClick={() => {
                                setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
                                setSelectedKey(todayKey);
                            }}
                        >
                            Today
                        </button>
                        <button className="btn-icon" onClick={() => setViewDate(new Date(year, month - 1, 1))} aria-label="Previous month">
                            <ChevronLeft size={16} />
                        </button>
                        <button className="btn-icon" onClick={() => setViewDate(new Date(year, month + 1, 1))} aria-label="Next month">
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px", marginBottom: "6px", textAlign: "center", fontSize: "11px", fontWeight: 600, color: "#64748B" }}>
                    {DAYS.map((d) => <div key={d}>{d}</div>)}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px" }}>
                    {Array.from({ length: firstDayOfMonth }).map((_, i) => <div key={`empty-${i}`} />)}
                    {Array.from({ length: daysInMonth }).map((_, idx) => {
                        const day = idx + 1;
                        const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                        const dayTasks = byDate[key] || [];
                        const isSelected = key === selectedKey;
                        const isToday = key === todayKey;

                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setSelectedKey(key)}
                                style={{
                                    padding: "8px 6px",
                                    minHeight: "56px",
                                    borderRadius: "8px",
                                    border: isSelected ? "1.5px solid #2563EB" : isToday ? "1px solid #93C5FD" : "1px solid #E2E8F0",
                                    background: isSelected ? "rgba(37,99,235,0.08)" : "#FFFFFF",
                                    cursor: "pointer",
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "flex-start",
                                    justifyContent: "space-between",
                                    fontSize: "12px",
                                }}
                            >
                                <span style={{ fontWeight: isToday || isSelected ? 700 : 500, color: isSelected ? "#2563EB" : "#172033" }}>{day}</span>
                                {dayTasks.length > 0 && (
                                    <span style={{ fontSize: "10px", fontWeight: 600, color: "#2563EB" }}>
                                        {dayTasks.length} {dayTasks.length === 1 ? "task" : "tasks"}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div className="panel">
                    <div className="panel-header">
                        <div className="panel-title">
                            {new Date(selectedKey + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" })} ({selectedTasks.length})
                        </div>
                        <button
                            className="btn btn-primary"
                            style={{ padding: "4px 10px", fontSize: "12px" }}
                            onClick={() => onCreateForDate?.(selectedKey)}
                        >
                            <Plus size={13} /> Add
                        </button>
                    </div>
                    {selectedTasks.length === 0 ? (
                        <p style={{ fontSize: "12px", color: "#64748B" }}>Nothing scheduled for this date.</p>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            {selectedTasks.map((t) => (
                                <div
                                    key={t._id}
                                    onClick={() => onSelectTask(t)}
                                    style={{ padding: "8px 10px", borderRadius: "8px", background: "#F5F7FA", border: "1px solid #E2E8F0", fontSize: "12px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}
                                >
                                    <span style={{ fontWeight: 500, textDecoration: t.status === "completed" ? "line-through" : "none" }}>{t.title}</span>
                                    <span className={`badge badge-${t.priority || "low"}`}>{t.priority || "low"}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {unscheduled.length > 0 && (
                    <div className="panel">
                        <div className="panel-header">
                            <div className="panel-title">Unscheduled ({unscheduled.length})</div>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "180px", overflowY: "auto" }}>
                            {unscheduled.slice(0, 6).map((t) => (
                                <div
                                    key={t._id}
                                    onClick={() => onSelectTask(t)}
                                    style={{ padding: "6px 10px", borderRadius: "8px", background: "#F5F7FA", fontSize: "12px", cursor: "pointer" }}
                                >
                                    {t.title}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
