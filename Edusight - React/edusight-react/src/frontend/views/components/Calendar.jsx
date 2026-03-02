import { useState } from 'react';

export default function Calendar() {
    const today = new Date();
    const [currentDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const getDaysArray = () => {
        const startDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const result = [];

        for (let i = 0; i < startDay; i++) {
        result.push('');
        }
        for (let i = 1; i <= daysInMonth; i++) {
        result.push(i);
        }
        return result;
    };

    const days = getDaysArray();

    return (
        <div className="calendar">
        <h4>{monthNames[month]} {year}</h4>
        <table className="calendar-table">
            <thead>
            <tr>
                <th>Sun</th><th>Mon</th><th>Tue</th><th>Wed</th>
                <th>Thu</th><th>Fri</th><th>Sat</th>
            </tr>
            </thead>
            <tbody>
            {
                [...Array(Math.ceil(days.length / 7))].map((_, weekIndex) => (
                <tr key={weekIndex}>
                    {days.slice(weekIndex * 7, weekIndex * 7 + 7).map((d, i) => (
                    <td key={i} className={d === today.getDate() && month === today.getMonth() && year === today.getFullYear() ? 'active-day' : ''}>
                        {d}
                    </td>
                    ))}
                </tr>
                ))
            }
            </tbody>
        </table>
        </div>
    );
}
