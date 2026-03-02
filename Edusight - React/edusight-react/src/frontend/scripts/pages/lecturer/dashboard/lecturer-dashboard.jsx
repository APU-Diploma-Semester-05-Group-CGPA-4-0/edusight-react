import React, { useEffect, useRef, useState } from 'react';
import { Chart } from 'chart.js/auto';

const chartBackgroundClrLight = ['rgb(252, 169, 169, 0.5)', 'rgb(255, 195, 145, 0.5)', 'rgb(255, 232, 163, 0.5)', 'rgb(179, 255, 193, 0.5)', 'rgb(145, 207, 255, 0.5)', 'rgb(182, 158, 255, 0.5)', 'rgb(218, 217, 219, 0.5)'];
const chartBackgroundClrDark = ['rgb(255, 99, 99, 0.2)', 'rgb(255, 164, 99, 0.2)', 'rgb(255, 211, 99, 0.2)', 'rgb(99, 255, 167, 0.2)', 'rgb(99, 211, 255, 0.2)', 'rgb(146, 99, 255, 0.2)', 'rgb(186, 186, 186, 0.2)'];
const chartBorderClr = ['rgb(255, 127, 127)', 'rgb(255, 164, 99)', 'rgb(255, 211, 99)', 'rgb(99, 245, 162)', 'rgb(99, 211, 255)', 'rgb(146, 99, 255)', 'rgb(186, 186, 186)'];

// ================================================== Attendance Trend Chart ==================================================
// for lecturer need to tailored to course
// ================================================== Attendance Trend Chart ==================================================
// for lecturer need to tailored to course
export function AttendanceTrendChart({ selectedCourse }) {
    const chartRef = useRef();
    const [attendanceData, setAttendanceData] = useState({
        weeks: ['', 'Week 1', 'Week 2', 'Week 3'],
        attendances: [null, 5, 10, 15]
    });

    // Add useEffect to fetch data when selectedCourse changes
    useEffect(() => {
        if (selectedCourse) {
            const loadAttendanceData = async () => {
                console.log('Loading attendance data for course:', selectedCourse); // Debug log
                
                // Call the function that's defined in the same file
                const attendanceData = await fetchCourseAttendanceTrend(selectedCourse);
                
                console.log('Fetched attendance data:', attendanceData); // Debug log
                
                if (attendanceData.success) {
                    setAttendanceData(attendanceData.data);
                } else {
                    console.error('Failed to fetch attendance data:', attendanceData.error);
                }
            };
            loadAttendanceData();
        }
    }, [selectedCourse]);
    
    function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';

        const ctx = document.getElementById('attendanceTrendChart')?.getContext('2d');    

        // Destroy existing chart instance to prevent re-render
        if (chartRef.current) {
            chartRef.current.destroy();
        }

        // Create new chart instance using dynamic data
        chartRef.current = new Chart(ctx, {
            type: 'line',
            data: {
                labels: attendanceData.weeks,
                datasets: [{
                    data: attendanceData.attendances,
                    backgroundColor: isDark ? 'rgb(99, 255, 167, 0.2)': 'rgb(179, 255, 193, 0.5)',
                    borderColor: 'rgb(99, 245, 162)',
                    borderWidth: 1.8,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: {
                            color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        max: 100, // Add max value for percentage
                        title: { 
                            display: true, 
                            text: "Attendance (%)" 
                        },
                        grid: {
                            color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                },
                plugins: {
                    datalabels: {
                        display: false
                    },
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: context => `${context.raw}%`
                        }
                    }
                }
            }
        });
    }

    useEffect(() => {
        createChart(); // First render

        // Watch for theme change
        const themeDetector = new MutationObserver(() => {
            createChart(); // Re-draw chart on theme change
        });

        themeDetector.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-theme']
        });

        return () => {
            themeDetector.disconnect(); // Clean up
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        };
    }, [attendanceData]); // Add attendanceData as dependency

    return (
        <div style={{width: '100%', height: 341}} className='dashboard-attendance-trend-chart'>
            <canvas id="attendanceTrendChart"></canvas>
        </div>
    );
}
// ================================================== Ongoing Course Enrolment Distribution Chart ==================================================
// for lecturer can changeeeee
export function StudentPerformanceOverview({ selectedCourse }) {
    const chartRef = useRef();
    const [performanceData, setPerformanceData] = useState({
        courses: ['Assessment 01', 'Assessment 02', 'Assessment 03'],
        grades: [75, 80, 82]
    });

    const fetchPerformanceData = async () => {
        if (!selectedCourse) {
            return;
        }

        try {
            console.log('Fetching performance data for course:', selectedCourse);

            // Get the running course ID
            const runningCourseId = selectedCourse.running_course_id;

            // Fetch assessments for this running course
            const assessRes = await window.electronAPI.conditionalFetchRow(
                "COURSE_ASSESSMENT_T",
                "running_course_id",
                runningCourseId,
                "*"
            );

            console.log('Assessment response:', assessRes);
            
            if (!assessRes.success || assessRes.result.length === 0) {
                console.log('No assessments found for running course:', runningCourseId);
                setPerformanceData({
                    courses: ['No Assessments'],
                    grades: [0]
                });
                return;
            }
            
            // Filter assessments by running course ID
            const assessments = assessRes.result;

            // Fetch all marks
            const marksRes = await window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSESSMENT_T");
            if (!marksRes.success) throw new Error("Failed to fetch STUDENT_COURSE_ASSESSMENT_T");
            const marks = marksRes.result;

            const labels = [];
            const averages = [];
            const seenAssessments = new Set();

            // Process assessments
            assessments.forEach((assessment) => {
                const { assessment_details, assessments_created_date_time, assessment_id } = assessment;
                
                // Check if title is missing - use assessment_id as fallback
                const assessmentTitle = assessment_details || `Assessment ${assessment_id}`;
                
                // Check if we've already processed this assessment
                if (seenAssessments.has(assessment_id)) {
                    return;
                }
                seenAssessments.add(assessment_id);

                labels.push(assessmentTitle);

                // Get marks for this assessment
                const relatedMarks = marks.filter(m =>
                    m.assessment_id === assessment_id && 
                    m.student_assessment_marks !== null && 
                    m.student_assessment_marks !== undefined &&
                    m.student_assessment_marks !== '' &&
                    !isNaN(Number(m.student_assessment_marks))
                );

                console.log(`Assessment ${assessmentTitle} has ${relatedMarks.length} valid marks`);

                if (relatedMarks.length > 0) {
                    const total = relatedMarks.reduce((sum, m) => sum + Number(m.student_assessment_marks), 0);
                    const avg = total / relatedMarks.length;
                    averages.push(Math.round(avg * 100) / 100);
                } else {
                    averages.push(0);
                }
            });

            console.log('Final performance data:', { labels, averages });

            // Update state with fetched data
            if (labels.length > 0) {
                setPerformanceData({
                    courses: labels,
                    grades: averages
                });
            } else {
                // No assessments found, use default data
                setPerformanceData({
                    courses: ['No Assessments'],
                    grades: [0]
                });
            }

        } catch (error) {
            console.error('Error fetching student performance data:', error);
            // Fallback to default data on error
            setPerformanceData({
                courses: ['Error Loading'],
                grades: [0]
            });
        }
    };

    // Fetch data when selectedCourse changes
    useEffect(() => {
        fetchPerformanceData();
    }, [selectedCourse]);
    
    function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        
        const ctx = document.getElementById('studentPerformanceOverview')?.getContext('2d');

        // Destroy existing chart instance to prevent re-render
        if (chartRef.current) {
            chartRef.current.destroy();
        }

        // Create new chart instance using dynamic data
        chartRef.current = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: performanceData.courses,
                datasets: [{
                    data: performanceData.grades,
                    backgroundColor: isDark ? chartBackgroundClrDark.slice(0, performanceData.grades.length) : chartBackgroundClrLight.slice(0, performanceData.grades.length),
                    borderColor: chartBorderClr.slice(0, performanceData.grades.length),
                    borderWidth: 1.8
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
                    },
                    tooltip: {
                        callbacks: {
                            label: context => `${context.raw}%`
                        }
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
                        max: 100, // Set max to 100 for percentage
                        title: { 
                            display: true, 
                            text: "Average (%)" 
                        },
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
        })

        return () => {
            themeDetector.disconnect();
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        }
    }, [performanceData]); // Add performanceData as dependency

    return (
        <div style={{width: '100%', height: '100%'}} className='ongoing-course-chart'>
            <canvas id="studentPerformanceOverview"></canvas>
        </div>
    );
}
// ================================================== Grade Distribution Chart ==================================================
// export function GradeDistribution() {
//     const chartRef = useRef();

//     function createChart() {
//         const isDark = document.body.getAttribute('data-theme') === 'dark';
//         const gradeData = {
//             grade: ['A', 'B', 'C', 'D'],
//             headcount: [5, 10, 15, 20]
//         };

//         const ctx = document.getElementById('gradeDistributionChart')?.getContext('2d');

//         // Destroy existing chart instance to prevent re-render
//         if (chartRef.current) {
//             chartRef.current.destroy();
//         }

//         // Create new chart instance
//         chartRef.current = new Chart(ctx, {
//             type: 'pie',
//             data: {
//                 labels: gradeData.grade,
//                 datasets: [{
//                 data: gradeData.headcount,
//                 backgroundColor: isDark ? chartBackgroundClrDark.slice(0, gradeData.headcount.length) : chartBackgroundClrLight.slice(0, gradeData.headcount.length),
//                 borderColor: chartBorderClr.slice(0, gradeData.headcount.length),
//                 borderWidth: 1.8
//                 }]
//             },
//             options: {
//                 responsive: true,
//                 maintainAspectRatio: false,
//                 plugins: {
//                     legend: {
//                         position: 'right',
//                         labels: {
//                             padding: 20,
//                             usePointStyle: true,
//                             pointStyle: 'rectRounded',
//                             font: {
//                                 size: 16
//                             },
//                             color: isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.5)'
//                         }
//                     },
//                     datalabels: {
//                         display: false
//                     }
//                 }
//             }
//         });
//     }
//     useEffect(() => {
//         createChart();
//         const themeDetector = new MutationObserver(() => {
//             createChart();
//         });

//         themeDetector.observe(document.body, {
//             attributes: true,
//             attributeFilter: ['data-theme']
//         })

//         return () => {
//             themeDetector.disconnect();
//             if (chartRef.current) {
//                 chartRef.current.destroy();
//             }
//         }

//     }, []);

//     return (
//         <div style={{height: 213}} className='lecturer-dashboard-grade-distribution-chart'>
//             <canvas id="gradeDistributionChart"></canvas>
//         </div>
//     );
// }

export function GradeDistribution({ selectedCourse }) {
    const chartRef = useRef();
    const [gradeData, setGradeData] = useState({
        grade: ['A', 'B', 'C', 'D'],
        headcount: [5, 10, 15, 20]
    });

    // Add useEffect to fetch data when course changes
    useEffect(() => {
        if (selectedCourse) {
            const loadGradeDistribution = async () => {
                const distributionData = await fetchCourseGradeDistribution(selectedCourse);
                if (distributionData.success) {
                    // Convert the distribution object to arrays for the chart
                    const grades = Object.keys(distributionData.data).filter(grade => distributionData.data[grade] > 0);
                    const headcounts = grades.map(grade => distributionData.data[grade]);
                    
                    setGradeData({
                        grade: grades,
                        headcount: headcounts
                    });
                }
            };
            loadGradeDistribution();
        }
    }, [selectedCourse]);

    function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        
        const ctx = document.getElementById('gradeDistributionChart')?.getContext('2d');

        // Destroy existing chart instance to prevent re-render
        if (chartRef.current) {
            chartRef.current.destroy();
        }

        // Create new chart instance using the dynamic data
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
    }, [gradeData]); // Add gradeData as dependency

    return (
        <div style={{height: 213}} className='lecturer-dashboard-grade-distribution-chart'>
            <canvas id="gradeDistributionChart"></canvas>
        </div>
    );
}

export async function fetchLecturerDetails(userId) {
    try {
        // Get user_id from localStorage if not provided
        const lecturerId = userId || localStorage.getItem('user_id');
        
        if (!lecturerId) {
            throw new Error('No user ID found');
        }

        // First, get user details
        const userResponse = await window.electronAPI.conditionalFetchRow(
            'USER_T', 
            'user_id', 
            lecturerId, 
            'user_full_name, user_department, user_role'
        );

        if (!userResponse.success || userResponse.result.length === 0) {
            throw new Error('Lecturer not found');
        }

        const lecturer = userResponse.result[0];

        // Then, get department name using the department ID
        const departmentResponse = await window.electronAPI.conditionalFetchRow(
            'DEPARTMENT_T',
            'department_id',
            lecturer.user_department,
            'department_name'
        );

        let departmentName = 'No Department';
        if (departmentResponse.success && departmentResponse.result.length > 0) {
            departmentName = departmentResponse.result[0].department_name;
        }
        
        return {
            success: true,
            data: {
                name: lecturer.user_full_name.charAt(0).toUpperCase() + lecturer.user_full_name.slice(1).toLowerCase(),
                department: departmentName.charAt(0).toUpperCase() + departmentName.slice(1).toLowerCase(),
                role: lecturer.user_role.charAt(0).toUpperCase() + lecturer.user_role.slice(1).toLowerCase()
            }
        };

    } catch (error) {
        console.error('Error fetching lecturer details:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

export async function fetchTotalStudents(userId) {
    try {
        // Get user_id from localStorage if not provided
        const lecturerId = userId || localStorage.getItem('user_id');
        
        if (!lecturerId) {
            throw new Error('No lecturer ID found');
        }

        // Get all running courses for this lecturer
        const runningCoursesResponse = await window.electronAPI.conditionalFetchRow(
            'RUNNING_COURSE_T',
            'lecturer_number', 
            lecturerId,
            'running_course_id, intake_id'
        );

        if (!runningCoursesResponse.success) {
            throw new Error('Failed to fetch running courses');
        }

        const runningCourses = runningCoursesResponse.result;

        let uniqueStudentIds = new Set();
        let processedIntakes = new Set(); // Add this to track processed intakes

        // For each running course, count students in that intake
        for (const course of runningCourses) {
            // Skip if we've already processed this intake
            if (processedIntakes.has(course.intake_id)) {
                continue;
            }
            processedIntakes.add(course.intake_id);

            // Get all students in this intake
            const studentsResponse = await window.electronAPI.conditionalFetchRow(
                'USER_T',
                'student_intake_id',
                course.intake_id,
                'user_id, user_role, student_status'
            );

            if (studentsResponse.success) {
                const students = studentsResponse.result.filter(user => 
                    user.user_role === 'student'
                );
                students.forEach(student => uniqueStudentIds.add(student.user_id));
            }
        }

        const totalStudents = uniqueStudentIds.size;

        const allStudentsResponse = await window.electronAPI.conditionalFetchRow(
            'USER_T',
            'user_role',
            'student',
            'user_id'
        );
        const totalStudentsInDB = allStudentsResponse.success ? allStudentsResponse.result.length : 1;
        const enrollmentPercentage = Math.min(Math.round((totalStudents / totalStudentsInDB) * 100), 100);
        
        return {
            success: true,
            data: {
                totalStudents,
                enrollmentPercentage,
                coursesCount: runningCourses.length
            }
        };

    } catch (error) {
        console.error('Error fetching total students:', error);
        return {
            success: false,
            error: error.message,
            data: {
                totalStudents: 0,
                enrollmentPercentage: 0,
                coursesCount: 0
            }
        };
    }
}

export async function fetchAverageGrade(userId) {
    try {
        const lecturerId = userId || localStorage.getItem('user_id');
        
        if (!lecturerId) {
            throw new Error('No lecturer ID found');
        }

        console.log('Fetching overall average grade for lecturer:', lecturerId);

        function convertLetterToNumber(letterGrade) {
            const gradeMap = {
                'A+': 85, 'A': 80, 'A-': 75, 'B+': 70, 'B': 65, 'B-': 60,
                'C+': 55, 'C': 50, 'C-': 45, 'D+': 40, 'D': 35, 'D-': 30,
                'F+': 25, 'F': 20, 'F-': 15
            };
            return gradeMap[letterGrade?.trim()] || null;
        }

        function convertNumberToLetter(avgGradeNum) {
            if (avgGradeNum >= 85) return 'A+';
            else if (avgGradeNum >= 80) return 'A';
            else if (avgGradeNum >= 75) return 'A-';
            else if (avgGradeNum >= 70) return 'B+';
            else if (avgGradeNum >= 65) return 'B';
            else if (avgGradeNum >= 60) return 'B-';
            else if (avgGradeNum >= 55) return 'C+';
            else if (avgGradeNum >= 50) return 'C';
            else if (avgGradeNum >= 45) return 'C-';
            else if (avgGradeNum >= 40) return 'D+';
            else if (avgGradeNum >= 35) return 'D';
            else if (avgGradeNum >= 30) return 'D-';
            else if (avgGradeNum >= 25) return 'F+';
            else if (avgGradeNum >= 20) return 'F';
            else return 'F-';
        }

        // Get all running courses for this lecturer
        const runningCoursesResponse = await window.electronAPI.conditionalFetchRow(
            'RUNNING_COURSE_T',
            'lecturer_number',
            lecturerId,
            'running_course_id'
        );

        if (!runningCoursesResponse.success || runningCoursesResponse.result.length === 0) {
            console.log('No running courses found for lecturer');
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        const runningCourseIds = runningCoursesResponse.result.map(course => course.running_course_id);
        console.log(`Found ${runningCourseIds.length} running courses:`, runningCourseIds);

        let totalGrade = 0;
        let studentCount = 0;

        // Method 1: Try final marks first
        const allFinalMarksResponse = await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T");
        
        if (allFinalMarksResponse.success && allFinalMarksResponse.result.length > 0) {
            const allFinalMarks = allFinalMarksResponse.result;
            
            // Filter final marks for this lecturer's courses
            const relevantMarks = allFinalMarks.filter(mark => 
                runningCourseIds.includes(mark.running_course_id) &&
                mark.student_final_grades &&
                mark.student_final_grades.trim() !== ''
            );

            console.log(`Found ${relevantMarks.length} final grade records across all courses`);

            if (relevantMarks.length > 0) {
                for (const gradeRecord of relevantMarks) {
                    const numericalGrade = convertLetterToNumber(gradeRecord.student_final_grades);
                    if (numericalGrade !== null) {
                        totalGrade += numericalGrade;
                        studentCount++;
                    }
                }

                if (studentCount > 0) {
                    const avgGradeNum = totalGrade / studentCount;
                    const letterGrade = convertNumberToLetter(avgGradeNum);

                    console.log(`Overall average from final grades: ${letterGrade} (${avgGradeNum.toFixed(1)}%) from ${studentCount} students`);

                    return {
                        success: true,
                        data: {
                            averageGrade: letterGrade,
                            gradePercentage: Math.min(Math.round(avgGradeNum), 100),
                            studentCount,
                            numericalGrade: avgGradeNum.toFixed(1)
                        }
                    };
                }
            }
        }

        console.log('No final grades found, calculating from assessment marks across all courses...');

        // Method 2: Fallback to assessment marks across all courses
        const allAssessmentsRes = await window.electronAPI.fetchAllRows("COURSE_ASSESSMENT_T");
        
        if (!allAssessmentsRes.success) {
            console.log('Failed to fetch assessments');
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        // Filter assessments for this lecturer's courses
        const relevantAssessments = allAssessmentsRes.result.filter(assessment => 
            runningCourseIds.includes(assessment.running_course_id)
        );

        console.log(`Found ${relevantAssessments.length} relevant assessments across all courses`);

        if (relevantAssessments.length === 0) {
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        // Get all assessment marks
        const allMarksRes = await window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSESSMENT_T");
        if (!allMarksRes.success) {
            console.log('Failed to fetch assessment marks');
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        const allMarks = allMarksRes.result;
        const assessmentIds = relevantAssessments.map(a => a.assessment_id);
        
        // Filter marks for our assessments
        const relevantMarks = allMarks.filter(mark => 
            assessmentIds.includes(mark.assessment_id) &&
            mark.student_assessment_marks !== null &&
            mark.student_assessment_marks !== undefined &&
            mark.student_assessment_marks !== '' &&
            !isNaN(Number(mark.student_assessment_marks))
        );

        console.log(`Found ${relevantMarks.length} relevant assessment marks across all courses`);

        if (relevantMarks.length === 0) {
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        // Calculate average per student across ALL courses
        const studentAverages = {};

        for (const mark of relevantMarks) {
            if (!studentAverages[mark.student_number]) {
                studentAverages[mark.student_number] = {
                    totalMarks: 0,
                    count: 0
                };
            }
            studentAverages[mark.student_number].totalMarks += Number(mark.student_assessment_marks);
            studentAverages[mark.student_number].count++;
        }

        // Calculate overall average from student averages
        totalGrade = 0;
        studentCount = 0;

        Object.values(studentAverages).forEach(student => {
            if (student.count > 0) {
                totalGrade += student.totalMarks / student.count;
                studentCount++;
            }
        });

        if (studentCount === 0) {
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        const avgGradeNum = totalGrade / studentCount;
        const letterGrade = convertNumberToLetter(avgGradeNum);

        console.log(`Overall average from assessments: ${letterGrade} (${avgGradeNum.toFixed(1)}%) from ${studentCount} students across ${runningCourseIds.length} courses`);

        return {
            success: true,
            data: {
                averageGrade: letterGrade,
                gradePercentage: Math.min(Math.round(avgGradeNum), 100),
                studentCount,
                numericalGrade: avgGradeNum.toFixed(1),
                coursesCount: runningCourseIds.length
            }
        };

    } catch (error) {
        console.error('Error fetching overall average grade:', error);
        return {
            success: false,
            error: error.message,
            data: {
                averageGrade: 'N/A',
                gradePercentage: 0,
                studentCount: 0
            }
        };
    }
}

export async function fetchCourseAverageGrade(selectedCourse, userId) {
    try {
        if (!selectedCourse) {
            throw new Error('No course provided');
        }

        console.log('Fetching course average grade for:', selectedCourse);

        function convertLetterToNumber(letterGrade) {
            const gradeMap = {
                'A+': 85, 'A': 80, 'A-': 75, 'B+': 70, 'B': 65, 'B-': 60,
                'C+': 55, 'C': 50, 'C-': 45, 'D+': 40, 'D': 35, 'D-': 30,
                'F+': 25, 'F': 20, 'F-': 15
            };
            return gradeMap[letterGrade?.trim()] || null;
        }

        function convertNumberToLetter(avgGradeNum) {
            if (avgGradeNum >= 85) return 'A+';
            else if (avgGradeNum >= 80) return 'A';
            else if (avgGradeNum >= 75) return 'A-';
            else if (avgGradeNum >= 70) return 'B+';
            else if (avgGradeNum >= 65) return 'B';
            else if (avgGradeNum >= 60) return 'B-';
            else if (avgGradeNum >= 55) return 'C+';
            else if (avgGradeNum >= 50) return 'C';
            else if (avgGradeNum >= 45) return 'C-';
            else if (avgGradeNum >= 40) return 'D+';
            else if (avgGradeNum >= 35) return 'D';
            else if (avgGradeNum >= 30) return 'D-';
            else if (avgGradeNum >= 25) return 'F+';
            else if (avgGradeNum >= 20) return 'F';
            else return 'F-';
        }

        // Get all running_course_ids from the selected group
        const allRunningCourseIds = selectedCourse.all_running_course_ids || [selectedCourse.running_course_id];
        
        console.log('Processing running course IDs:', allRunningCourseIds);

        // Method 1: Try final marks first
        const finalMarkRes = await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T");
        
        if (finalMarkRes.success && finalMarkRes.result.length > 0) {
            const allFinalMarks = finalMarkRes.result;
            const relevantMarks = allFinalMarks.filter(m => 
                allRunningCourseIds.includes(m.running_course_id) && 
                m.student_final_grades &&
                m.student_final_grades.trim() !== ''
            );

            console.log(`Found ${relevantMarks.length} final grade records`);

            if (relevantMarks.length > 0) {
                let totalGrade = 0;
                let studentCount = 0;

                for (const gradeRecord of relevantMarks) {
                    const numericalGrade = convertLetterToNumber(gradeRecord.student_final_grades);
                    if (numericalGrade !== null) {
                        totalGrade += numericalGrade;
                        studentCount++;
                    }
                }

                if (studentCount > 0) {
                    const avgGradeNum = totalGrade / studentCount;
                    const letterGrade = convertNumberToLetter(avgGradeNum);

                    return {
                        success: true,
                        data: {
                            averageGrade: letterGrade,
                            gradePercentage: Math.min(Math.round(avgGradeNum), 100),
                            studentCount,
                            numericalGrade: avgGradeNum.toFixed(1)
                        }
                    };
                }
            }
        }

        console.log('No final grades found, trying assessment marks...');

        // Method 2: Get all assessments for ALL courses and then filter by running_course_id
        const allAssessmentsRes = await window.electronAPI.fetchAllRows("COURSE_ASSESSMENT_T");
        
        if (!allAssessmentsRes.success) {
            console.log('Failed to fetch assessments');
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        // Filter assessments for our running courses
        const relevantAssessments = allAssessmentsRes.result.filter(assessment => 
            allRunningCourseIds.includes(assessment.running_course_id)
        );

        console.log(`Found ${relevantAssessments.length} relevant assessments`);

        if (relevantAssessments.length === 0) {
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        // Get all assessment marks at once
        const allMarksRes = await window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSESSMENT_T");
        if (!allMarksRes.success) {
            console.log('Failed to fetch assessment marks');
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        const allMarks = allMarksRes.result;
        const assessmentIds = relevantAssessments.map(a => a.assessment_id);
        
        // Filter marks for our assessments
        const relevantMarks = allMarks.filter(mark => 
            assessmentIds.includes(mark.assessment_id) &&
            mark.student_assessment_marks !== null &&
            mark.student_assessment_marks !== undefined &&
            mark.student_assessment_marks !== '' &&
            !isNaN(Number(mark.student_assessment_marks))
        );

        console.log(`Found ${relevantMarks.length} relevant assessment marks`);

        if (relevantMarks.length === 0) {
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        // Calculate average per student first, then overall average
        const studentAverages = {};

        for (const mark of relevantMarks) {
            if (!studentAverages[mark.student_number]) {
                studentAverages[mark.student_number] = {
                    totalMarks: 0,
                    count: 0
                };
            }
            studentAverages[mark.student_number].totalMarks += Number(mark.student_assessment_marks);
            studentAverages[mark.student_number].count++;
        }

        // Calculate overall average from student averages
        let totalGrade = 0;
        let studentCount = 0;

        Object.values(studentAverages).forEach(student => {
            if (student.count > 0) {
                totalGrade += student.totalMarks / student.count;
                studentCount++;
            }
        });

        if (studentCount === 0) {
            return {
                success: true,
                data: {
                    averageGrade: 'N/A',
                    gradePercentage: 0,
                    studentCount: 0
                }
            };
        }

        const avgGradeNum = totalGrade / studentCount;
        const letterGrade = convertNumberToLetter(avgGradeNum);

        console.log(`Final result: ${letterGrade} (${avgGradeNum.toFixed(1)}%) for ${studentCount} students`);

        return {
            success: true,
            data: {
                averageGrade: letterGrade,
                gradePercentage: Math.min(Math.round(avgGradeNum), 100),
                studentCount,
                numericalGrade: avgGradeNum.toFixed(1)
            }
        };

    } catch (error) {
        console.error('Error fetching course average grade:', error);
        return {
            success: false,
            error: error.message,
            data: {
                averageGrade: 'N/A',
                gradePercentage: 0,
                studentCount: 0
            }
        };
    }
}

export async function fetchAverageAttendance(userId) {
    try {
        // Get user_id from localStorage if not provided
        const lecturerId = userId || localStorage.getItem('user_id');
        
        if (!lecturerId) {
            throw new Error('No lecturer ID found');
        }

        // Get all running courses for this lecturer
        const runningCoursesResponse = await window.electronAPI.conditionalFetchRow(
            'RUNNING_COURSE_T',
            'lecturer_number',
            lecturerId,
            'running_course_id'
        );

        if (!runningCoursesResponse.success || runningCoursesResponse.result.length === 0) {
            throw new Error('No running courses found for lecturer');
        }

        let totalPresent = 0;
        let totalRecords = 0;

        // For each running course, get attendance records
        for (const course of runningCoursesResponse.result) {
            // 1. Get all schedules for this running course
            const scheduleResponse = await window.electronAPI.conditionalFetchRow(
                'INTAKE_COURSE_SCHEDULE_T',
                'running_course_id',
                course.running_course_id,
                'schedule_id'
            );

            if (!scheduleResponse.success) continue;

            for (const schedule of scheduleResponse.result) {
                // 2. Get course classes using schedule_id
                const courseClassResponse = await window.electronAPI.conditionalFetchRow(
                    'COURSE_CLASS_T',
                    'schedule_id',
                    schedule.schedule_id,
                    'class_id'
                );

                if (!courseClassResponse.success) continue;

                for (const courseClass of courseClassResponse.result) {
                    // 3. Get course class attendance using class_id
                    const classAttendanceResponse = await window.electronAPI.conditionalFetchRow(
                        'COURSE_CLASS_ATTENDANCE_T',
                        'course_class_id',
                        courseClass.class_id,
                        'attendance_id'
                    );

                    if (!classAttendanceResponse.success) continue;

                    // 4. For each class attendance record, get individual student attendance
                    for (const classAttendance of classAttendanceResponse.result) {
                        const studentAttendanceResponse = await window.electronAPI.conditionalFetchRow(
                            'STUDENT_ATTENDANCE_T',
                            'attendance_id',
                            classAttendance.attendance_id,
                            'attendance_status'
                        );

                        if (studentAttendanceResponse.success) {
                            for (const attendance of studentAttendanceResponse.result) {
                                totalRecords++;
                                // Count as present if status is 'present'
                                if (attendance.attendance_status === 'present') {
                                    totalPresent++;
                                }
                            }
                        }
                    }
                }
            }
        }

        if (totalRecords === 0) {
            return {
                success: true,
                data: {
                    averageAttendance: 0,
                    totalRecords: 0,
                    attendanceStatus: 'No Data Available'
                }
            };
        }

        const averageAttendance = Math.round((totalPresent / totalRecords) * 100);
        
        // Determine attendance status message
        let attendanceStatus;
        if (averageAttendance >= 80) {
            attendanceStatus = 'Satisfactory Overall Attendance';
        } else if (averageAttendance >= 60) {
            attendanceStatus = 'Below Average Attendance';
        } else {
            attendanceStatus = 'Poor Overall Attendance';
        }

        return {
            success: true,
            data: {
                averageAttendance,
                totalRecords,
                totalPresent,
                attendanceStatus
            }
        };

    } catch (error) {
        console.error('Error fetching average attendance:', error);
        return {
            success: false,
            error: error.message,
            data: {
                averageAttendance: 0,
                totalRecords: 0,
                attendanceStatus: 'Error Loading Data'
            }
        };
    }
}

export async function fetchCourseAttendanceTrend(selectedCourse) {
    try {
        if (!selectedCourse) {
            throw new Error('No course provided');
        }

        console.log('Fetching attendance trend for course:', selectedCourse);

        // Get the running course ID
        const runningCourseId = selectedCourse.running_course_id;
        const intakeId = selectedCourse.intake_id;
        
        // Object to store weekly attendance data
        const weeklyAttendance = {};
        
        // 1. Get all schedules for this running course
        const scheduleResponse = await window.electronAPI.conditionalFetchRow(
            'INTAKE_COURSE_SCHEDULE_T',
            'running_course_id',
            runningCourseId,
            '*'
        );

        console.log('Schedule response:', scheduleResponse);

        if (!scheduleResponse.success || scheduleResponse.result.length === 0) {
            console.log('No schedules found for running course:', runningCourseId);
            return {
                success: true,
                data: {
                    weeks: ['', 'No Data'],
                    attendances: [null, 0]
                }
            };
        }

        for (const schedule of scheduleResponse.result) {
            // 2. Get course classes using schedule_id
            const courseClassResponse = await window.electronAPI.conditionalFetchRow(
                'COURSE_CLASS_T',
                'schedule_id',
                schedule.schedule_id,
                '*'
            );

            console.log('Course class response for schedule', schedule.schedule_id, ':', courseClassResponse);

            if (!courseClassResponse.success || courseClassResponse.result.length === 0) {
                continue;
            }

            for (const courseClass of courseClassResponse.result) {
                // Use week number if available, otherwise calculate from class_date
                let weekNumber = courseClass.week;
                
                if (!weekNumber && courseClass.class_date) {
                    // Calculate week number from class_date
                    const classDate = new Date(courseClass.class_date);
                    const startDate = new Date(selectedCourse.start_date || selectedCourse.running_course_start_date || '2024-01-01');
                    const diffTime = Math.abs(classDate - startDate);
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    weekNumber = Math.max(1, Math.ceil(diffDays / 7));
                }

                if (!weekNumber) {
                    weekNumber = 1; // Default to week 1
                }

                // 3. Get course class attendance using class_id
                const classAttendanceResponse = await window.electronAPI.conditionalFetchRow(
                    'COURSE_CLASS_ATTENDANCE_T',
                    'course_class_id',
                    courseClass.class_id,
                    '*'
                );

                console.log('Class attendance response for class', courseClass.class_id, ':', classAttendanceResponse);

                if (!classAttendanceResponse.success || classAttendanceResponse.result.length === 0) {
                    continue;
                }

                // Initialize week data if not exists
                if (!weeklyAttendance[weekNumber]) {
                    weeklyAttendance[weekNumber] = { present: 0, total: 0 };
                }

                // 4. For each class attendance record, get individual student attendance
                for (const classAttendance of classAttendanceResponse.result) {
                    const studentAttendanceResponse = await window.electronAPI.conditionalFetchRow(
                        'STUDENT_ATTENDANCE_T',
                        'attendance_id',
                        classAttendance.attendance_id,
                        '*'
                    );

                    if (studentAttendanceResponse.success && studentAttendanceResponse.result.length > 0) {
                        for (const attendance of studentAttendanceResponse.result) {
                            weeklyAttendance[weekNumber].total++;
                            if (attendance.attendance_status === 'present') {
                                weeklyAttendance[weekNumber].present++;
                            }
                        }
                    }
                }
            }
        }

        console.log('Weekly attendance data:', weeklyAttendance);

        // Convert to chart format
        const weeks = Object.keys(weeklyAttendance).sort((a, b) => parseInt(a) - parseInt(b));
        
        if (weeks.length === 0) {
            return {
                success: true,
                data: {
                    weeks: ['', 'No Data'],
                    attendances: [null, 0]
                }
            };
        }

        const labels = [''].concat(weeks.map(week => `Week ${week}`));
        const attendancePercentages = [null].concat(weeks.map(week => {
            const data = weeklyAttendance[week];
            return data.total > 0 ? Math.round((data.present / data.total) * 100) : 0;
        }));

        console.log('Final attendance trend data:', { labels, attendancePercentages });

        return {
            success: true,
            data: {
                weeks: labels,
                attendances: attendancePercentages
            }
        };

    } catch (error) {
        console.error('Error fetching attendance trend:', error);
        return {
            success: false,
            error: error.message,
            data: {
                weeks: ['', 'Error'],
                attendances: [null, 0]
            }
        };
    }
}

const truncateForDropdown = (text, dropdownWidth = 100, fontSize = 10) => {
    if (!text) return '';
    let maxChars;
    
    if (dropdownWidth === 100) {
        maxChars = 10;
    } else if (dropdownWidth <= 150) {
        maxChars = 15;
    } else if (dropdownWidth <= 200) {
        maxChars = 20;
    } else {
        maxChars = 25;
    }
    
    if (text.length <= maxChars) return text;
    return text.substring(0, maxChars - 3) + '...';
};

const truncateForSmallDropdown = (text) => {
    const maxChars = 8;
    
    if (!text || text.length <= maxChars) return text;
    return text.substring(0, maxChars - 3) + '...';
};

export async function fetchLecturerCourses(userId) {
    try {
        const lecturerId = userId || localStorage.getItem('user_id');
        
        if (!lecturerId) {
            throw new Error('No lecturer ID found');
        }

        const runningCoursesResponse = await window.electronAPI.conditionalFetchRow(
            'RUNNING_COURSE_T',
            'lecturer_number',
            lecturerId,
            'running_course_id, course_code, intake_id, running_course_start_date, running_course_end_date'
        );

        if (!runningCoursesResponse.success || runningCoursesResponse.result.length === 0) {
            return {
                success: true,
                data: []
            };
        }

        const runningCoursesWithDetails = [];
        
        for (const runningCourse of runningCoursesResponse.result) {
            const courseResponse = await window.electronAPI.conditionalFetchRow(
                'COURSE_T',
                'course_code',
                runningCourse.course_code,
                'course_name, course_code'
            );

            let intakeResponse = await window.electronAPI.conditionalFetchRow(
                'INTAKE_T',
                'intake_id',
                runningCourse.intake_id,
                'intake_name, intake_id'
            );

            if (!intakeResponse.success || intakeResponse.result.length === 0) {
                intakeResponse = await window.electronAPI.conditionalFetchRow(
                    'INTAKE_T',
                    'intake_id',
                    runningCourse.intake_id.trim(),
                    'intake_name, intake_id'
                );
            }

            if (courseResponse.success && courseResponse.result.length > 0) {
                const course = courseResponse.result[0];
                let intakeName = runningCourse.intake_id;
                
                if (intakeResponse.success && intakeResponse.result.length > 0) {
                    intakeName = intakeResponse.result[0].intake_name || intakeResponse.result[0].intake_id || runningCourse.intake_id;
                }

                const fullDisplayName = `${course.course_code} | ${runningCourse.intake_id}`;

                runningCoursesWithDetails.push({
                    running_course_id: runningCourse.running_course_id,
                    all_running_course_ids: [runningCourse.running_course_id], 
                    course_code: course.course_code,
                    course_name: course.course_name,
                    intake_id: runningCourse.intake_id,
                    intake_name: intakeName,
                    intake_names: intakeName, 
                    full_display_name: fullDisplayName,
                    display_name: truncateForDropdown(fullDisplayName, 100), 
                    small_display_name: truncateForSmallDropdown(fullDisplayName), 
                    medium_display_name: truncateForDropdown(fullDisplayName, 200),
                    start_date: runningCourse.running_course_start_date,
                    end_date: runningCourse.running_course_end_date,
                    running_course_start_date: runningCourse.running_course_start_date,
                    running_course_end_date: runningCourse.running_course_end_date,
                    intakes: [{
                        running_course_id: runningCourse.running_course_id,
                        course_code: course.course_code,
                        course_name: course.course_name,
                        intake_id: runningCourse.intake_id,
                        intake_name: intakeName,
                        running_course_start_date: runningCourse.running_course_start_date,
                        running_course_end_date: runningCourse.running_course_end_date
                    }]
                });
            }
        }

        return {
            success: true,
            data: runningCoursesWithDetails
        };

    } catch (error) {
        console.error('Error fetching lecturer courses:', error);
        return {
            success: false,
            error: error.message,
            data: []
        };
    }
}


export async function fetchCourseGradeDistribution(runningCourseIdOrGroup) {
    try {
        if (!runningCourseIdOrGroup) {
            throw new Error('No course ID provided');
        }

        // Check if this is a grouped course (has all_running_course_ids)
        let runningCourseIds = [];
        
        if (typeof runningCourseIdOrGroup === 'string') {
            // It's a single running_course_id
            runningCourseIds = [runningCourseIdOrGroup];
        } else if (runningCourseIdOrGroup.all_running_course_ids) {
            // It's a grouped course object
            runningCourseIds = runningCourseIdOrGroup.all_running_course_ids;
        } else if (runningCourseIdOrGroup.running_course_id) {
            // It's a course object with running_course_id
            runningCourseIds = [runningCourseIdOrGroup.running_course_id];
        } else {
            runningCourseIds = [runningCourseIdOrGroup];
        }

        console.log('Fetching grade distribution for running course IDs:', runningCourseIds);

        // Initialize grade counts
        const gradeDistribution = {
            'A+': 0, 'A': 0, 'A-': 0,
            'B+': 0, 'B': 0, 'B-': 0,
            'C+': 0, 'C': 0, 'C-': 0,
            'D+': 0, 'D': 0, 'D-': 0,
            'F+': 0, 'F': 0, 'F-': 0
        };

        function convertNumberToLetter(avgGradeNum) {
            if (avgGradeNum >= 85) return 'A+';
            else if (avgGradeNum >= 80) return 'A';
            else if (avgGradeNum >= 75) return 'A-';
            else if (avgGradeNum >= 70) return 'B+';
            else if (avgGradeNum >= 65) return 'B';
            else if (avgGradeNum >= 60) return 'B-';
            else if (avgGradeNum >= 55) return 'C+';
            else if (avgGradeNum >= 50) return 'C';
            else if (avgGradeNum >= 45) return 'C-';
            else if (avgGradeNum >= 40) return 'D+';
            else if (avgGradeNum >= 35) return 'D';
            else if (avgGradeNum >= 30) return 'D-';
            else if (avgGradeNum >= 25) return 'F+';
            else if (avgGradeNum >= 20) return 'F';
            else return 'F-';
        }

        // Method 1: Try to get grades from final marks table
        let hasDataFromFinalMarks = false;
        
        for (const runningCourseId of runningCourseIds) {
            const gradesResponse = await window.electronAPI.conditionalFetchRow(
                'STUDENT_COURSE_FINAL_MARK_T',
                'running_course_id',
                runningCourseId,
                'student_final_grades'
            );

            if (gradesResponse.success && gradesResponse.result.length > 0) {
                console.log(`Found ${gradesResponse.result.length} final grades for course ${runningCourseId}`);
                hasDataFromFinalMarks = true;
                
                // Count each grade
                gradesResponse.result.forEach(record => {
                    if (record.student_final_grades && gradeDistribution.hasOwnProperty(record.student_final_grades.trim())) {
                        gradeDistribution[record.student_final_grades.trim()]++;
                    }
                });
            }
        }

        // Method 2: If no final grades found, calculate from assessment marks
        if (!hasDataFromFinalMarks) {
            console.log('No final grades found, calculating distribution from assessment marks...');
            
            // Get all assessments for these running courses
            const allAssessmentsRes = await window.electronAPI.fetchAllRows("COURSE_ASSESSMENT_T");
            if (!allAssessmentsRes.success) {
                console.log('Failed to fetch assessments');
                return {
                    success: true,
                    data: gradeDistribution
                };
            }

            // Filter assessments for our running courses
            const relevantAssessments = allAssessmentsRes.result.filter(assessment => 
                runningCourseIds.includes(assessment.running_course_id)
            );

            console.log(`Found ${relevantAssessments.length} relevant assessments`);

            if (relevantAssessments.length > 0) {
                // Get all assessment marks
                const allMarksRes = await window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSESSMENT_T");
                if (!allMarksRes.success) {
                    console.log('Failed to fetch assessment marks');
                    return {
                        success: true,
                        data: gradeDistribution
                    };
                }

                const allMarks = allMarksRes.result;
                const assessmentIds = relevantAssessments.map(a => a.assessment_id);
                
                // Filter marks for our assessments
                const relevantMarks = allMarks.filter(mark => 
                    assessmentIds.includes(mark.assessment_id) &&
                    mark.student_assessment_marks !== null &&
                    mark.student_assessment_marks !== undefined &&
                    mark.student_assessment_marks !== '' &&
                    !isNaN(Number(mark.student_assessment_marks))
                );

                console.log(`Found ${relevantMarks.length} relevant assessment marks`);

                // Calculate average per student
                const studentAverages = {};

                for (const mark of relevantMarks) {
                    if (!studentAverages[mark.student_number]) {
                        studentAverages[mark.student_number] = {
                            totalMarks: 0,
                            count: 0
                        };
                    }
                    studentAverages[mark.student_number].totalMarks += Number(mark.student_assessment_marks);
                    studentAverages[mark.student_number].count++;
                }

                // Convert student averages to letter grades and count distribution
                Object.values(studentAverages).forEach(student => {
                    if (student.count > 0) {
                        const avgGradeNum = student.totalMarks / student.count;
                        const letterGrade = convertNumberToLetter(avgGradeNum);
                        if (gradeDistribution.hasOwnProperty(letterGrade)) {
                            gradeDistribution[letterGrade]++;
                        }
                    }
                });

                console.log('Grade distribution from assessments:', gradeDistribution);
            }
        }

        return {
            success: true,
            data: gradeDistribution
        };

    } catch (error) {
        console.error('Error fetching grade distribution:', error);
        return {
            success: false,
            error: error.message,
            data: {
                'A': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0
            }
        };
    }
}

export async function fetchTopPerformingStudents(selectedCourse, limit = 5) {
    try {
        if (!selectedCourse) {
            throw new Error('No course provided');
        }

        const allRunningCourseIds = selectedCourse.all_running_course_ids || [selectedCourse.running_course_id];
        
        const studentPerformance = {};
        
        for (const runningCourseId of allRunningCourseIds) {
            const finalGradesResponse = await window.electronAPI.conditionalFetchRow(
                'STUDENT_COURSE_FINAL_MARK_T',
                'running_course_id',
                runningCourseId,
                'student_number, student_final_grades'
            );

            if (finalGradesResponse.success && finalGradesResponse.result.length > 0) {
                finalGradesResponse.result.forEach(record => {
                    if (record.student_final_grades && record.student_number) {
                        const numericalGrade = convertLetterToNumber(record.student_final_grades);
                        if (numericalGrade !== null) {
                            if (!studentPerformance[record.student_number]) {
                                studentPerformance[record.student_number] = {
                                    student_id: record.student_number,
                                    totalMarks: 0,
                                    count: 0,
                                    average: 0
                                };
                            }
                            studentPerformance[record.student_number].totalMarks += numericalGrade;
                            studentPerformance[record.student_number].count++;
                        }
                    }
                });
            } else {
                const examResponse = await window.electronAPI.conditionalFetchRow(
                    'COURSE_EXAM_T',
                    'running_course_id',
                    runningCourseId,
                    'exam_id'
                );

                if (examResponse.success) {
                    for (const exam of examResponse.result) {
                        const examMarksResponse = await window.electronAPI.conditionalFetchRow(
                            'STUDENT_COURSE_EXAM_T',
                            'exam_id',
                            exam.exam_id,
                            'student_number, student_exam_marks'
                        );

                        if (examMarksResponse.success) {
                            examMarksResponse.result.forEach(record => {
                                if (record.student_exam_marks !== null && record.student_exam_marks !== undefined && record.student_number) {
                                    if (!studentPerformance[record.student_number]) {
                                        studentPerformance[record.student_number] = {
                                            student_id: record.student_number,
                                            totalMarks: 0,
                                            count: 0,
                                            average: 0
                                        };
                                    }
                                    studentPerformance[record.student_number].totalMarks += Number(record.student_exam_marks);
                                    studentPerformance[record.student_number].count++;
                                }
                            });
                        }
                    }
                }
            }
        }

        Object.keys(studentPerformance).forEach(studentId => {
            const student = studentPerformance[studentId];
            student.average = student.count > 0 ? student.totalMarks / student.count : 0;
        });

        const studentsWithPerformance = await Promise.all(
            Object.keys(studentPerformance)
                .filter(studentId => studentPerformance[studentId].count > 0)
                .map(async (studentId) => {
                    const studentResponse = await window.electronAPI.conditionalFetchRow(
                        'USER_T',
                        'user_id',
                        studentId,
                        'user_full_name'
                    );

                    return {
                        name: studentResponse.success && studentResponse.result.length > 0 
                            ? studentResponse.result[0].user_full_name 
                            : `Student ${studentId}`,
                        average: studentPerformance[studentId].average,
                        percentage: Math.round(studentPerformance[studentId].average)
                    };
                })
        );

        const topPerformers = studentsWithPerformance
            .sort((a, b) => b.average - a.average)
            .slice(0, limit);

        return {
            success: true,
            data: topPerformers
        };

    } catch (error) {
        console.error('Error fetching top performing students:', error);
        return {
            success: false,
            error: error.message,
            data: []
        };
    }
}

export async function fetchBottomPerformingStudents(selectedCourse, limit = 5) {
    try {
        if (!selectedCourse) {
            throw new Error('No course provided');
        }

        const allRunningCourseIds = selectedCourse.all_running_course_ids || [selectedCourse.running_course_id];
        
        const studentPerformance = {};
        
        for (const runningCourseId of allRunningCourseIds) {
            const finalGradesResponse = await window.electronAPI.conditionalFetchRow(
                'STUDENT_COURSE_FINAL_MARK_T',
                'running_course_id',
                runningCourseId,
                'student_number, student_final_grades'
            );

            if (finalGradesResponse.success && finalGradesResponse.result.length > 0) {
                finalGradesResponse.result.forEach(record => {
                    if (record.student_final_grades && record.student_number) {
                        const numericalGrade = convertLetterToNumber(record.student_final_grades);
                        if (numericalGrade !== null) {
                            if (!studentPerformance[record.student_number]) {
                                studentPerformance[record.student_number] = {
                                    student_id: record.student_number,
                                    totalMarks: 0,
                                    count: 0,
                                    average: 0
                                };
                            }
                            studentPerformance[record.student_number].totalMarks += numericalGrade;
                            studentPerformance[record.student_number].count++;
                        }
                    }
                });
            } else {
                const examResponse = await window.electronAPI.conditionalFetchRow(
                    'COURSE_EXAM_T',
                    'running_course_id',
                    runningCourseId,
                    'exam_id'
                );

                if (examResponse.success) {
                    for (const exam of examResponse.result) {
                        const examMarksResponse = await window.electronAPI.conditionalFetchRow(
                            'STUDENT_COURSE_EXAM_T',
                            'exam_id',
                            exam.exam_id,
                            'student_number, student_exam_marks'
                        );

                        if (examMarksResponse.success) {
                            examMarksResponse.result.forEach(record => {
                                if (record.student_exam_marks !== null && record.student_exam_marks !== undefined && record.student_number) {
                                    if (!studentPerformance[record.student_number]) {
                                        studentPerformance[record.student_number] = {
                                            student_id: record.student_number,
                                            totalMarks: 0,
                                            count: 0,
                                            average: 0
                                        };
                                    }
                                    studentPerformance[record.student_number].totalMarks += Number(record.student_exam_marks);
                                    studentPerformance[record.student_number].count++;
                                }
                            });
                        }
                    }
                }
            }
        }

        Object.keys(studentPerformance).forEach(studentId => {
            const student = studentPerformance[studentId];
            student.average = student.count > 0 ? student.totalMarks / student.count : 0;
        });

        const studentsWithPerformance = await Promise.all(
            Object.keys(studentPerformance)
                .filter(studentId => studentPerformance[studentId].count > 0)
                .map(async (studentId) => {
                    const studentResponse = await window.electronAPI.conditionalFetchRow(
                        'USER_T',
                        'user_id',
                        studentId,
                        'user_full_name'
                    );

                    return {
                        name: studentResponse.success && studentResponse.result.length > 0 
                            ? studentResponse.result[0].user_full_name 
                            : `Student ${studentId}`,
                        average: studentPerformance[studentId].average,
                        percentage: Math.round(studentPerformance[studentId].average)
                    };
                })
        );

        const bottomPerformers = studentsWithPerformance
            .sort((a, b) => a.average - b.average)
            .slice(0, limit);

        return {
            success: true,
            data: bottomPerformers
        };

    } catch (error) {
        console.error('Error fetching bottom performing students:', error);
        return {
            success: false,
            error: error.message,
            data: []
        };
    }
}

function convertLetterToNumber(letterGrade) {
    const gradeMap = {
        'A+': 85, 'A': 80, 'A-': 75, 'B+': 70, 'B': 65, 'B-': 60,
        'C+': 55, 'C': 50, 'C-': 45, 'D+': 40, 'D': 35, 'D-': 30,
        'F+': 25, 'F': 20, 'F-': 15
    };
    return gradeMap[letterGrade] || null;
}

export async function fetchNonCompliantCourses(userId) {
    try {
        const lecturerId = userId || localStorage.getItem('user_id');
        
        if (!lecturerId) {
            throw new Error('No lecturer ID found');
        }

        const nonCompliantCoursesResponse = await window.electronAPI.conditionalFetchRow(
            'RUNNING_COURSE_T',
            'lecturer_number',
            lecturerId,
            'running_course_id, course_code, intake_id, running_course_status'
        );

        if (!nonCompliantCoursesResponse.success) {
            throw new Error('Failed to fetch running courses');
        }

        const nonCompliantCourses = nonCompliantCoursesResponse.result.filter(
            course => course.running_course_status === 'non-compliant'
        );

        const coursesWithDetails = [];

        for (const course of nonCompliantCourses) {
            const courseResponse = await window.electronAPI.conditionalFetchRow(
                'COURSE_T',
                'course_code',
                course.course_code,
                'course_name, programme_id'
            );

            const intakeResponse = await window.electronAPI.conditionalFetchRow(
                'INTAKE_T',
                'intake_id',
                course.intake_id,
                'intake_name, programme_id'
            );

            let programmeLevel = 'Unknown';
            let programmeName = 'Unknown';

            let programmeId = null;
            if (courseResponse.success && courseResponse.result.length > 0) {
                programmeId = courseResponse.result[0].programme_id;
            } else if (intakeResponse.success && intakeResponse.result.length > 0) {
                programmeId = intakeResponse.result[0].programme_id;
            }

            if (programmeId) {
                const programmeResponse = await window.electronAPI.conditionalFetchRow(
                    'PROGRAMME_T',
                    'programme_id',
                    programmeId,
                    'programme_level, programme_name'
                );

                if (programmeResponse.success && programmeResponse.result.length > 0) {
                    programmeLevel = programmeResponse.result[0].programme_level || 'Unknown';
                    programmeName = programmeResponse.result[0].programme_name || 'Unknown';
                }
            }

            coursesWithDetails.push({
                intake_id: course.intake_id,
                intake_name: intakeResponse.success && intakeResponse.result.length > 0 
                    ? (intakeResponse.result[0].intake_name || course.intake_id)
                    : course.intake_id,
                course_code: course.course_code,
                programme_level: programmeLevel,
                programme_name: programmeName,
                running_course_id: course.running_course_id
            });
        }

        return {
            success: true,
            data: coursesWithDetails
        };

    } catch (error) {
        console.error('Error fetching non-compliant courses:', error);
        return {
            success: false,
            error: error.message,
            data: []
        };
    }
}

export async function fetchAtRiskStudents(selectedCourse, limit = 5) {
    try {
        if (!selectedCourse) {
            throw new Error('No course provided');
        }

        const allRunningCourseIds = selectedCourse.all_running_course_ids || [selectedCourse.running_course_id];
        
        const usersResponse = await window.electronAPI.fetchAllRows("USER_T");
        if (!usersResponse.success) throw new Error("Failed to fetch USER_T");
        
        const users = usersResponse.result || [];
        
        const intakeIds = selectedCourse.intakes ?
            selectedCourse.intakes.map(intake => intake.intake_id.trim()) :
            [selectedCourse.intake_id].filter(Boolean);

        const studentsInCourse = users.filter(user =>
            intakeIds.includes(user.student_intake_id?.trim()) &&
            user.user_role === 'student'
        );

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

        const studentStatusChecks = await Promise.all(
            studentsInCourse.map(async (user) => {
                const specialCaseData = await fetchSpecialCaseData(user.user_id);
                return {
                    ...user,
                    isSpecialCase: specialCaseData !== null,
                    isAtRisk: (user.student_risk_flag_frequency || 0) > 0
                };
            })
        );

        const atRiskStudentsData = studentStatusChecks.filter(u => u.isAtRisk);

        const finalMarksResponse = await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T");
        if (!finalMarksResponse.success) throw new Error("Failed to fetch final marks");

        const relevantMarks = finalMarksResponse.result.filter(
            mark => allRunningCourseIds.includes(mark.running_course_id)
        );

        const atRiskWithPerformance = atRiskStudentsData.map(student => {
            const studentMark = relevantMarks.find(mark => mark.student_number === student.user_id);
            const percentage = studentMark ? studentMark.student_final_marks : 0;
            
            return {
                name: student.user_full_name || `Student ${student.user_id}`,
                student_id: student.user_id,
                percentage: Math.round(percentage),
                risk_frequency: student.student_risk_flag_frequency || 0
            };
        });

        const sortedAtRiskStudents = atRiskWithPerformance
            .sort((a, b) => a.percentage - b.percentage)
            .slice(0, limit);

        return {
            success: true,
            data: sortedAtRiskStudents
        };

    } catch (error) {
        console.error('Error fetching at-risk students:', error);
        return {
            success: false,
            error: error.message,
            data: []
        };
    }
}

export async function useStudentListHeightSync(dependencies = []) {
    useEffect(() => {
        const studentListBoxes = document.querySelectorAll([
            '.top-performing-student',
            '.bottom-performing-student', 
            '.at-risk-students'
        ].join(', '));
        
        if (studentListBoxes.length === 0) return;
        
        studentListBoxes.forEach(box => {
            box.style.height = 'auto';
            box.style.minHeight = 'auto';
        });
        
        setTimeout(() => {
            let maxHeight = 0;
            
            studentListBoxes.forEach(box => {
                const contentHeight = box.offsetHeight;
                maxHeight = Math.max(maxHeight, contentHeight);
            });
            
            studentListBoxes.forEach(box => {
                box.style.height = `${maxHeight}px`;
                box.style.minHeight = `${maxHeight}px`;
            });
        }, 10);
        
    }, dependencies);
}