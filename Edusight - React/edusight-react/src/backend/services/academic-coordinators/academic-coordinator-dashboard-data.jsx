import { useState, useEffect } from 'react';
// import default_profile from '../../../frontend/assets/png/default_profile.png';
import {
    AttendanceTrendChart,
    OngoingCourseEnrolmentDistribution,
    GradeDistribution
} from '../../../frontend/scripts/pages/academic-coordinator/dashboard/academic-coordinator-dashboard';
import { NavLink } from 'react-router-dom';

export function CoordinatorDashboard() {
    const [default_profile, setDefaultProfile] = useState('');
    
    useEffect(() => {
        const loadProfileImage = async () => {
            try {
                const result = await window.electronAPI.getFileUrl("default_profile.png", "global");
                console.log("my profileeeeeeeeeeee", result);
                setDefaultProfile(result);
            } catch (error) {
                console.error('Failed to load profile image:', error);
            }
        };
        
        loadProfileImage();
    }, []);

    const [ dashboard, setDashboard ] = useState({topPerformingCourse: [], bottomPerformingCourse: [], nonCompliantCourse: []});
    const [ topLevel, setTopLevel ] = useState('all-levels');
    const [ bottomLevel, setBottomLevel ] = useState('all-levels');
    const [ attendanceLevel, setAttendanceLevel ] = useState('all-levels');
    const [ gradeLevel, setGradeLevel ] = useState('all-levels');
    const [ onGoingLevel, setOnGoingLevel ] = useState('all-levels');
    const [ loading, setLoading ] = useState(true);

    const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');
    const userFullName = localStorage.getItem('userFullName') || sessionStorage.getItem('userFullName');


    const handleAttendanceChange = async (e) => {
        setAttendanceLevel(e.target.value);
    }
    const handleTopPerformingDropdown = async (e) => {
        setTopLevel(e.target.value);
    }
    const handleBottomPerformingDropdown = async (e) => {
        setBottomLevel(e.target.value);
    }
    const handleGradechange = async (e) => {
        setGradeLevel(e.target.value);
    }
    const handleOnGoingChange = async (e) => {
        setOnGoingLevel(e.target.value);
    }

    const fetchDashboardData = async () => {
        setLoading(true);
        const allStudents = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(user => user.user_role === 'student');
        const allLecturers = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(user => user.user_role === 'lecturer');
        
        const departmentId = userDepartment;
        const selectedDepartment = (await window.electronAPI.fetchAllRows("DEPARTMENT_T")).result.find(d => departmentId === d.department_id)?.department_name;
       
        if (selectedDepartment) {
            setLoading(false);
            const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(d => departmentId.includes(d.programme_department));
            const departmentIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result.filter(d => (departmentProgrammes.map(p => p.programme_id)).includes(d.programme_id)).map(i => i.intake_id);
            const departmentStudents = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(d => departmentIntakes.includes(d.student_intake_id));
            const departmentLecturers = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(d => d.user_role === 'lecturer' && departmentId.includes(d.user_department));
            const departmentCourses = (await window.electronAPI.fetchAllRows("COURSE_T")).result.filter(d => (departmentProgrammes.map(p => p.programme_id)).includes(d.programme_id));
            
            const departmentStudentAttendance = (await window.electronAPI.fetchAllRows("STUDENT_ATTENDANCE_T")).result.filter(d => departmentStudents.map(s => s.user_id).includes(d.student_number));
            const presentStudentAttendance = departmentStudentAttendance.filter(d => d.attendance_status === 'present' || d.attendance_status === 'late');
            const averageAttendance = ((presentStudentAttendance.length / departmentStudentAttendance.length) * 100).toFixed(2);

            const departmentRunningCourse = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result.filter(course => departmentCourses.map(c => c.course_code).includes(course.course_code));
            const departmentRunningCourseId = departmentRunningCourse.map(course => course.running_course_id);
            const studentFinalMarks = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T")).result.filter(mark => departmentRunningCourseId.includes(mark.running_course_id));
            
            
            // group marks by running course id
            const finalMarkRecords = [];
            for (const record of studentFinalMarks) {
                if (!finalMarkRecords[record.running_course_id]) {
                    finalMarkRecords[record.running_course_id] = [];
                }
                finalMarkRecords[record.running_course_id].push(record.student_final_marks);
            }

            // group running course id by course code
            const courseMarks = {};
            for (const [runningId, marks] of Object.entries(finalMarkRecords)) {
                const runningCourse = departmentRunningCourse.find(rc => String(rc.running_course_id) === String(runningId));
                const courseCode = runningCourse.course_code;
                if (!courseMarks[courseCode]) {
                    courseMarks[courseCode] = [];
                }
                courseMarks[courseCode].push(...marks.filter(m => m != null));
            }
            console.log('course mark:',courseMarks);

            const performingCourse = Object.entries(courseMarks).map(([courseCode, marks]) => {
                const runningCourseName = departmentCourses.find(c => c.course_code === courseCode);
                const runningCourseLevel = departmentProgrammes.find(p => p.programme_id === runningCourseName.programme_id).programme_level;
                return {
                    runningCourseCode: courseCode,
                    runningCourseName: runningCourseName.course_name,
                    runningCourseLevel: runningCourseLevel,
                    averageMark: (
                        marks.filter(m => m != null).reduce((sum, m) => sum + m, 0) / marks.filter(m => m != null).length
                    ).toFixed(2)
                };
                
            });

            const filteredTopPerforming = topLevel === 'all-levels'
            ? performingCourse
            : performingCourse.filter(c => c.runningCourseLevel.toLowerCase() === topLevel.toLowerCase());

            const filteredBottomPerforming = bottomLevel === 'all-levels'
            ? performingCourse
            : performingCourse.filter(c => c.runningCourseLevel.toLowerCase() === bottomLevel.toLowerCase());
            
            const topPerformingCourse = [...filteredTopPerforming].sort((a, b) => b.averageMark - a.averageMark).slice(0, Math.min(5, filteredTopPerforming.length)); // Math.min() used to return the smallest value (e.g. compare 5 and finalMarkRecords.length, return the smallest)
            const bottomPerformingCourse = [...filteredBottomPerforming].sort((a, b) => a.averageMark - b.averageMark).slice(0, Math.min(5, filteredBottomPerforming.length));

            console.log('top performing:', topPerformingCourse);
            console.log('bottom performing:', bottomPerformingCourse);

            const nonCompliantCourse = departmentRunningCourse.filter(c => c.running_course_status === 'non-compliant').map(c => ({
                nonCompliantCourseCode: c.course_code,
                nonCompliantIntake: c.intake_id
            }));
            const nonCompliantCourseList = nonCompliantCourse.map(({nonCompliantCourseCode, nonCompliantIntake}) => {
                const nonCompliantCourseName = departmentCourses.find(c => c.course_code === nonCompliantCourseCode);
                const nonCompliantCourseLevel = departmentProgrammes.find(p => p.programme_id === nonCompliantCourseName.programme_id).programme_level;

                return {
                    nonCompliantCourseName: nonCompliantCourseName.course_name,
                    nonCompliantCourseLevel: nonCompliantCourseLevel,
                    nonCompliantCourseIntake: nonCompliantIntake
                }
            }).sort((a, b) => (a.nonCompliantCourseName).localeCompare(b.nonCompliantCourseName));

            const studentCourseFinalMarkTable = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T")).result.filter(s => departmentStudents.map(d => d.user_id).includes(s.student_number));
            let sumMarks = 0, grade = '';
            studentCourseFinalMarkTable.map(d => {sumMarks += d.student_final_marks});
            const average = sumMarks / studentCourseFinalMarkTable.length;

            if (average >= 80 && average <= 100) {
                grade = 'A+';
            } else if (average >= 75 && average <= 79.99) {
                grade = 'A';
            } else if (average >= 70 && average <= 74.99) {
                grade = 'B+';
            } else if (average >= 65 && average <= 69.99) {
                grade = 'B';
            } else if (average >= 60 && average <= 64.99) {
                grade = 'C+';
            } else if (average >= 55 && average <= 59.99) {
                grade = 'C';
            } else if (average >= 50 && average <= 54.99) {
                grade = 'C-';
            } else if (average >= 40 && average <= 49.99) {
                grade = 'D';
            } else if (average >= 30 && average <= 39.99) {
                grade = 'F+';
            } else if (average >= 20 && average <= 29.99) {
                grade = 'F';
            } else if (average >= 0 && average <= 19.99) {
                grade = 'F-';
            }
            else {
                grade = 'N/A'
            }

            console.log('non compliant course list: ', nonCompliantCourseList);

            const dashboardData = {
                selectedDepartment: selectedDepartment,
                totalDepartmentStudent: departmentStudents.length,
                studentEnrolment: (departmentStudents.length / allStudents.length * 100).toFixed(2),
                totalDepartmentLecturer: departmentLecturers.length,
                lecturerInvolvement: (departmentLecturers.length / allLecturers.length * 100).toFixed(2),
                averageAttendance: isNaN(averageAttendance)? 0.00 : averageAttendance,
                topPerformingCourse: topPerformingCourse,
                bottomPerformingCourse: bottomPerformingCourse,
                nonCompliantCourse: nonCompliantCourseList,
                grade: grade
            }
            setDashboard(dashboardData);
        }
    }
    useEffect(() => {
        fetchDashboardData();
    }, [topLevel, bottomLevel]);


    if (loading) {
        return <i style={{textAlign:'center', fontSize: 20, color:'#686868'}}>Loading dashboard data...</i>
    }

    return (
        <>
{/* ================================================== Dashboard First Row ================================================== */}
            <div id='dashboard-first-row'>
                <div className=" box welcome-coordinator">
                    <div className='coordinator-welcome-content'>
                        <NavLink to={`/academic-coordinator/academic-coordinator-profile`}>
                            <img style={{width: 100, height: 100}} src= {default_profile} alt="default-profile-picture" />
                        </NavLink>
                        <b>Welcome, {userFullName}</b>
                        <b style={{fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>Academic Coordinator | {dashboard.selectedDepartment}</b>
                    </div>
                </div>
                <div className="box small-box total-students">
                    <div className='total-students-upper-part'>
                        <p style={{fontSize: 20}}>Total Students</p>
                            <b style={{fontSize: 40}}>{dashboard.totalDepartmentStudent}</b>
                        <p style={{fontSize: 16}}>under department</p>
                    </div>
                    <div style={{backgroundColor: 'var(--system-blue-bg)'}} className='total-students-lower-part'>
                        <p style={{fontSize: 15, color: 'var(--secondary-font-color)'}}>% of Total Enrolment: {dashboard.studentEnrolment}%</p>
                        <div style={{backgroundColor: 'var(--system-blue-border)', width:`${dashboard.studentEnrolment}%`}} className='total-student-progress-bar'></div>
                    </div>
                </div>

                <div className="box small-box total-lecturers">
                    <div className='total-lecturers-upper-part'>
                        <p style={{fontSize: 20}}>Total Lecturers</p>
                            <b style={{fontSize: 40}}>{dashboard.totalDepartmentLecturer}</b> 
                        <p style={{fontSize: 16}}>under department</p>
                    </div>
                    <div style={{backgroundColor: 'var(--system-green-bg)'}} className='total-lecturers-lower-part'>
                        <p style={{fontSize: 14, color: 'var(--secondary-font-color)'}}>% of Lecturer Involvement: {dashboard.lecturerInvolvement}%</p>
                        <div style={{backgroundColor: 'var(--system-green-border)', width:`${dashboard.lecturerInvolvement}%`}} className='total-lecturer-progress-bar'></div>
                    </div>
                </div>

                <div className="box small-box average-attendance">
                    <div className='average-attendance-upper-part'>
                        <p style={{fontSize: 20}}>Average Attendance</p>
                        <b style={{fontSize: 40}}>{dashboard.averageAttendance}%</b>
                        <p style={{fontSize: 16}}>across all courses</p>
                    </div>
                    <div style={{backgroundColor: 'var(--system-orange-bg)'}} className='average-attendance-lower-part'>
                        <p style={{fontSize: 14, color: 'var(--secondary-font-color)'}}>Satisfactory Overall Attendance</p>
                        <div style={{backgroundColor: 'var(--system-orange-border)', width:`${dashboard.averageAttendance}%`}} className='average-attendance-progress-bar'></div>
                    </div>
                </div>
            </div>
{/* ================================================== Dashboard Second Row ================================================== */}
            <div id="dashboard-second-row">
                <div className="box top-performing-course">
                    <div className='top-performing-course-header'>
                        <b style={{fontSize: 15}}>Top Performing Courses</b>
                        <select value={topLevel} name="level" id="top-performing-course-dropdown" onChange={handleTopPerformingDropdown}>
                            <CourseLevelDropdown />
                        </select>                        

                    </div>
                    <div className='performing-course-content'>
                        {dashboard.topPerformingCourse.length !== 0 ? (
                            dashboard.topPerformingCourse.map((course, index) =>(
                                <div key={index} className='coordinator-dashboard-top-performing-course'>
                                    <div style={{display: 'flex', columnGap: 20, maxWidth: '80%'}} className='coordinator-dashboard-top-performing-name'>
                                        <span><b>{index+1} </b></span>
                                        <span style={{maxWidth: '100%', overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>
                                            <span>{course.runningCourseName}</span>&nbsp;({course.runningCourseLevel})
                                        </span>
                                    </div>
                                    <span style={{color: '#26B667'}}><b>{course.averageMark}%</b></span>
                                </div>
                            ))
                        ) : 
                            <p style={{fontStyle: 'italic', textAlign: 'center', color: '#686868', paddingTop: 60, fontSize: 25}}>No data...</p>
                        }                    
                    </div>
                </div>

                <div className="box bottom-performing-course">
                    <div className='bottom-performing-course-header'>
                        <b style={{fontSize: 15}}>Bottom Performing Courses</b>
                        <select value={bottomLevel} name="level" id="bottom-performing-course-dropdown" onChange={handleBottomPerformingDropdown}>
                            <CourseLevelDropdown />
                        </select>
                    </div>
                    <div className='performing-course-content'>
                        {dashboard.bottomPerformingCourse.length !== 0 ? (
                            dashboard.bottomPerformingCourse.map((course, index) =>(
                                <div key={index} className='coordinator-dashboard-bottom-performing-course'>
                                    <div style={{display: 'flex', columnGap: 20, maxWidth: '80%'}} className='coordinator-dashboard-bottom-performing-name'>
                                        <span><b>{index+1} </b></span>
                                        <span style={{maxWidth: '100%', overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>
                                            <span>{course.runningCourseName}</span>&nbsp;({course.runningCourseLevel})
                                        </span>
                                    </div>
                                    <span style={{color: '#E61616'}}><b>{course.averageMark}%</b></span>
                                </div>
                            ))
                        ) : 
                            <p style={{fontStyle: 'italic', textAlign: 'center', color: '#686868', paddingTop: 60, fontSize: 25}}>No data...</p>
                        }                    
                    </div>
                </div>

                <div className="box non-compliant-course">
                    <b style={{fontSize: 15}}>Non-Compliant Courses</b>
                    <div className='non-compliant-course-content'>
                        {dashboard.nonCompliantCourse.length !== 0 ? (
                            dashboard.nonCompliantCourse.map((course, index) =>(
                                <div key={index} className='coordinator-dashboard-non-compliant-course'>
                                    <p style={{overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}} className='non-compliant-course-name'>{course.nonCompliantCourseName}</p><p className='non-compliant-course-intake'>{course.nonCompliantCourseIntake} | {course.nonCompliantCourseLevel}</p>
                                </div>
                            ))
                        ) : 
                            <p className='all-compliant-message'>No courses are out of compliance.</p>
                        }
                        
                        
                    </div>
                </div>
            </div>
{/* ================================================== Dashboard Third Row ================================================== */}
            <div id="dashboard-attendance-trend" className="box">
                <div className='dashboard-attendance-trend-header'>
                    <b style={{fontSize: 20}}>Attendance Trend (%)</b>
                    <select value={attendanceLevel} onChange={handleAttendanceChange} name="level" id="attendance-trend-dropdown">
                        <CourseLevelDropdown />
                    </select> 
                </div>
                <AttendanceTrendChart courseLevel={attendanceLevel} />
            </div>
{/* ================================================== Dashboard Forth Row ================================================== */}
            <div id="dashboard-forth-row">
                <div className="left-section">
                    <div className="box grade-distribution">
                        <div className='coordinator-dashboard-grade-distribution-header'>
                            <b>Grade Distribution</b>
                            <select value={gradeLevel} onChange={handleGradechange} name="level" id="grade-distribution-dropdown">
                                <CourseLevelDropdown />
                            </select>
                        </div>
                        <GradeDistribution courseLevel={gradeLevel} />
                    </div>
                    <div className="average-grade"
                        style={{
                            borderColor: !['D', 'F+', 'F', 'F-'].includes(dashboard.grade) ? 'var(--system-green-border)' : 'var(--system-red-border)',
                            backgroundColor: !['D', 'F+', 'F', 'F-'].includes(dashboard.grade) ? 'var(--system-green-bg)' : 'var(--system-red-bg)'
                    }}>
                        <b style={{fontSize: 20, color: !['D', 'F+', 'F', 'F-'].includes(dashboard.grade) ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)'}}>Average Grade</b>
                        <b style={{fontSize: 80, color: !['D', 'F+', 'F', 'F-'].includes(dashboard.grade) ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)', alignSelf: 'flex-end'}}>{dashboard.grade}</b>
                    </div>
                </div>

                <div className="box right-section">
                    <div className='coordinator-dashboard-ongoing-course-header'>
                        <b>Ongoing Course Enrolment Distribution</b>
                        <select value={onGoingLevel} onChange={handleOnGoingChange} name="level" id="ongoing-course-dropdown">
                            <CourseLevelDropdown />
                        </select>                            
                    </div>
                    <OngoingCourseEnrolmentDistribution courseLevel={onGoingLevel} />
                </div>
            </div>
        </>
    )
}

export function CourseLevelDropdown() {
    const [ allLevels, setAllLevels ] = useState([]);
    const fetchCourseLevel = async () => {
        try {
            const response = await window.electronAPI.fetchAllRows("PROGRAMME_T");
            
            if (response.success) {
                const levels = response.result.map(course => course.programme_level);
                // ... means spread the value inside the set into new array
                const removeDuplicateLevel = [...new Set(levels.map(level => level.charAt(0).toUpperCase() + level.slice(1).toLowerCase()))];
                setAllLevels(removeDuplicateLevel);
                
            }
        } catch (error) {
            console.log(error);
            setAllLevels([]);
        }
    }

    useEffect(() => {
        fetchCourseLevel();
    }, []);

    return (
        <>
            <option value="all-levels">All Levels</option>
            {allLevels.map((level, index) => (
                <option key={index} value={level}>{level}</option>
            ))}
        </>
    )
}

export function IntakeDropdown({ intakeList }) {
    return (
        <>
            <option value="all-intakes">All Intakes</option>
            {intakeList.map((intake, index) => (
                <option key={index} value={intake}>{intake}</option>
            ))}
        </>
    )
}

export function CourseDropdown({ courseList }) {
    return (
        <>
            <option value="all-courses">All Courses</option>
            {courseList.map((course, index) => (
                <option key={index} value={course}>{course}</option>
            ))}
        </>
    )
}


