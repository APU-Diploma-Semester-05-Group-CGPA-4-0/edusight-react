import { useState, useEffect } from 'react';
import { useNavigate } from "react-router-dom";
import { useToast } from '../../../frontend/views/shared/toast-notification/Toast-Notification';

export const Logout = () => {
    const navigate = useNavigate();
    const { showToast } = useToast();

    const handleLogout = () => {
        try {
            localStorage.clear();
            sessionStorage.clear();

            showToast("Logged out successfully", "success");

            navigate('/login');
        }catch (error) {
            showToast("Logged out failed", "error");
        }        
    };
    return handleLogout;
};