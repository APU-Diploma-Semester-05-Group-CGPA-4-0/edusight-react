import React, { useEffect, useRef, useState } from 'react';
import { Chart } from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification';

const chartBackgroundClrLight = ['rgb(252, 169, 169, 0.5)', 'rgb(255, 195, 145, 0.5)', 'rgb(255, 232, 163, 0.5)', 'rgb(179, 255, 193, 0.5)', 'rgb(145, 207, 255, 0.5)', 'rgb(182, 158, 255, 0.5)', 'rgb(218, 217, 219, 0.5)'];
const chartBackgroundClrDark = ['rgb(255, 99, 99, 0.2)', 'rgb(255, 164, 99, 0.2)', 'rgb(255, 211, 99, 0.2)', 'rgb(99, 255, 167, 0.2)', 'rgb(99, 211, 255, 0.2)', 'rgb(146, 99, 255, 0.2)', 'rgb(186, 186, 186, 0.2)'];
const chartBorderClr = ['rgb(255, 127, 127)', 'rgb(255, 164, 99)', 'rgb(255, 211, 99)', 'rgb(99, 245, 162)', 'rgb(99, 211, 255)', 'rgb(146, 99, 255)', 'rgb(186, 186, 186)'];

export function PerformanceTrendsAcrossAssessments() {
    const chartRef = useRef();
    const { showToast } = useToast();
    const [performanceData, setPerformanceData] = useState({
        assessments: [],
        averages: []
    });

    const runningCourseId = localStorage.getItem("running_course_id");

    const fetchPerformance = async () => {
        try {
            if (!runningCourseId) {
                console.warn("No running course ID found");
                return;
            }

            // Fetch assessments for this running_course_id
            const assessRes = await window.electronAPI.fetchAllRows("COURSE_ASSESSMENT_T");
            if (!assessRes.success) throw new Error("Failed to fetch COURSE_ASSESSMENT_T");
            
            const assessments = assessRes.result.filter(a => a.running_course_id === runningCourseId);

            const marksRes = await window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSESSMENT_T");
            if (!marksRes.success) throw new Error("Failed to fetch STUDENT_COURSE_ASSESSMENT_T");
            const marks = marksRes.result;
            
            const labels = [];
            const averages = [];
            const seenAssessments = new Set();

            assessments.forEach((assessment, index) => {
                const { assessment_details, assessments_created_date_time } = assessment;
                
                if (!assessment_details || !assessments_created_date_time) {
                    return;
                }

                const createdDate = assessments_created_date_time.split('T')[0];
                
                const uniqueKey = `${assessment_details}__${createdDate}`;
                if (seenAssessments.has(uniqueKey)) {
                    return;
                }
                seenAssessments.add(uniqueKey);

                labels.push(assessment_details);

                const matchingAssessments = assessments.filter(a => {
                    const aDate = a.assessments_created_date_time ? a.assessments_created_date_time.split('T')[0] : null;
                    return a.assessment_details === assessment_details && aDate === createdDate;
                });

                const assessmentIds = matchingAssessments.map(a => a.assessment_id);

                const relatedMarks = marks.filter(m =>
                    assessmentIds.includes(m.assessment_id) && 
                    m.student_assessment_marks !== null && 
                    m.student_assessment_marks !== undefined &&
                    m.student_assessment_marks !== ''
                );

                if (relatedMarks.length > 0) {
                    const total = relatedMarks.reduce((sum, m) => sum + Number(m.student_assessment_marks), 0);
                    const avg = total / relatedMarks.length;
                    averages.push(Math.round(avg * 100) / 100);
                } else {
                    averages.push(0);
                }
            });

            const finalLabels = ['', ...labels];  
            const finalAverages = [null, ...averages];

            setPerformanceData({
                assessments: finalLabels,
                averages: finalAverages
            });

        } catch (err) {
            console.error("Error fetching assessment performance", err);
            showToast("Failed to load performance trend data", "error");
        }
    };

    const createChart = (data) => {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        const ctx = document.getElementById('performanceTrendAssessmentChart')?.getContext('2d');
        if (!ctx) {
            console.error("Canvas element not found");
            return;
        }

        if (chartRef.current) chartRef.current.destroy();

        chartRef.current = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.assessments,
                datasets: [{
                    label: "Average Marks (%)",
                    data: data.averages,
                    backgroundColor: isDark ? 'rgba(99, 255, 167, 0.2)' : 'rgba(179, 255, 193, 0.5)',
                    borderColor: 'rgb(99, 245, 162)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3,
                    spanGaps: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: context => context.raw !== null ? `${context.raw}%` : ''
                        }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: "Assessment" },
                        grid: {
                            color: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        max: 100,
                        title: { display: true, text: "Average (%)" },
                        grid: {
                            color: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'
                        }
                    }
                }
            }
        });
    };

    useEffect(() => {
        fetchPerformance();
    }, [runningCourseId]);

    useEffect(() => {
        if (performanceData.assessments.length > 0) {
            createChart(performanceData);
        }

        const themeObserver = new MutationObserver(() => {
            if (performanceData.assessments.length > 0) {
                createChart(performanceData);
            }
        });

        themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });

        return () => {
            themeObserver.disconnect();
            if (chartRef.current) chartRef.current.destroy();
        };
    }, [performanceData]);

    return (
        <div style={{ width: '100%', height: '100%' }} className="department-student-performance-trend">
            <canvas id="performanceTrendAssessmentChart"></canvas>
        </div>
    );
}

export function CourseGradeDistribution() {
    const chartRef = useRef();
    const [gradeData, setGradeData] = useState({
        grade: [],
        headcount: []
    });
    const [error, setError] = useState(null);

    const runningCourseId = localStorage.getItem("running_course_id");

    const fetchGradeDistribution = async () => {
        if (!runningCourseId) {
            console.warn("No running course ID found");
            setGradeData({ grade: [], headcount: [] });
            return;
        }

        setError(null);
        
        try {
            // Fetch assessments for this running_course_id
            const [assessmentRes, studentAssessmentRes] = await Promise.all([
                window.electronAPI.fetchAllRows("COURSE_ASSESSMENT_T"),
                window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSESSMENT_T")
            ]);

            if (!assessmentRes.success || !studentAssessmentRes.success) {
                throw new Error("Failed to fetch assessment data");
            }

            // Get relevant assessments
            const relevantAssessments = assessmentRes.result.filter(
                assessment => assessment.running_course_id === runningCourseId
            );
            const assessmentIds = relevantAssessments.map(a => a.assessment_id);

            // Get assessment marks
            const relevantAssessmentMarks = studentAssessmentRes.result.filter(
                mark => assessmentIds.includes(mark.assessment_id) && 
                mark.student_assessment_marks !== null && 
                mark.student_assessment_marks !== undefined &&
                mark.student_assessment_marks !== ''
            );

            if (relevantAssessmentMarks.length === 0) {
                console.warn("No assessment marks found for the selected course");
                setGradeData({ grade: [], headcount: [] });
                return;
            }

            // Calculate average marks per student and convert to grades
            const studentMarksMap = {};
            relevantAssessmentMarks.forEach(mark => {
                const studentId = mark.student_number;
                if (!studentMarksMap[studentId]) {
                    studentMarksMap[studentId] = [];
                }
                studentMarksMap[studentId].push(Number(mark.student_assessment_marks));
            });

            // Convert averages to grades
            const gradeCountMap = {};

            Object.keys(studentMarksMap).forEach(studentId => {
                const marks = studentMarksMap[studentId];
                const averageMark = marks.reduce((sum, mark) => sum + mark, 0) / marks.length;
                
                // Convert average to grade
                let grade;
                if (averageMark >= 90) grade = 'A+';
                else if (averageMark >= 85) grade = 'A';
                else if (averageMark >= 80) grade = 'A-';
                else if (averageMark >= 75) grade = 'B+';
                else if (averageMark >= 70) grade = 'B';
                else if (averageMark >= 65) grade = 'B-';
                else if (averageMark >= 60) grade = 'C+';
                else if (averageMark >= 55) grade = 'C';
                else if (averageMark >= 50) grade = 'C-';
                else if (averageMark >= 45) grade = 'D+';
                else if (averageMark >= 40) grade = 'D';
                else if (averageMark >= 35) grade = 'D-';
                else if (averageMark >= 30) grade = 'F+';
                else if (averageMark >= 25) grade = 'F';
                else grade = 'F-';
                
                gradeCountMap[grade] = (gradeCountMap[grade] || 0) + 1;
            });

            const sortedGrades = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F+', 'F', 'F-'];
            
            const labels = [];
            const counts = [];

            sortedGrades.forEach(grade => {
                if (gradeCountMap[grade] && gradeCountMap[grade] > 0) {
                    labels.push(grade);
                    counts.push(gradeCountMap[grade]);
                }
            });

            Object.keys(gradeCountMap).forEach(grade => {
                if (!sortedGrades.includes(grade) && gradeCountMap[grade] > 0) {
                    labels.push(grade);
                    counts.push(gradeCountMap[grade]);
                }
            });

            setGradeData({ grade: labels, headcount: counts });

        } catch (err) {
            console.error("Error fetching grade distribution:", err);
            setError(err.message);
        }
    };

    const createChart = (data) => {
        if (!data.grade.length || !data.headcount.length) {
            console.warn("No data to create chart");
            return;
        }

        const isDark = document.body.getAttribute('data-theme') === 'dark';
        const ctx = document.getElementById('gradeDistributionChart')?.getContext('2d');
        if (!ctx) {
            console.error("Canvas context not found");
            return;
        }

        if (chartRef.current) {
            chartRef.current.destroy();
        }

        const defaultBackgroundColors = [
            '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
            '#FF9F40', '#FF6384', '#C9CBCF', '#4BC0C0', '#FF6384'
        ];
        
        const defaultBorderColors = [
            '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
            '#FF9F40', '#FF6384', '#C9CBCF', '#4BC0C0', '#FF6384'
        ];

        chartRef.current = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: data.grade,
                datasets: [{
                    data: data.headcount,
                    backgroundColor: typeof chartBackgroundClrDark !== 'undefined' 
                        ? (isDark 
                            ? chartBackgroundClrDark.slice(0, data.headcount.length) 
                            : chartBackgroundClrLight.slice(0, data.headcount.length))
                        : defaultBackgroundColors.slice(0, data.headcount.length),
                    borderColor: typeof chartBorderClr !== 'undefined'
                        ? chartBorderClr.slice(0, data.headcount.length)
                        : defaultBorderColors.slice(0, data.headcount.length),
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
    };

    useEffect(() => {
        fetchGradeDistribution();
    }, [runningCourseId]); 

    useEffect(() => {
        if (gradeData.grade.length > 0) {
            createChart(gradeData);
        }

        const themeDetector = new MutationObserver(() => {
            if (gradeData.grade.length > 0) {
                createChart(gradeData);
            }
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
    }, [gradeData]);

    if (error) {
        return (
            <div style={{ height: 213 }} className='course-grade-distribution-chart'>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'red' }}>
                    Error: {error}
                </div>
            </div>
        );
    }

    if (gradeData.grade.length === 0) {
        return (
            <div style={{ height: 213 }} className='course-grade-distribution-chart'>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                    No grade data available for this course
                </div>
            </div>
        );
    }

    return (
        <div style={{ height: 213 }} className='course-grade-distribution-chart'>
            <canvas id="gradeDistributionChart"></canvas>
        </div>
    );
}

Chart.register(ChartDataLabels);
export function OverallStudentPerformanceRatio() {
    const chartRef = useRef();
    const [error, setError] = useState(null);

    const runningCourseId = localStorage.getItem("running_course_id");

    const fetchData = async () => {
        if (!runningCourseId) {
            console.warn("No running course ID found");
            createChart(0, 0);
            return;
        }

        setError(null);

        try {
            // Fetch assessments for this running_course_id
            const [assessmentRes, studentAssessmentRes] = await Promise.all([
                window.electronAPI.fetchAllRows("COURSE_ASSESSMENT_T"),
                window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSESSMENT_T")
            ]);

            if (!assessmentRes.success || !studentAssessmentRes.success) {
                throw new Error("Failed to fetch assessment data");
            }

            // Get relevant assessments
            const relevantAssessments = assessmentRes.result.filter(
                assessment => assessment.running_course_id === runningCourseId
            );
            const assessmentIds = relevantAssessments.map(a => a.assessment_id);

            // Get assessment marks
            const relevantAssessmentMarks = studentAssessmentRes.result.filter(
                mark => assessmentIds.includes(mark.assessment_id) && 
                mark.student_assessment_marks !== null && 
                mark.student_assessment_marks !== undefined &&
                mark.student_assessment_marks !== ''
            );

            if (relevantAssessmentMarks.length === 0) {
                console.warn("No assessment marks found for the selected course");
                createChart(0, 0);
                return;
            }

            // Calculate average marks per student
            const studentMarksMap = {};
            relevantAssessmentMarks.forEach(mark => {
                const studentId = mark.student_number;
                if (!studentMarksMap[studentId]) {
                    studentMarksMap[studentId] = [];
                }
                studentMarksMap[studentId].push(Number(mark.student_assessment_marks));
            });

            // Calculate pass/fail based on average assessment marks
            const studentAverages = Object.keys(studentMarksMap).map(studentId => {
                const marks = studentMarksMap[studentId];
                return marks.reduce((sum, mark) => sum + mark, 0) / marks.length;
            });

            const passCount = studentAverages.filter(avg => avg >= 50).length;
            const failCount = studentAverages.length - passCount;
            const passRate = studentAverages.length > 0 ? ((passCount / studentAverages.length) * 100).toFixed(1) : 0;
            const failRate = studentAverages.length > 0 ? (100 - parseFloat(passRate)).toFixed(1) : 0;

            createChart(Number(passRate), Number(failRate));

        } catch (err) {
            console.error("Error in performance ratio:", err);
            setError(err.message);
        }
    };

    const createChart = (passRate, failRate) => {
        setTimeout(() => {
            const canvas = document.getElementById('departmentStudentPerformanceRatio');
            if (!canvas) {
                console.error("Canvas element not found - make sure the canvas with ID 'departmentStudentPerformanceRatio' exists in the DOM");
                return;
            }

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                console.error("Canvas context not found");
                return;
            }

            if (chartRef.current) {
                chartRef.current.destroy();
            }

            const isDark = document.body.getAttribute('data-theme') === 'dark';

            const passColors = {
                background: isDark ? 'rgba(99, 255, 167, 0.2)' : '#E4F9EE',
                border: '#26B667'
            };

            const failColors = {
                background: isDark ? 'rgba(255, 99, 99, 0.2)' : '#FBE2E6',
                border: '#ED7087'
            };

            chartRef.current = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: [''],
                    datasets: [
                        {
                            label: 'Pass',
                            data: [passRate],
                            backgroundColor: passColors.background,
                            borderColor: passColors.border,
                            borderWidth: 1.8,
                            borderSkipped: false
                        },
                        {
                            label: 'Fail',
                            data: [failRate],
                            backgroundColor: failColors.background,
                            borderColor: failColors.border,
                            borderWidth: 1.8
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
                            color: ctx => ctx.dataset.label === 'Pass' ? '#26B667' : '#ED7087',
                            formatter: (value, ctx) => {
                                if (value === 0 || value === '0') {
                                    return '';
                                }
                                return [ctx.dataset.label, `${value}%`];
                            },
                            font: {
                                style: 'italic',
                                size: 18,
                                weight: 'bold',
                                lineHeight: 2
                            }
                        },
                        legend: { display: false },
                        tooltip: { enabled: false }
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
        }, 100);
    };

    useEffect(() => {
        fetchData();
    }, [runningCourseId]);

    useEffect(() => {
        const themeDetector = new MutationObserver(() => {
            fetchData();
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
    }, []);

    if (error) {
        return (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'red' }}>
                Error: {error}
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height: '100%' }} className='department-student-performance-ratio'>
            <canvas id="departmentStudentPerformanceRatio"></canvas>
        </div>
    );
}

export function useCourseOverview(role) {
    const [showOverlay, setShowOverlay] = useState(false);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [courseData, setCourseData] = useState({
        running_course_id: '',
        course_code: '',
        course_name: '',
        intake_id: '',
        lecturer_number: '',
        user_full_name: '',
        running_course_status: '',
        running_course_description: '',
        running_course_start_date: '',
        running_course_end_date: '',
        running_course_cover_img_url: ''
    });

    const { showToast } = useToast();

    const openOverlay = () => {
        setShowOverlay(true);
    };

    const closeOverlay = () => {
        setShowOverlay(false);
    };

    useEffect(() => {
        const selectedCourseData = JSON.parse(localStorage.getItem('course_data') || '{}');
        const runningCourseId = localStorage.getItem('running_course_id');
        
        async function getCourse() {
            if (!runningCourseId) {
                console.warn('No running course ID found in localStorage');
                setIsDataLoaded(true);
                return;
            }

            try {
                setIsDataLoaded(false);
                console.log('Loading course overview for running_course_id:', runningCourseId);

                const response = await window.electronAPI.conditionalFetchRow(
                    "RUNNING_COURSE_T", 
                    "running_course_id", 
                    runningCourseId, 
                    "*"
                );
                
                if (!response.success || !response.result || response.result.length === 0) {
                    console.error("Failed to load running course:", response?.error);
                    setIsDataLoaded(true);
                    return;
                }

                const runningCourse = response.result[0];
                console.log('Loaded running course data:', runningCourse);

                const courseResponse = await window.electronAPI.conditionalFetchRow(
                    "COURSE_T", 
                    "course_code", 
                    runningCourse.course_code, 
                    "*"
                );

                const lecturerResponse = await window.electronAPI.conditionalFetchRow(
                    "USER_T", 
                    "user_id", 
                    runningCourse.lecturer_number, 
                    "*"
                );

                const intakeResponse = await window.electronAPI.conditionalFetchRow(
                    "INTAKE_T", 
                    "intake_id", 
                    runningCourse.intake_id, 
                    "*"
                );

                console.log('Additional data loaded:', {
                    course: courseResponse.success,
                    lecturer: lecturerResponse.success,
                    intake: intakeResponse.success
                });

                setCourseData(prev => ({
                    ...prev,
                    running_course_id: runningCourse.running_course_id,
                    course_code: runningCourse.course_code,
                    course_name: courseResponse.success && courseResponse.result.length > 0 ? courseResponse.result[0].course_name : '',
                    running_course_start_date: runningCourse.running_course_start_date,
                    running_course_end_date: runningCourse.running_course_end_date,
                    running_course_status: runningCourse.running_course_status,
                    intake_id: runningCourse.intake_id,
                    course_intake: runningCourse.intake_id,
                    lecturer_name: lecturerResponse.success && lecturerResponse.result.length > 0 ? lecturerResponse.result[0].user_full_name : 'N/A',
                    running_course_description: runningCourse.running_course_description || '',
                    lecturer_number: runningCourse.lecturer_number || '',
                    running_course_cover_img_url: runningCourse.running_course_cover_img_url || ''
                }));

                setIsDataLoaded(true);
                console.log('Course data updated successfully');

            } catch (error) {
                console.error("Failed to load course:", error);
                setIsDataLoaded(true);
            }
        }
        
        getCourse();

    }, [showOverlay]);

    return {
        showOverlay,
        courseData,
        setCourseData,
        openOverlay,
        closeOverlay,
        isDataLoaded 
    };
}

export function useCourseIntakeFetcher() {
    const [enrolledIntakes, setEnrolledIntakes] = useState([]);
    const [unenrolledIntakes, setUnenrolledIntakes] = useState([]);

    const selectedCourseData = JSON.parse(localStorage.getItem('course_data') || '{}');
    const runningCourseId = localStorage.getItem('running_course_id');
    const { showToast } = useToast();

    const [atRiskCount, setAtRiskCount] = useState(0);
    const [specialCaseCount, setSpecialCaseCount] = useState(0);

    const [topStudents, setTopStudents] = useState([]);
    const [atRiskStudents, setAtRiskStudents] = useState([]);
    const [specialCaseStudents, setSpecialCaseStudents] = useState([]);

    const [courseCompletion, setCourseCompletion] = useState({
        percentage: 0,
        items: Array(45).fill(false),
        completedClasses: 0,
        totalClasses: 0
    });

    const fetchSpecialCaseData = async (studentCode) => {
        try {
            if (!studentCode) return null;
            
            const response = await window.electronAPI.conditionalFetchRow(
                "SPECIAL_CASE_SOLUTION_TRACKING_T", 
                "student_code", 
                studentCode, 
                "*"
            );
            
            if (response && response.success && response.result.length > 0) {
                return response.result[0];
            }
            return null;
        } catch (err) {
            console.error("Error fetching special case data:", err);
            return null;
        }
    };

    const fetchCourseIntakes = async () => {
        if (!runningCourseId) {
            console.warn('No running course ID found');
            return;
        }

        try {
            console.log('Fetching course intakes for running_course_id:', runningCourseId);
            
            // Fetch the specific running course
            const runningCourseResponse = await window.electronAPI.conditionalFetchRow(
                "RUNNING_COURSE_T", 
                "running_course_id", 
                runningCourseId, 
                "*"
            );

            if (!runningCourseResponse.success || !runningCourseResponse.result.length) {
                console.error('Failed to fetch running course:', runningCourseResponse.error);
                showToast("Failed to fetch course data", "error");
                return;
            }

            const runningCourse = runningCourseResponse.result[0];
            console.log('Running course data:', runningCourse);

            // Fetch all related data in parallel
            const [intakeResponse, userResponse, scheduleResponse, classResponse, courseResponse, lecturerResponse] = await Promise.all([
                window.electronAPI.fetchAllRows("INTAKE_T"),
                window.electronAPI.fetchAllRows("USER_T"),
                window.electronAPI.fetchAllRows("INTAKE_COURSE_SCHEDULE_T"),
                window.electronAPI.fetchAllRows("COURSE_CLASS_T"),
                window.electronAPI.conditionalFetchRow("COURSE_T", "course_code", runningCourse.course_code, "*"),
                window.electronAPI.conditionalFetchRow("USER_T", "user_id", runningCourse.lecturer_number, "*")
            ]);

            if (!intakeResponse.success || !userResponse.success) {
                console.error('Failed to fetch basic data');
                showToast("Failed to fetch data", "error");
                return;
            }

            const allIntakes = intakeResponse.result || [];
            const users = userResponse.result || [];
            const allSchedules = scheduleResponse.success ? scheduleResponse.result || [] : [];
            const allClasses = classResponse.success ? classResponse.result || [] : [];
            const now = new Date();

            console.log('Fetched data counts:', {
                intakes: allIntakes.length,
                users: users.length,
                schedules: allSchedules.length,
                classes: allClasses.length
            });

            // The enrolled intake is the one specified in the running course
            const enrolledIntake = allIntakes.find(intake => 
                intake.intake_id.trim() === runningCourse.intake_id.trim()
            );

            console.log('Looking for intake_id:', runningCourse.intake_id);
            console.log('Found enrolled intake:', enrolledIntake);

            if (!enrolledIntake) {
                console.warn('Enrolled intake not found:', runningCourse.intake_id);
                showToast("Enrolled intake not found", "warning");
            }

            // Create enrolled intake data
            const enrolledIntakeData = {
                course_code: runningCourse.course_code,
                course_name: courseResponse.success && courseResponse.result.length > 0 ? courseResponse.result[0].course_name : '',
                running_course_start_date: runningCourse.running_course_start_date,
                running_course_end_date: runningCourse.running_course_end_date,
                running_course_status: runningCourse.running_course_status,
                lecturer_number: runningCourse.lecturer_number,
                lecturer_name: lecturerResponse.success && lecturerResponse.result.length > 0 ? lecturerResponse.result[0].user_full_name : 'N/A',
                running_course_description: runningCourse.running_course_description,
                running_course_cover_img_url: runningCourse.running_course_cover_img_url,
                intakes: enrolledIntake ? [{
                    intake_id: enrolledIntake.intake_id,
                    running_course_id: runningCourseId,
                    intake_name: enrolledIntake.intake_name || enrolledIntake.intake_id
                }] : []
            };

            setEnrolledIntakes([enrolledIntakeData]);
            console.log('Set enrolled intakes:', [enrolledIntakeData]);

            // Get all running courses to find which intakes are already assigned
            const allRunningCoursesResponse = await window.electronAPI.fetchAllRows("RUNNING_COURSE_T");
            const allAssignedIntakeIds = new Set();
            
            if (allRunningCoursesResponse.success) {
                allRunningCoursesResponse.result.forEach(rc => {
                    if (rc.intake_id && rc.intake_id.trim()) {
                        allAssignedIntakeIds.add(rc.intake_id.trim());
                    }
                });
            }

            // Get unenrolled intakes (open, future intakes not assigned to any course)
            const availableUnenrolled = allIntakes.filter(intake => {
                const endDate = new Date(intake.intake_end_date);
                const intakeId = intake.intake_id.trim();
                return (
                    intake.intake_status === 'open' &&
                    endDate > now &&
                    !allAssignedIntakeIds.has(intakeId)
                );
            });

            setUnenrolledIntakes(availableUnenrolled);
            console.log('Set unenrolled intakes:', availableUnenrolled.length);

            // Get students for the enrolled intake
            const enrolledIntakeId = runningCourse.intake_id.trim();
            const filteredUsers = users.filter(user =>
                user.student_intake_id?.trim() === enrolledIntakeId && 
                user.user_role === 'student'
            );

            console.log('Filtered students for intake', enrolledIntakeId, ':', filteredUsers.length);

            const studentStatusChecks = await Promise.all(
                filteredUsers.map(async (user) => {
                    const specialCaseData = await fetchSpecialCaseData(user.user_id);
                    return {
                        ...user,
                        isSpecialCase: specialCaseData !== null,
                        isAtRisk: user.student_status === 'at risk'
                    };
                })
            );

            const atRisk = studentStatusChecks.filter(u => u.isAtRisk).length;
            const specialCase = studentStatusChecks.filter(u => u.isSpecialCase).length;

            setAtRiskCount(atRisk);
            setSpecialCaseCount(specialCase);

            console.log('Student counts - At risk:', atRisk, 'Special case:', specialCase);

            // Fetch assessment marks
            const [assessmentResponse, studentAssessmentResponse] = await Promise.all([
                window.electronAPI.fetchAllRows("COURSE_ASSESSMENT_T"),
                window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSESSMENT_T")
            ]);

            if (!assessmentResponse.success || !studentAssessmentResponse.success) {
                console.warn("Failed to fetch assessment marks");
                setTopStudents([]);
                setAtRiskStudents([]);
                setSpecialCaseStudents([]);
            } else {
                // Get relevant assessments for this running_course_id
                const relevantAssessments = assessmentResponse.result.filter(
                    assessment => assessment.running_course_id === runningCourseId
                );

                console.log('Found assessments for course:', relevantAssessments.length);

                const assessmentIds = relevantAssessments.map(a => a.assessment_id);

                // Get assessment marks for relevant assessments
                const relevantAssessmentMarks = studentAssessmentResponse.result.filter(
                    mark => assessmentIds.includes(mark.assessment_id) && 
                    mark.student_assessment_marks !== null && 
                    mark.student_assessment_marks !== undefined &&
                    mark.student_assessment_marks !== ''
                );

                console.log('Found assessment marks:', relevantAssessmentMarks.length);

                if (relevantAssessmentMarks.length === 0) {
                    console.warn("No assessment marks found");
                    setTopStudents([]);
                    setAtRiskStudents([]);
                    setSpecialCaseStudents([]);
                } else {
                    // Calculate average marks per student
                    const studentMarksMap = {};
                    relevantAssessmentMarks.forEach(mark => {
                        const studentId = mark.student_number;
                        if (!studentMarksMap[studentId]) {
                            studentMarksMap[studentId] = [];
                        }
                        studentMarksMap[studentId].push(Number(mark.student_assessment_marks));
                    });

                    const marksWithNames = Object.keys(studentMarksMap).map(studentId => {
                        let student = users.find(user => user.user_id === studentId);
                        
                        if (!student) {
                            student = users.find(user => user.user_id?.trim() === studentId.trim());
                        }
                        
                        if (!student) {
                            student = users.find(user => 
                                user.student_number === studentId || 
                                user.student_id === studentId ||
                                user.student_code === studentId
                            );
                        }
                        
                        const marks = studentMarksMap[studentId];
                        const averageMark = marks.reduce((sum, mark) => sum + mark, 0) / marks.length;
                        
                        // Find the student status from studentStatusChecks
                        const studentStatus = studentStatusChecks.find(s => 
                            s.user_id === studentId || 
                            s.user_id?.trim() === studentId.trim() ||
                            s.student_number === studentId ||
                            s.student_id === studentId ||
                            s.student_code === studentId
                        );
                        
                        return {
                            student_number: studentId,
                            student_name: student?.user_full_name || `Unknown (${studentId})`,
                            final_mark: Math.round(averageMark * 100) / 100,
                            percentage: Math.round(averageMark * 100) / 100,
                            isAtRisk: studentStatus?.isAtRisk || false,
                            isSpecialCase: studentStatus?.isSpecialCase || false
                        };
                    });

                    const topStudents = marksWithNames
                        .sort((a, b) => b.final_mark - a.final_mark) 
                        .slice(0, 5); 

                    const atRiskStudents = marksWithNames
                        .filter(m => m.isAtRisk)
                        .sort((a, b) => a.final_mark - b.final_mark) 
                        .slice(0, 5);

                    const specialCaseStudents = marksWithNames
                        .filter(m => m.isSpecialCase)
                        .sort((a, b) => a.final_mark - b.final_mark) 
                        .slice(0, 5);

                    setTopStudents(topStudents);
                    setAtRiskStudents(atRiskStudents);
                    setSpecialCaseStudents(specialCaseStudents);

                    console.log('Set student performance data:', {
                        top: topStudents.length,
                        atRisk: atRiskStudents.length,
                        specialCase: specialCaseStudents.length
                    });
                }
            }

            // Get relevant schedules and classes
            const relevantSchedules = allSchedules.filter(
                schedule => schedule.running_course_id === runningCourseId
            );
            
            const scheduleIds = relevantSchedules.map(schedule => schedule.schedule_id);
            const relevantClasses = allClasses.filter(
                classItem => scheduleIds.includes(classItem.schedule_id)
            );

            console.log('Found schedules and classes:', {
                schedules: relevantSchedules.length,
                classes: relevantClasses.length
            });

            const completion = CourseCompletionPercentageByClasses(
                relevantClasses,
                runningCourse.running_course_start_date,
                runningCourse.running_course_end_date,
                45
            );
            setCourseCompletion(completion);

            console.log('Course completion:', completion);

        } catch (error) {
            console.error("Failed to fetch course intakes:", error);
            showToast("Failed to load course intake data", "error");
        }
    };

    useEffect(() => {
        fetchCourseIntakes();
    }, [runningCourseId]);

    return {
        enrolledIntakes,
        unenrolledIntakes,
        setEnrolledIntakes,
        setUnenrolledIntakes,
        // refreshIntakes: fetchCourseIntakes,
        atRiskCount,
        specialCaseCount,
        topStudents,
        atRiskStudents,
        specialCaseStudents,
        courseCompletion
    };
}

export function CourseCompletionPercentageByClasses(classes = [], courseStartDate = null, courseEndDate = null, barCount = 28) {
    if (!classes || classes.length === 0) {
        return {
            percentage: 0,
            items: Array(barCount).fill(false),
            completedClasses: 0,
            totalClasses: 0
        };
    }

    const currentDate = new Date();
    const startDate = courseStartDate ? new Date(courseStartDate) : new Date(classes[0].class_date);
    const endDate = courseEndDate ? new Date(courseEndDate) : new Date(classes[classes.length - 1].class_date);
    
    const totalDuration = endDate - startDate;
    const elapsed = currentDate - startDate;
    const timeProgress = Math.max(0, Math.min(100, (elapsed / totalDuration) * 100));
    
    let completedClasses = 0;
    classes.forEach(classItem => {
        const classDate = new Date(classItem.class_date);
        if (classDate <= currentDate) {
            completedClasses++;
        }
    });
    
    const percentage = Math.round(timeProgress);
    
    let filledBars;
    if (currentDate >= endDate || percentage >= 100) {
        filledBars = barCount; 
    } else if (percentage <= 0) {
        filledBars = 0;
    } else {
        filledBars = Math.ceil((percentage / 100) * barCount);
    }
    
    const items = Array.from({ length: barCount }, (_, i) => i < filledBars);

    return {
        percentage,
        items,
        completedClasses,
        totalClasses: classes.length
    };
}

export async function CourseCompletionPercentage(startDateStr, endDateStr, barCount = 100) {
    if (!startDateStr || !endDateStr) {
        return {
            percentage: 0,
            items: Array(barCount).fill(false),
            completedClasses: 0,
            totalClasses: 0
        };
    }

    try {
        const running_course_id = localStorage.getItem('running_course_id');
        
        if (!running_course_id) {
            return {
                percentage: 0,
                items: Array(barCount).fill(false),
                completedClasses: 0,
                totalClasses: 0
            };
        }

        const scheduleResponse = await window.electronAPI.getRowById(
            'INTAKE_COURSE_SCHEDULE_T', 
            'running_course_id', 
            running_course_id
        );
        
        if (!scheduleResponse.result) {
            return {
                percentage: 0,
                items: Array(barCount).fill(false),
                completedClasses: 0,
                totalClasses: 0
            };
        }

        const classesResponse = await window.electronAPI.fetchAllClasses(scheduleResponse.result.schedule_id, "all");
        
        if (!classesResponse.success || !classesResponse.result) {
            return {
                percentage: 0,
                items: Array(barCount).fill(false),
                completedClasses: 0,
                totalClasses: 0
            };
        }

        const classes = classesResponse.result;
        
        return CourseCompletionPercentageByClasses(classes, startDateStr, endDateStr, barCount);
        
    } catch (error) {
        console.error("Error in CourseCompletionPercentage:", error);
        
        const startDate = new Date(startDateStr);
        const endDate = new Date(endDateStr);
        const currentDate = new Date();

        const isSameDay = startDate.toDateString() === endDate.toDateString();
        if (isSameDay) {
            const isToday = currentDate.toDateString() === startDate.toDateString();
            return {
                percentage: isToday ? 100 : 0,
                items: Array(barCount).fill(isToday),
                completedClasses: 0,
                totalClasses: 0
            };
        }

        const totalDurationMs = endDate - startDate;
        const passedDurationMs = currentDate - startDate;
        const cappedPassedMs = Math.max(0, Math.min(passedDurationMs, totalDurationMs));

        const percentage = totalDurationMs > 0
            ? Math.min(100, Math.round((cappedPassedMs / totalDurationMs) * 100))
            : 0;

        let filledBars;
        if (currentDate >= endDate || percentage >= 100) {
            filledBars = barCount;
        } else if (percentage <= 0) {
            filledBars = 0;
        } else {
            filledBars = Math.ceil((percentage / 100) * barCount);
        }

        const items = Array.from({ length: barCount }, (_, i) => i < filledBars);

        return {
            percentage,
            items,
            completedClasses: 0,
            totalClasses: 0
        };
    }
}

export function CourseDescriptionEditor(courseData, setCourseData) {
    const [isEditing, setIsEditing] = useState(false);
    const [tempValue, setTempValue] = useState(courseData.running_course_description || '');
    const { showToast } = useToast();
    
    const handleEditClick = () => {
        setIsEditing((prev) => !prev);
        setTempValue(courseData.running_course_description || '');
    };

    const handleKeyPress = async (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();

            let runningCourseId = localStorage.getItem('running_course_id');
            
            if (!runningCourseId) {
                // Try to find course_group_id from existing course data
                try {
                    const existingCourseResponse = await window.electronAPI.fetchAllRows("RUNNING_COURSE_T");
                    if (existingCourseResponse.success) {
                        const existingCourse = existingCourseResponse.result.find(course => 
                            course.course_code === courseData.course_code &&
                            course.running_course_start_date === courseData.running_course_start_date &&
                            course.running_course_end_date === courseData.running_course_end_date
                        );
                        
                        if (existingCourse && existingCourse.course_group_id) {
                            runningCourseId = existingCourse.course_group_id;
                            localStorage.setItem('running_course_id', runningCourseId);
                        }
                    }
                } catch (error) {
                    console.error('Error finding course group ID:', error);
                }
            }

            if (!runningCourseId) {
                showToast('No course group ID found', 'error');
                return;
            }

            try {
                // Update all running courses with the same course_group_id
                const updateResponse = await window.electronAPI.updateMultipleRows(
                    'RUNNING_COURSE_T',
                    { running_course_description: tempValue },
                    { running_course_id: runningCourseId }
                );

                if (updateResponse.success) {
                    setCourseData(prev => ({
                        ...prev,
                        running_course_description: tempValue
                    }));
                    setIsEditing(false);
                    showToast('Description updated successfully', 'success');
                } else {
                    console.error('Failed to update description:', updateResponse.error);
                    showToast('Failed to update description', 'error');
                }
            } catch (error) {
                console.error('Error updating description:', error);
                showToast('Failed to update description', 'error');
            }
        }
    };

    return {
        isEditing,
        tempValue,
        setTempValue,
        handleEditClick,
        handleKeyPress
    };
}

export function isFutureCourse(startDateStr) {
    const startDate = new Date(startDateStr);
    const now = new Date();
    return startDate > now;
}

export async function HandleCourseImageUpload(file, courseData, setCourseData, showToast) {
    if (!file || !file.name) {
        console.error("File name is missing or invalid");
        showToast("Invalid file", "error");
        return;
    }

    if (!window.electronAPI || !window.electronAPI.uploadFile) {
        console.error("Electron API not available");
        showToast("Upload functionality not available", "error");
        return;
    }

    try {
        const serialized = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const result = reader.result?.split(',')[1];
                resolve(result || null);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });

        if (!serialized) {
            showToast("File serialization failed", "error");
            return;
        }

        const serializedFile = {
            data: Array.from(Uint8Array.from(atob(serialized), c => c.charCodeAt(0))),
            name: file.name,
            type: file.type,
            size: file.size,
            lastModified: file.lastModified || Date.now(),
            isSerialized: true
        };

        const uploadResponse = await window.electronAPI.uploadFile(serializedFile, "course-covers", "running_courses");

        if (!uploadResponse) {
            console.error("Upload response is undefined");
            showToast("Upload failed: No response from server", "error");
            return;
        }

        if (!uploadResponse.success) {
            console.error("Upload failed:", uploadResponse.error || "Unknown error");
            showToast(`Upload failed: ${uploadResponse.error || "Unknown error"}`, "error");
            return;
        }

        const uploadUrl = uploadResponse.url || uploadResponse.data?.publicUrl;
        
        if (!uploadUrl) {
            console.error("Upload succeeded but no URL returned");
            showToast("Upload failed: No URL returned", "error");
            return;
        }

        const runningCourseId = localStorage.getItem('running_course_id');
        if (!runningCourseId) {
            showToast('No running course ID found', 'error');
            return;
        }

        try {
            // Update all running courses with the same running_course_id
            const updateRes = await window.electronAPI.updateMultipleRows(
                'RUNNING_COURSE_T',
                { running_course_cover_img_url: uploadUrl },
                { running_course_id: runningCourseId }
            );

            if (updateRes.success) {
                showToast("Cover image updated successfully", "success");
                setCourseData(prev => ({
                    ...prev,
                    running_course_cover_img_url: uploadUrl
                }));
            } else {
                console.error("Failed to update cover image:", updateRes.error);
                showToast("Cover image update failed", "error");
            }
        } catch (error) {
            console.error("Error updating cover image:", error);
            showToast("Cover image update failed", "error");
        }

    } catch (error) {
        console.error("Upload process error:", error);
        showToast(`Upload failed: ${error.message}`, "error");
    }
}

// ✅ TEMPORARY DEBUG VERSION - Replace your export function with this to see what's happening

export async function exportCoursePerformanceReportFromUI(
    courseData,
    atRiskCount,
    specialCaseCount,
    topStudents,
    atRiskStudents,
    specialCaseStudents,
    showToast
) {
    try {
        console.log("🚀 STARTING EXPORT - Course Performance Report");
        
        const reportData = {
            courseData,
            atRiskCount,
            specialCaseCount,
            topStudents,
            atRiskStudents,
            specialCaseStudents,
            generatedDate: new Date().toLocaleDateString(),
            generatedTime: new Date().toLocaleTimeString()
        };

        const fileName = `${courseData.course_code || 'Course'}_Performance_Report_${new Date().toISOString().split('T')[0]}.pdf`;
        
        console.log("📁 Calling window.electronAPI.exportPerformanceReport with fileName:", fileName);
        
        const result = await window.electronAPI.exportPerformanceReport(reportData, fileName);
        
        // 🔍 DETAILED LOGGING
        console.log("📊 RAW RESULT FROM BACKEND:", JSON.stringify(result, null, 2));
        console.log("🔍 CHECKING CONDITIONS:");
        console.log("  - result.success:", result.success, typeof result.success);
        console.log("  - result.cancelled:", result.cancelled, typeof result.cancelled);
        console.log("  - result.error:", result.error);
        
        if (result.success) {
            console.log("✅ SHOWING SUCCESS TOAST");
            showToast("Performance report exported successfully", "success");
        } else if (result.cancelled) {
            console.log("🚫 USER CANCELLED - SILENT MODE");
            // Silent cancellation
        } else {
            console.log("❌ SHOWING ERROR TOAST");
            showToast("Failed to export performance report", "error");
            console.error("Export failed:", result.error);
        }
    } catch (error) {
        console.log("💥 EXCEPTION CAUGHT:", error);
        console.error("Error exporting performance report:", error);
        showToast("Failed to export performance report", "error");
    }
}

export function useStudentListHeightSync(dependencies = []) {
    useEffect(() => {
        const studentLists = document.querySelectorAll('.course-performance-students-list');
        
        if (studentLists.length === 0) return;
        
        // Measure actual content heights
        let maxHeight = 245; // minimum height (from your CSS)
        
        studentLists.forEach(list => {
            // Temporarily reset height to auto to measure natural height
            const originalHeight = list.style.height;
            const originalMinHeight = list.style.minHeight;
            list.style.height = 'auto';
            list.style.minHeight = '245px';
            
            // Get the actual content height
            const scrollHeight = list.scrollHeight;
            const offsetHeight = list.offsetHeight;
            const contentHeight = Math.max(scrollHeight, offsetHeight);
            
            maxHeight = Math.max(maxHeight, contentHeight);
            
            // Restore original height
            list.style.height = originalHeight;
            list.style.minHeight = originalMinHeight;
        });
        
        // Apply the maximum height to all lists
        studentLists.forEach(list => {
            list.style.height = `${maxHeight}px`;
            list.style.minHeight = `${maxHeight}px`;
        });
        
    }, dependencies);
}