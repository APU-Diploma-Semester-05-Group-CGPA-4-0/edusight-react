import '../../../../../assets/css/shared/courses/specific-courses/at-risk/course-at-risk-student.css';
// import defaultProfile from '../../../../../assets/png/default_profile.png';
import { displayCourseAtRiskStudentProfile } from '../../../../../../backend/services/academic-coordinators/academic-coordinator-course-at-risk-student';
import { NavLink } from "react-router-dom";
import { useEffect, useState, useRef } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import {
    Chart,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);


export default function CourseAtRiskStudent({ role }) {
    const [defaultProfile, setDefaultProfile] = useState('');
            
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

    const { studentId } = useParams();
    const location = useLocation();
    const running_course_id = location.state?.runningCourseId || localStorage.getItem('running_course_id');

    const chartRef = useRef(null);
    const chartInstance = useRef(null);

    const [student, setStudent] = useState([]);
    const [specialCase, setSpecialCase] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [attendancePercentage, setAttendancePercentage] = useState('');
    const [assessment, setAssessment] = useState([]);
    const [assessmentPercentage, setAssessmentPercentage] = useState('');
    const [remedialSolution, setRemedialSolution] = useState([]);

    // fetch student data
    useEffect(() => {
        async function fetchStudentInfo(params) {
            const result = await displayCourseAtRiskStudentProfile(studentId, running_course_id);
            if (result.success) {
                setStudent(result.student || {});
                setSpecialCase(result.specialCase || {});
                setAttendance(result.attendance || {});
                setAttendancePercentage(result.attendancePercentage || 0);
                setAssessment(result.assessment || {});
                setAssessmentPercentage(result.assessmentPercentage || 0);
                setRemedialSolution(result.remedialSolutions || {});
                console.log('attendance: ', result.remedialSolutions)

            } else {
                setStudent([]);
                console.error(result.error);
            }
        }

        fetchStudentInfo();
    }, [studentId]);

    // detect theme changes
    const [theme, setTheme] = useState(document.body.getAttribute('data-theme') || 'light');
    useEffect(() => {
        const observer = new MutationObserver(() => {
            const newTheme = document.body.getAttribute('data-theme') || 'light';
            setTheme(newTheme);
        });

        observer.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-theme']
        });

        return () => observer.disconnect();
    }, []);

    // render assessment chart
    useEffect(() => {
        if (!assessment || assessment.length === 0) return;

        if (chartInstance.current) {
            chartInstance.current.destroy();
        }

        const ctx = chartRef.current.getContext('2d');
        const isDarkTheme = theme === 'dark';
        chartInstance.current = new Chart(ctx, {
            type: 'line',
            data: {
                labels: assessment.map(a => a.assessment_details),
                datasets: [
                    {
                        label: 'Assessement Marks',
                        data: assessment.map(a => a.mark),
                        borderColor: isDarkTheme ? 'rgba(75, 192, 192, 1)' : 'rgba(54, 162, 235, 1)',
                        backgroundColor: isDarkTheme ? 'rgba(75, 192, 192, 0.2)' : 'rgba(54, 162, 235, 0.2)',
                        tension: 0.4,
                        fill: true,
                    },
                ],
            },
            options: {
                responsive: true,
                plugins: {
                    legend: false,
                    title: { display: false },
                    datalabels: {
                        color: isDarkTheme ? '#CCCCCC' : '#000',
                        anchor: 'end',
                        align: 'top',
                        font: { weight: 'bold' },
                    },
                },
                scales: {
                    x: {
                        ticks: { display: false },
                        title: { display: false },
                    },
                    y: {
                        beginAtZero: true,
                        max: 100,
                        title: { display: true, text: 'Marks (%)' },
                    },
                },
            },
            plugins: [ChartDataLabels],
        });

        return () => {
            if (chartInstance.current) {
                chartInstance.current.destroy();
            }
        };
    }, [assessment, theme]);

    // display special case
    let specialCaseContent;
    if (specialCase.length > 0) {
        specialCaseContent = specialCase.map((student, index) => (
            <div key={index} className="course-at-risk-student-issues-specialCase-details">
                <div className="course-at-risk-student-issue-title">
                    <p>{student.special_case_id}</p>
                </div>
                <div className="course-at-risk-student-issue-description">
                    <p>Description :</p>
                    <p>{student.special_case_description}</p>
                </div>
            </div>
        ));
    }

    // format high risk solution recommended time into specific format  
    function formatTime(time) {
        if (!time) return '-';
        const [hours, minutes] = time.split(':');
        let hour = parseInt(hours, 10);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        if (hour > 12) {
            hour = hour - 12
        } else if (hour === 0) {
            hour = 12
        }
        const paddedHours = String(hour).padStart(2, '0');
        const paddedMinutes = minutes.padStart(2, '0');
        return `${paddedHours}:${paddedMinutes} ${ampm}`;
    }

    // display attendance table
    let attendanceResult;
    if (attendance.length > 0) {
        attendanceResult = attendance.map((record, index) => {
            let statusClass = '';
            if (record.attendance_status === 'present') {
                statusClass = 'course-at-risk-student-attendance-status-present';
            } else if (record.attendance_status === 'absent' || record.attendance_status === 'absent with reason') {
                statusClass = 'course-at-risk-student-attendance-status-absent';
            } else if (record.attendance_status === 'late') {
                statusClass = 'course-at-risk-student-attendance-status-late';
            }

            return (
                <tbody>
                    <tr key={index}>
                        <td>Week {record.week}</td>
                        <td>{record.date}</td>
                        <td className='course-at-risk-student-attendance-topic'>{record.topic}</td>
                        <td>{formatTime(record.start_time)} - {formatTime(record.end_time)}</td>
                        <td className={statusClass}>
                            {record.attendance_status[0].toUpperCase() + record.attendance_status.slice(1)}
                        </td>
                    </tr>
                </tbody>
            )
        })
    } else {
        attendanceResult = (
            <tbody>
                <tr>
                    <td>-</td>
                    <td>-</td>
                    <td className='course-at-risk-student-attendance-topic' style={{ textAlign: 'center' }}>-</td>
                    <td>-</td>
                    <td>-</td>
                </tr>
            </tbody>
        )
    }

    // display average grade container
    const percentage = assessment.length > 0 ? Number(assessmentPercentage) || 0 : 0;

    const gradeMap = [
        { min: 80, grade: 'A+' },
        { min: 75, grade: 'A' },
        { min: 70, grade: 'B+' },
        { min: 65, grade: 'B' },
        { min: 60, grade: 'C+' },
        { min: 55, grade: 'C' },
        { min: 50, grade: 'C-' },
        { min: 40, grade: 'D' },
        { min: 30, grade: 'F+' },
        { min: 20, grade: 'F' },
        { min: 0, grade: 'F-' }
    ];

    const averageGrade = assessment.length > 0
        ? gradeMap.find(g => percentage >= g.min)?.grade || 'F-'
        : '-';

    const averageGradeContent = (
        <div className="course-at-risk-student-grade-average">
            <div className="course-at-risk-student-grade-average-upper-content">
                <div className="course-at-risk-student-grade-average-box">
                    <p>Average grade</p>
                    <p className="course-at-risk-student-grade-average-result">{averageGrade}</p>
                </div>
            </div>
            <div className="course-at-risk-student-grade-average-lower-content">
                <p>% of Average Grade: {percentage.toFixed(2)}%</p>
                <div
                    className="course-at-risk-student-grade-average-progress-bar"
                    style={{ width: `${percentage}%` }}
                ></div>
            </div>
        </div>
    );

    // display assessment table
    let assessmentTable;
    if (assessment.length > 0) {
        assessmentTable = assessment.map((mark, index) => {
            let statusGrade = '';
            mark.mark >= 50
                ? statusGrade = 'course-at-risk-student-grade-status-good'
                : statusGrade = 'course-at-risk-student-grade-status-bad';

            return (
                <tr key={index}>
                    <td className='course-at-risk-student-grade-topic'>{mark.assessment_details}</td>
                    <td className={statusGrade}>{mark.mark}%</td>
                </tr>
            );
        });
    } else {
        assessmentTable = (
            <tr>
                <td className='course-at-risk-student-grade-topic' style={{ textAlign: 'center' }}>-</td>
                <td>-</td>
            </tr>
        )
    }

    return (
        <>
            <div className="course-at-risk-student-main-content">
                <div className="course-at-risk-student-path">
                    <NavLink to={`/${role}/courses-layout/course-layout/course-at-risk`}>At-Risk Students</NavLink>
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="21" viewBox="0 0 12 21" fill="none">
                        <path d="M1 20.5L11 10.5L1 0.5" stroke="black" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <p className="course-at-risk-student-specific-student">{student.user_full_name}</p>
                </div>
                <div className="course-at-risk-student-upper-content">
                    <div className="course-at-risk-student-title">
                        <p className="course-at-risk-student-name">{student.user_full_name}</p>
                        <span className="course-at-risk-student-tag">At-Risk</span>
                    </div>
                    <div className="course-at-risk-student-personal-info">
                        <img src={defaultProfile} alt="default-profile-img" className='course-at-risk-student-img' />
                        <div className="course-at-risk-student-info-details">
                            <div className="course-at-risk-student-info-box1">
                                <div className="course-at-risk-student-info-title-box">
                                    <div className="course-at-risk-student-info-title">
                                        <p>Name</p>
                                        <p>Student Number</p>
                                        <p>Intake</p>
                                    </div>
                                    <div className="course-at-risk-student-info-colon">
                                        <p>:</p>
                                        <p>:</p>
                                        <p>:</p>
                                    </div>
                                </div>
                                <div className="course-at-risk-student-info-content">
                                    <p>{student.user_full_name}</p>
                                    <p>{studentId}</p>
                                    <p>{student.student_intake_id}</p>
                                </div>
                            </div>
                            <div className="course-at-risk-student-info-box2">
                                <div className="course-at-risk-student-info-title-box">
                                    <div className="course-at-risk-student-info-title">
                                        <p>Email</p>
                                        <p>Gender</p>
                                    </div>
                                    <div className="course-at-risk-student-info-colon">
                                        <p>:</p>
                                        <p>:</p>

                                    </div>
                                </div>
                                <div className="course-at-risk-student-info-content">
                                    <p>{student.user_email}</p>
                                    <p>{student.user_gender}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="course-at-risk-student-issues-box">
                        <div className="course-at-risk-student-issues">
                            <div className={`course-at-risk-student-issues-atRisk ${specialCase.length === 0 ? 'full-width' : ''}`}>
                                <div className="course-at-risk-student-issues-atRisk-details">
                                    <div className="course-at-risk-student-issue-title">
                                        <p>Poor Attendance</p>
                                    </div>
                                    <div className="course-at-risk-student-issue-description">
                                        <p>Description :</p>
                                        <p>{student.user_full_name} has missed a significant number of scheduled classes, falling below the minimum attendance requirement for this course.</p>
                                    </div>
                                </div>
                                <div className="course-at-risk-student-issues-atRisk-details">
                                    <div className="course-at-risk-student-issue-title">
                                        <p>Low Assessment Performance</p>
                                    </div>
                                    <div className="course-at-risk-student-issue-description">
                                        <p>Description :</p>
                                        <p>{student.user_full_name} has scored below the expected threshold in this course assessments, indicating potential difficulty understanding the material.</p>
                                    </div>
                                </div>
                            </div>
                            <div className="course-at-risk-student-issues-specialCase">
                                {specialCaseContent}
                            </div>
                        </div>
                        <div className="course-at-risk-student-issues-flag">
                            <p>At-Risk Flag Frequency :</p>
                            {Array.from({ length: student.student_risk_flag_frequency || 0 }).map((_, index) => (
                                <svg key={index} xmlns="http://www.w3.org/2000/svg" width="20" height="22" viewBox="0 0 20 22" fill="none">
                                    <path d="M18.6149 1.66192C17.1291 2.80817 15.7931 3.06766 14.5074 2.93002C13.1589 2.78674 11.8309 2.20797 10.3497 1.55587L10.2891 1.52879C8.87772 0.906024 7.31771 0.217821 5.67657 0.0429503C3.94971 -0.140946 2.168 0.241513 0.329143 1.66079C0.226589 1.73996 0.14365 1.84114 0.0866195 1.95667C0.0295894 2.0722 -3.30167e-05 2.19904 2.76157e-08 2.32756V21.1538C3.43906e-08 21.3783 0.0903058 21.5935 0.251051 21.7522C0.411797 21.9109 0.629814 22 0.857143 22C1.08447 22 1.30249 21.9109 1.46323 21.7522C1.62398 21.5935 1.71429 21.3783 1.71429 21.1538V15.585C3.06971 14.643 4.30171 14.4309 5.49257 14.5584C6.84114 14.7005 8.16914 15.2793 9.65029 15.9325L9.71086 15.9585C11.1223 16.5824 12.6823 17.2695 14.3234 17.4443C16.0503 17.6282 17.832 17.2458 19.6709 15.8265C19.7734 15.7473 19.8564 15.6461 19.9134 15.5306C19.9704 15.4151 20 15.2882 20 15.1597V2.32756C19.9998 2.16905 19.9546 2.01377 19.8693 1.87942C19.7841 1.74507 19.6624 1.63705 19.518 1.56768C19.3736 1.4983 19.2124 1.47035 19.0528 1.48701C18.8931 1.50367 18.7413 1.56428 18.6149 1.66192Z" fill="#C95656" />
                                </svg>
                            ))}
                        </div>
                    </div>

                </div>
                <div className="course-at-risk-student-attendance">
                    <div className="course-at-risk-student-attendance-title">
                        <p>Poor Attendance</p>
                        <p className="course-at-risk-student-attendance-rate">({parseFloat(attendancePercentage).toFixed(2)}%)</p>
                    </div>
                    <table className="course-at-risk-student-attendance-table">
                        <th>Week</th>
                        <th>Date</th>
                        <th>Topic</th>
                        <th>Time</th>
                        <th>Attendance</th>
                        {attendanceResult}
                    </table>
                </div>
                <div className="course-at-risk-student-grades">
                    <div className="course-at-risk-student-grade-title">
                        <p>Low Grades</p>
                        <p className="course-at-risk-student-grade-rate">({parseFloat(assessmentPercentage).toFixed(2)}%)</p>
                    </div>
                    <div className="course-at-risk-student-average-chart">
                        {averageGradeContent}
                        <div className="course-at-risk-student-grade-chart">
                            <p>{student.user_full_name}'s Grades across Assessments (%)</p>
                            <canvas ref={chartRef}></canvas>
                        </div>
                    </div>
                    <table className="course-at-risk-student-grade-table">
                        <th>Assessments</th>
                        <th>Grades</th>
                        {assessmentTable}
                    </table>
                </div>
                <div className="course-at-risk-student-solution-box">
                    <div className="course-at-risk-student-solution-title">
                        <p>Remedial Solutions</p>
                    </div>
                    <div className="course-at-risk-student-solution">
                        <div className="course-at-risk-student-solution-content">
                            <p className="course-at-risk-student-solution-level">{remedialSolution.high_risk_solution_title}</p>
                            <p className="course-at-risk-student-solution-details">
                                {remedialSolution.high_risk_solution_template}
                            </p>
                        </div>
                        <p className="course-at-risk-student-solution-date">Issued on {remedialSolution.high_risk_recommended_at}</p>
                    </div>
                </div>
            </div>
        </>
    );
}
