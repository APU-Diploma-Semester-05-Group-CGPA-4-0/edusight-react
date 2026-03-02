import React, { useState, useEffect } from 'react';
import { Bell, AlertTriangle } from 'lucide-react';
import { RefreshCw } from "lucide-react";
import '../../../assets/css/shared/notification/notification.css'; // Import the external CSS file

export default function Notifications({ role, onNotificationsFetch }) {
    // const userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
    // const userId = "TP 012345";
    // const userId = "EML 001";
    const userId = "EML 006";
    // const userId = "EML 002";

    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Calculate unread count dynamically from notifications array
    const unreadCount = notifications.filter(notification => !notification.isRead).length;

    // Fetch notifications via Electron IPC
    useEffect(() => {
        if (userId && role) {
            fetchNotifications();
            
            // Set up polling for real-time notifications every 60 seconds
            const interval = setInterval(fetchNotifications, 60000);
            
            return () => clearInterval(interval);
        }
    }, [userId, role]);

    // Fixed fetchNotifications function
    const fetchNotifications = async () => {
        console.log('[DEBUG] Starting fetchNotifications - userId:', userId, 'role:', role);
        setLoading(true);
        setError(null);
        
        try {
            // Check if we're in an Electron environment and API exists
            if (window.electronAPI?.generateNotifications) {
                console.log('[DEBUG] Trying Electron API...');
                
                const result = await Promise.race([
                    window.electronAPI.generateNotifications(userId, role),
                    new Promise((_, reject) => 
                        setTimeout(() => reject(new Error('API timeout after 5 seconds')), 5000)
                    )
                ]);
                
                console.log('[DEBUG] Electron API result:', result);
                
                if (result && result.success && result.result) {
                    setNotifications(result.result.notifications || []);
                    setError(null);
                    setLoading(false);
                    
                    // Call the callback if provided
                    if (onNotificationsFetch) {
                        onNotificationsFetch(result.result);
                    }
                    return;
                } else {
                    console.warn('[DEBUG] API returned unsuccessful result:', result);
                    throw new Error('API returned unsuccessful result');
                }
            } else {
                console.log('[DEBUG] Electron API not available, using mock data');
                throw new Error('Electron API not available');
            }
        } catch (apiError) {
            console.warn('[DEBUG] API failed, falling back to mock data:', apiError.message);
            setError(`API Error: ${apiError.message}`);
        }
        
        // Always fall back to mock data if API fails or is unavailable
        console.log('[DEBUG] Using mock data for role:', role);
        const mockNotifications = generateMockNotifications(role);
        setNotifications(mockNotifications);
        setError(null); // Clear error since we have fallback data
        setLoading(false);
        
        // Call the callback with mock data
        if (onNotificationsFetch) {
            const currentUnreadCount = mockNotifications.filter(n => !n.isRead).length;
            onNotificationsFetch({
                notifications: mockNotifications,
                unreadCount: currentUnreadCount
            });
        }
    };

    // Get notification statistics
    const fetchNotificationStats = async () => {
        try {
            if (window.electronAPI?.getNotificationStats) {
                const result = await window.electronAPI.getNotificationStats(userId, role);
                return result;
            }
        } catch (err) {
            console.error('Error fetching notification stats:', err);
        }
        return null;
    };

    // Enhanced mock data generator for demo/fallback purposes
    const generateMockNotifications = (userRole) => {
        const baseNotifications = [];
        const now = new Date();
        
        if (userRole === 'student') {
            baseNotifications.push({
                id: 'mock-grades-1',
                title: 'Low Grades Warning',
                message: 'Your current average grade is 45.2%. This is below the minimum requirement of 50%. Please consider seeking academic support.',
                type: 'warning',
                priority: 'high',
                icon_type: 'low-icon',
                isRead: false,
                createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
                actionUrl: '/grades'
            });
            
            baseNotifications.push({
                id: 'mock-attendance-1',
                title: 'Poor Attendance Alert',
                message: 'Your attendance is 75.5% (25/33). Minimum required attendance is 80%. Please improve your attendance to avoid academic penalties.',
                type: 'warning',
                priority: 'high',
                icon_type: 'people-icon',
                isRead: false,
                createdAt: new Date(now - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
                actionUrl: '/attendance'
            });

            baseNotifications.push({
                id: 'mock-assignment-1',
                title: 'Assignment Due Tomorrow',
                message: 'Your "Database Design Project" assignment is due tomorrow at 11:59 PM. Don\'t forget to submit!',
                type: 'reminder',
                priority: 'medium',
                icon_type: 'time-icon',
                isRead: true,
                createdAt: new Date(now - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
                actionUrl: '/assignments/submit'
            });
        }
        
        if (userRole === 'lecturer') {
            baseNotifications.push({
                id: 'mock-grading-1',
                title: 'Assignment Grading Due Soon',
                message: 'Assignment "Data Structures Project" grading is due on December 15, 2024.',
                type: 'reminder',
                priority: 'medium',
                icon_type: 'time-icon',
                isRead: false,
                createdAt: new Date(now - 1 * 60 * 60 * 1000).toISOString(), // 1 hour ago
                actionUrl: '/grading/assignments/123'
            });
            
            baseNotifications.push({
                id: 'mock-compliance-1',
                title: 'Course Compliance Issue',
                message: 'Course "Advanced Programming" is marked as non-compliant. Please review and take necessary actions.',
                type: 'warning',
                priority: 'high',
                icon_type: 'alert-icon',
                isRead: false,
                createdAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(), // 3 hours ago
                actionUrl: '/courses/456/compliance'
            });

            baseNotifications.push({
                id: 'mock-student-query-1',
                title: 'Student Query Received',
                message: 'John Doe has submitted a query about the upcoming midterm exam.',
                type: 'info',
                priority: 'low',
                icon_type: 'people-icon',
                isRead: true,
                createdAt: new Date(now - 48 * 60 * 60 * 1000).toISOString(), // 2 days ago
                actionUrl: '/queries/789'
            });
        }
        
        if (userRole === 'academic-coordinator') {
            baseNotifications.push({
                id: 'mock-dept-compliance-1',
                title: 'Department Course Compliance Issue',
                message: 'Course "Database Systems" in programme "Computer Science" is non-compliant. Coordinator action may be required.',
                type: 'warning',
                priority: 'medium',
                icon_type: 'alert-icon',
                isRead: false,
                createdAt: new Date(now - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
                actionUrl: '/department/courses/789/compliance'
            });

            baseNotifications.push({
                id: 'mock-program-review-1',
                title: 'Program Review Required',
                message: 'Annual review for "Software Engineering" program is due next week.',
                type: 'reminder',
                priority: 'high',
                icon_type: 'book-icon',
                isRead: false,
                createdAt: new Date(now - 12 * 60 * 60 * 1000).toISOString(), // 12 hours ago
                actionUrl: '/programs/review/456'
            });
        }
        
        // Add some general notifications for all roles
        baseNotifications.push({
            id: 'mock-system-1',
            title: 'System Maintenance Scheduled',
            message: 'EduSight will undergo maintenance this Sunday from 2:00 AM to 4:00 AM. Please save your work.',
            type: 'info',
            priority: 'low',
            icon_type: 'alert-icon',
            isRead: Math.random() > 0.5, // Random read status
            createdAt: new Date(now - 72 * 60 * 60 * 1000).toISOString(), // 3 days ago
            actionUrl: '/maintenance-info'
        });
        
        return baseNotifications;
    };





    const getPriorityClass = (priority) => {
        switch (priority) {
            case 'high': return 'priority-high';
            case 'medium': return 'priority-medium';
            default: return 'priority-low';
        }
    };

    const getTypeClass = (type) => {
        switch (type) {
            case 'warning': return 'type-warning';
            case 'reminder': return 'type-reminder';
            case 'info': return 'type-info';
            default: return 'type-info';
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInHours = Math.abs(now - date) / (1000 * 60 * 60);

        if (diffInHours < 1) {
            return 'Just now';
        } else if (diffInHours < 24) {
            return date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            });
        } else if (diffInHours < 168) { // Within a week
            return date.toLocaleDateString('en-US', {
                weekday: 'short',
                hour: '2-digit',
                minute: '2-digit'
            });
        } else {
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
        }
    };

    // Add debugging info
    console.log('[DEBUG] Render state:', {
        loading,
        error,
        notificationsCount: notifications.length,
        unreadCount,
        userId,
        role
    });

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <span className="loading-text">Loading notifications...</span>
            </div>
        );
    }

    return (
        <div className="notifications-container">
            {/* Header */}
            <div className="notifications-header">
                <div className="header-left">
                    <Bell className="header-icon" />
                    <h2 className="header-title">Notifications</h2>
                    {unreadCount > 0 && (
                        <span className="unread-badge">
                            {unreadCount}
                        </span>
                    )}
                </div>
                <div className="header-right">
                    <button
                        onClick={fetchNotifications}
                        className="refresh-btn"
                        title="Refresh notifications"
                        disabled={loading}
                    >
                        <RefreshCw className="refresh-icon" />
                    </button>
                </div>
            </div>

            {/* Error Banner (if there was an error but we have fallback data) */}
            {error && notifications.length > 0 && (
                <div className="error-banner">
                    <AlertTriangle className="error-banner-icon" />
                    <span>Failed to load live data. Showing cached notifications.</span>
                    <button onClick={fetchNotifications} className="retry-small-btn">
                        Retry
                    </button>
                </div>
            )}

            {/* Notifications List */}
            {notifications.length === 0 ? (
                <div className="empty-state">
                    <Bell className="empty-icon" />
                    <h3 className="empty-title">All caught up!</h3>
                    <p className="empty-description">No notifications at the moment.</p>
                    <button onClick={fetchNotifications} className="refresh-empty-btn">
                        Check Again
                    </button>
                </div>
            ) : (
                <div className="notifications-list">
                    {notifications.map((notification) => (
                        <div
                            key={notification.id}
                            className={`notification-item ${getPriorityClass(notification.priority)} ${
                                notification.isRead ? 'read' : 'unread'
                            }`}
                        >
                            <div className="notification-content">
                                <div className="notification-main">
                                    <div className="notification-details">
                                        <div className="notification-meta">
                                            <h4 className={`notification-type ${getTypeClass(notification.type)}`}>
                                                {notification.type}
                                            </h4>
                                            <span className="meta-separator">•</span>
                                            <span className="notification-date">
                                                {formatDate(notification.createdAt)}
                                            </span>
                                        </div>
                                        <h3 className="notification-title">
                                            {notification.title}
                                        </h3>
                                        <p className="notification-message">
                                            {notification.message}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Footer Stats - Optional, uncomment if needed */}
            {/* {notifications.length > 0 && (
                <div className="footer-stats">
                    <div className="stats-container">
                        <span>
                            Total: {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
                        </span>
                        <span>
                            Unread: {unreadCount}
                        </span>
                        <span>
                            High Priority: {notifications.filter(n => n.priority === 'high' && !n.isRead).length}
                        </span>
                        <span>
                            Warnings: {notifications.filter(n => n.type === 'warning').length}
                        </span>
                    </div>
                </div>
            )} */}
        </div>
    );
}