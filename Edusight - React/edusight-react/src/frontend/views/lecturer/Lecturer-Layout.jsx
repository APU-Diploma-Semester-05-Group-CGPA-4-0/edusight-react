import NavBar from '../components/Nav-Bar';
import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';

export default function LecturerLayout() {
    const [unreadCount, setUnreadCount] = useState(0);

    const handleNotificationsFetch = (data) => {
        setUnreadCount(data.unreadCount || 0);
    };

    return (
        <>
            <NavBar role='lecturer' unreadNotificationCount={unreadCount} />
            <main>
                <Outlet context={{ handleNotificationsFetch }} />
            </main>
        </>
    );
}