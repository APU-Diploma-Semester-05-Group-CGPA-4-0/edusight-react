import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
// import { FileUpload } from '../../others/File-Upload';
import { formatDate, formatTimeString } from '../../../../../../backend/utils/utils.js';
import '../../../../../assets/css/shared/courses/specific-courses/class-schedule/time-table.css';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification.jsx';

import '../../../../../assets/css/shared/courses/specific-courses/attendance/course-attendance.css';
export default function CourseAttendance({ role }) {
    const running_course_id = localStorage.getItem('running_course_id'); // Get the running course ID from localStorage
        // const running_course_id = 52; // testing, replace with actual running course ID
    
        // Load time table data from Supabase
        const [scheduleId, setScheduleId] = useState(null);
        const [ allClasses, setAllClasses ] = useState([]);
        const [ classStartTime, setClassStartTime ] = useState(null);
        const [ classEndTime, setClassEndTime ] = useState(null);
        const [ cancelClassData, setCancelClassData ] = useState({});
        const [ editClassData, setEditClassData ] = useState({});
    
        const fetchScheduleData = async (e) => {
            const schedule = await window.electronAPI.getRowById('INTAKE_COURSE_SCHEDULE_T', 'running_course_id', running_course_id);
            
            if (schedule.result) {
                setScheduleId(schedule.result.schedule_id);
                const startTime = schedule.result.schedule_start_time;
                const endTime = schedule.result.schedule_end_time;
                
                console.log(startTime);
                const formattedStartTime = formatTimeString(startTime);
                const formattedEndTime = formatTimeString(endTime);
                
                setClassStartTime(formattedStartTime);
                setClassEndTime(formattedEndTime);
                console.log("helppp", formattedStartTime);
            }
        }
    
        const { showToast } = useToast();

        const fetchAllClasses = async (e) => {
            try {
                // Call Supabase function to fecth all classes
                if (scheduleId) {
                    const response = await window.electronAPI.fetchAllClasses(scheduleId, "class");
                    // const attendances = await window.electronAPI.
                    if (response.success) {
                        if (response.result.length === 0) {
                            setAllClasses([]);
                        } else {
                            // Alternative: Sequential loop approach
                            const classesWithAttendance = [];
                            
                            for (const classItem of response.result) {
                                try {
                                    // Check if attendance exists for this class
                                    const attendanceCheck = await window.electronAPI.getRowById(
                                        'COURSE_CLASS_ATTENDANCE_T',
                                        'course_class_id',
                                        classItem.class_id
                                    );
                                    
                                    // Determine class status based on date and time
                                    const today = new Date();
                                    const classDate = new Date(classItem.class_date);
                                    
                                    // Reset time to compare dates only
                                    const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                                    const classDateOnly = new Date(classDate.getFullYear(), classDate.getMonth(), classDate.getDate());
                                    
                                    let status = 'Pending'; // default status
                                    
                                    if (classDateOnly < todayDateOnly) {
                                        // Class date is in the past
                                        status = 'Ended';
                                    } else if (classDateOnly.getTime() === todayDateOnly.getTime()) {
                                        // Same day - check time
                                        const now = new Date();
                                        const currentTime = now.getHours() * 60 + now.getMinutes(); // Convert to minutes
                                        
                                        // Parse start and end times
                                        const startTime = parseTimeString(classStartTime);
                                        const endTime = parseTimeString(classEndTime);
                                        
                                        if (currentTime < startTime) {
                                            status = 'Pending';
                                        } else if (currentTime >= startTime && currentTime <= endTime) {
                                            status = 'Started';
                                        } else {
                                            status = 'Ended';
                                        }
                                    }
                                    // If classDateOnly > todayDateOnly, status remains 'Pending'
                                    
                                    // Add attendance status to the class object
                                    classesWithAttendance.push({
                                        ...classItem,
                                        class_start_time: classStartTime,
                                        class_end_time: classEndTime,
                                        has_attendance: attendanceCheck.result ? true : false,
                                        attendance_data: attendanceCheck.result || null,
                                        status: status
                                    });
                                    
                                } catch (error) {
                                    console.error(`Error checking attendance for class ${classItem.class_id}:`, error);
                                    showToast("Fetch attendance failed", "error");
                                    
                                    // Determine status even for error case
                                    const today = new Date();
                                    const classDate = new Date(classItem.class_date);
                                    const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                                    const classDateOnly = new Date(classDate.getFullYear(), classDate.getMonth(), classDate.getDate());
                                    
                                    let status = 'Pending';
                                    if (classDateOnly < todayDateOnly) {
                                        status = 'Ended';
                                    } else if (classDateOnly.getTime() === todayDateOnly.getTime()) {
                                        const now = new Date();
                                        const currentTime = now.getHours() * 60 + now.getMinutes();
                                        const startTime = parseTimeString(classStartTime);
                                        const endTime = parseTimeString(classEndTime);
                                        
                                        if (currentTime < startTime) {
                                            status = 'Pending';
                                        } else if (currentTime >= startTime && currentTime <= endTime) {
                                            status = 'Started';
                                        } else {
                                            status = 'Ended';
                                        }
                                    }
                                    
                                    // Add class with attendance as false if error occurs
                                    classesWithAttendance.push({
                                        ...classItem,
                                        class_start_time: classStartTime,
                                        class_end_time: classEndTime,
                                        has_attendance: false,
                                        attendance_data: null,
                                        status: status
                                    });
                                }
                            }
                            console.log(classesWithAttendance);
                            setAllClasses(classesWithAttendance);
                        }
                    } else {
                        setAllClasses([]);
                        showToast(response.error || "Fetch classes failed", "error");
                    }
                }
            } catch (error) {
                console.log(error);
                setAllClasses([]);
                showToast("Unexpected error occurred", "error");
            }
        }

        // Parse time string (e.g., "10:00 PM") to minutes
        function parseTimeString(timeStr) {
            const [time, period] = timeStr.split(' ');
            const [hours, minutes] = time.split(':').map(Number);
            
            let totalMinutes = hours * 60 + minutes;
            
            if (period === 'PM' && hours !== 12) {
                totalMinutes += 12 * 60; // Add 12 hours for PM (except 12 PM)
            } else if (period === 'AM' && hours === 12) {
                totalMinutes -= 12 * 60; // Subtract 12 hours for 12 AM (midnight)
            }
            
            return totalMinutes;
        }

        const openAttendance = async (classItem) => {
            try {
                // Step 1: Insert new attendance record into COURSE_CLASS_ATTENDANCE_T
                const attendanceData = {
                    course_class_id: classItem.class_id,
                    class_date: classItem.class_date,
                    created_at: new Date().toISOString()
                };

                const attendanceResponse = await window.electronAPI.insertNewRow('COURSE_CLASS_ATTENDANCE_T', attendanceData);
                console.log(attendanceResponse);
                if (!attendanceResponse.success) {
                    showToast("Failed to create attendance record", "error");
                    return;
                }

                console.log(attendanceResponse, "manaaaa idddd");
                const attendanceId = attendanceResponse.result[0].attendance_id;
                
                // Step 2: Get intake_id from running_course_id
                const runningCourse = await window.electronAPI.getRowById('RUNNING_COURSE_T', 'running_course_id', running_course_id);
                
                if (!runningCourse.result) {
                    showToast("Failed to get course information", "error");
                    return;
                }

                const intakeId = runningCourse.result.intake_id;

                // Step 3: Fetch all students from USER_T based on student_intake_id
                const studentsResponse = await window.electronAPI.conditionalFetchRow('USER_T', 'student_intake_id', intakeId, "*");
                console.log(intakeId, "helepppp");
                console.log(studentsResponse, "helepppp");
                if (!studentsResponse.success) {
                    showToast("Failed to fetch students", "error");
                    return;
                }

                const students = studentsResponse.result || [];

                if (students.length === 0) {
                    showToast("No students found for this intake", "error");
                    // Still proceed as attendance record is created
                } else {
                    // Step 4: Insert all students as absent by default into STUDENT_ATTENDANCE_T
                    const studentAttendancePromises = students.map(student => {
                        const studentAttendanceData = {
                            attendance_id: attendanceId,
                            student_number: student.user_id,
                            attendance_status: 'absent', // Default to absent
                            updated_at: new Date().toISOString()
                        };
                        return window.electronAPI.insertNewRow('STUDENT_ATTENDANCE_T', studentAttendanceData);
                    });

                    // Wait for all student attendance records to be inserted
                    const results = await Promise.allSettled(studentAttendancePromises);
                    
                    // Debug failed insertions
                    results.forEach((result, index) => {
                        if (result.status === 'rejected' || !result.value?.success) {
                            console.error(`Student ${index} failed:`, {
                                student: students[index],
                                error: result.status === 'rejected' ? result.reason : result.value
                            });
                        }
                    });

                    // Check if any insertions failed
                    const failedInsertions = results.filter(result =>
                        result.status === 'rejected' || !result.value?.success
                    );

                    if (failedInsertions.length > 0) {
                        showToast(`Failed to create ${failedInsertions.length} student attendance records`, "error");
                    }
                }

                // Step 5: Refresh the classes list to reflect the new attendance record
                await fetchAllClasses();
                
                showToast("Attendance opened successfully", "success");
                
                // Optional: Navigate to attendance list page
                // You can uncomment this if you want to automatically navigate
                // window.location.href = `/${role}/courses-layout/course-layout/course-attendance-list`;

            } catch (error) {
                console.error("Error opening attendance:", error);
                showToast("Unexpected error occurred while opening attendance", "error");
            }
        };

    
        useEffect(() => {
            fetchScheduleData();
        }, []); // empty array [] means this will run once on component mount
    
        useEffect(() => {
            if (scheduleId) {
                fetchAllClasses(); // Only run when scheduleId is available
            }
        }, [scheduleId]); // Run whenever scheduleId changes

        const renderClassWithAttendance = (classAttendance, index) => {
            return (
                <div key={`class-with-attendance-${index}`} className="course-attendance-class-item">
                    <div className="course-attendance-class-item-info">
                        <div className="course-attendance-class-item-details">
                            <div className="course-attendance-class-item-details-title">
                                <p className="course-attendance-class-item-details-week">{classAttendance.week}</p>
                                <svg className="course-attendance-class-item-details-right-arrow" xmlns="http://www.w3.org/2000/svg" width="18" height="12" viewBox="0 0 18 12" fill="none">
                                    <path d="M17 6H1M17 6L12.4286 10.5M17 6L12.4286 1.5" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                <p className="course-attendance-class-item-details-week-title">{classAttendance.class_topic || "NULL"}</p>
                            </div>
                            <p className="course-attendance-class-item-details-datetime">{formatDate(classAttendance.class_date)}, {formatTimeString(classAttendance.class_start_time)} - {formatTimeString(classAttendance.class_end_time)}</p>
                        </div>
                        <div className={`course-attendance-class-item-status ${classAttendance.status}`}>{classAttendance.status}</div>
                    </div>
                    <NavLink to={`/${role}/courses-layout/course-layout/course-attendance-list/${classAttendance.attendance_data?.attendance_id}`} className="course-attendance-class-item-action"
                    state={{ attendanceData: classAttendance }}
                    >
                        <div className="course-attendance-class-item-action-container">
                            <svg className="course-attendance-class-item-action-icon" xmlns="http://www.w3.org/2000/svg" width="21" height="28" viewBox="0 0 21 28" fill="none">
                                <path d="M17.0625 0.875H3.9375C2.94327 0.876086 1.99007 1.27152 1.28705 1.97455C0.584023 2.67757 0.188586 3.63077 0.1875 4.625V23.375C0.188586 24.3692 0.584023 25.3224 1.28705 26.0255C1.99007 26.7285 2.94327 27.1239 3.9375 27.125H17.0625C18.0567 27.1239 19.0099 26.7285 19.713 26.0255C20.416 25.3224 20.8114 24.3692 20.8125 23.375V4.625C20.8114 3.63077 20.416 2.67757 19.713 1.97455C19.0099 1.27152 18.0567 0.876086 17.0625 0.875ZM10.5 16.8125H5.8125C5.56386 16.8125 5.3254 16.7137 5.14959 16.5379C4.97377 16.3621 4.875 16.1236 4.875 15.875C4.875 15.6264 4.97377 15.3879 5.14959 15.2121C5.3254 15.0363 5.56386 14.9375 5.8125 14.9375H10.5C10.7486 14.9375 10.9871 15.0363 11.1629 15.2121C11.3387 15.3879 11.4375 15.6264 11.4375 15.875C11.4375 16.1236 11.3387 16.3621 11.1629 16.5379C10.9871 16.7137 10.7486 16.8125 10.5 16.8125ZM15.1875 12.125H5.8125C5.56386 12.125 5.3254 12.0262 5.14959 11.8504C4.97377 11.6746 4.875 11.4361 4.875 11.1875C4.875 10.9389 4.97377 10.7004 5.14959 10.5246C5.3254 10.3488 5.56386 10.25 5.8125 10.25H15.1875C15.4361 10.25 15.6746 10.3488 15.8504 10.5246C16.0262 10.7004 16.125 10.9389 16.125 11.1875C16.125 11.4361 16.0262 11.6746 15.8504 11.8504C15.6746 12.0262 15.4361 12.125 15.1875 12.125ZM15.1875 7.4375H5.8125C5.56386 7.4375 5.3254 7.33873 5.14959 7.16291C4.97377 6.9871 4.875 6.74864 4.875 6.5C4.875 6.25136 4.97377 6.0129 5.14959 5.83709C5.3254 5.66127 5.56386 5.5625 5.8125 5.5625H15.1875C15.4361 5.5625 15.6746 5.66127 15.8504 5.83709C16.0262 6.0129 16.125 6.25136 16.125 6.5C16.125 6.74864 16.0262 6.9871 15.8504 7.16291C15.6746 7.33873 15.4361 7.4375 15.1875 7.4375Z"/>
                            </svg>
                            <p className="course-attendance-class-item-action-name">View Attendance</p>
                        </div>
                    </NavLink>
                </div>
            );
        }
        const renderLecturerClassWithoutAttendance = (classAttendance, index) => {
            return (
                <div key={`class-without-attendance-${index}`} className="course-attendance-class-item">
                    <div className="course-attendance-class-item-info">
                        <div className="course-attendance-class-item-details">
                            <div className="course-attendance-class-item-details-title">
                                <p className="course-attendance-class-item-details-week">{classAttendance.week}</p>
                                <svg className="course-attendance-class-item-details-right-arrow" xmlns="http://www.w3.org/2000/svg" width="18" height="12" viewBox="0 0 18 12" fill="none">
                                    <path d="M17 6H1M17 6L12.4286 10.5M17 6L12.4286 1.5" stroke="#000" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                <p className="course-attendance-class-item-details-week-title">{classAttendance.class_topic || "NULL"}</p>
                            </div>
                            <p className="course-attendance-class-item-details-datetime">{formatDate(classAttendance.class_date)}, {formatTimeString(classAttendance.class_start_time)} - {formatTimeString(classAttendance.class_end_time)}</p>
                        </div>
                        <div className={`course-attendance-class-item-status ${classAttendance.status}`}>{classAttendance.status}</div>
                    </div>
                    <button
                        onClick={() => openAttendance(classAttendance)}
                        className="course-attendance-class-item-action"
                    >
                        <div className="course-attendance-class-item-action-container">
                            <svg className="course-attendance-class-item-action-icon" xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
                                <path d="M12.4444 15.5555C12.8852 15.5555 13.2549 15.4062 13.5536 15.1075C13.8522 14.8089 14.001 14.4397 14 14C13.999 13.5603 13.8496 13.1911 13.552 12.8924C13.2544 12.5938 12.8852 12.4444 12.4444 12.4444C12.0037 12.4444 11.6345 12.5938 11.3369 12.8924C11.0393 13.1911 10.8899 13.5603 10.8889 14C10.8879 14.4397 11.0372 14.8094 11.3369 15.1091C11.6366 15.4088 12.0058 15.5576 12.4444 15.5555ZM6.22222 28V24.8889L15.5556 23.3333V6.02777C15.5556 5.63888 15.4389 5.28888 15.2056 4.97777C14.9722 4.66666 14.6741 4.48518 14.3111 4.43333L6.22222 3.11111V0L14.7778 1.4C15.9185 1.60741 16.8519 2.13889 17.5778 2.99444C18.3037 3.85 18.6667 4.84814 18.6667 5.98888V23.2555C18.6667 24.0074 18.4204 24.6752 17.9278 25.2591C17.4352 25.8429 16.813 26.1992 16.0611 26.3278L6.22222 28ZM6.22222 24.8889H21.7778V3.11111H6.22222V24.8889ZM1.55556 28C1.11482 28 0.745635 27.8506 0.448005 27.552C0.150376 27.2533 0.0010424 26.8841 5.36398e-06 26.4444C-0.00103167 26.0047 0.148302 25.6355 0.448005 25.3369C0.747709 25.0382 1.11689 24.8889 1.55556 24.8889H3.11111V3.11111C3.11111 2.25555 3.416 1.52341 4.02578 0.914666C4.63556 0.305926 5.36771 0.00103704 6.22222 0H21.7778C22.6333 0 23.366 0.304889 23.9758 0.914666C24.5856 1.52444 24.8899 2.25659 24.8889 3.11111V24.8889H26.4444C26.8852 24.8889 27.2549 25.0382 27.5535 25.3369C27.8522 25.6355 28.001 26.0047 28 26.4444C27.999 26.8841 27.8496 27.2538 27.552 27.5535C27.2544 27.8532 26.8852 28.0021 26.4444 28H1.55556Z"/>
                            </svg>
                            <p className="course-attendance-class-item-action-name">Open Attendance</p>
                        </div>
                    </button>
                </div>
            );
        }

        const renderCoordinatorClassWithoutAttendance = (classAttendance, index) => {
            return (
                <div key={`class-without-attendance-${index}`} className="course-attendance-class-item">
                    <div className="course-attendance-class-item-info">
                        <div className="course-attendance-class-item-details">
                            <div className="course-attendance-class-item-details-title">
                                <p className="course-attendance-class-item-details-week">{classAttendance.week}</p>
                                    <svg className="course-attendance-class-item-details-right-arrow" xmlns="http://www.w3.org/2000/svg" width="18" height="12" viewBox="0 0 18 12" fill="none">
                                        <path d="M17 6H1M17 6L12.4286 10.5M17 6L12.4286 1.5" stroke-width="1.33333" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                            <p className="course-attendance-class-item-details-week-title">{classAttendance.class_topic || "NULL"}</p>
                            </div>
                            <p className="course-attendance-class-item-details-datetime">{formatDate(classAttendance.class_date)}, {formatTimeString(classAttendance.class_start_time)} - {formatTimeString(classAttendance.class_end_time)}</p>
                        </div>
                        <div className={`course-attendance-class-item-status ${classAttendance.status}`}>{classAttendance.status}</div>
                    </div>
                </div>
            );
        }

    return (
    <>
        <div className="course-attendance-container">
            <div className="course-attendance-header-section">
                <h1 className="course-attendance-header">Attendance</h1>
                {/* <div className="course-attendance-search-section">
                    <div className="course-attendance-search-container">
                        <svg className="course-attendance-search-icon" xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none">
                            <path d="M11.875 20C9.60417 20 7.6825 19.2133 6.11 17.64C4.5375 16.0667 3.75083 14.145 3.75 11.875C3.74917 9.605 4.53583 7.68333 6.11 6.11C7.68417 4.53667 9.60583 3.75 11.875 3.75C14.1442 3.75 16.0663 4.53667 17.6413 6.11C19.2163 7.68333 20.0025 9.605 20 11.875C20 12.7917 19.8542 13.6562 19.5625 14.4688C19.2708 15.2812 18.875 16 18.375 16.625L25.375 23.625C25.6042 23.8542 25.7188 24.1458 25.7188 24.5C25.7188 24.8542 25.6042 25.1458 25.375 25.375C25.1458 25.6042 24.8542 25.7188 24.5 25.7188C24.1458 25.7188 23.8542 25.6042 23.625 25.375L16.625 18.375C16 18.875 15.2813 19.2708 14.4688 19.5625C13.6563 19.8542 12.7917 20 11.875 20ZM11.875 17.5C13.4375 17.5 14.7658 16.9533 15.86 15.86C16.9542 14.7667 17.5008 13.4383 17.5 11.875C17.4992 10.3117 16.9525 8.98375 15.86 7.89125C14.7675 6.79875 13.4392 6.25167 11.875 6.25C10.3108 6.24833 8.98292 6.79542 7.89125 7.89125C6.79958 8.98708 6.2525 10.315 6.25 11.875C6.2475 13.435 6.79458 14.7633 7.89125 15.86C8.98792 16.9567 10.3158 17.5033 11.875 17.5Z"/>
                        </svg>
                        <input type="text" className="course-attendance-search-input" placeholder="Search ..."/>
                    </div>
                </div> */}
            </div>
            <div className="course-attendance-class-list">
                <div className="course-attendance-class-items">


        {role === 'lecturer' && (
            <>
            {allClasses.map((classAttendance, index) => {
                // Check if class status allows attendance actions
                if (classAttendance.status === 'Started' || classAttendance.status === 'Ended') {
                    // If class has attendance data, show "View Attendance"
                    if (classAttendance.has_attendance) {
                        return renderClassWithAttendance(classAttendance, index);
                    } else {
                        // If no attendance data and class is started/ended, show "Open Attendance"
                        return renderLecturerClassWithoutAttendance(classAttendance, index);
                    }
                } else {
                    // For pending classes, just show basic info without action
                    return renderCoordinatorClassWithoutAttendance(classAttendance, index);
                }
            })}
            {allClasses.length === 0 && (
                <p className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-no-data">
                    Class Schedule is not set
                </p>
            )}
            </>
        )}

        {role === 'academic-coordinator' && (
            <>
            {allClasses.map((classAttendance, index) => {
                // If class has attendance data, render with attendance view
                if (classAttendance.has_attendance) {
                    return renderClassWithAttendance(classAttendance, index);
                } else {
                    // Coordinator version without attendance (no action button)
                    return renderCoordinatorClassWithoutAttendance(classAttendance, index);
                }
            })}
            {allClasses.length === 0 && (
                <p className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-no-data">
                    Class Schedule is not set
                </p>
            )}
            </>
        )}
                </div>
            </div>
        </div>
    </>
    );
}
