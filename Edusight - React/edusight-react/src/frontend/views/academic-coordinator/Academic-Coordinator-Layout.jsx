import NavBar from '../components/Nav-Bar';
import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';

export default function AcademicCoordinatorLayout() {
    const [unreadCount, setUnreadCount] = useState(0);

    const handleNotificationsFetch = (data) => {
        setUnreadCount(data.unreadCount || 0);
    };

    return (
        <>
            <NavBar role='academic-coordinator' unreadNotificationCount={unreadCount} />
            <main>
                <Outlet context={{ handleNotificationsFetch }} />
            </main>
        </>
    );
}