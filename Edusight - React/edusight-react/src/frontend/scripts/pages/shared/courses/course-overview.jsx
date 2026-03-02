import React, { useEffect, useRef } from 'react';
import { Chart } from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';

const chartBackgroundClrLight = ['rgb(252, 169, 169, 0.5)', 'rgb(255, 195, 145, 0.5)', 'rgb(255, 232, 163, 0.5)', 'rgb(179, 255, 193, 0.5)', 'rgb(145, 207, 255, 0.5)', 'rgb(182, 158, 255, 0.5)', 'rgb(218, 217, 219, 0.5)'];
const chartBackgroundClrDark = ['rgb(255, 99, 99, 0.2)', 'rgb(255, 164, 99, 0.2)', 'rgb(255, 211, 99, 0.2)', 'rgb(99, 255, 167, 0.2)', 'rgb(99, 211, 255, 0.2)', 'rgb(146, 99, 255, 0.2)', 'rgb(186, 186, 186, 0.2)'];
const chartBorderClr = ['rgb(255, 127, 127)', 'rgb(255, 164, 99)', 'rgb(255, 211, 99)', 'rgb(99, 245, 162)', 'rgb(99, 211, 255)', 'rgb(146, 99, 255)', 'rgb(186, 186, 186)'];

export function PerformanceTrendsAcrossAssessments() {
    const chartRef = useRef();
    
    function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        const performanceTrendAssessmentData = {
            months: ['', 'Assessment 01', 'Assessment 02', 'Assessment 03'],
            performances: [null, 60, 72, 83]
        };

        const ctx = document.getElementById('performanceTrendAssessmentChart')?.getContext('2d');    

        // Destroy existing chart instance to prevent re-render
        if (chartRef.current) {
            chartRef.current.destroy();
        }

        // Create new chart instance
        chartRef.current = new Chart(ctx, {
            type: 'line',
            data: {
                labels: performanceTrendAssessmentData.months,
                datasets: [{
                    data: performanceTrendAssessmentData.performances,
                    backgroundColor: isDark ? 'rgb(99, 255, 167, 0.2)': 'rgb(179, 255, 193, 0.5)',
                    borderColor: 'rgb(99, 245, 162)',
                    borderWidth: 1.8,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    datalabels: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
                        }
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
        });

        return() => {
            themeDetector.disconnect();
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        };
    }, []);

    return (
        <div style={{width: '100%', height: '100%'}} className='department-student-performance-trend'>
            <canvas id="performanceTrendAssessmentChart"></canvas>
        </div>
    );
}

export function CourseGradeDistribution() {
    const chartRef = useRef();

    function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        const gradeData = {
            grade: ['A', 'B', 'C', 'D'],
            headcount: [5, 10, 15, 20]
        };

        const ctx = document.getElementById('gradeDistributionChart')?.getContext('2d');

        // Destroy existing chart instance to prevent re-render
        if (chartRef.current) {
            chartRef.current.destroy();
        }

        // Create new chart instance
        chartRef.current = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: gradeData.grade,
                datasets: [{
                data: gradeData.headcount,
                backgroundColor: isDark ? chartBackgroundClrDark.slice(0, gradeData.headcount.length) : chartBackgroundClrLight.slice(0, gradeData.headcount.length),
                borderColor: chartBorderClr.slice(0, gradeData.headcount.length),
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
                            padding: 20,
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
        <div style={{height: 213}} className='course-grade-distribution-chart'>
            <canvas id="gradeDistributionChart"></canvas>
        </div>
    );
}

// ================================================== Department Student Performance Ratio ==================================================
Chart.register(ChartDataLabels);
// Chart.register(annotationPlugin);
export function OverallStudentPerformanceRatio() {
    const chartRef = useRef();

    function createChart() {
        const passRate = 70;
        const failRate = 30;
    
        const ctx = document.getElementById('departmentStudentPerformanceRatio').getContext('2d');

        if (chartRef.current) {
            chartRef.current.destroy();
        }

        chartRef.current = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [''],
                datasets: [
                    {
                        label: 'Pass',
                        data: [passRate],
                        backgroundColor: '#E4F9EE',
                        borderColor: '#26B667',
                        borderWidth: 1.8,
                        borderSkipped: false
                    },
                    {
                        label: 'Fail',
                        data: [failRate],
                        backgroundColor: '#FBE2E6',
                        borderColor: '#ED7087',
                        borderWidth: 1.8,
                    }
                ]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    datalabels: {
                        display: true,
                        align: 'center',
                        anchor: 'center',
                        color: function (datalabel) {
                            return [datalabel.dataset.label === 'Pass' ? '#26B667' : '#E97370']
                        },
                        formatter: function (rate, datalabel) {
                            return [datalabel.dataset.label, `${rate}%`];
                        },
                        font: {
                            style: 'italic',
                            size: 18,
                            weight: 'bold',
                            lineHeight: 2
                        }
                    },
                    legend: {
                        display: false
                    },
                    tooltip: {
                        enabled: false
                    }
                },
                scales: {
                    x: {
                        stacked: true,
                        max: 100,
                        ticks: { display: false },
                        grid: { display: false }
                    },
                    y: {
                        stacked: true,
                        grid: { display: false },
                        ticks: { display: false }
                    }
                }
                // annotation: {
                //     annotations: {
                //         dividerLine: {
                //             type: 'line',
                //             xMin: 50,
                //             xMax: 50,
                //             borderColor: '#888',
                //             borderWidth: 2,
                //             borderDash: [6, 6],
                //             label: {
                //                 display: false
                //             }
                //         }
                //     }
                // }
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
        });

        return() => {
            themeDetector.disconnect();
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        }
    }, []);

    return (
        <div style={{width: '100%', height: '100%'}} className='department-student-performance-ratio'>
            <canvas id="departmentStudentPerformanceRatio"></canvas>
        </div>
    );
}