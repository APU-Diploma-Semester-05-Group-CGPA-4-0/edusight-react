import { useState, useEffect } from 'react';
import { useNavigate, useParams } from "react-router-dom";
// import default_profile from "../../../frontend/assets/png/default_profile.png";

export function DisplayStudentProfile() {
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
        
    const [ student, setStudent ] = useState();
    const [ loading, setLoading ] = useState(true);
    const { studentId } = useParams();

    const navigate = useNavigate();
    const handleNavigate = () => {
        navigate('/academic-coordinator/user-directory/student-directory-layout/student-directory');
    }

    const fetchStudentProfile = async() => {
        setLoading(true);
        const allStudents = await window.electronAPI.fetchAllRows("USER_T");
        const allIntakes = await window.electronAPI.fetchAllRows("INTAKE_T");
        const allProgrammes = await window.electronAPI.fetchAllRows("PROGRAMME_T");

        if (allStudents.success && allIntakes.success) {
            const allStudentList = allStudents.result.filter(user => user.user_role === "student");
            const allIntakeList = allIntakes.result
            const allProgrammeList = allProgrammes.result

            const selectedStudent = allStudentList.find(student => student.user_id.toString() === studentId);
            if (selectedStudent) {
                console.log('selected student: ', selectedStudent);
                const intake = allIntakeList.find(i => i.intake_id === selectedStudent.student_intake_id);
                const programme = allProgrammeList.find(p => p.programme_id === intake.programme_id);

                const runningCourse = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result.filter(r => r.intake_id === selectedStudent.student_intake_id);
                const runningCourseCode = runningCourse.map(r => r.course_code);
                console.log('running course: ', runningCourse);
                console.log('selected student intake: ', intake);
                const attendanceData = [];
                const gradeData = [];

                for (const courseCode of runningCourseCode) {
                    const runningCourseName = (await window.electronAPI.fetchAllRows("COURSE_T")).result
                        .filter(c => c.course_code === courseCode).map(c => c.course_name)[0];
                    
                    const eachRunningCourse = runningCourse.filter(r => r.course_code === courseCode).map(r => r.running_course_id);

                    const scheduleId = (await window.electronAPI.fetchAllRows("INTAKE_COURSE_SCHEDULE_T")).result
                        .filter(s => eachRunningCourse.includes(s.running_course_id)).map(s => s.schedule_id);

                    const courseClassId = (await window.electronAPI.fetchAllRows("COURSE_CLASS_T")).result
                        .filter(c => scheduleId.includes(c.schedule_id)).map(c => c.class_id);

                    const courseClassAttendanceId = (await window.electronAPI.fetchAllRows("COURSE_CLASS_ATTENDANCE_T")).result
                        .filter(a => courseClassId.includes(a.course_class_id)).map(a => a.attendance_id);

                    const studentAttendance = ((await window.electronAPI.fetchAllRows("STUDENT_ATTENDANCE_T")).result
                        .filter(s => courseClassAttendanceId.includes(s.attendance_id))).filter(s => s.student_number === selectedStudent.user_id);

                    const presentAttendance = studentAttendance.filter(student => student.attendance_status === 'present' || student.attendance_status === 'late');

                    const totalCourseClass = studentAttendance.length;
                    const totalPresent = presentAttendance.length;
                    const overallAttendance = totalCourseClass > 0 ? Math.round(((totalPresent / totalCourseClass) * 100) * 100) / 100 : 0;
                                            
                    attendanceData.push ({
                        courseCode: courseCode,
                        courseName: runningCourseName,
                        totalCourseClass: totalCourseClass,                        
                        overallAttendance: overallAttendance
                    });
                    attendanceData.sort((a, b) => a.courseName.localeCompare(b.courseName));
                    console.log('total present: ', totalPresent);
                    console.log('total course class: ', totalCourseClass);
// =========================================================================================================================

                    const examId = (await window.electronAPI.fetchAllRows("COURSE_EXAM_T")).result.filter(e => eachRunningCourse.includes(e.running_course_id)).map(e => e.exam_id);
                    const examMark = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_EXAM_T")).result.filter(c => selectedStudent.user_id === c.student_number).filter(e => examId.includes(e.exam_id)).map(e => e.student_exam_marks);
                    const assignmentId = (await window.electronAPI.fetchAllRows("COURSE_ASSIGNMENT_T")).result.filter(a => eachRunningCourse.includes(a.running_course_id)).map(a => a.assignment_id);
                    const assignmentMark = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_ASSIGNMENT_T")).result.filter(c => selectedStudent.user_id === c.student_number).filter(a => assignmentId.includes(a.assignment_id)).map(a => a.student_assignment_marks);
                    const averageAssignmentMark = assignmentMark.length > 0 ? Math.round((assignmentMark.reduce((sum, mark) => sum + mark, 0) / assignmentMark.length) * 100) / 100 : 0;
                    const courseFinalGrade = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T")).result
                        .filter(c => selectedStudent.user_id === c.student_number)
                        .filter(c => eachRunningCourse.includes(c.running_course_id)).map(c => c.student_final_marks);
                    const finalExamMark = examMark.length > 0 ? Math.round((examMark.reduce((sum, mark) => {return sum + mark;}, 0)/examMark.length)*100) / 100 : 0;
                    // console.log('exam id: ', examId);
                    // console.log('exam mark: ', examMark);
                    // console.log('assignment id: ', assignmentId);
                    // console.log('assignment mark: ', assignmentMark);
                    // console.log('course final mark: ', courseFinalGrade);

                    gradeData.push ({
                        courseCode: courseCode,
                        courseName: runningCourseName,
                        finalExam: finalExamMark,
                        assignments: averageAssignmentMark,
                        grade: courseFinalGrade
                    });
                    gradeData.sort((a, b) => a.courseName.localeCompare(b.courseName));
                }

                console.log('grade data', gradeData);

                const attendances = attendanceData.map(a => {
                    const attendanceValue = Number(a.overallAttendance);
                    return isNaN(attendanceValue) ? 0 : attendanceValue;
                });
                const validAttendance = attendances.filter(a => a !== 0);
                let totalAttendance = 0
                
                validAttendance.forEach((attendance) => {
                    totalAttendance += attendance;
                });
                let averageAttendance = 0;
                if (validAttendance.length > 0) {
                    averageAttendance = (totalAttendance / validAttendance.length).toFixed(2);
                }
                console.log('valid attendance: ', validAttendance);

                const studentProfileData = {
                        studentTpNumber: selectedStudent.user_id,
                        studentFullName: selectedStudent.user_full_name,
                        studentIntakeId: intake.intake_id,
                        studentIntakeName: intake.intake_name,
                        studentEmail: selectedStudent.user_email,
                        studentGender: selectedStudent.user_gender,
                        studentRiskFlag: selectedStudent.student_risk_flag_frequency,
                        studentSpecialCaseId: selectedStudent.student_special_case_id,
                        studentProgrammeName: programme.programme_name,
                        studentLevelOfStudy: programme.programme_level,
                        programmeDuration: programme.programme_duration,
                        programmeStatus: programme.programme_status,
                        attendanceData: attendanceData,
                        averageAttendance: averageAttendance,
                        gradeData: gradeData
                }
                setStudent(studentProfileData);
            }               
            
        }
        setLoading(false);
    };
    useEffect(() => {
        fetchStudentProfile();
    }, [studentId]);


    if (loading) {
        return <i style={{textAlign:'center', fontSize: 20, color:'#686868'}}>Loading student profile data...</i>
    }

    return (
        <>
            {student && (
                <>
{/* ================================================== Header ================================================== */}
                    <div className='student-profile-header1'>
                        <span onClick={handleNavigate} style={{cursor:'pointer',textDecoration:'none'}}>Student Directory</span>
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="21" viewBox="0 0 12 21" fill="none">
                            <path d="M1 20.5L11 10.5L1 0.5" stroke="black" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg><span>{student.studentFullName}</span>
                    </div>

                    <div className='student-profile-header2'>
                        <span style={{fontSize: "32px"}}><b>{student.studentFullName}</b></span>
                        {student.studentRiskFlag != null && (
                            <div className="student-profile-at-risk-tag"><b>At-Risk</b></div>
                        )}
                        {student.studentSpecialCaseId != null && (
                            <div className="student-profile-special-case-tag"><b>Special Case</b></div>
                        )}                            
                    </div>
{/* ================================================== Profile ================================================== */}
                    <div className='student-profile-main'>
                        <div className='student-profile-demographic'>
                            <img src={default_profile} alt="default-profile-picture" className='student-profile-default-profile' />
                            <div className='student-profile-demographic-info'>
                                <div className='student-demographic-name'>
                                    <div className='student-profile-info-label'><p>Name</p><p>:</p></div><p className='demographic-value' style={{overflowWrap: 'anywhere'}}>{student.studentFullName}</p>
                                </div>
                                <div className='student-demographic-tp-number'>
                                    <div className='student-profile-info-label'><p>TP Number</p><p>:</p></div><p className='demographic-value'>{student.studentTpNumber}</p>
                                </div>
                                <div className='student-demographic-intake'>
                                    <div className='student-profile-info-label'><p>Intake</p><p>:</p></div><p className='demographic-value' style={{overflowWrap: 'anywhere'}}>{student.studentIntakeId}</p>
                                </div>
                                <div className='student-demographic-email'>
                                    <div className='student-profile-info-label'><p>Email</p><p>:</p></div><p className='demographic-value' style={{overflowWrap: 'anywhere'}}>{student.studentEmail}</p>
                                </div>
                                <div className='student-demographic-gender'>
                                    <div className='student-profile-info-label'><p>Gender</p><p>:</p></div><p className='demographic-value'>{student.studentGender}</p>
                                </div>

                                <div className='student-demographic-at-risk-flag-frequency'>
                                    <div className='student-profile-info-label'><p>At-Risk Flag Frequency</p><p>:</p></div>
                                    
                                        
                                    <p style={{display: 'flex', gap: 8, flexWrap: 'wrap'}} className='demographic-value'>
                                        {student.studentRiskFlag && Number(student.studentRiskFlag) > 0 ? (
                                            [...Array(Number(student.studentRiskFlag))].map((arrayValue, index) => (                                            
                                                <svg key={index} xmlns="http://www.w3.org/2000/svg" width="20" height="22" viewBox="0 0 20 22" fill="none">
                                                    <path d="M18.6149 1.66192C17.1291 2.80817 15.7931 3.06766 14.5074 2.93002C13.1589 2.78674 11.8309 2.20797 10.3497 1.55587L10.2891 1.52879C8.87772 0.906024 7.31771 0.217821 5.67657 0.0429503C3.94971 -0.140946 2.168 0.241513 0.329143 1.66079C0.226589 1.73996 0.14365 1.84114 0.0866195 1.95667C0.0295894 2.0722 -3.30167e-05 2.19904 2.76157e-08 2.32756V21.1538C3.43906e-08 21.3783 0.0903058 21.5935 0.251051 21.7522C0.411797 21.9109 0.629815 22 0.857143 22C1.08447 22 1.30249 21.9109 1.46323 21.7522C1.62398 21.5935 1.71429 21.3783 1.71429 21.1538V15.585C3.06971 14.643 4.30171 14.4309 5.49257 14.5584C6.84114 14.7005 8.16914 15.2793 9.65029 15.9325L9.71086 15.9585C11.1223 16.5824 12.6823 17.2695 14.3234 17.4443C16.0503 17.6282 17.832 17.2458 19.6709 15.8265C19.7734 15.7473 19.8564 15.6461 19.9134 15.5306C19.9704 15.4151 20 15.2882 20 15.1597V2.32756C19.9998 2.16905 19.9546 2.01377 19.8693 1.87942C19.7841 1.74507 19.6624 1.63705 19.518 1.56768C19.3737 1.4983 19.2124 1.47035 19.0528 1.48701C18.8931 1.50367 18.7413 1.56428 18.6149 1.66192Z" fill="#C95656"/>
                                                </svg>
                                            ))
                                        ) : (<span>-</span>)}
                                    </p>                       
                                </div>       
                            </div>
                        </div>
{/* ================================================== Programme ================================================== */}
                        <div className='student-profile-main-right'>
                            <div style={{height: '100%'}} className='student-profile-programme'>
                                <p style={{fontSize: 20}}><b>Programme</b></p>
                                <div className='student-profile-programme-info'>
                                    <div className='student-profile-main-programme-row'>
                                        <div className='programme-entity'><span>Name</span><span>:</span></div>
                                        <span className='programme-value'>{student.studentProgrammeName}</span>
                                    </div>

                                    <div className='student-profile-main-programme-row'>
                                        <div className='programme-entity'><span>Level of Study</span><span>:</span></div>
                                        <span className='programme-value'>{student.studentLevelOfStudy.charAt(0).toUpperCase()+student.studentLevelOfStudy.slice(1).toLowerCase()}</span>
                                    </div>

                                    <div className='student-profile-main-programme-row'>
                                        <div className='programme-entity'><span>Duration</span><span>:</span></div>
                                        <span className='programme-value'>{student.programmeDuration} Years</span>
                                    </div>

                                    <div className='student-profile-main-programme-row'>
                                        <div className='programme-entity'><span>Status</span><span>:</span></div>
                                        <span className='programme-value'>{student.programmeStatus.charAt(0).toUpperCase()+student.programmeStatus.slice(1).toLowerCase()}</span>
                                    </div>
                                </div>
                            </div>
{/* ================================================== Special Case ================================================== */}
                            <div className='student-profile-special-case'>
                                <p style={{fontSize: 20}}><b>Special Case</b></p>
                                <div className='student-profile-special-case-info'>
                                    <div className='student-profile-main-special-case-row'>                                        
                                        <div className='special-case-entity'><span>Special Case ID</span><span>:</span></div>
                                            {student.studentSpecialCaseId ? (
                                                <span className='special-case-value'>{student.studentSpecialCaseId}</span>
                                                
                                            ) : 
                                                <span className='special-case-value'>-</span>
                                            }
                                    </div>
                                    <div className='student-profile-main-special-case-row'>
                                        <div className='special-case-entity'><span>Description</span><span>:</span></div>
                                            {student.studentSpecialCaseId ? (
                                                <span className='special-case-value'>Under conseling support due to stress-related issues</span>
                                            ) :
                                                <span className='special-case-value'>-</span>
                                            }
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
{/* ================================================== Attendance Table ================================================== */}
                    <div className='student-profile-attendance'>
                        <div style={{display: 'flex', fontSize: 32, gap: 10}} className='student-profile-attendance-header'>
                        <span><b>Attendance</b></span><span className="student-profile-attendance-header-average"><i>(Average {student.averageAttendance}%)</i></span>
                        </div>

                        <table className='student-profile-attendance-table'>
                            <thead className='student-profile-attendance-table-header'>
                                <tr>
                                    <th className='student-profile-attendance-th1'>Course Code</th>
                                    <th className='student-profile-attendance-th2'>Course Name</th>
                                    <th className='student-profile-attendance-th3'>Overall Attendance</th>
                                </tr>
                            </thead>

                            <tbody className='student-profile-attendance-table-body'>
                                {student.attendanceData.map((course, index) => (
                                    <tr key={index}>
                                        <td className='student-profile-attendance-td1' style={{width: 193}}>{course.courseCode}</td>
                                        <td className='student-profile-attendance-td2'>{course.courseName}</td>
                                        <td 
                                            style={{backgroundColor: !isNaN(Number(course.overallAttendance)) ? (course.overallAttendance >= 50 ? 'var(--system-green-bg)' : 'var(--system-red-bg)') : '#8181813a',
                                                    color: !isNaN(Number(course.overallAttendance)) ? (course.overallAttendance >= 50 ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)') : ''}} 
                                            className='student-profile-attendance-td3'><b>{
                                                course.overallAttendance !== null && !isNaN(Number(course.overallAttendance)) 
                                                    ? Number(course.overallAttendance).toFixed(2) + '%' : '-'}</b>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>                
                        </table>
                    </div>
{/* ================================================== Grade Table ================================================== */}
                    <div className='student-profile-grades'>
                        <p style={{display: 'flex', fontSize: 32, gap: 10}} className='student-profile-grade-header'><b>Grades</b></p>
                        
                        <table className='student-profile-grade-table'>
                            <thead className='student-profile-attendance-grade-header'>
                                <tr>
                                    <th className='student-profile-grade-th1'>Course Code</th>
                                    <th className='student-profile-grade-th2'>Course Name</th>
                                    <th className='student-profile-grade-th3'>Final Exam</th>
                                    <th className='student-profile-grade-th4'>Assignments</th>
                                    <th className='student-profile-grade-th5'>Grade</th>
                                </tr>
                            </thead>

                            <tbody className='student-profile-grade-table-body'>
                                {student.gradeData.map((course, index) => (
                                    <tr key={index}>
                                        <td className='student-profile-grade-td1' style={{width: 193}}>{course.courseCode}</td>
                                        <td className='student-profile-grade-td2'>{course.courseName}</td>
                                        <td style={{backgroundColor: course.finalExam === 0 || isNaN(course.finalExam) ? '#8181813a' : 
                                            (course.finalExam >= 50 ? 'var(--system-green-bg)' : 'var(--system-red-bg)'), 
                                                    color: course.finalExam === 0 || isNaN(course.finalExam) ? '' : (course.finalExam >= 50 ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)')}} className='student-profile-grade-td3'>
                                                        <b>{!isNaN(course.finalExam) && Number(course.finalExam) !== 0 ? Number(course.finalExam).toFixed(2) + '%' : '-'}</b>
                                        </td>
                                        <td style={{backgroundColor: isNaN(Number(course.assignments)) || Number(course.assignments) === 0 ? '#8181813a' : course.assignments >= 50 ? 'var(--system-green-bg)' : 'var(--system-red-bg)', 
                                                    color: isNaN(Number(course.assignments)) || Number(course.assignments) === 0 ? '' : (course.assignments >= 50 ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)')}} className='student-profile-grade-td4'>
                                                        <b>{!isNaN(Number(course.assignments)) && Number(course.assignments) !== 0 ? Number(course.assignments).toFixed(2) + '%' : '-'}</b>
                                        </td>
                                        <td style={{backgroundColor: (!course.grade[0] || course.grade.length === 0) ? '#8181813a' : course.grade >= 50 ? 'var(--system-green-bg)' : 'var(--system-red-bg)', 
                                                    color: (!course.grade[0] || course.grade.length === 0) ? '' : course.grade >= 50 ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)'}} className='student-profile-grade-td5'>
                                                        <b>{course.grade[0] !== null && Number(course.grade) !== 0 ? Number(course.grade).toFixed(2) + '%' : '-'}</b>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>                
                        </table>
                    </div>
                </>
            )}
        </>
    );
}