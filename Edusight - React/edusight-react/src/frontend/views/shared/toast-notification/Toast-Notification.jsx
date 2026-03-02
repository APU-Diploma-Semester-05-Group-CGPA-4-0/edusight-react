import { createContext, useContext, useState } from 'react';
const ToastContext = createContext();

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const showToast = (message, type = 'success', duration = 3000) => {
    const id = Date.now();
    const newToast = { id, message, type };

    setToasts(prev => [...prev, newToast]);

    setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
        }, duration);
    };

    return (
        <ToastContext.Provider value={{ showToast }}>
        {children}
        <div className="toast-container">
            {toasts.map((toast) => (
            <div key={toast.id} className={` toast ${toast.type} `}>
                {toast.message}
            </div>
            ))}
        </div>
        </ToastContext.Provider>
    );
}

export const useToast = () => useContext(ToastContext);