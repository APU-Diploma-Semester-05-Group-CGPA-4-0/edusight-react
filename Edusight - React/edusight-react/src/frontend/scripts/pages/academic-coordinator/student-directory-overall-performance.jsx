import React, { useEffect, useRef, useState } from 'react';
import { Chart } from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';

// npm install chart.js
// npm install chartjs-plugin-datalabels (for label in performance ratio)

const chartBackgroundClrLight = [
    'rgb(252, 169, 169, 0.5)', 'rgb(255, 195, 145, 0.5)', 'rgb(255, 232, 163, 0.5)', 
    'rgb(179, 255, 193, 0.5)', 'rgb(145, 207, 255, 0.5)', 'rgb(182, 158, 255, 0.5)', 
    'rgb(218, 217, 219, 0.5)', 'rgb(255, 182, 193, 0.5)', 'rgb(175, 238, 238, 0.5)',
    'rgb(221, 160, 221, 0.5)', 'rgb(240, 230, 140, 0.5)'];

const chartBackgroundClrDark = [
    'rgb(255, 99, 99, 0.2)', 'rgb(255, 164, 99, 0.2)', 'rgb(255, 211, 99, 0.2)', 
    'rgb(99, 255, 167, 0.2)', 'rgb(99, 211, 255, 0.2)', 'rgb(146, 99, 255, 0.2)', 
    'rgb(186, 186, 186, 0.2)', 'rgb(255, 105, 180, 0.2)', 'rgb(64, 224, 208, 0.2)', 
    'rgb(199, 21, 133, 0.2)', 'rgb(218, 165, 32, 0.2)'];

const chartBorderClr = [
    'rgb(255, 127, 127)', 'rgb(255, 164, 99)', 'rgb(255, 211, 99)', 
    'rgb(99, 245, 162)', 'rgb(99, 211, 255)', 'rgb(146, 99, 255)', 
    'rgb(186, 186, 186)', 'rgb(255, 20, 147)', 'rgb(0, 206, 209)', 
    'rgb(186, 85, 211)', 'rgb(255, 215, 0)' ];

// ================================================== Performance Trends Across Assessments ==================================================
export function PerformanceTrendsAcrossAssessments() {
    const chartRef = useRef();
    const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');

    async function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';

        const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result  
            .filter(d => userDepartment.includes(d.programme_department)).map(d => d.programme_id);
        const departmentIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result
            .filter(d => departmentProgrammes.includes(d.programme_id)).map(d => d.intake_id);
        const departmentRunningcourse = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result
            .filter(d => departmentIntakes.includes(d.intake_id)).map(d => d.running_course_id);
        const departmentAssessments = (await window.electronAPI.fetchAllRows("COURSE_ASSESSMENT_T")).result
            .filter(d => departmentRunningcourse.includes(d.running_course_id)).map(a => a.assessment_id);
        const assessmentGradeTable = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSESSMENT_T")).result
            .filter(a => departmentAssessments.includes(a.assessment_id))
            .sort((a, b) => new Date(a.student_assessment_graded_at) - new Date(b.student_assessment_graded_at));
        const assessmentGradeMonth = assessmentGradeTable.map(a => a.student_assessment_graded_at)
            .map(dateStr => {
                const date = new Date(dateStr);
                return date.toLocaleString('default', { month: 'short' }); // default means default locale
            });
        const assessmentMarks = assessmentGradeTable.map(a => a.student_assessment_marks);

        const assessmentMonthMark = {};
        assessmentGradeMonth.forEach((month, index) => {
            if (!assessmentMonthMark[month]) {
                assessmentMonthMark[month] = [];
            }
            assessmentMonthMark[month].push(assessmentMarks[index]);
        });
        const assessmentUniqueMonth = [...new Set(assessmentGradeMonth)];
        const finalAssessmentMarks = assessmentUniqueMonth.map(month => {
            const mark = assessmentMonthMark[month];
            if (mark.length === 1) return mark[0];
            const total = mark.reduce((sum, m) => sum + m, 0); // .reduce((accumulator, current value) => operation, initial value of accumulator)
            return (total / mark.length).toFixed(2);
        });
        // console.log('department programme:', departmentProgrammes)
        // console.log('department intakes:', departmentIntakes)
        // console.log('department running course: ', departmentRunningcourse)
        // console.log('department assessment: ', departmentAssessments);
        // console.log('assessment grade: ', assessmentGradeTable);
        // console.log('assessment grade month: ', assessmentUniqueMonth);
        // console.log('assessment marks: ', finalAssessmentMarks);

        const performanceTrendAssessmentData = {
            months: ['', ...assessmentUniqueMonth],
            performances: [null, ...finalAssessmentMarks]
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
                        },
                        ticks: {
                            color: isDark ? '#9c9c9cff' : '#666666'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        max: 100,
                        grid: {
                            color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            color: isDark ? '#9c9c9cff' : '#666666'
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
// ================================================== Performance Trends Across Assignments ==================================================
export function PerformanceTrendsAcrossAssignments() {
    const chartRef = useRef();
    const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');

    async function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';

        const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result  
            .filter(d => userDepartment.includes(d.programme_department)).map(d => d.programme_id);
        const departmentIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result
            .filter(d => departmentProgrammes.includes(d.programme_id)).map(d => d.intake_id);
        const departmentRunningcourse = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result
            .filter(d => departmentIntakes.includes(d.intake_id)).map(d => d.running_course_id);
        const departmentAssignments = (await window.electronAPI.fetchAllRows("COURSE_ASSIGNMENT_T")).result
            .filter(d => departmentRunningcourse.includes(d.running_course_id)).map(a => a.assignment_id);
        const assignmentGradeTable = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSIGNMENT_T")).result
            .filter(a => departmentAssignments.includes(a.assignment_id))
            .sort((a, b) => new Date(a.student_assignment_graded_at) - new Date(b.student_assignment_graded_at));
        const assignmentGradeMonth = assignmentGradeTable.map(a => a.student_assignment_graded_at)
            .map(dateStr => {
                const date = new Date(dateStr);
                return date.toLocaleString('default', { month: 'short' }); // default = default locale
            });
        const assignmentMarks = assignmentGradeTable.map(a => a.student_assignment_marks);

        const assignmentMonthMark = {};
        assignmentGradeMonth.forEach((month, index) => {
            if (!assignmentMonthMark[month]) {
                assignmentMonthMark[month] = [];
            }
            assignmentMonthMark[month].push(assignmentMarks[index]);            
        });
        const assignmentUniqueMonth = [...new Set(assignmentGradeMonth)];
        const finalAssignmentMarks = assignmentUniqueMonth.map(month => {
            const mark = assignmentMonthMark[month];
            if (mark.length === 1) return mark[0];
            const total = mark.reduce((sum, m) => sum + m, 0);
            return (total / mark.length).toFixed(2);
        });

        const performanceTrendAssignmentData = {
            months: ['', ...assignmentUniqueMonth],
            performances: [null, ...finalAssignmentMarks]
        };

        const ctx = document.getElementById('performanceTrendAssignmentChart')?.getContext('2d');    

        // Destroy existing chart instance to prevent re-render
        if (chartRef.current) {
            chartRef.current.destroy();
        }

        // Create new chart instance
        chartRef.current = new Chart(ctx, {
            type: 'line',
            data: {
                labels: performanceTrendAssignmentData.months,
                datasets: [{
                    data: performanceTrendAssignmentData.performances,
                    backgroundColor: isDark ? 'rgb(99, 211, 255, 0.2)': 'rgb(145, 207, 255, 0.5)',
                    borderColor: 'rgb(99, 211, 255)',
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
                        },
                        ticks: {
                            color: isDark ? '#9c9c9cff' : '#666666'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        max: 100,
                        grid: {
                            color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            color: isDark ? '#9c9c9cff' : '#666666'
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
        })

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
        <div style={{width: '100%', height: '100%'}} className='department-student-performance-trend'>
            <canvas id="performanceTrendAssignmentChart"></canvas>
        </div>
    );
}
// ================================================== Grade Distribution Chart ==================================================
export function GradeDistributionChart() {
    const chartRef = useRef();
    const [hasData, setHasData] = useState(true);

    async function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');

        const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(d => userDepartment.includes(d.programme_department)).map(d => d.programme_id);
        const departmentIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result.filter(d => departmentProgrammes.includes(d.programme_id)).map(d => d.intake_id);
        const departmentStudents = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(d => departmentIntakes.includes(d.student_intake_id));
        const studentCourseFinalMarkTable = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T")).result.filter(s => departmentStudents.map(d => d.user_id).includes(s.student_number))
        const grades = new Set(studentCourseFinalMarkTable.map(g => g.student_final_grades).filter(g => g !== null));
        const gradeHeadCount = Array.from(grades).reduce((count, grade) => {
            count[grade] = 0;
            return count;
        }, {}); // initialize empty object

        if (studentCourseFinalMarkTable.length === 0) {
            setHasData(false);
        }

        studentCourseFinalMarkTable.forEach(row => {
            const grade = row.student_final_grades;
            if (grade in gradeHeadCount) {
                gradeHeadCount[grade] ++;
            }
        })

        // console.log('department programme: ', departmentProgrammes)
        // console.log('department intake: ', departmentIntakes);
        // console.log('department student: ', departmentStudents)
        // console.log('studnet course final mark: ', studentCourseFinalMarkTable)
        // console.log('grades', grades)
        // console.log(gradeHeadCount);
        // console.log('grade: ', Object.keys(gradeHeadCount));
        // console.log('grade headcount: ', Object.values(gradeHeadCount));

        const gradeData = {
            grade: Object.keys(gradeHeadCount),
            headcount: Object.values(gradeHeadCount)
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
                // radius: '30%',
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            pointStyle: 'rectRounded',
                            font: {
                                size: 14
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

        return() => {
            themeDetector.disconnect();
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        }
    }, []);

    return (
        <div style={{height: 160, width: '100%'}} className='department-student-grade-distribution'>
            {hasData ? (
                <canvas id="gradeDistributionChart"></canvas>
            ) : (
                <p style={{fontStyle: 'italic', textAlign: 'center', color: '#686868', paddingTop: 60, fontSize: 25}}>No data...</p>
            )}
            
        </div>
    );
}
// ================================================== Department Student Performance Ratio ==================================================
Chart.register(ChartDataLabels);
export function DepartmentStudentPerformanceRatio() {
    const chartRef = useRef();
    const [ hasData, setHasData ] = useState(true);
    const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');

    async function createChart() {
        const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(d => userDepartment.includes(d.programme_department)).map(d => d.programme_id);
        const departmentIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result.filter(d => departmentProgrammes.includes(d.programme_id)).map(d => d.intake_id);
        const departmentStudents = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(d => departmentIntakes.includes(d.student_intake_id));
        const studentCourseFinalMarkTable = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T")).result.filter(s => departmentStudents.map(d => d.user_id).includes(s.student_number))
        const passRecords = studentCourseFinalMarkTable.filter(mark => mark.student_final_marks > 40);
        const failRecords = studentCourseFinalMarkTable.filter(mark => mark.student_final_marks <= 40);
        const passRate = (passRecords.length / studentCourseFinalMarkTable.length * 100).toFixed(2);
        const failRate = (failRecords.length / studentCourseFinalMarkTable.length * 100).toFixed(2);

        if (studentCourseFinalMarkTable.length === 0) {
            setHasData(false);
            if (chartRef.current) {
                chartRef.current.destroy();
                chartRef.current = null;
            }
            return;
        }

        const canvasElement = document.getElementById('departmentStudentPerformanceRatio');
        if (!canvasElement) {
            // Canvas doesn't exist yet (probably because hasData is false), return early
            return;
        }

        const ctx = canvasElement.getContext('2d');

        if (chartRef.current) {
            chartRef.current.destroy();
        }

        const datasets = [];

        if (passRate > 0) {
            datasets.push({
                label: 'Pass',
                data: [passRate],
                backgroundColor: '#E4F9EE',
                borderColor: '#26B667',
                borderWidth: 1.8,
                borderSkipped: false
            });
        }

        if (failRate > 0) {
            datasets.push({
                label: 'Fail',
                data: [failRate],
                backgroundColor: '#FBE2E6',
                borderColor: '#ED7087',
                borderWidth: 1.8,
            });
        }

        // Return early if there's no data to show
        if (datasets.length === 0) {
            setHasData(false);
            return;
        }

        chartRef.current = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [''],
                datasets: datasets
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
                        textAlign: 'center',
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
        <div className='department-student-performance-ratio'>
            {hasData ? (
                <canvas id="departmentStudentPerformanceRatio"></canvas>
            ) : (
                <p style={{fontStyle: 'italic', textAlign: 'center', color: '#686868', paddingTop: 30, fontSize: 25}}>No data...</p>
            )}
            
        </div>
    );
}