import React, { useState, useRef, useEffect } from "react";

const Navbar = ({ user, onLogout, notifications = [] }) => {
    const [showNotifications, setShowNotifications] = useState(false);
    const dropdownRef = useRef(null);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setShowNotifications(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <nav className="navbar">
            <div className="navbar-brand">
                <span className="logo-icon">🤖</span>
                Task Manager
            </div>

            <div className="navbar-right">
                <div 
                    className="nav-badge" 
                    title="Notifications" 
                    onClick={() => setShowNotifications(!showNotifications)}
                    ref={dropdownRef}
                >
                    🔔
                    {notifications.length > 0 && (
                        <span className="badge-count">{notifications.length}</span>
                    )}

                    {showNotifications && (
                        <div className="notification-dropdown">
                            <div className="dropdown-header">
                                <h3>Notifications</h3>
                                <span>{notifications.length} New</span>
                            </div>
                            <div className="dropdown-body">
                                {notifications.length === 0 ? (
                                    <div className="empty-notif">No new notifications</div>
                                ) : (
                                    notifications.map((notif, index) => (
                                        <div key={`notif-${index}`} className={`notif-item ${notif.type}`}>
                                            <span className="notif-icon">
                                                {notif.type === 'missed' ? '⚠️' : notif.type === 'alarm' ? '⏰' : '🔴'}
                                            </span>
                                            <div className="notif-text">{notif.text}</div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
                
                <div className="nav-avatar" title={user?.name || "User"}>
                    {user?.name ? user.name[0].toUpperCase() : "U"}
                </div>
                <button className="btn-logout" onClick={onLogout}>
                    Logout
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
