import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import '../../../assets/css/lecturer/dashboard/lecturer-dashboard.css';
// import default_profile from '../../../assets/png/default_profile.png';
import { AttendanceTrendChart, StudentPerformanceOverview, GradeDistribution, fetchLecturerDetails, fetchTotalStudents, fetchAverageGrade, fetchAverageAttendance, fetchLecturerCourses, fetchCourseAverageGrade, fetchTopPerformingStudents, fetchBottomPerformingStudents, fetchNonCompliantCourses, fetchAtRiskStudents, useStudentListHeightSync } from '../../../scripts/pages/lecturer/dashboard/lecturer-dashboard.jsx';

export default function StudentDashboard() {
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

    const [dashboardData, setDashboardData] = useState({
        lecturer: {
            name: 'Loading...',
            title: 'Loading...',
            department: 'Loading...'
        },
        students: {
            totalStudents: 0,
            enrollmentPercentage: 0
        },
        grades: {
            averageGrade: 'N/A',
            gradePercentage: 0
        },
        attendance: {
            averageAttendance: 0,
            attendanceStatus: 'Loading...'
        },
        loading: true
    });

    const userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            setDashboardData(prev => ({ ...prev, loading: true }));

            // Fetch all data concurrently
            const [lecturerResult, studentsResult, gradesResult, attendanceResult] = await Promise.all([
                fetchLecturerDetails(userId),
                fetchTotalStudents(userId),
                fetchAverageGrade(userId),
                fetchAverageAttendance(userId)
            ]);

            // Update state with fetched data
            setDashboardData({
                lecturer: lecturerResult.data,
                students: studentsResult.data,
                grades: gradesResult.data,
                attendance: attendanceResult.data,
                loading: false
            });

            // Log any errors for debugging
            if (!lecturerResult.success) console.error('Lecturer fetch error:', lecturerResult.error);
            if (!studentsResult.success) console.error('Students fetch error:', studentsResult.error);
            if (!gradesResult.success) console.error('Grades fetch error:', gradesResult.error);
            if (!attendanceResult.success) console.error('Attendance fetch error:', attendanceResult.error);

        } catch (error) {
            console.error('Error loading dashboard data:', error);
            setDashboardData(prev => ({
                ...prev,
                loading: false,
                lecturer: {
                    name: 'Error loading data',
                    title: 'Senior Lecturer',
                    department: 'Department of Computer Science'
                }
            }));
        }
    };

    const [lecturerCourses, setLecturerCourses] = useState([]);
    const [selectedCourse, setSelectedCourse] = useState(null); 
    const [averageGrade, setAverageGrade] = useState('N/A');
    const [selectedGradeDistributionCourse, setSelectedGradeDistributionCourse] = useState(null);
    const [selectedStudentPerformanceCourse, setSelectedStudentPerformanceCourse] = useState(null);

    useEffect(() => {
        const loadCourses = async () => {
            console.log('Loading courses for userId:', userId);
            const coursesData = await fetchLecturerCourses(userId);
            
            console.log('Courses data received:', coursesData);
            
            if (coursesData.success) {
                console.log('Setting lecturer courses:', coursesData.data);
                setLecturerCourses(coursesData.data);
                
                if (coursesData.data.length > 0) {
                    console.log('Setting first course as selected:', coursesData.data[0]);
                    setSelectedCourse(coursesData.data[0]);
                    setSelectedGradeDistributionCourse(coursesData.data[0]);
                    setSelectedStudentPerformanceCourse(coursesData.data[0]);
                    
                    const loadInitialGrade = async () => {
                        const gradeData = await fetchCourseAverageGrade(coursesData.data[0]);
                        if (gradeData.success) {
                            setAverageGrade(gradeData.data.averageGrade);
                        }
                    };
                    loadInitialGrade();
                }
            }
        };
        
        if (userId) {
            loadCourses();
        }
    }, [userId]);

    useEffect(() => {
        if (selectedGradeDistributionCourse) {
            const loadCourseAverageGrade = async () => {
                console.log('Loading average grade for selected course:', selectedGradeDistributionCourse);
                const gradeData = await fetchCourseAverageGrade(selectedGradeDistributionCourse);
                if (gradeData.success) {
                    console.log('Setting average grade to:', gradeData.data.averageGrade);
                    setAverageGrade(gradeData.data.averageGrade);
                }
            };
            loadCourseAverageGrade();
        }
    }, [selectedGradeDistributionCourse]);

    const [topStudents, setTopStudents] = useState([]);
    const [bottomStudents, setBottomStudents] = useState([]);
    const [selectedTopStudentsCourse, setSelectedTopStudentsCourse] = useState(null);
    const [selectedBottomStudentsCourse, setSelectedBottomStudentsCourse] = useState(null);

    useEffect(() => {
        if (selectedTopStudentsCourse) {
            const loadTopStudents = async () => {
                const studentsData = await fetchTopPerformingStudents(selectedTopStudentsCourse, 5);
                if (studentsData.success) {
                    setTopStudents(studentsData.data);
                }
            };
            loadTopStudents();
        }
    }, [selectedTopStudentsCourse]);

    useEffect(() => {
        if (selectedBottomStudentsCourse) {
            const loadBottomStudents = async () => {
                const studentsData = await fetchBottomPerformingStudents(selectedBottomStudentsCourse, 5);
                if (studentsData.success) {
                    setBottomStudents(studentsData.data);
                }
            };
            loadBottomStudents();
        }
    }, [selectedBottomStudentsCourse]);

    useEffect(() => {
        if (lecturerCourses.length > 0) {
            setSelectedTopStudentsCourse(lecturerCourses[0]);
            setSelectedBottomStudentsCourse(lecturerCourses[0]);
        }
    }, [lecturerCourses]);

    const [nonCompliantCourses, setNonCompliantCourses] = useState([]);

    useEffect(() => {
        const loadNonCompliantCourses = async () => {
            const coursesData = await fetchNonCompliantCourses(userId);
            if (coursesData.success) {
                setNonCompliantCourses(coursesData.data);
            }
        };
        loadNonCompliantCourses();
    }, []);

    const [selectedAtRiskStudentsCourse, setSelectedAtRiskStudentsCourse] = useState(null);
    const [atRiskStudents, setAtRiskStudents] = useState([]);

    useEffect(() => {
        if (selectedAtRiskStudentsCourse) {
            const loadAtRiskStudents = async () => {
                const atRiskData = await fetchAtRiskStudents(selectedAtRiskStudentsCourse);
                if (atRiskData.success) {
                    setAtRiskStudents(atRiskData.data);
                } else {
                    console.error('Failed to fetch at-risk students:', atRiskData.error);
                    setAtRiskStudents([]);
                }
            };
            loadAtRiskStudents();
        }
    }, [selectedAtRiskStudentsCourse]);

    useStudentListHeightSync([topStudents, bottomStudents, atRiskStudents]);

    return (
        <div className="dashboard-main-content">
{/* ================================================== Dashboard First Row ================================================== */}
            <div id='dashboard-first-row'>
                <div className=" box welcome-lecturer">
                    <div className='lecturer-welcome-content'>
                        <NavLink to={`/lecturer/lecturer-profile`}>
                            <img style={{width: 100, height: 100}} src= {default_profile} alt="default-profile-picture" />
                        </NavLink>
                        <b>Welcome, {dashboardData.lecturer.name}</b>
                        <b style={{fontSize: 13}}>{dashboardData.lecturer.role} | {dashboardData.lecturer.department}</b>
                    </div>
                </div>
                <div className="box small-box total-students">
                    <div className='total-students-upper-part'>
                        <p style={{fontSize: 20}}>Total Students</p>
                        <b style={{fontSize: 40}}>{dashboardData.students.totalStudents}</b>
                        <p style={{fontSize: 16}}>across all courses</p>
                    </div>
                    <div style={{backgroundColor: 'var(--system-blue-bg)'}} className='total-students-lower-part'>
                        <p style={{fontSize: 15, color: 'var(--secondary-font-color)'}}>% of Total Enrolment: {dashboardData.students.enrollmentPercentage}%</p>
                        <div style={{backgroundColor: 'var(--system-blue-border)', width: `${dashboardData.students.enrollmentPercentage}%`}} className='total-student-progress-bar'></div>
                    </div>
                </div>

                <div className="box small-box total-lecturers">
                    <div className='average-grades-upper-part'>
                        <p style={{fontSize: 20}}>Average Grade</p>
                        <b style={{fontSize: 40}}>{dashboardData.grades.averageGrade}</b>
                        <p style={{fontSize: 16}}>across all courses</p>
                    </div>
                    <div style={{backgroundColor: 'var(--system-green-bg)'}} className='average-grades-lower-part'>
                        <p style={{fontSize: 14, color: 'var(--secondary-font-color)'}}>% of Average Grade: {dashboardData.grades.gradePercentage}%</p>
                        <div style={{backgroundColor: 'var(--system-green-border)', width: `${dashboardData.grades.gradePercentage}%`}} className='average-grades-progress-bar'></div>
                    </div>
                </div>

                <div className="box small-box average-attendance">
                    <div className='average-attendance-upper-part'>
                        <p style={{fontSize: 20}}>Average Attendance</p>
                        <b style={{fontSize: 40}}>{dashboardData.attendance.averageAttendance}%</b>
                        <p style={{fontSize: 16}}>across all courses</p>
                    </div>
                    <div style={{backgroundColor: 'var(--system-orange-bg)'}} className='average-attendance-lower-part'>
                        <p style={{fontSize: 13, color: 'var(--secondary-font-color)'}}>Satisfactory Overall Attendance</p>
                        <div style={{backgroundColor: 'var(--system-orange-border)', width: `${dashboardData.attendance.averageAttendance}%`}} className='average-attendance-progress-bar'></div>
                    </div>
                </div>
            </div>
{/* ================================================== Dashboard Second Row ================================================== */}
            <div id="dashboard-second-row">
                <div className="box top-performing-student">
                    <div className='top-performing-student-header'>
                        <b style={{fontSize: 15}}>Top Performing Students</b>
                        <select
                            name="level"
                            id="top-performing-student-dropdown"
                            value={selectedTopStudentsCourse?.running_course_id || ''}
                            onChange={(e) => {
                                const selectedCourseObj = lecturerCourses.find(course =>
                                    course.running_course_id == e.target.value
                                );
                                setSelectedTopStudentsCourse(selectedCourseObj);
                            }}
                        >
                            {lecturerCourses.map(course => (
                                <option
                                    key={course.running_course_id}
                                    value={course.running_course_id}
                                    title={course.full_display_name}
                                >
                                    {course.full_display_name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className='lecturer-dashboard-top-performing-student'>
                        {topStudents.length > 0 ? (
                            topStudents.map((student, index) => (
                                <div className="lecturer-dashboard-top-performing-student-item" key={index}>
                                    <div style={{display: 'flex', columnGap: 20}}>
                                        <span><b>{index + 1}.</b></span>
                                        <span>{student.name}</span>
                                    </div>
                                    <span style={{
                                        color: student.percentage >= 50 ? '#26B667' : '#ED7087',
                                        fontWeight: 'bold',
                                        fontSize: '14px'
                                    }}>
                                        {student.percentage}%
                                    </span>
                                </div>
                            ))
                        ) : (
                            <div style={{display: 'flex', columnGap: 20}} className='lecturer-dashboard-top-performing-name'>
                                <span>No data available</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="box bottom-performing-student">
                    <div className='bottom-performing-student-header'>
                        <b style={{fontSize: 15}}>Bottom Performing Student</b>
                        <select
                            name="level"
                            id="bottom-performing-student-dropdown"
                            value={selectedBottomStudentsCourse?.running_course_id || ''}
                            onChange={(e) => {
                                const selectedCourseObj = lecturerCourses.find(course =>
                                    course.running_course_id == e.target.value
                                );
                                setSelectedBottomStudentsCourse(selectedCourseObj);
                            }}
                        >
                            {lecturerCourses.map(course => (
                                <option
                                    key={course.running_course_id}
                                    value={course.running_course_id}
                                    title={course.full_display_name}
                                >
                                    {course.full_display_name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className='lecturer-dashboard-bottom-performing-student'>
                        {bottomStudents.length > 0 ? (
                            bottomStudents.map((student, index) => (
                                <div className="lecturer-dashboard-bottom-performing-student-item" key={index}>
                                    <div style={{display: 'flex', columnGap: 20}}>
                                        <span><b>{index + 1}.</b></span>
                                        <span>{student.name}</span>
                                    </div>
                                    <span style={{
                                        color: student.percentage >= 50 ? '#26B667' : '#ED7087',
                                        fontWeight: 'bold',
                                        fontSize: '14px'
                                    }}>
                                        {student.percentage}%
                                    </span>
                                </div>
                            ))
                        ) : (
                            <div style={{display: 'flex', columnGap: 20}} className='lecturer-dashboard-bottom-performing-name'>
                                <span>No data available</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="box at-risk-students">
                    <div className='at-risk-students-header'>
                        <b style={{fontSize: 15}}>At-Risk Students</b>
                        <select
                            name="level"
                            id="at-risk-students-dropdown"
                            value={selectedAtRiskStudentsCourse?.running_course_id || ''}
                            onChange={(e) => {
                                const selectedCourseObj = lecturerCourses.find(course =>
                                    course.running_course_id == e.target.value
                                );
                                setSelectedAtRiskStudentsCourse(selectedCourseObj);
                            }}
                        >
                            {lecturerCourses.map(course => (
                                <option
                                    key={course.running_course_id}
                                    value={course.running_course_id}
                                    title={course.full_display_name}
                                >
                                    {course.full_display_name}
                                </option>
                            ))}
                        </select>
                    </div>
                    
                    <div className='lecturer-dashboard-at-risk-students'>
                    {atRiskStudents.length > 0 ? (
                    atRiskStudents.map((student, index) => (
                        <div className="lecturer-dashboard-at-risk-students-item" key={index}>
                            <div style={{display: 'flex', columnGap: 20}}>
                                <span><b>{index + 1}.</b></span>
                                <span>{student.name}</span>
                            </div>
                            <span style={{
                                color: student.percentage >= 50 ? '#26B667' : '#ED7087',
                                fontWeight: 'bold',
                                fontSize: '14px'
                            }}>
                                {student.percentage}%
                            </span>
                        </div>
                    ))
                    ) : (
                        <div style={{display: 'flex', columnGap: 20}} className='lecturer-dashboard-at-risk-students-name'>
                            <span>No at-risk students found</span>
                        </div>
                    )}
                    </div>
                </div>
            </div>
{/* ================================================== Dashboard Third Row ================================================== */}
            <div id="dashboard-attendance-trend" className="box">
                <div className='dashboard-attendance-trend-header'>
                    <b style={{fontSize: 20}}>Attendance Trend (%)</b>
                    <select
                        name="level"
                        id="attendance-trend-dropdown"
                        value={selectedCourse?.running_course_id || ''}
                        onChange={(e) => {
                            const selectedCourseObj = lecturerCourses.find(course =>
                                course.running_course_id == e.target.value
                            );
                            setSelectedCourse(selectedCourseObj);
                        }}
                    >
                        {lecturerCourses.map(course => (
                            <option
                                key={course.running_course_id}
                                value={course.running_course_id}
                                title={course.full_display_name}
                            >
                                {course.full_display_name}
                            </option>
                        ))}
                    </select>
                </div>
                <AttendanceTrendChart selectedCourse={selectedCourse} />
            </div>
{/* ================================================== Dashboard Forth Row ================================================== */}
            <div id="dashboard-forth-row">
                <div className="left-section">
                    <div className="box grade-distribution">
                        <div className='lecturer-dashboard-grade-distribution-header'>
                            <b>Grade Distribution</b>
                            <select
                                name="level"
                                id="grade-distribution-dropdown"
                                value={selectedGradeDistributionCourse?.running_course_id || ''}
                                onChange={(e) => {
                                    const selectedCourseObj = lecturerCourses.find(course =>
                                        course.running_course_id == e.target.value
                                    );
                                    setSelectedGradeDistributionCourse(selectedCourseObj);
                                }}
                            >
                                {lecturerCourses.map(course => (
                                    <option
                                        key={course.running_course_id}
                                        value={course.running_course_id}
                                        title={course.full_display_name}
                                    >
                                        {course.full_display_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <GradeDistribution selectedCourse={selectedGradeDistributionCourse} />
                    </div>
                    <div className="average-grade"
                        style={{
                            borderColor: !['D', 'F+', 'F', 'F-'].includes(averageGrade) ? 'var(--system-green-border)' : 'var(--system-red-border)',
                            backgroundColor: !['D', 'F+', 'F', 'F-'].includes(averageGrade) ? 'var(--system-green-bg)' : 'var(--system-red-bg)'
                    }}>
                        <b style={{fontSize: 20, color: !['D', 'F+', 'F', 'F-'].includes(averageGrade) ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)'}}>Average Grade</b>
                        <b style={{fontSize: 80, color: !['D', 'F+', 'F', 'F-'].includes(averageGrade) ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)', alignSelf: 'flex-end'}}>{averageGrade}</b>
                    </div>
                </div>

                <div className="box right-section">
                    <div className='lecturer-dashboard-student-performance-overview-header'>
                        <b>Student Performance Overview</b>
                        <select
                            name="level"
                            id="student-performance-overview-dropdown"
                            value={selectedStudentPerformanceCourse?.running_course_id || ''}
                            onChange={(e) => {
                                const selectedCourseObj = lecturerCourses.find(course =>
                                    course.running_course_id == e.target.value
                                );
                                setSelectedStudentPerformanceCourse(selectedCourseObj);
                            }}
                        >
                            {lecturerCourses.map(course => (
                                <option
                                    key={course.running_course_id}
                                    value={course.running_course_id}
                                    title={course.full_display_name}
                                >
                                    {course.full_display_name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <StudentPerformanceOverview selectedCourse={selectedStudentPerformanceCourse} />
                </div>
            </div>
        </div>
    )
}