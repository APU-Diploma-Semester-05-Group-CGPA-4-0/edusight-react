import React, { useEffect, useRef } from 'react';
import { Chart } from 'chart.js/auto';

const chartBackgroundClrLight = ['rgb(252, 169, 169, 0.5)', 'rgb(255, 195, 145, 0.5)', 'rgb(179, 255, 193, 0.5)'];
const chartBackgroundClrDark = ['rgb(255, 99, 99, 0.2)', 'rgb(255, 164, 99, 0.2)', 'rgb(99, 255, 167, 0.2)'];
const chartBorderClr = ['rgb(255, 127, 127)', 'rgb(255, 164, 99)', 'rgb(99, 245, 162)'];

export function CourseAttendanceDistribution({ present, late, absent }) {
    const chartRef = useRef();

    function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        const attendanceData = {
            attendance: ['Absence', 'Late', 'Presence'],
            headcount: [absent, late, present]
        };

        const ctx = document.getElementById('attendanceDistributionChart')?.getContext('2d');

        // Destroy existing chart instance to prevent re-render
        if (chartRef.current) {
            chartRef.current.destroy();
        }

        // Create new chart instance
        chartRef.current = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: attendanceData.attendance,
                datasets: [{
                data: attendanceData.headcount,
                backgroundColor: isDark ? chartBackgroundClrDark.slice(0, attendanceData.headcount.length) : chartBackgroundClrLight.slice(0, attendanceData.headcount.length),
                borderColor: chartBorderClr.slice(0, attendanceData.headcount.length),
                borderWidth: 1.8,
                radius: '70%',
                padding: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            padding: 30,
                            usePointStyle: true,
                            pointStyle: 'rectRounded',
                            font: {
                                size: 16
                            },
                            color: isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.5)'
                        }
                    },
                    datalabels: {
                        display: false
                    }
                }
            }
        });
    }
    useEffect(() => {
        createChart();
        const themeDetector = new MutationObserver(() => {
            createChart();
        });

        themeDetector.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-theme']
        })

        return () => {
            themeDetector.disconnect();
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        }

    }, []);

    return (
        <div style={{height: '100%', width: '60%'}} className='course-attendance-distribution-chart'>
            <canvas id="attendanceDistributionChart"></canvas>
        </div>
    );
}
