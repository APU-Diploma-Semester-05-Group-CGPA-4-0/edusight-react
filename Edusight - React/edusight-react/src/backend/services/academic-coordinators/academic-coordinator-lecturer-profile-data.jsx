import React, { useState, useEffect, act } from 'react';
import { useNavigate, NavLink, useParams } from "react-router-dom";
// import default_profile from "../../../frontend/assets/png/default_profile.png";
import { differenceInCalendarWeeks } from 'date-fns';
// npm install date-fns date-fns-tz

export function DisplayLecturerProfile() {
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
        
    const [ lecturer, setLecturer ] = useState([]);
    const { lecturerId } = useParams();
    const [ loading, setLoading ] = useState(true);

    const navigate = useNavigate();
    const handleNavigate = () => {
        navigate('/academic-coordinator/user-directory/lecturer-directory-layout/lecturer-directory')
    }

    function groupAllActivity(date) {
        const today = new Date();
        const actDate = new Date(date);
        const differenceInWeeks = differenceInCalendarWeeks(today, actDate, {weekStartsOn: 1});

        if (differenceInWeeks === 0 || differenceInWeeks < 0) {
            return 'earlier-this-week';
        } else if (differenceInWeeks === 1) {
            return 'last-week';
        } else if (differenceInWeeks <= 6) {
            return 'earlier-this-year';
        } else {
            return 'long-time-ago';
        }
              
    };

    // combine all types of activities into buckets inside an array
    const allActivities = [
        ...(lecturer?.cancellationClassData? lecturer.cancellationClassData.map(acty => ({
            ...acty,
            type: 'cancellation',
            date: acty.cancelledClassFullDate
        })) : []),

        ...(lecturer?.replacementClassData? lecturer.replacementClassData.map(acty => ({
            ...acty,
            type: 'replacement',
            date: acty.replacementClassFullDate
        })) : []),

        ...(lecturer?.remedialClassData? lecturer.remedialClassData.map(acty => ({
            ...acty,
            type: 'remedial',
            date: acty.remedialClassFullDate
        })) : []),

        ...(lecturer?.revisionClassData? lecturer.revisionClassData.map(acty => ({
            ...acty,
            type: 'revision',
            date: acty.revisionClassFullDate
        })) : [])
    ];

    const activityGroups = {
        'earlier-this-week': [],
        'last-week': [],
        'earlier-this-year': [],
        'long-time-ago': []
    };

    allActivities.sort((a, b) => new Date(b.date) - new Date(a.date))
    .forEach(activity => {
        const group = groupAllActivity(activity.date);
        activityGroups[group].push(activity);
    });
     
    const fetchLecturerProfile = async () => {
        setLoading(true);
        const allLecturers = await window.electronAPI.fetchAllRows("USER_T");
        const allDepartments = await window.electronAPI.fetchAllRows("DEPARTMENT_T");
        const allStudents = await window.electronAPI.fetchAllRows("USER_T");
        // const allProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result;
        const allIntakeCourseSchedule = (await window.electronAPI.fetchAllRows("INTAKE_COURSE_SCHEDULE_T")).result;
        const allCourseClass = (await window.electronAPI.fetchAllRows("COURSE_CLASS_T")).result;
        const allCancelledClass = (await window.electronAPI.fetchAllRows("CLASS_CANCELLATION_REQUEST_T")).result;
        const allCourseclassAttendance = (await window.electronAPI.fetchAllRows("COURSE_CLASS_ATTENDANCE_T")).result;

        if (allLecturers.success && allDepartments.success) {
            const lecturerList = allLecturers.result.filter(user => user.user_role === "lecturer");
            const selectedLecturer = lecturerList.find(lecturer => lecturer.user_id.toString() === lecturerId);
            const lecturerDepartment = allDepartments.result.filter(d => selectedLecturer.user_department === d.department_id).map(d => d.department_name);
            const selectedStudent = allStudents.result.filter(user => user.user_role === 'student');       
            const runningCourseId = (await window.electronAPI.conditionalFetchRow("RUNNING_COURSE_T", "lecturer_number", selectedLecturer.user_id, "running_course_id")).result.map(classes => classes.running_course_id);

            const allSelectedIntakes = await window.electronAPI.conditionalFetchRow("RUNNING_COURSE_T", "lecturer_number", selectedLecturer.user_id, "intake_id");
            const selectedIntake = allSelectedIntakes.result.map(i => i.intake_id);
            const studentTaught = selectedStudent.filter(s => selectedIntake.includes(s.student_intake_id));
            const runningCourse = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result.filter(rc => rc.lecturer_number === lecturerId);
            const matchedCourseSchedule = allIntakeCourseSchedule.filter(matchedClass => runningCourseId.includes(matchedClass.running_course_id));
            const matchedCourseClass = allCourseClass.filter(courseClass => matchedCourseSchedule.map(matchedClass => matchedClass.schedule_id).includes(courseClass.schedule_id));
            const matchedCancelledClass = allCancelledClass.filter(c => matchedCourseClass.some(m => m.class_id === c.class_id) && c.cancellation_request_status !== 'pending');

            const extraClassRequest = (await window.electronAPI.fetchAllRows("EXTRA_CLASS_REQUEST_T")).result.filter(r => runningCourseId.includes(r.running_course_id));
            const replacementClass = extraClassRequest.filter(r => r.extra_class_request_type === 'replacement class');
            const remedialClass = extraClassRequest.filter(r => r.extra_class_request_type === 'remedial class' && r.extra_class_request_status !== 'pending');
            const totalScheduledClass = matchedCourseClass.filter(c => c.class_type === 'class');
            const totalAttendedCLass = allCourseclassAttendance.filter(c => (totalScheduledClass.map(c => c.class_id)).includes(c.course_class_id));
            const attendanceRate = 100 - ((totalAttendedCLass.length) / (totalScheduledClass.length) * 100);

            const cancelledClassNoti = matchedCancelledClass.filter(cc => cc.cancellation_updated_at !== null);
            const cancelledClassData = cancelledClassNoti.map(cls => {
                const matchedClass = matchedCourseClass.find(cc => cc.class_id === cls.class_id);
                const matchedSchedule = matchedCourseSchedule.find(cs => cs.schedule_id === matchedClass.schedule_id);
                const matchedIntake = runningCourse.find(rc => matchedSchedule.running_course_id === rc.running_course_id).intake_id;
                const matchedCourseCode = runningCourse.find(rc => matchedSchedule.running_course_id === rc.running_course_id).course_code;
                const notiDate = new Date(cls.cancellation_updated_at)
                return {
                    cancelledClassId: cls.class_id,
                    cancelledClassWeek: matchedClass.week === 0 ? matchedClass.class_type : matchedClass.week,
                    cancelledClassStatus: cls.cancellation_request_status,
                    cancelledClassIntake: matchedIntake,
                    cancelledclassCourseCode: matchedCourseCode,
                    cancelledClassFullDate: notiDate.toISOString(),
                    cancelledClassNotiDate: notiDate.toLocaleDateString('en-GB', {day: '2-digit', month: 'short'})
                }
            }).sort((a, b) => new Date(b.cancelledClassFullDate) - new Date(a.cancelledClassFullDate));

            const replacementClassNoti = replacementClass.filter(r => r.extra_class_updated_at !== null);
            const replacementClassData = replacementClassNoti.map(cls => {
                const matchedRunning = runningCourse.find(rc => cls.running_course_id === rc.running_course_id);
                return {
                    replacementClassCourseCode: matchedRunning.course_code,
                    replacementClassIntake: matchedRunning.intake_id,
                    replacementClassFullDate: cls.extra_class_updated_at !== null && new Date(cls.extra_class_updated_at).toISOString(),
                    replacementClassNotiDate: cls.extra_class_updated_at !== null ? new Date(cls.extra_class_updated_at).toLocaleDateString('en-GB', {day: '2-digit', month: 'short'}) : null,
                    replacementClassStatus: cls.extra_class_request_status
                }
            }).sort((a, b) => new Date(b.replacementClassFullDate) - new Date(a.replacementClassFullDate));

            const remedialClassNoti = remedialClass.filter(r => r.extra_class_updated_at !== null);
            const remedialClassData = remedialClassNoti.map(cls => {
                const matchedRunning = runningCourse.find(rc => cls.running_course_id === rc.running_course_id);
                return {
                    remedialClassCourseCode: matchedRunning.course_code,
                    remedialClassIntake: matchedRunning.intake_id,
                    remedialClassFullDate: cls.extra_class_updated_at !== null && new Date(cls.extra_class_updated_at).toISOString(),
                    remedialClassNotiDate: cls.extra_class_updated_at !== null ? new Date(cls.extra_class_updated_at).toLocaleDateString('en-GB', {day: '2-digit', month: 'short'}) : null,
                    remedialClassStatus: cls.extra_class_request_status
                }
            }).sort((a, b) => new Date(b.remedialClassFullDate) - new Date(a.remedialClassFullDate));

            const revisionClass = extraClassRequest.filter(r => r.extra_class_request_type === 'revision class' && r.extra_class_request_status !== 'pending');
            const revisionClassNoti = revisionClass.filter(r => r.extra_class_updated_at !== null);
            const revisionClassData = revisionClassNoti.map(cls => {
                const matchedRunning = runningCourse.find(rc => cls.running_course_id === rc.running_course_id);
                return {
                    revisionClassCourseCode: matchedRunning.course_code,
                    revisionClassIntake: matchedRunning.intake_id,
                    revisionClassFullDate: cls.extra_class_updated_at !== null && new Date(cls.extra_class_updated_at).toISOString(),
                    revisionClassNotiDate: cls.extra_class_updated_at !== null ? new Date(cls.extra_class_updated_at).toLocaleDateString('en-GB', {day: '2-digit', month: 'short'}) : null,
                    revisionClassStatus: cls.extra_class_request_status
                }
            }).sort((a, b) => new Date(b.revisionClassFullDate) - new Date(a.revisionClassFullDate));


            if (selectedLecturer) {
                const lecturerProfileData = {
                    lecturerEmployeeNumber: selectedLecturer.user_id,
                    lecturerFullName: selectedLecturer.user_full_name,
                    lecturerDepartment: lecturerDepartment,
                    lecturerEmail: selectedLecturer.user_email,
                    lecturerGender: selectedLecturer.user_gender,
                    lecturerTotalStudents: studentTaught.length,
                    lecturerRunningCourse: runningCourse.length,

                    lecturerCancelledClass: matchedCancelledClass.length,
                    lecturerReplacementClass: replacementClass.filter(r => r.extra_class_request_status!=='pending' && r.extra_class_updated_at !== null).length,
                    lecturerRemedialClass: remedialClass.filter(r => r.extra_class_request_status!=='pending' && r.extra_class_updated_at !== null).length,
                    lecturerAttendanceRate: isNaN(attendanceRate)? 0 : parseFloat(attendanceRate.toFixed(2)),

                    cancellationClassData: cancelledClassData,
                    replacementClassData: replacementClassData,
                    remedialClassData: remedialClassData,
                    revisionClassData: revisionClassData
                }
                setLecturer(lecturerProfileData)
                console.log('lecturer profile data: ', lecturer)
            }
        }
        setLoading(false);
    }

    useEffect(() => {
        fetchLecturerProfile();
    }, [lecturerId]);    

    if (loading) {
        return <i style={{textAlign:'center', fontSize: 20, color:'#686868'}}>Loading lecturer profile data...</i>
    }

    return (
        <>
{/* ================================================== Lecturer Profile Header ================================================== */}
            <div className='lecturer-profile-header1'>
                <span onClick={handleNavigate} style={{cursor:'pointer',textDecoration:'none'}}>Lecturer Directory</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="21" viewBox="0 0 12 21" fill="none">
                    <path d="M1 20.5L11 10.5L1 0.5" stroke="black" stroke-linecap="round" stroke-linejoin="round"/>
                </svg><span>{lecturer.lecturerFullName}</span>
            </div>

            <div className='lecturer-profile-header2'>
                <b style={{fontSize: "32px"}}>{lecturer.lecturerFullName}</b>
            </div>   
{/* ================================================== Lecturer Profile Demographic ================================================== */}
            <div className='lecturer-profile-main-content'>
                <div className='lecturer-profile-demographic'>
                    <img src={default_profile} alt="default-profile-picture" className='lecturer-profile-default-profile' />
                    <div className='lecturer-profile-demographic-info'>
                        <div className='lecturer-demographic-name'>
                            <div className='lecturer-profile-info-label'><p>Name</p><p>:</p></div><p className='demographic-value'>{lecturer.lecturerFullName}</p>
                        </div>
                        <div className='lecturer-demographic-employee-number'>
                            <div className='lecturer-profile-info-label'><p>Employee Number</p><p>:</p></div><p className='demographic-value'>{lecturer.lecturerEmployeeNumber}</p>
                        </div>
                        <div className='lecturer-demographic-department'>
                            <div className='lecturer-profile-info-label'><p>Department</p><p>:</p></div><p className='demographic-value'>{lecturer.lecturerDepartment}</p>
                        </div>
                        <div className='lecturer-demographic-email'>
                            <div className='lecturer-profile-info-label'><p>Email</p><p>:</p></div><p className='demographic-value' style={{overflowWrap: 'anywhere'}} >{lecturer.lecturerEmail}</p>
                        </div>
                        <div className='lecturer-demographic-gender'>
                            <div className='lecturer-profile-info-label'><p>Gender</p><p>:</p></div><p className='demographic-value'>{lecturer.lecturerGender}</p>
                        </div>       
                    </div>
                </div>
{/* ================================================== Lecturer Profile Academic Info First Row ================================================== */}
                <div className='lecturer-profile-academic-info'>
                    <div className='lecturer-profile-academic-info-first-row'>
                        <div className='lecturer-profile-total-student'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="31" height="31" viewBox="0 0 31 31" fill="none">
                                <path d="M15.5001 4.65156C14.8835 4.65156 14.2921 4.89652 13.8561 5.33254C13.4201 5.76856 13.1751 6.35993 13.1751 6.97656C13.1751 7.59319 13.4201 8.18456 13.8561 8.62059C14.2921 9.05661 14.8835 9.30156 15.5001 9.30156C16.1167 9.30156 16.7081 9.05661 17.1441 8.62059C17.5801 8.18456 17.8251 7.59319 17.8251 6.97656C17.8251 6.35993 17.5801 5.76856 17.1441 5.33254C16.7081 4.89652 16.1167 4.65156 15.5001 4.65156ZM11.6251 6.97656C11.6251 5.94885 12.0334 4.96323 12.7601 4.23652C13.4868 3.50982 14.4724 3.10156 15.5001 3.10156C16.5278 3.10156 17.5134 3.50982 18.2401 4.23652C18.9668 4.96323 19.3751 5.94885 19.3751 6.97656C19.3751 8.00428 18.9668 8.9899 18.2401 9.7166C17.5134 10.4433 16.5278 10.8516 15.5001 10.8516C14.4724 10.8516 13.4868 10.4433 12.7601 9.7166C12.0334 8.9899 11.6251 8.00428 11.6251 6.97656ZM24.0251 6.20156C23.614 6.20156 23.2198 6.36487 22.9291 6.65555C22.6384 6.94623 22.4751 7.34048 22.4751 7.75156C22.4751 8.16265 22.6384 8.5569 22.9291 8.84758C23.2198 9.13826 23.614 9.30156 24.0251 9.30156C24.4362 9.30156 24.8304 9.13826 25.1211 8.84758C25.4118 8.5569 25.5751 8.16265 25.5751 7.75156C25.5751 7.34048 25.4118 6.94623 25.1211 6.65555C24.8304 6.36487 24.4362 6.20156 24.0251 6.20156ZM20.9251 7.75156C20.9251 6.92939 21.2517 6.14089 21.8331 5.55953C22.4144 4.97817 23.2029 4.65156 24.0251 4.65156C24.8473 4.65156 25.6358 4.97817 26.2171 5.55953C26.7985 6.14089 27.1251 6.92939 27.1251 7.75156C27.1251 8.57373 26.7985 9.36223 26.2171 9.94359C25.6358 10.525 24.8473 10.8516 24.0251 10.8516C23.2029 10.8516 22.4144 10.525 21.8331 9.94359C21.2517 9.36223 20.9251 8.57373 20.9251 7.75156ZM5.4251 7.75156C5.4251 7.34048 5.5884 6.94623 5.87908 6.65555C6.16976 6.36487 6.56401 6.20156 6.9751 6.20156C7.38618 6.20156 7.78043 6.36487 8.07111 6.65555C8.36179 6.94623 8.5251 7.34048 8.5251 7.75156C8.5251 8.16265 8.36179 8.5569 8.07111 8.84758C7.78043 9.13826 7.38618 9.30156 6.9751 9.30156C6.56401 9.30156 6.16976 9.13826 5.87908 8.84758C5.5884 8.5569 5.4251 8.16265 5.4251 7.75156ZM6.9751 4.65156C6.15293 4.65156 5.36443 4.97817 4.78307 5.55953C4.2017 6.14089 3.8751 6.92939 3.8751 7.75156C3.8751 8.57373 4.2017 9.36223 4.78307 9.94359C5.36443 10.525 6.15293 10.8516 6.9751 10.8516C7.79727 10.8516 8.58577 10.525 9.16713 9.94359C9.74849 9.36223 10.0751 8.57373 10.0751 7.75156C10.0751 6.92939 9.74849 6.14089 9.16713 5.55953C8.58577 4.97817 7.79727 4.65156 6.9751 4.65156ZM7.9051 23.2485L7.7501 23.2516C6.92793 23.2516 6.13943 22.925 5.55807 22.3436C4.9767 21.7622 4.6501 20.9737 4.6501 20.1516V14.3391C4.6501 14.2363 4.69092 14.1377 4.76359 14.0651C4.83626 13.9924 4.93483 13.9516 5.0376 13.9516H7.7718C7.8338 13.3827 8.0353 12.8542 8.33755 12.4016H5.0376C3.9681 12.4016 3.1001 13.2696 3.1001 14.3391V20.1516C3.10003 20.8151 3.24198 21.4711 3.51643 22.0752C3.79088 22.6794 4.19146 23.2178 4.69126 23.6544C5.19106 24.0909 5.77849 24.4154 6.4141 24.606C7.04971 24.7967 7.71876 24.8491 8.3763 24.7597C8.16806 24.2734 8.01017 23.767 7.9051 23.2485ZM22.6239 24.7597C22.8285 24.7876 23.0372 24.8016 23.2501 24.8016C24.4834 24.8016 25.6661 24.3117 26.5381 23.4396C27.4102 22.5676 27.9001 21.3848 27.9001 20.1516V14.3391C27.9001 13.2696 27.0321 12.4016 25.9626 12.4016H22.6626C22.9664 12.8542 23.1664 13.3827 23.2284 13.9516H25.9626C26.0654 13.9516 26.1639 13.9924 26.2366 14.0651C26.3093 14.1377 26.3501 14.2363 26.3501 14.3391V20.1516C26.3502 20.5718 26.2649 20.9876 26.0993 21.3738C25.9337 21.7601 25.6913 22.1086 25.3869 22.3982C25.0825 22.6879 24.7223 22.9126 24.3283 23.0588C23.9344 23.2049 23.5148 23.2695 23.0951 23.2485C22.99 23.767 22.8321 24.2734 22.6239 24.7597ZM11.2376 12.4016C10.1681 12.4016 9.3001 13.2696 9.3001 14.3391V21.7016C9.3001 23.3459 9.95331 24.9229 11.116 26.0856C12.2788 27.2483 13.8558 27.9016 15.5001 27.9016C17.1444 27.9016 18.7214 27.2483 19.8842 26.0856C21.0469 24.9229 21.7001 23.3459 21.7001 21.7016V14.3391C21.7001 13.2696 20.8321 12.4016 19.7626 12.4016H11.2376ZM10.8501 14.3391C10.8501 14.2363 10.8909 14.1377 10.9636 14.0651C11.0363 13.9924 11.1348 13.9516 11.2376 13.9516H19.7626C19.8654 13.9516 19.9639 13.9924 20.0366 14.0651C20.1093 14.1377 20.1501 14.2363 20.1501 14.3391V21.7016C20.1501 22.9348 19.6602 24.1176 18.7881 24.9896C17.9161 25.8617 16.7334 26.3516 15.5001 26.3516C14.2668 26.3516 13.0841 25.8617 12.2121 24.9896C11.34 24.1176 10.8501 22.9348 10.8501 21.7016V14.3391Z" fill="black"/>
                            </svg>
                            <div className='lecturer-profile-total-student-value'><b style={{fontSize: 15}}>Total Students</b><p style={{fontSize: 32}}>{lecturer.lecturerTotalStudents}</p></div>
                        </div>

                        <div className='lecturer-profile-course-assigned'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="29" height="29" viewBox="0 0 29 29" fill="none">
                                <path d="M22.6667 4.0013H20.3333V11.5846L16.8333 8.95964L13.3333 11.5846V4.0013H6.33333V25.0013H22.6667V4.0013ZM15.6667 4.0013V6.91797L16.8333 6.04297L18 6.91797V4.0013H15.6667ZM25 27.3346H4V1.66797H25V27.3346Z" fill="black"/>
                            </svg>
                            <div className='lecturer-profile-total-student-value'>
                                <b style={{fontSize: 15}}>Running Course</b>
                                <div style={{textAlign: 'center'}}><p style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis', maxWidth:180}}>{lecturer.lecturerCourseName}</p><p style={{fontSize: 32}}>{lecturer.lecturerRunningCourse}</p></div>
                            </div>
                        </div>

                        <div className='lecturer-profile-class-cancellation'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="33" height="33" viewBox="0 0 33 33" fill="none">
                                <path d="M23.9252 4.94922C25.0192 4.94922 26.0684 5.38382 26.842 6.1574C27.6156 6.93099 28.0502 7.9802 28.0502 9.07422V15.8392C27.5227 15.5697 26.97 15.3525 26.4002 15.1908V11.5492H6.6002V23.9242C6.6002 24.5806 6.86095 25.2102 7.32511 25.6743C7.78926 26.1385 8.41878 26.3992 9.07519 26.3992H15.1917C15.3556 26.9756 15.5718 27.5256 15.8402 28.0492H9.07519C7.98118 28.0492 6.93197 27.6146 6.15838 26.841C5.38479 26.0674 4.9502 25.0182 4.9502 23.9242V9.07422C4.9502 7.9802 5.38479 6.93099 6.15838 6.1574C6.93197 5.38382 7.98118 4.94922 9.07519 4.94922H23.9252ZM23.9252 6.59922H9.07519C8.41878 6.59922 7.78926 6.85998 7.32511 7.32413C6.86095 7.78828 6.6002 8.41781 6.6002 9.07422V9.89922H26.4002V9.07422C26.4002 8.41781 26.1394 7.78828 25.6753 7.32413C25.2111 6.85998 24.5816 6.59922 23.9252 6.59922ZM31.3502 23.9242C31.3502 25.8934 30.5679 27.782 29.1755 29.1745C27.783 30.5669 25.8944 31.3492 23.9252 31.3492C21.956 31.3492 20.0674 30.5669 18.6749 29.1745C17.2825 27.782 16.5002 25.8934 16.5002 23.9242C16.5002 21.955 17.2825 20.0664 18.6749 18.674C20.0674 17.2815 21.956 16.4992 23.9252 16.4992C25.8944 16.4992 27.783 17.2815 29.1755 18.674C30.5679 20.0664 31.3502 21.955 31.3502 23.9242ZM23.9252 25.0908L25.8161 26.9833C25.8928 27.06 25.9839 27.1209 26.0841 27.1624C26.1843 27.2039 26.2917 27.2253 26.4002 27.2253C26.5087 27.2253 26.6161 27.2039 26.7163 27.1624C26.8165 27.1209 26.9076 27.06 26.9843 26.9833C27.061 26.9066 27.1218 26.8155 27.1634 26.7153C27.2049 26.6151 27.2262 26.5077 27.2262 26.3992C27.2262 26.2907 27.2049 26.1833 27.1634 26.0831C27.1218 25.9829 27.061 25.8918 26.9843 25.8151L25.0917 23.9242L26.9843 22.0333C27.1392 21.8784 27.2262 21.6683 27.2262 21.4492C27.2262 21.2301 27.1392 21.02 26.9843 20.8651C26.8294 20.7102 26.6193 20.6232 26.4002 20.6232C26.1811 20.6232 25.971 20.7102 25.8161 20.8651L23.9252 22.7577L22.0343 20.8651C21.8794 20.7102 21.6693 20.6232 21.4502 20.6232C21.2311 20.6232 21.021 20.7102 20.8661 20.8651C20.7112 21.02 20.6242 21.2301 20.6242 21.4492C20.6242 21.6683 20.7112 21.8784 20.8661 22.0333L22.7586 23.9242L20.8661 25.8151C20.7894 25.8918 20.7285 25.9829 20.687 26.0831C20.6455 26.1833 20.6242 26.2907 20.6242 26.3992C20.6242 26.5077 20.6455 26.6151 20.687 26.7153C20.7285 26.8155 20.7894 26.9066 20.8661 26.9833C20.9428 27.06 21.0339 27.1209 21.1341 27.1624C21.2343 27.2039 21.3417 27.2253 21.4502 27.2253C21.5587 27.2253 21.6661 27.2039 21.7663 27.1624C21.8665 27.1209 21.9576 27.06 22.0343 26.9833L23.9252 25.0908Z" fill="black"/>
                            </svg>
                            <div className='lecturer-profile-total-student-value'><b style={{fontSize: 15}}>Class Cancellation</b><p style={{fontSize: 32}}>{lecturer.lecturerCancelledClass}</p></div>
                        </div>
                    </div>
{/* ================================================== Lecturer Profile Info Second Row ================================================== */}
                    <div className='lecturer-profile-academic-info-second-row'>
                        <div className='lecturer-profile-replacement-class'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="31" height="31" viewBox="0 0 31 31" fill="none">
                                <path d="M15.5002 10.332H18.7293V2.58203L28.4168 12.2695L18.7293 21.957V15.4987H11.6252V8.39453L2.5835 18.082L11.6252 28.4154V20.6654H14.8543" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            <div className='lecturer-profile-total-student-value'><b style={{fontSize: 15}}>Replacement Class</b><p style={{fontSize: 32}}>{lecturer.lecturerReplacementClass}</p></div>
                        </div>

                        <div className='lecturer-profile-remedial-class'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="27" height="27" viewBox="0 0 27 27" fill="none">
                                <path d="M20.4999 10.8708C20.8703 10.452 21.2279 10.053 21.5674 9.6855C22.3174 10.185 23.0769 10.6702 23.8453 11.1409C24.83 11.7412 25.8567 11.1077 25.7412 9.96025C25.6264 8.86312 25.475 7.77012 25.2873 6.68309C24.9099 4.44659 24.4549 3.07867 24.1189 2.297C23.9959 2.0014 23.7909 1.74711 23.5282 1.56409C23.2655 1.38106 22.956 1.27691 22.6361 1.26392C21.7844 1.219 20.3395 1.26392 18.103 1.68392C16.7322 1.94058 15.6705 2.1815 14.8655 2.38859C13.7455 2.67617 13.5063 3.8615 14.414 4.57842C15.0032 5.04392 15.7802 5.63484 16.7987 6.37509C16.0467 7.97167 15.1012 9.59159 14.0902 10.9817C14.0902 10.9817 11.7359 9.12142 9.52157 7.56334C9.19265 7.32986 8.78979 7.22455 8.38869 7.26719C7.98759 7.30984 7.61588 7.4975 7.34341 7.79492C4.02307 11.4268 2.10624 14.9431 1.41207 16.3408C1.2079 16.7508 1.16532 17.2257 1.46049 17.5763C1.6279 17.7752 1.87465 18.0108 2.23574 18.2634C2.4924 18.4425 2.72049 18.5703 2.9194 18.6607C3.4724 18.9133 4.03124 18.5965 4.39057 18.1065C5.43474 16.6814 7.69749 13.6493 9.02224 12.2936C9.48657 12.6173 10.0314 13.0403 10.5972 13.4999" stroke="black" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M19.3185 20.3625C20.035 19.8683 20.5748 19.158 20.8592 18.3354C21.1435 17.5127 21.1576 16.6207 20.8993 15.7895C20.641 14.9583 20.1238 14.2314 19.4233 13.7148C18.7227 13.1983 17.8754 12.9191 17.005 12.918C16.1346 12.9169 15.2866 13.1939 14.5848 13.7088C13.883 14.2236 13.364 14.9492 13.1036 15.7797C12.8432 16.6103 12.855 17.5023 13.1373 18.3257C13.4196 19.149 13.9576 19.8606 14.6729 20.3567C13.0932 20.9832 11.8489 22.2321 11.2703 23.7855C10.9623 24.6127 11.4196 25.5606 12.2999 25.6282L12.3588 25.6323C13.4834 25.6965 15.0118 25.7507 16.9881 25.7507C18.9644 25.7507 20.4934 25.6971 21.618 25.6323L21.6775 25.6282C22.5578 25.5606 23.0145 24.6121 22.7065 23.7855C22.1302 22.2367 20.8918 20.9913 19.3185 20.3625Z" stroke="black" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            <div className='lecturer-profile-total-student-value'><b style={{fontSize: 15}}>Remedial Class</b><p style={{fontSize: 32}}>{lecturer.lecturerRemedialClass}</p></div>
                        </div>

                        <div className='lecturer-profile-attendance-rate'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="29" height="29" viewBox="0 0 29 29" fill="none">
                                <path d="M26.75 4V26.75H2.25V4H5.75V5.75H4V25H25V5.75H23.25V4H26.75ZM21.5 9.25H7.5V0.5H21.5V9.25ZM19.75 2.25H9.25V7.5H19.75V2.25ZM14.5 16.25H16.25V18H12.75V14.5H14.5V16.25ZM8.375 17.125C8.375 16.2773 8.53451 15.4844 8.85352 14.7461C9.17253 14.0078 9.61003 13.3561 10.166 12.791C10.722 12.2259 11.3691 11.7884 12.1074 11.4785C12.8457 11.1686 13.6432 11.0091 14.5 11C15.3477 11 16.1406 11.1595 16.8789 11.4785C17.6172 11.7975 18.2689 12.235 18.834 12.791C19.3991 13.347 19.8366 13.9941 20.1465 14.7324C20.4564 15.4707 20.6159 16.2682 20.625 17.125C20.625 17.9727 20.4655 18.7656 20.1465 19.5039C19.8275 20.2422 19.39 20.8939 18.834 21.459C18.278 22.0241 17.6309 22.4616 16.8926 22.7715C16.1543 23.0814 15.3568 23.2409 14.5 23.25C13.6523 23.25 12.8594 23.0905 12.1211 22.7715C11.3828 22.4525 10.7311 22.015 10.166 21.459C9.60091 20.903 9.16341 20.2559 8.85352 19.5176C8.54362 18.7793 8.38411 17.9818 8.375 17.125ZM18.875 17.125C18.875 16.5234 18.7611 15.9583 18.5332 15.4297C18.3053 14.901 17.9909 14.4408 17.5898 14.0488C17.1888 13.6569 16.724 13.3424 16.1953 13.1055C15.6667 12.8685 15.1016 12.75 14.5 12.75C13.8984 12.75 13.3333 12.8639 12.8047 13.0918C12.276 13.3197 11.8112 13.6341 11.4102 14.0352C11.0091 14.4362 10.6947 14.901 10.4668 15.4297C10.2389 15.9583 10.125 16.5234 10.125 17.125C10.125 17.7266 10.2389 18.2917 10.4668 18.8203C10.6947 19.349 11.0046 19.8138 11.3965 20.2148C11.7884 20.6159 12.2533 20.9303 12.791 21.1582C13.3288 21.3861 13.8984 21.5 14.5 21.5C15.1016 21.5 15.6667 21.3861 16.1953 21.1582C16.724 20.9303 17.1842 20.6204 17.5762 20.2285C17.9681 19.8366 18.2826 19.3717 18.5195 18.834C18.7565 18.2962 18.875 17.7266 18.875 17.125Z" fill="black"/>
                            </svg>
                            <div className='lecturer-profile-total-student-value'><b style={{fontSize: 15}}>Attendance Rate</b><p style={{fontSize: 32}}>{lecturer.lecturerAttendanceRate}%</p></div>
                        </div>
                    </div>
                </div>
            </div>
{/* ================================================== Lecturer Activity Summary ================================================== */}
            <div className='lecturer-activity-summary'>
                {activityGroups['earlier-this-week']?.length > 0 && (
                    <>
                    <div className='earlier-this-week'></div>
                    <input type="checkbox" id='earlier-this-week-toggle' style={{display: 'none'}} defaultChecked={activityGroups['earlier-this-week']?.length > 0}/>
                    <label htmlFor='earlier-this-week-toggle' className='earlier-this-week-label'>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <path fill-rule="evenodd" clip-rule="evenodd" d="M11.2929 16.7072C11.4804 16.8947 11.7348 17 11.9999 17C12.2651 17 12.5194 16.8947 12.7069 16.7072L20.7069 8.70721C20.8891 8.51861 20.9899 8.26601 20.9876 8.00381C20.9853 7.74162 20.8801 7.4908 20.6947 7.3054C20.5093 7.11999 20.2585 7.01482 19.9963 7.01254C19.7341 7.01026 19.4815 7.11105 19.2929 7.29321L11.9999 14.5862L4.70692 7.29321C4.51832 7.11105 4.26571 7.01026 4.00352 7.01254C3.74132 7.01482 3.49051 7.11999 3.3051 7.3054C3.11969 7.4908 3.01452 7.74162 3.01224 8.00381C3.00997 8.26601 3.11076 8.51861 3.29292 8.70721L11.2929 16.7072Z" fill="#686868"/>
                        </svg><b>Earlier this week</b>
                    </label>

                    {activityGroups['earlier-this-week'].map((activity, index) => (
                        <React.Fragment key={index}>
                            {activity.cancelledClassStatus && (
                                <div className='earlier-this-week-activity' style={{
                                    borderColor: activity.cancelledClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.cancelledClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.cancelledClassStatus==='rejected' ? '#ED7087' : '#26B667'}} className='activity-name'>
                                            Class Cancellation - {!['replacement', 'remedial', 'revision'].some(word => activity.cancelledClassWeek.toString().toLowerCase().includes(word))? 
                                                ('Week '+activity.cancelledClassWeek) : (`${activity.cancelledclassCourseCode} ${activity.cancelledClassWeek}`)} {activity.cancelledClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.cancelledClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.cancelledClassIntake}</div>
                                </div>
                            )}

                            {activity.replacementClassStatus && (
                                <div className='earlier-this-week-activity' style={{
                                    borderColor: activity.replacementClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.replacementClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.replacementClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Replacement - {activity.replacementClassCourseCode} {activity.replacementClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.replacementClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.replacementClassIntake}</div>
                                </div>
                            )}

                            {activity.remedialClassStatus && (
                                <div className='earlier-this-week-activity' style={{
                                    borderColor: activity.remedialClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.remedialClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.remedialClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Remedial - {activity.remedialClassCourseCode} {activity.remedialClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.remedialClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.remedialClassIntake}</div>
                                </div>
                            )}

                            {activity.revisionClassStatus && (
                                <div className='earlier-this-week-activity' style={{
                                    borderColor: activity.revisionClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.revisionClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color:activity.revisionClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Revision - {activity.revisionClassCourseCode} {activity.revisionClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.revisionClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.revisionClassIntake}</div>
                                </div>
                            )}
                        </ React.Fragment>
                    ))}
                    </>
                )}

                {activityGroups['last-week']?.length > 0 && (
                    <>
                    <div className='last-week'></div>
                    <input type="checkbox" id='last-week-toggle' style={{display: 'none'}} defaultChecked={true}/>
                    <label htmlFor='last-week-toggle' className='last-week-label'>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <path fill-rule="evenodd" clip-rule="evenodd" d="M11.2929 16.7072C11.4804 16.8947 11.7348 17 11.9999 17C12.2651 17 12.5194 16.8947 12.7069 16.7072L20.7069 8.70721C20.8891 8.51861 20.9899 8.26601 20.9876 8.00381C20.9853 7.74162 20.8801 7.4908 20.6947 7.3054C20.5093 7.11999 20.2585 7.01482 19.9963 7.01254C19.7341 7.01026 19.4815 7.11105 19.2929 7.29321L11.9999 14.5862L4.70692 7.29321C4.51832 7.11105 4.26571 7.01026 4.00352 7.01254C3.74132 7.01482 3.49051 7.11999 3.3051 7.3054C3.11969 7.4908 3.01452 7.74162 3.01224 8.00381C3.00997 8.26601 3.11076 8.51861 3.29292 8.70721L11.2929 16.7072Z" fill="#686868"/>
                        </svg><b>Last week</b>
                    </label>

                    {activityGroups['last-week'].map((activity, index) => (
                        <React.Fragment key={index}>
                            {activity.cancelledClassStatus && (
                                <div className='last-week-activity' style={{
                                    borderColor: activity.cancelledClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.cancelledClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.cancelledClassStatus==='rejected' ? '#ED7087' : '#26B667'}} className='activity-name'>
                                            Class Cancellation - {!['replacement', 'remedial', 'revision'].some(word => activity.cancelledClassWeek.toString().toLowerCase().includes(word))? 
                                                ('Week '+activity.cancelledClassWeek) : (`${activity.cancelledclassCourseCode} ${activity.cancelledClassWeek}`)} {activity.cancelledClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.cancelledClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.cancelledClassIntake}</div>
                                </div>
                            )}

                            {activity.replacementClassStatus && (
                                <div className='last-week-activity' style={{
                                    borderColor: activity.replacementClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.replacementClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.replacementClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>
                                            Class Replacement - {activity.replacementClassCourseCode} {activity.replacementClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.replacementClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.replacementClassIntake}</div>
                                </div>
                            )}

                            {activity.remedialClassStatus && (
                                <div className='last-week-activity' style={{
                                    borderColor: activity.remedialClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.remedialClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.remedialClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Remedial - {activity.remedialClassCourseCode} {activity.remedialClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.remedialClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.remedialClassIntake}</div>
                                </div>
                            )}

                            {activity.revisionClassStatus && (
                                <div className='last-week-activity' style={{
                                    borderColor: activity.revisionClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.revisionClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color:activity.revisionClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Revision - {activity.revisionClassCourseCode} {activity.revisionClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.revisionClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.revisionClassIntake}</div>
                                </div>
                            )}
                        </ React.Fragment>
                    ))}
                    </>
                )}

                {activityGroups['earlier-this-year']?.length > 0 && (
                    <>
                    <div className='earlier-this-year'></div>
                    <input type="checkbox" id='earlier-this-year-toggle' style={{display: 'none'}} defaultChecked={true}/>
                    <label htmlFor='earlier-this-year-toggle' className='earlier-this-year-label'>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <path fill-rule="evenodd" clip-rule="evenodd" d="M11.2929 16.7072C11.4804 16.8947 11.7348 17 11.9999 17C12.2651 17 12.5194 16.8947 12.7069 16.7072L20.7069 8.70721C20.8891 8.51861 20.9899 8.26601 20.9876 8.00381C20.9853 7.74162 20.8801 7.4908 20.6947 7.3054C20.5093 7.11999 20.2585 7.01482 19.9963 7.01254C19.7341 7.01026 19.4815 7.11105 19.2929 7.29321L11.9999 14.5862L4.70692 7.29321C4.51832 7.11105 4.26571 7.01026 4.00352 7.01254C3.74132 7.01482 3.49051 7.11999 3.3051 7.3054C3.11969 7.4908 3.01452 7.74162 3.01224 8.00381C3.00997 8.26601 3.11076 8.51861 3.29292 8.70721L11.2929 16.7072Z" fill="#686868"/>
                        </svg><b>Earlier this year</b>
                    </label>

                    {activityGroups['earlier-this-year'].map((activity, index) => (
                        <React.Fragment key={index}>
                            {activity.cancelledClassStatus && (
                                <div className='earlier-this-year-activity' style={{
                                    borderColor: activity.cancelledClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.cancelledClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.cancelledClassStatus==='rejected' ? '#ED7087' : '#26B667'}} className='activity-name'>
                                            Class Cancellation - {!['replacement', 'remedial', 'revision'].some(word => activity.cancelledClassWeek.toString().toLowerCase().includes(word))? 
                                                ('Week '+activity.cancelledClassWeek) : (`${activity.cancelledclassCourseCode} ${activity.cancelledClassWeek}`)} {activity.cancelledClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.cancelledClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.cancelledClassIntake}</div>
                                </div>
                            )}

                            {activity.replacementClassStatus && (
                                <div className='earlier-this-year-activity' style={{
                                    borderColor: activity.replacementClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.replacementClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.replacementClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Replacement - {activity.replacementClassCourseCode} {activity.replacementClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.replacementClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.replacementClassIntake}</div>
                                </div>
                            )}

                            {activity.remedialClassStatus && (
                                <div className='earlier-this-year-activity' style={{
                                    borderColor: activity.remedialClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.remedialClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.remedialClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Remedial - {activity.remedialClassCourseCode} {activity.remedialClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.remedialClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.remedialClassIntake}</div>
                                </div>
                            )}

                            {activity.revisionClassStatus && (
                                <div className='earlier-this-year-activity' style={{
                                    borderColor: activity.revisionClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.revisionClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color:activity.revisionClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Revision - {activity.revisionClassCourseCode} {activity.revisionClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.revisionClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.revisionClassIntake}</div>
                                </div>
                            )}
                        </ React.Fragment>
                    ))}
                    </>
                )}

                {activityGroups['long-time-ago']?.length > 0 && (
                    <>
                    <div className='long-time-ago'></div>
                    <input type="checkbox" id='long-time-ago-toggle' style={{display: 'none'}} defaultChecked={true}/>
                    <label htmlFor='long-time-ago-toggle' className='long-time-ago-label'>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <path fill-rule="evenodd" clip-rule="evenodd" d="M11.2929 16.7072C11.4804 16.8947 11.7348 17 11.9999 17C12.2651 17 12.5194 16.8947 12.7069 16.7072L20.7069 8.70721C20.8891 8.51861 20.9899 8.26601 20.9876 8.00381C20.9853 7.74162 20.8801 7.4908 20.6947 7.3054C20.5093 7.11999 20.2585 7.01482 19.9963 7.01254C19.7341 7.01026 19.4815 7.11105 19.2929 7.29321L11.9999 14.5862L4.70692 7.29321C4.51832 7.11105 4.26571 7.01026 4.00352 7.01254C3.74132 7.01482 3.49051 7.11999 3.3051 7.3054C3.11969 7.4908 3.01452 7.74162 3.01224 8.00381C3.00997 8.26601 3.11076 8.51861 3.29292 8.70721L11.2929 16.7072Z" fill="#686868"/>
                        </svg><b>Long time ago</b>
                    </label>

                    {activityGroups['long-time-ago'].map((activity, index) => (
                        <React.Fragment key={index}>
                            {activity.cancelledClassStatus && (
                                <div className='long-time-ago-activity' style={{
                                    borderColor: activity.cancelledClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.cancelledClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.cancelledClassStatus==='rejected' ? '#ED7087' : '#26B667'}} className='activity-name'>
                                            Class Cancellation - {!['replacement', 'remedial', 'revision'].some(word => activity.cancelledClassWeek.toString().toLowerCase().includes(word))? 
                                                ('Week '+activity.cancelledClassWeek) : (`${activity.cancelledclassCourseCode} ${activity.cancelledClassWeek}`)} {activity.cancelledClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.cancelledClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.cancelledClassIntake}</div>
                                </div>
                            )}

                            {activity.replacementClassStatus && (
                                <div className='long-time-ago-activity' style={{
                                    borderColor: activity.replacementClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.replacementClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.replacementClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Replacement - {activity.replacementClassCourseCode} {activity.replacementClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.replacementClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.replacementClassIntake}</div>
                                </div>
                            )}

                            {activity.remedialClassStatus && (
                                <div className='long-time-ago-activity' style={{
                                    borderColor: activity.remedialClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.remedialClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color: activity.remedialClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Remedial - {activity.remedialClassCourseCode} {activity.remedialClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.remedialClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.remedialClassIntake}</div>
                                </div>
                            )}

                            {activity.revisionClassStatus && (
                                <div className='long-time-ago-activity' style={{
                                    borderColor: activity.revisionClassStatus==='approved' ? '#26B667' : '#ED7087',
                                    backgroundColor: activity.revisionClassStatus==='approved' ? '#E4F9EE' : '#FBE2E6'}}>
                                    <div className='activity-name-and-date'>
                                        <p style={{fontSize: 24, color:activity.revisionClassStatus==='approved' ? '#26B667' : '#ED7087'}} className='activity-name'>Class Revision - {activity.revisionClassCourseCode} {activity.revisionClassStatus}.</p>
                                        <b style={{fontSize: 18, color: '#686868'}} className='activity-date'>{activity.revisionClassNotiDate}</b>
                                    </div>
                                    <div style={{color: '#686868'}} className='activity-intake'>{activity.revisionClassIntake}</div>
                                </div>
                            )}
                        </ React.Fragment>
                    ))}
                    </>
                )}                
            </div> 
        </>
    )
}