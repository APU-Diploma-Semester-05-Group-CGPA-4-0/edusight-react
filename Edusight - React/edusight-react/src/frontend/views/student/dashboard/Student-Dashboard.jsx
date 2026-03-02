import { useEffect, useState } from 'react';
import '../../../assets/css/student/dashboard/student-dashboard.css';
import Calendar from '../../components/Calendar';
import { useNavigate } from 'react-router-dom';
import { NavLink } from 'react-router-dom';
// import default_profile from '../../../assets/png/default_profile.png';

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

    const navigate = useNavigate();

    const [summary, setSummary] = useState({
        marked: 0,
        attended: 0,
        absent: 0
    });

    const [weekProgress, setWeekProgress] = useState(0);
    const [runningCourseCount, setRunningCourseCount] = useState(0);
    const [isAtRisk, setIsAtRisk] = useState(false);
    const [hasSpecialCase, setHasSpecialCase] = useState(false);
    const [studentNumber, setStudentNumber] = useState(null);


    const [studentIntakeId, setStudentIntakeId] = useState('');

    useEffect(() => {
        const fetchStudentIntakeId = async () => {
            try {
                const userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
                if (!userId) return;

                const result = await window.electronAPI.getStudentIntakeInfo(userId);
                console.log('getStudentIntakeInfo result:', result);

                if (result && result.student_intake_id) {
                    setStudentIntakeId(result.student_intake_id);
                }

            } catch (err) {
                console.error('Error fetching intake ID:', err);
            }
        };

        fetchStudentIntakeId();
    }, []);


    useEffect(() => {
        const storedUserId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
        if (storedUserId) {
            setStudentNumber(storedUserId);
        } else {
            setStudentNumber(null);
        }
    }, []);

    useEffect(() => {
        if (!studentNumber) return;

        // At Risk fetch
        window.electronAPI.getStudentAtRiskStatus(studentNumber)
            .then((data) => {
                if (Array.isArray(data) && data.length > 0) {
                    if (data[0].student_status && data[0].student_status.toLowerCase() === "at risk") {
                        setIsAtRisk(true);
                    } else {
                        setIsAtRisk(false);
                    }
                } else {
                    setIsAtRisk(false);
                }
            })
            .catch((err) => {
                console.error("Error fetching At Risk status:", err);
                setIsAtRisk(false);
            });

        // Special Case fetch
        window.electronAPI.getStudentSpecialCaseStatus(studentNumber)
            .then((data) => {
                if (Array.isArray(data) && data.length > 0) {
                    setHasSpecialCase(true);
                } else {
                    setHasSpecialCase(false);
                }
            })
            .catch((err) => {
                console.error("Error fetching Special Case status:", err);
                setHasSpecialCase(false);
            });

    }, [studentNumber]);

    useEffect(() => {
        const today = new Date();
        // Get current day of the week (0 = Sunday, 6 = Saturday)
        const dayOfWeek = today.getDay();
        const currentDay = dayOfWeek + 1;
        // Calculate how much of the week has passed in %
        const progress = Math.floor((currentDay / 7) * 100);
        setWeekProgress(progress);
    }, []);

    useEffect(() => {
        async function fetchIntakeAndCourses() {
            try {
                const userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
                if (!userId) {
                    setRunningCourseCount(0);
                    return;
                }

                const intakeRes = await window.electronAPI.getStudentIntakeByUserId(userId);
                if (!intakeRes || !intakeRes.intake_id) {
                    setRunningCourseCount(0);
                    return;
                }

                const intakeId = intakeRes.intake_id;

                const courses = await window.electronAPI.getRunningCoursesThisWeek(intakeId);

                if (courses.success === false) {
                    setRunningCourseCount(0);
                } else if (Array.isArray(courses)) {
                    setRunningCourseCount(courses.length);
                } else {
                    setRunningCourseCount(0);
                }
            } catch (err) {
                console.error(err);
                setRunningCourseCount(0);
            }
        }

        fetchIntakeAndCourses();
    }, []);


    useEffect(() => {
        const userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
        if (userId) {
            setStudentNumber(userId);
        } else {
            setStudentNumber(null);
        }
    }, []);

    useEffect(() => {
        if (!studentNumber) return;

        const fetchAbsentCount = async () => {
            try {
                const data = await window.electronAPI.getAbsentCount(studentNumber);
                console.log('Absent count received:', data);

                if (typeof data === 'number') {
                    setSummary(prev => ({ ...prev, absent: data }));
                } else {
                    console.warn('Invalid data format for absent count:', data);
                    setSummary(prev => ({ ...prev, absent: 0 }));
                }
            } catch (err) {
                console.error('Fetch absent count error:', err);
                setSummary(prev => ({ ...prev, absent: 0 }));
            }
        };

        fetchAbsentCount();
    }, [studentNumber]);

    const [userFullName, setUserFullName] = useState('Anonymous');

    useEffect(() => {
        const storedFullName = localStorage.getItem('userFullName') || sessionStorage.getItem('userFullName');
        if (storedFullName) {
            setUserFullName(storedFullName);
        } else {
            setUserFullName('Anonymous');
        }
    }, []);

    console.log('Student Dashboard loaded');
    const userProfilePic = null;
    return (
        <div className="student-main">
            <div className="dashboard-body">
                <aside className="sidebar">
                    <div className="user-info">
                        <img
                            className="profile-pic"
                            src= {default_profile}
                            alt="Anonymous"
                        />
                        <p className="user-welcome-text">Welcome, {userFullName}</p>
                        <p className="student-id">{studentIntakeId}</p>
                        <div className="tags">
                            {isAtRisk && <span className="tag risk">At-Risk</span>}
                            {hasSpecialCase && <span className="tag case">Special Case</span>}
                        </div>
                    </div>
                    <hr className="sidebar-divider" />
                    <Calendar />
                </aside>

                {/* Quick Access cards to navigate to key pages */}
                <main className="dashboard-main">
                    <section className="quick-access">
                        <h2>Quick Access</h2>
                        <div className="card-grid">

                            {/* Help Centre button */}
                            <NavLink to="/student/help-centre?role=student" className="card">
                                <svg className="card-icon help-icon" xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">
                                    <circle cx="12" cy="12" r="10" />
                                    <text x="12" y="16" textAnchor="middle" fontSize="16" fill="white" fontWeight="bold">?</text>
                                </svg>

                                <div className="card-title">Help Centre</div>
                                <div className="card-footer">
                                    <svg className="arrow-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0077cc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="5" y1="12" x2="19" y2="12" />
                                        <polyline points="12 5 19 12 12 19" />
                                    </svg>
                                </div>
                            </NavLink>

                            {/* Student Profile button */}
                            <NavLink to="/student/student-profile" className="card">
                                <svg className="card-icon" xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">
                                    <path d="M12 2L1 7l11 5 9-4.09V17h2V7L12 2zm0 13c-3.33 0-6.31 1.34-8.5 3.5l1.42 1.42C6.78 18.57 9.26 17.5 12 17.5s5.22 1.07 7.08 2.42l1.42-1.42C18.31 16.34 15.33 15 12 15z" />
                                </svg>
                                <div className="card-title">Student Profile</div>
                                <div className="card-footer">
                                    <svg className="arrow-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0077cc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="5" y1="12" x2="19" y2="12" />
                                        <polyline points="12 5 19 12 12 19" />
                                    </svg>
                                </div>
                            </NavLink>

                            {/* Log Out button */}
                            <div
                                className="card"
                                onClick={() => navigate('/login')}
                            >
                                <svg className="card-icon" xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">
                                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                    <polyline points="16 17 21 12 16 7" />
                                    <line x1="21" y1="12" x2="9" y2="12" />
                                </svg>
                                <div className="card-title">Log Out</div>
                                <div className="card-footer">
                                    <svg className="arrow-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0077cc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="5" y1="12" x2="19" y2="12" />
                                        <polyline points="12 5 19 12 12 19" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Weekly progress section with three status cards */}
                    <section className="weekly-progress">
                        <h2>Weekly Class Summary</h2>

                        <div className="progress-item studied">
                            <div className="progress-info">
                                <div className="progress-icon-box green">
                                    <svg width="20" height="20" fill="white" viewBox="0 0 24 24">
                                        <path d="M9 21h6v-2H9v2zM12 2C7.03 2 3 6.03 3 11c0 2.93 1.64 5.61 4.17 7.11L7 20h10l-.17-1.89C19.36 16.61 21 13.93 21 11c0-4.97-4.03-9-9-9z" />
                                    </svg>
                                    <div className="progress-text">
                                        <strong>{weekProgress}</strong>
                                        <span>Week Progress</span>
                                    </div>
                                </div>
                                <div className="bar-bg">
                                    <div className="bar-fill green" style={{ width: `${weekProgress}%` }}></div>
                                </div>
                            </div>

                            {/* Show number of running courses this week */}
                        </div>
                        <div className="progress-item pending">
                            <div className="progress-info">
                                <div className="progress-icon-box yellow">
                                    <svg width="20" height="20" fill="white" viewBox="0 0 24 24">
                                        <path d="M19 3H5c-1.1 0-2 .9-2 2v14l4-4h12c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z" />
                                    </svg>
                                    <div className="progress-text">
                                        <strong>{runningCourseCount}</strong>
                                        <span>Courses This Week</span>
                                    </div>
                                </div>
                                <div className="bar-bg">
                                    <div className="bar-fill yellow" style={{ width: `${runningCourseCount * 10}%` }}></div>
                                </div>
                            </div>
                        </div>

                        {/* Show number of absences this week */}
                        <div className="progress-item completed">
                            <div className="progress-info">
                                <div className="progress-icon-box purple">
                                    <svg width="20" height="20" fill="white" viewBox="0 0 24 24">
                                        <path d="M12 2L1 7l11 5 9-4.09V17h2V7L12 2zM12 13c-3.33 0-6.31 1.34-8.5 3.5L5 19c1.86-1.35 4.34-2.42 7.08-2.42S17.22 17.65 19 19l1.5-1.5C18.31 14.34 15.33 13 12 13z" />
                                    </svg>
                                    <div className="progress-text">
                                        <strong>{summary.absent}</strong>
                                        <span>Absent Classes</span>
                                    </div>
                                </div>
                                <div className="bar-bg">
                                    <div className="bar-fill purple" style={{ width: `${summary.absent * 10}%` }}></div>
                                </div>
                            </div>
                        </div>
                    </section>
                </main>
            </div>
        </div>
    );
}

