// src/hooks/useTheme.js
import { useEffect, useState } from 'react';

export default function useTheme() {
    const [theme, setTheme] = useState('light');

    // On mount, load theme from localStorage
    useEffect(() => {
        const stored = localStorage.getItem('theme');
        const initialTheme = stored ? stored : 'light';
        setTheme(initialTheme);
        document.body.setAttribute('data-theme', initialTheme);
    }, []);

    // Update icon + localStorage when theme changes
    useEffect(() => {
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
    };

    const icon = theme === 'dark' ? 'light_mode' : 'dark_mode';

    return { theme, toggleTheme, icon };
}


