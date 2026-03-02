import { useEffect, useRef, useState } from 'react';
import { Chart } from 'chart.js/auto';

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

// ================================================== Attendance Trend Chart ==================================================
export function AttendanceTrendChart({ courseLevel }) {
    const chartRef = useRef();
        
    async function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';

        const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');
        const selectedDepartment = (await window.electronAPI.fetchAllRows("DEPARTMENT_T")).result.find(d => userDepartment === d.department_id)?.department_name;
        
        if (selectedDepartment) {
            const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(d => userDepartment.includes(d.programme_department));
            const departmentIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result.filter(d => departmentProgrammes.map(p => p.programme_id).includes(d.programme_id)).map(d => d.intake_id);
            const departmentCourses = (await window.electronAPI.fetchAllRows("COURSE_T")).result.filter(d => (departmentProgrammes.map(p => p.programme_id)).includes(d.programme_id));
            const departmentRunningCourse = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result.filter(course => departmentIntakes.includes(course.intake_id));
            const runningCourseSchedule = (await window.electronAPI.fetchAllRows("INTAKE_COURSE_SCHEDULE_T")).result;
            const runningCourseClass = (await window.electronAPI.fetchAllRows("COURSE_CLASS_T")).result;
            const runnningCourseAttendance = (await window.electronAPI.fetchAllRows("COURSE_CLASS_ATTENDANCE_T")).result;
            const studentAttendance = (await window.electronAPI.fetchAllRows("STUDENT_ATTENDANCE_T")).result;
            // const departmentRunningCourseWithName = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result
            //     .filter(course => departmentCourses.some(dc => dc.courseCode === course.course_code))
            //     .map(course => {
            //         const matched = departmentCourses.find(dc => dc.courseCode === course.course_code);
            //         return {
            //             ...course,
            //             course_name: matched.courseName
            //         };
            //     });
            
            const presentAttendancebyCourse = {};
            for (const course of departmentRunningCourse) {
                const courseCode = course.course_code;
                const runningCourseId = course.running_course_id;
                const courseName = departmentCourses.find(c => c.course_code === courseCode)?.course_name || '-';

                // all course schedule for this course from INTAKE_COURSE_SCHEDULE_T
                const courseSchedule = runningCourseSchedule.filter(rc => rc.running_course_id === runningCourseId);
                const attendanceRecords = [];

                for (const schedule of courseSchedule) {
                    // all class for this course from COURSE_CLASS_T
                    const courseClass = runningCourseClass.filter(cc => cc.schedule_id === schedule.schedule_id);

                    for (const cls of courseClass) {
                        // all class attendance for this course from COURSE_CLASS_ATTENDANCE_T
                        const attendances = runnningCourseAttendance.filter(a => a.course_class_id === cls.class_id);

                        for (const attendance of attendances) {
                            // all present attendance for this course from STUDENT_ATTENDANCE_T
                            const presentAttendance = studentAttendance.filter(a => 
                                a.attendance_id === attendance.attendance_id && (
                                a.attendance_status === 'present' || a.attendance_status === 'late'
                            )).length;

                            const totalStudents = studentAttendance.filter(a => 
                                a.attendance_id === attendance.attendance_id
                            ).length;

                            if (totalStudents > 0) {
                                attendanceRecords.push({
                                    attendanceId: attendance.attendance_id,
                                    presentStudents: presentAttendance,
                                    totalStudents: totalStudents
                                });
                            }
                        }
                    }
                }
                if (!presentAttendancebyCourse[courseCode]) {
                    const runningCourseName = departmentCourses.find(c => c.course_code === courseCode);
                    const runningCourseLevel = departmentProgrammes.find(p => p.programme_id === runningCourseName?.programme_id)?.programme_level || '-';
                    
                    presentAttendancebyCourse[courseCode] = {
                        courseCode,
                        courseName,
                        courseLevel: runningCourseLevel,
                        records: []
                    };
                }
                presentAttendancebyCourse[courseCode].records.push(...attendanceRecords);          
            };

            // let totalPresentStudents = 0;
            // for (const courseData of Object.values(presentAttendancebyCourse)) {
            //     totalPresentStudents += courseData.records.reduce((sum, record) => sum + record.presentStudents, 0);
            // }

            // for (const [courseCode, courseData] of Object.entries(presentAttendancebyCourse)) {
            //     const coursePresentCount = courseData.records.reduce((sum, record) => sum + record.presentStudents, 0);
            
            //     if (totalPresentStudents === 0) {
            //         courseData.percentage = 0; // Avoid division by zero
            //     } else {
            //         const percent = (coursePresentCount / totalPresentStudents) * 100;
            //         courseData.percentage = Math.round(percent * 100) / 100;
            //     }
            // }

            for (const [courseCode, courseData] of Object.entries(presentAttendancebyCourse)) {
                const coursePresentCount = courseData.records.reduce((sum, record) => sum + record.presentStudents, 0);
                const courseTotalCount = courseData.records.reduce((sum, record) => sum + record.totalStudents, 0);
            
                if (courseTotalCount === 0) {
                    courseData.percentage = 0;
                } else {
                    const percent = (coursePresentCount / courseTotalCount) * 100;
                    courseData.percentage = Math.round(percent * 100) / 100;
                }
            }
            
            const filteredChartData = courseLevel === 'all-levels'
                ? Object.values(presentAttendancebyCourse)
                : Object.values(presentAttendancebyCourse).filter(c =>
                    c.courseLevel.toLowerCase() === courseLevel.toLowerCase()
            );

            console.log('department running course: ', departmentRunningCourse);
            console.log('present attendance',presentAttendancebyCourse);

            const attendanceTrendData = {
                courses: [''],
                attendances: [null]
            };

            for (const attendanceData of filteredChartData) {
                attendanceTrendData.courses.push(attendanceData.courseName);
                attendanceTrendData.attendances.push(attendanceData.percentage);
            }

            console.log(attendanceTrendData)

            const ctx = document.getElementById('attendanceTrendChart')?.getContext('2d');

            // Destroy existing chart instance to prevent re-render
            if (chartRef.current) {
                chartRef.current.destroy();
            }

            // Create new chart instance
            chartRef.current = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: attendanceTrendData.courses,
                    datasets: [{
                        data: attendanceTrendData.attendances,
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
                    },
                    plugins: {
                        datalabels: {
                            display: false
                        },
                        legend: {
                            display: false
                        }
                    }
                }
            });
        }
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
    }, [courseLevel]);

    return (
        <div style={{width: '100%', height: 341}} className='dashboard-attendance-trend-chart'>
            <canvas id="attendanceTrendChart"></canvas>
        </div>
    );
}
// ================================================== Ongoing Course Enrolment Distribution Chart ==================================================
export function OngoingCourseEnrolmentDistribution({courseLevel}) {
    const chartRef = useRef();
    
    
    async function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';

        const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');
        const selectedDepartment = (await window.electronAPI.fetchAllRows("DEPARTMENT_T")).result.find(d => userDepartment === d.department_id)?.department_name;
        
        if (selectedDepartment) {
            const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(d => userDepartment.includes(d.programme_department));
            
            const filteredProgrammeIds = courseLevel === 'all-levels'
            ? departmentProgrammes.map(p => p.programme_id)
            : departmentProgrammes.filter(p => String(p.programme_level).toLowerCase() === String(courseLevel).toLowerCase()).map(p => p.programme_id);
            
            const departmentCourses = (await window.electronAPI.fetchAllRows("COURSE_T")).result
                .filter(d => filteredProgrammeIds.includes(d.programme_id)).map(course => ({
                    courseCode: course.course_code,
                    courseName: course.course_name
                }));

            const departmentRunningCourseWithName = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result
                .filter(course => departmentCourses.some(dc => dc.courseCode === course.course_code))
                .map(course => {
                    const matched = departmentCourses.find(dc => dc.courseCode === course.course_code);
                    return {
                        ...course,
                        course_name: matched.courseName
                    };
                });
            const runningCourseMatchedStudents = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(s => departmentRunningCourseWithName.map(rc => rc.intake_id).includes(s.student_intake_id));
            const courseIntakes = {};
            departmentRunningCourseWithName.forEach(course => {
                if (!courseIntakes[course.course_code]) {
                    courseIntakes[course.course_code] = new Set();
                }
                courseIntakes[course.course_code].add(course.intake_id);
            });
            const intakeStudentCount = {};
            runningCourseMatchedStudents.forEach(student => {
                const intake = student.student_intake_id;
                intakeStudentCount[intake] = (intakeStudentCount[intake] || 0) + 1;
            });
            const courseStudentCount = Object.keys(courseIntakes).map(courseCode => {
                const intakeIds = courseIntakes[courseCode];
                let totalStudents = 0;

                intakeIds.forEach(intake => {
                    totalStudents += intakeStudentCount[intake] || 0;
                });

                const courseName = departmentRunningCourseWithName.find(c => c.course_code === courseCode).course_name;

                return {
                    courseCode,
                    courseName,
                    totalStudents
                };
            });

            console.log('intake student count: ', intakeStudentCount);
            console.log('course student count: ', courseStudentCount);

            const ongoingCourseData = {
                courses: [...courseStudentCount.map(c => c.courseName)],
                enrolments: [...courseStudentCount.map(c => c.totalStudents)]
            };

            const ctx = document.getElementById('ongoingCourseChart')?.getContext('2d');

            // Destroy existing chart instance to prevent re-render
            if (chartRef.current) {
                chartRef.current.destroy();
            }

            // Create new chart instance
            chartRef.current = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: ongoingCourseData.courses,
                    datasets: [{
                        // label: 'Enrolments',
                        data: ongoingCourseData.enrolments,
                        backgroundColor: isDark ? chartBackgroundClrDark.slice(0, ongoingCourseData.enrolments.length) : chartBackgroundClrLight.slice(0, ongoingCourseData.enrolments.length),
                        borderColor: chartBorderClr.slice(0, ongoingCourseData.enrolments.length),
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
                            grid: {
                                color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
                            },
                            ticks: {
                                callback: function(value) {
                                return Number.isInteger(value) ? value : null;
                                },
                                color: isDark ? '#9c9c9cff' : '#666666'
                            }
                        }
                    }                    
                }
            });
        }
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
    }, [courseLevel]);

    return (
        <div style={{width: '100%', height: '100%'}} className='ongoing-course-chart'>
            <canvas id="ongoingCourseChart"></canvas>
        </div>
    );
}
// ================================================== Grade Distribution Chart ==================================================
export function GradeDistribution({courseLevel}) {
    const chartRef = useRef();
    const [hasData, setHasData] = useState(true);

    async function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';

        const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');
        const selectedDepartment = (await window.electronAPI.fetchAllRows("DEPARTMENT_T")).result.find(d => userDepartment === d.department_id)?.department_name;

        if (selectedDepartment) {
            const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(d => userDepartment.includes(d.programme_department));
            console.log('department programme:', departmentProgrammes)
            const departmentIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result.filter(d => (departmentProgrammes.map(p => p.programme_id)).includes(d.programme_id)).map(i => i.intake_id);
            const departmentStudents = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(d => departmentIntakes.includes(d.student_intake_id));
            const departmentCourses = (await window.electronAPI.fetchAllRows("COURSE_T")).result.filter(d => (departmentProgrammes.map(p => p.programme_id)).includes(d.programme_id));
            const departmentRunningCourse = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result.filter(course => departmentCourses.map(c => c.course_code).includes(course.course_code));
            const studentCourseFinalMarkTable = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T")).result.filter(s => departmentStudents.map(d => d.user_id).includes(s.student_number));
            
            const finalMarks = studentCourseFinalMarkTable.map(mark => {
                const runningCourse = departmentRunningCourse.find(c => c.running_course_id === mark.running_course_id);
                const course = departmentCourses.find(c => c.course_code === runningCourse?.course_code);
                const prog = departmentProgrammes.find(p => p.programme_id === course?.programme_id);
                console.log('mark.course_code', mark.course_code);
                console.log('departmentCourses codes', departmentCourses.map(c => c.course_code));
                console.log('studentCourseFinalMarkTable',studentCourseFinalMarkTable[0]);
                console.log('department course', departmentCourses)


                return {
                    ...mark,
                    running_course_level: prog?.programme_level ?? '' // ? check if the prog exist or not, ?? check if programme_level is null/undefined
                };
            });
            console.log('final marks:', finalMarks)
            const filteredFinalMarks = courseLevel === 'all-levels'
            ? finalMarks : finalMarks.filter(m => 
                m.running_course_level?.toLowerCase() === courseLevel.toLowerCase());
            
            const grades = new Set(filteredFinalMarks.map(g => g.student_final_grades).filter(g => g !== null));
            const gradeHeadCount = Array.from(grades).reduce((count, grade) => {
                count[grade] = 0;
                return count;
            }, {}); // initialize empty object

            filteredFinalMarks.forEach(row => {
                const grade = row.student_final_grades;
                if (grade in gradeHeadCount) {
                    gradeHeadCount[grade] ++;
                }
            });     
            
            const gradeData = {
                grade: Object.keys(gradeHeadCount),
                headcount: Object.values(gradeHeadCount)
            };

            if (studentCourseFinalMarkTable.length === 0) {
                setHasData(false);
            }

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

    }, [courseLevel]);

    return (
        <div style={{height: 213}} className='coordinator-dashboard-grade-distribution-chart'>
            {hasData ? (
                <canvas id="gradeDistributionChart"></canvas>
            ) : (
                <p style={{fontStyle: 'italic', textAlign: 'center', color: '#686868', paddingTop: 60, fontSize: 25}}>No data...</p>
            )}
            
        </div>
    );
}
