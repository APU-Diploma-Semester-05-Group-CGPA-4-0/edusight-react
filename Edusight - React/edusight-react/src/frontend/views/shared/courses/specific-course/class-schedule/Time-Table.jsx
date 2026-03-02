import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
// import { FileUpload } from '../../others/File-Upload';
import { formatTimeString } from '../../../../../../backend/utils/utils.js';
import '../../../../../assets/css/shared/courses/specific-courses/class-schedule/time-table.css';
import { CancelClassForm, RequestCancelClassForm, RequestExtraClassForm, ScheduleClassForm, SetScheduleForm, EditClassTopicForm } from '../../../../../scripts/pages/shared/courses/class-schedule/course-time-table.jsx';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification.jsx';

export default function TimeTable({ role }) {
    const running_course_id = localStorage.getItem('running_course_id'); // Get the running course ID from localStorage
    // const running_course_id = 43; // testing, replace with actual running course ID
    console.log(running_course_id);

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
            
            const formattedStartTime = formatTimeString(startTime);
            const formattedEndTime = formatTimeString(endTime);
            
            setClassStartTime(formattedStartTime);
            setClassEndTime(formattedEndTime);
        }
    }

    const { showToast } = useToast();
    const fetchAllClasses = async (e) => {
        try {
            // Call Supabase function to fecth all classes
            console.log("kuma", scheduleId);
            if (scheduleId) {
                const response = await window.electronAPI.fetchAllClasses(scheduleId, "all");
                console.log(response);
                if (response.success) {
                    if (response.result.length === 0) {
                        setAllClasses([]);
                    } else {
                        setAllClasses(response.result);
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

    const reloadTable = async () => {
        console.log("🔄 Reloading table...");
        try {
            // If scheduleId is not available, fetch it first
            if (!scheduleId) {
                console.log("📡 Schedule ID not available, fetching schedule data first...");
                await fetchScheduleData();
            }
            
            // Then fetch all classes
            await fetchAllClasses();
            console.log("✅ Table reloaded successfully");
        } catch (error) {
            console.error("❌ Error reloading table:", error);
            showToast("Failed to refresh table", "error");
        }
    };

    // Form Handling
    const [ setSchedule, setSetSchedule ] = useState(false);
    const [ requestExtraClass, setRequestExtraClass ] = useState(false);
    const [ requestCancelClass, setRequestCancelClass ] = useState(false);
    const [ scheduleClass, setScheduleClass ] = useState(false);
    const [ cancelClass, setCancelClass ] = useState(false);
    const [ editClass, setEditClass ] = useState(false);
    const handleSetSchedule = () => {
        setSetSchedule(true);
        document.body.style.overflow = "hidden";
    }

    const handleRequestExtraClass = () => {
        setRequestExtraClass(true);
        document.body.style.overflow = "hidden";
    }

    const handleRequestCancelClass = (class_item) => {
        setRequestCancelClass(true);
        setCancelClassData({
            class_id: class_item.class_id,
            class_date: class_item.class_date,
            class_start_time: class_item.class_start_time || classStartTime,
            class_end_time: class_item.class_end_time || classEndTime
        });
        document.body.style.overflow = "hidden";
    }

    const handleScheduleClass = () => {
        setScheduleClass(true);
        document.body.style.overflow = "hidden";
    }

    const handleCancelClass = (class_item) => {
        setCancelClass(true);
        setCancelClassData({
            class_id: class_item.class_id,
            class_date: class_item.class_date,
            class_start_time: class_item.class_start_time || classStartTime,
            class_end_time: class_item.class_end_time || classEndTime
        });
        document.body.style.overflow = "hidden";
    }

    const handleEditClass = (class_item) => {
        setEditClass(true);
        setEditClassData({
            class_id: class_item.class_id,
            class_date: class_item.class_date,
            class_start_time: class_item.class_start_time || classStartTime,
            class_end_time: class_item.class_end_time || classEndTime,
            topic: class_item.class_topic
        });
        console.log("edit class data, ", editClassData);
        document.body.style.overflow = "hidden";
    }

    const closeSetSchedule = () => {
        setSetSchedule(false);
        document.body.style.overflow = "auto";
    }

    const closeScheduleClass = () => {
        setScheduleClass(false);
        document.body.style.overflow = "auto";
    }

    const closeRequestExtraClass = () => {
        setRequestExtraClass(false);
        document.body.style.overflow = "auto";
    }

    const closeRequestCancelClass = () => {
        setRequestCancelClass(false);
        setCancelClassData({});
        document.body.style.overflow = "auto";
    }

    const closeCancelClassForm = () => {
        setCancelClass(false);
        setCancelClassData({});
        document.body.style.overflow = "auto";
    }

    const closeEditClassForm = () => {
        setEditClass(false);
        setEditClassData({});
        document.body.style.overflow = "auto";
    }

    useEffect(() => {
        fetchScheduleData();
    }, []); // empty array [] means this will run once on component mount

    useEffect(() => {
        if (scheduleId) {
            fetchAllClasses(); // Only run when scheduleId is available
        }
    }, [scheduleId]); // Run whenever scheduleId changes

    return (
        <>
            {role === 'lecturer' && (
                <>
                {/* Time Table Tab Section */}
                    <div className="course-class-schedule-specific-tab-section" id="course-class-schedule-specific-tab-time-table">
                        <div className="course-class-schedule-time-table-table-section">
                            <table className="course-class-schedule-time-table-table">
                                <thead>
                                    <tr>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-week">Week</th>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-date">Date</th>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-topic-lecturer">Topic</th>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-time">Time</th>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-action-lecturer">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allClasses.map((classItem, index) => (
                                        <tr key={index}>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-week-info">{classItem.week}</td>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-date-info">{classItem.class_date}</td>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-topic-info">{classItem.class_topic || "NULL"}</td>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-time-info">{classStartTime} - {classEndTime}</td>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-actions">
                                                <div className="action-button-group">
                                                    {/* <NavLink to={`/${role}/courses-layout/course-layout/course-attendance-list`} className="course-class-schedule-time-table-action">
                                                        View Attendance
                                                    </NavLink> */}
                                                    <button className="course-class-schedule-time-table-action" onClick={() => handleEditClass(classItem)}>Edit</button>
                                                    <button className="course-class-schedule-time-table-action" onClick={() => handleRequestCancelClass(classItem)}>Cancel</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {allClasses.length === 0 && (
                                        <tr>
                                            <td colSpan="5" className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-no-data">No classes scheduled</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        {allClasses.length !== 0 && scheduleId && (
                            <>
                                <button onClick={handleRequestExtraClass} className="course-class-schedule-time-table-button">Request Extra Class</button>
                            </>
                        )}
                    </div>
                </>
            )}

            {role === 'academic-coordinator' && (
                <>
                {/* Time Table Tab Section */}
                    <div className="course-class-schedule-specific-tab-section" id="course-class-schedule-specific-tab-time-table">
                        <div className="course-class-schedule-time-table-table-section">
                            <table className="course-class-schedule-time-table-table">
                                <thead>
                                    <tr>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-week">Week</th>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-date">Date</th>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-topic-academic-coordinator">Topic</th>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-time">Time</th>
                                        <th className="course-class-schedule-time-table-header" id="course-class-schedule-time-table-action-academic-coordinator">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allClasses.map((classItem, index) => (
                                        <tr key={index}>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-week-info">{classItem.week}</td>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-date-info">{classItem.class_date}</td>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-topic-info">{classItem.class_topic || "NULL"}</td>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-time-info">{classStartTime} - {classEndTime}</td>
                                            <td className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-actions">
                                                <div className="action-button-group">
                                                    {/* <NavLink to={`/${role}/courses-layout/course-layout/course-attendance-list`} className="course-class-schedule-time-table-action">
                                                        View Attendance
                                                    </NavLink> */}
                                                    <button className="course-class-schedule-time-table-action" onClick={() => handleCancelClass(classItem)}>Cancel</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {allClasses.length === 0 && (
                                        <tr>
                                            <td colSpan="5" className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-no-data">No classes scheduled</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        {allClasses.length > 0 && (
                            <button onClick={handleScheduleClass} className="course-class-schedule-time-table-button">Schedule Class</button>
                        )}
                        {allClasses.length === 0 && (
                            <button onClick={handleSetSchedule} className="course-class-schedule-time-table-button">Set Schedule</button>
                        )}
                    </div>
                </>
            )}

            {setSchedule && (
                <>
                    <SetScheduleForm isOpen={setSchedule} onClose={closeSetSchedule} running_course_id={running_course_id} reloadTable={reloadTable} />
                </>
            )}

            {requestExtraClass && (
                <>
                    {/* Component gets completely destroyed when requestExtraClass becomes false, and a new instance is created when it becomes true again. */}
                    {/* No need to manually set form data to default */}
                    <RequestExtraClassForm isOpen={requestExtraClass} onClose={closeRequestExtraClass} running_course_id={running_course_id} />
                </>
            )}

            {requestCancelClass && (
                <>
                    {/* Component gets completely destroyed when requestExtraClass becomes false, and a new instance is created when it becomes true again. */}
                    {/* No need to manually set form data to default */}
                    <RequestCancelClassForm isOpen={requestCancelClass} onClose={closeRequestCancelClass} class_item={cancelClassData} reloadTable={fetchAllClasses} />
                </>
            )}

            {scheduleClass && (
                <>
                    {console.log("Rendering ScheduleClassForm with scheduleId:", scheduleId)}
                    {/* Component gets completely destroyed when scheduleClass becomes false, and a new instance is created when it becomes true again. */}
                    {/* No need to manually set form data to default */}
                    <ScheduleClassForm isOpen={scheduleClass} onClose={closeScheduleClass} schedule_id={scheduleId} reloadTable={fetchAllClasses} />
                </>
            )}

            {cancelClass && (
                <>
                    <CancelClassForm isOpen={cancelClass} onClose={closeCancelClassForm} class_item={cancelClassData} reloadTable={fetchAllClasses} />
                </>
            )}

            {editClass && (
                <>
                    <EditClassTopicForm isOpen={editClass} onClose={closeEditClassForm} class_item={editClassData} reloadTable={fetchAllClasses} />
                </>
            )}
        </>
    );
}