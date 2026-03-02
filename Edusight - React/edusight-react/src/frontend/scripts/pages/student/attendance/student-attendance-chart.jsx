import React, { useEffect, useRef, useCallback } from 'react';
import { Chart } from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';

// Custom colors for attendance: Present (green), Absent (red), Late (orange/yellow)
const attendanceBackgroundLight = ['rgb(179, 255, 193, 0.5)', 'rgb(252, 169, 169, 0.5)', 'rgb(255, 195, 145, 0.5)'];
const attendanceBackgroundDark = ['rgb(99, 255, 167, 0.2)', 'rgb(255, 99, 99, 0.2)', 'rgb(255, 164, 99, 0.2)'];
const attendanceBorderClr = ['rgb(99, 245, 162)', 'rgb(255, 127, 127)', 'rgb(255, 164, 99)'];

// ================================================== Attendance Breakdown Chart ==================================================
Chart.register(ChartDataLabels);

export function AttendanceBreakdownChart({ data, attendanceData }) {
    const chartRef = useRef();

    // FIXED: Process the attendance data to get counts
    const getAttendanceCounts = () => {
        // If we have overall stats data, use that (THIS IS THE FIX)
        if (data) {
            console.log('Chart receiving data:', data); // Debug log
            
            return {
                present: data.present_count || 0,  // FIXED: Use present_count
                absent: data.absent_count || 0,    // FIXED: Use absent_count  
                late: data.late_count || 0,        // FIXED: Use late_count
                total: (data.present_count || 0) + (data.absent_count || 0) + (data.late_count || 0)
            };
        }

        // If we have detailed attendance data, calculate from that
        if (attendanceData && typeof attendanceData === 'object') {
            let present = 0, absent = 0, late = 0, total = 0;

            Object.values(attendanceData).forEach(course => {
                if (course.summary) {
                    present += course.summary.presentCount || 0;
                    absent += course.summary.absentCount || 0;
                    late += course.summary.lateCount || 0; // FIXED: Use lateCount from summary
                    total += course.summary.totalClasses || 0;
                }
            });

            return { present, absent, late, total };
        }

        // Default fallback data
        return {
            present: 0,
            absent: 0,
            late: 0,
            total: 0
        };
    };

    const createChart = useCallback(() => {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        
        const attendanceCounts = getAttendanceCounts();
        
        console.log('Chart counts:', attendanceCounts); // Debug log
        
        // Prepare chart data
        const chartData = {
            labels: ['Present', 'Absent', 'Late'],
            values: [attendanceCounts.present, attendanceCounts.absent, attendanceCounts.late]
        };

        // Filter out zero values for better chart display
        const filteredLabels = [];
        const filteredValues = [];
        const filteredBackgroundColors = [];
        const filteredBorderColors = [];

        chartData.labels.forEach((label, index) => {
            if (chartData.values[index] > 0) {
                filteredLabels.push(label);
                filteredValues.push(chartData.values[index]);
                filteredBackgroundColors.push(
                    (isDark ? attendanceBackgroundDark : attendanceBackgroundLight)[index]
                );
                filteredBorderColors.push(attendanceBorderClr[index]);
            }
        });

        console.log('Filtered chart data:', { filteredLabels, filteredValues }); // Debug log

        const ctx = document.getElementById('attendanceBreakdownChart')?.getContext('2d');
        
        if (!ctx) return; // Exit if canvas element not found

        // Destroy existing chart instance to prevent re-render
        if (chartRef.current) {
            chartRef.current.destroy();
        }

        // Create new chart instance
        chartRef.current = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: filteredLabels.length > 0 ? filteredLabels : ['No Data'],
                datasets: [{
                    data: filteredValues.length > 0 ? filteredValues : [1],
                    backgroundColor: filteredValues.length > 0 ? filteredBackgroundColors : ['rgba(200, 200, 200, 0.3)'],
                    borderColor: filteredValues.length > 0 ? filteredBorderColors : ['rgba(200, 200, 200, 0.5)'],
                    borderWidth: 1.8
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
                            color: isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.5)',
                        }
                    },
                    datalabels: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                if (filteredValues.length === 0 || (filteredValues.length === 1 && filteredLabels[0] === 'No Data')) {
                                    return 'No attendance data available';
                                }
                                
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((sum, val) => sum + val, 0);
                                const percentage = Math.round((value / total) * 100);
                                return `${value} ${label.toLowerCase()} classes (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }, [data, attendanceData]);

    useEffect(() => {
        createChart();
        
        const themeDetector = new MutationObserver(() => {
            createChart();
        });

        themeDetector.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-theme']
        });

        return () => {
            themeDetector.disconnect();
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        };
    }, [createChart]);

    const attendanceCounts = getAttendanceCounts();
    const totalClasses = attendanceCounts.total;
    
    // FIXED: Calculate attendance percentage including both present and late
    const attendedClasses = attendanceCounts.present + attendanceCounts.late;
    const attendancePercentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;

    return (
        <div className="attendance-breakdown-container" style={{ padding: '20px' }}>
            <h2>
                Attendance Breakdown
                {/* {totalClasses > 0 && (
                    <span style={{ fontSize: '14px', fontWeight: 'normal', marginLeft: '10px', opacity: 0.7 }}>
                        ({attendancePercentage}% attendance rate)
                    </span>
                )} */}
            </h2>
            
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '300px',
                width: '100%'
            }}>
                <canvas id="attendanceBreakdownChart"></canvas>
            </div>
            
            {/* Summary statistics below the chart */}
            <div style={{
                marginTop: '20px',
                display: 'flex',
                justifyContent: 'space-around',
                backgroundColor: document.body.getAttribute('data-theme') === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                padding: '15px',
                borderRadius: '8px',
                gap: '10px'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '18px', fontWeight: 'bold', color: attendanceBorderClr[0] }}>
                        {attendanceCounts.present}
                    </div>
                    <div style={{ fontSize: '12px', opacity: 0.7 }}>Present Classes</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '18px', fontWeight: 'bold', color: attendanceBorderClr[1] }}>
                        {attendanceCounts.absent}
                    </div>
                    <div style={{ fontSize: '12px', opacity: 0.7 }}>Absent Classes</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '18px', fontWeight: 'bold', color: attendanceBorderClr[2] }}>
                        {attendanceCounts.late}
                    </div>
                    <div style={{ fontSize: '12px', opacity: 0.7 }}>Late Classes</div>
                </div>
                {totalClasses > 0 && (
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '18px', fontWeight: 'bold', opacity: 0.8 }}>
                            {totalClasses}
                        </div>
                        <div style={{ fontSize: '12px', opacity: 0.7 }}>Total Classes</div>
                    </div>
                )}
            </div>
            
            {/* No data message */}
            {totalClasses === 0 && (
                <div style={{
                    textAlign: 'center',
                    padding: '20px',
                    opacity: 0.6,
                    fontStyle: 'italic'
                }}>
                    No attendance data available to display
                </div>
            )}
        </div>
    );
}