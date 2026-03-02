import '../../../assets/css/academic-coordinator/at-risk-students/at-risk-student-profile.css';
// import defaultProfile from '../../../assets/png/default_profile.png';
import { useParams, NavLink } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { displayGeneralAtRiskStudentProfile } from '../../../../backend/services/academic-coordinators/academic-coordinator-at-risk-student-profile';


export default function AtRiskStudentProfile() {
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
    const [student, setStudent] = useState([]);
    const [programme, setProgramme] = useState([]);
    const [infoSpecialCase, setInfoSpecialCase] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [attendancePercentage, setAttendancePercentage] = useState('');
    const [assessment, setAssessment] = useState([]);
    const [assessmentPercentage, setAssessmentPercentage] = useState('');

    useEffect(() => {
        async function fetchStudentInfo(params) {
            const result = await displayGeneralAtRiskStudentProfile(studentId);
            if (result.success) {
                setStudent(result.student || {});
                setProgramme(result.programme || {});
                setInfoSpecialCase(result.infoSpecialCase || {});
                setAttendance(result.attendance || {});
                setAttendancePercentage(result.overall_attendance || 0);
                setAssessment(result.grade || {});
                setAssessmentPercentage(result.overall_marks || 0);
                console.log('at risk student profile: ', result.grade);
            } else {
                setStudent([]);
                console.error(result.error);
            }
        }

        fetchStudentInfo();
    }, [studentId]);

    console.log('student id: ', studentId)

    //display special case in info section
    const hasSpecialCase = infoSpecialCase && infoSpecialCase.special_case_id?.length > 0;

    const infoSpecialCaseContent = (
        <div className="at-risk-student-profile-info-special-case-box">
            <div className="at-risk-student-profile-info2-caseID">
                <div className="at-risk-student-profile-info2-caseID-box">
                    <p>Special Case ID</p>
                    <p>:</p>
                </div>
                <p>{hasSpecialCase ? infoSpecialCase.special_case_id.join(', ') : '-'}</p>
            </div>
            <div className="at-risk-student-profile-info2-description">
                <div className="at-risk-student-profile-info2-description-box">
                    <p>Description</p>
                    <p>:</p>
                </div>
                <p>{hasSpecialCase ? infoSpecialCase.special_case_description.join(' ') : '-'}</p>
            </div>
        </div>
    );

    const specialCaseTag = hasSpecialCase ? (
        <span className="special-case-student-profile-tag">Special Case</span>
    ) : null;

    // display attendance table
    const attendanceResult = attendance.length > 0
        ? attendance.map((record, index) => {
            const statusClass = record.attendance_percentage > 80
                ? 'at-risk-student-profile-attendance-status-good'
                : 'at-risk-student-profile-attendance-status-bad';

            return (
                <tr key={index}>
                    <td>{record.course_code}</td>
                    <td className='at-risk-student-profile-attendance-topic'>{record.course_name}</td>
                    <td className={statusClass}>{record.attendance_percentage}%</td>
                </tr>
            );
        })
        : (
            <tr>
                <td>-</td>
                <td>-</td>
                <td>-</td>
            </tr>
        );

    // display average grade container
    let averageGrade = '';
    if (assessment.length > 0) {
        const percentage = Number(assessmentPercentage) || 0;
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

        averageGrade = gradeMap.find(g => percentage >= g.min).grade;
    }

    // display assessment table
    const assessmentTable = assessment.length > 0
        ? assessment.map((mark, index) => {
            const finalStatus = mark.final_marks >= 50
                ? 'at-risk-student-profile-grade-status-good'
                : 'at-risk-student-profile-grade-status-bad';

            const assignmentStatus = mark.assignments >= 50
                ? 'at-risk-student-profile-grade-status-good'
                : 'at-risk-student-profile-grade-status-bad';

            const assessmentStatus = mark.assessments >= 50
                ? 'at-risk-student-profile-grade-status-good'
                : 'at-risk-student-profile-grade-status-bad';

            return (
                <tr key={index}>
                    <td>{mark.course_code}</td>
                    <td className='at-risk-student-profile-grade-topic'>{mark.course_name}</td>
                    <td className={`at-risk-student-profile-grade-final-exam ${finalStatus}`}>{mark.final_marks}%</td>
                    <td className={`at-risk-student-profile-grade-assignments ${assignmentStatus}`}>{mark.assignments}%</td>
                    <td className={`at-risk-student-profile-grade ${assessmentStatus}`}>{mark.assessments}%</td>
                </tr>
            );
        })
        : (
            <tr>
                <td>-</td>
                <td>-</td>
                <td>-</td>
                <td>-</td>
                <td>-</td>
            </tr>
        );

    return (
        <>

            <div className="at-risk-student-profile-main-content">
                <div className="at-risk-student-profile-path">
                    <NavLink to="/academic-coordinator/at-risk-students-layout/at-risk-students">At-Risk Students</NavLink>
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="21" viewBox="0 0 12 21" fill="none">
                        <path d="M1 20.5L11 10.5L1 0.5" stroke="black" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <p className="at-risk-student-profile-specific-student">{student.user_full_name}</p>
                </div>
                <div className="at-risk-student-profile-upper-content">
                    <div className="at-risk-student-profile-title">
                        <p className="at-risk-student-profile-name">{student.user_full_name}</p>
                        <span className="at-risk-student-profile-tag">At-Risk</span>
                        {specialCaseTag}
                    </div>
                    <div className="at-risk-student-profile-personal-info">
                        <div className="at-risk-student-profile-personal-info-1">
                            <img src={defaultProfile} alt="default-profile-img" className='at-risk-student-profile-img' />
                            <div className="at-risk-student-profile-info-box">
                                <div className="at-risk-student-profile-info">
                                    <div className="at-risk-student-profile-info-title">
                                        <p>Name</p>
                                        <p>Student Number</p>
                                        <p>Intake</p>
                                        <p>Email</p>
                                        <p>Gender</p>
                                    </div>
                                    <div className="at-risk-student-profile-info-colon">
                                        <p>:</p>
                                        <p>:</p>
                                        <p>:</p>
                                        <p>:</p>
                                        <p>:</p>

                                    </div>
                                </div>
                                <div className="at-risk-student-profile-info-content">
                                    <p>{student.user_full_name}</p>
                                    <p>{studentId}</p>
                                    <p>{student.student_intake_id}</p>
                                    <p>{student.user_email}</p>
                                    <p>{student.user_gender}</p>
                                </div>
                            </div>
                        </div>
                        <div className="at-risk-student-profile-personal-info-2">
                            <div className="at-risk-student-profile-info-programme">
                                <div className='at-risk-student-profile-info-programme-title'>Programme</div>
                                <div className="at-risk-student-profile-info-programme-box">
                                    <div className="at-risk-student-profile-info2-name">
                                        <div className="at-risk-student-profile-info2-name-box">
                                            <p>Name</p>
                                            <p>:</p>
                                        </div>
                                        <p>{programme.intake_name}</p>
                                    </div>
                                    <div className="at-risk-student-profile-info2-levelstudy">
                                        <div className="at-risk-student-profile-info2-levelstudy-box">
                                            <p>Level of Study</p>
                                            <p>:</p>
                                        </div>
                                        <p>{programme.programme_level}</p>
                                    </div>
                                    <div className="at-risk-student-profile-info2-duration">
                                        <div className="at-risk-student-profile-info2-duration-box">
                                            <p>Duration</p>
                                            <p>:</p>
                                        </div>
                                        <p>{programme.programme_duration} Year(s)</p>
                                    </div>
                                    <div className="at-risk-student-profile-info2-status">
                                        <div className="at-risk-student-profile-info2-status-box">
                                            <p>Status</p>
                                            <p>:</p>
                                        </div>
                                        <p>{programme.programme_status}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="at-risk-student-profile-info-special-case">
                                <div className='at-risk-student-profile-info-special-case-title'>Special Case</div>
                                {infoSpecialCaseContent}
                            </div>
                        </div>
                    </div>
                    <div className="at-risk-student-profile-issues-box">
                        <div className="at-risk-student-profile-issues">
                            <div className="at-risk-student-profile-issues-atRisk">
                                <div className="at-risk-student-profile-issues-atRisk-details">
                                    <div className="at-risk-student-profile-issue-title">
                                        <p>Poor Attendance</p>
                                    </div>
                                    <div className="at-risk-student-profile-issue-description">
                                        <p>Description :</p>
                                        <p>{student.user_full_name} has missed a significant number of scheduled classes, falling below the minimum attendance requirement for this course.</p>
                                    </div>
                                </div>
                                <div className="at-risk-student-profile-issues-atRisk-details">
                                    <div className="at-risk-student-profile-issue-title">
                                        <p>Low Assessment Performance</p>
                                    </div>
                                    <div className="at-risk-student-profile-issue-description">
                                        <p>Description :</p>
                                        <p>{student.user_full_name} has scored below the expected threshold in multiple course assessments, indicating potential difficulty understanding the material.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="at-risk-student-profile-issues-flag">
                            <p>At-Risk Flag Frequency :</p>
                            {Array.from({ length: student.student_risk_flag_frequency || 0 }).map((_, index) => (
                                <svg key={index} xmlns="http://www.w3.org/2000/svg" width="20" height="22" viewBox="0 0 20 22" fill="none">
                                    <path d="M18.6149 1.66192C17.1291 2.80817 15.7931 3.06766 14.5074 2.93002C13.1589 2.78674 11.8309 2.20797 10.3497 1.55587L10.2891 1.52879C8.87772 0.906024 7.31771 0.217821 5.67657 0.0429503C3.94971 -0.140946 2.168 0.241513 0.329143 1.66079C0.226589 1.73996 0.14365 1.84114 0.0866195 1.95667C0.0295894 2.0722 -3.30167e-05 2.19904 2.76157e-08 2.32756V21.1538C3.43906e-08 21.3783 0.0903058 21.5935 0.251051 21.7522C0.411797 21.9109 0.629814 22 0.857143 22C1.08447 22 1.30249 21.9109 1.46323 21.7522C1.62398 21.5935 1.71429 21.3783 1.71429 21.1538V15.585C3.06971 14.643 4.30171 14.4309 5.49257 14.5584C6.84114 14.7005 8.16914 15.2793 9.65029 15.9325L9.71086 15.9585C11.1223 16.5824 12.6823 17.2695 14.3234 17.4443C16.0503 17.6282 17.832 17.2458 19.6709 15.8265C19.7734 15.7473 19.8564 15.6461 19.9134 15.5306C19.9704 15.4151 20 15.2882 20 15.1597V2.32756C19.9998 2.16905 19.9546 2.01377 19.8693 1.87942C19.7841 1.74507 19.6624 1.63705 19.518 1.56768C19.3736 1.4983 19.2124 1.47035 19.0528 1.48701C18.8931 1.50367 18.7413 1.56428 18.6149 1.66192Z" fill="#C95656" />
                                </svg>
                            ))}
                        </div>
                    </div>

                </div>
                <div className="at-risk-student-profile-attendance">
                    <div className="at-risk-student-profile-attendance-title">
                        <p>Poor Attendance</p>
                        <p className="at-risk-student-profile-attendance-rate">(Average {attendancePercentage}%)</p>
                    </div>
                    <table className="at-risk-student-profile-attendance-table">
                        <th>Course Code</th>
                        <th>Course Name</th>
                        <th>Overall Attendance</th>
                        {attendanceResult}
                    </table>
                </div>
                <div className="at-risk-student-profile-grades">
                    <div className="at-risk-student-profile-grade-title">
                        <p>Low Grades</p>
                        <p className="at-risk-student-profile-grade-rate">({assessmentPercentage}%, Grade {averageGrade})</p>
                    </div>
                    <table className="at-risk-student-profile-grade-table">
                        <th>Course Code</th>
                        <th>Course Name</th>
                        <th>Final Exam</th>
                        <th>Assignments</th>
                        <th>Grade</th>
                        {assessmentTable}
                    </table>
                </div>
            </div>

        </>
    );
}
