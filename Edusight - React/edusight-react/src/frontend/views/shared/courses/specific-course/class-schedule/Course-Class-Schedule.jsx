import { Outlet, NavLink } from 'react-router-dom';
import '../../../../../assets/css/shared/courses/specific-courses/class-schedule/course-class-schedule.css';
import { CourseCompletionPercentageByClasses } from '../../../../../scripts/pages/shared/courses/overview/course-overview';
import { useCourseClassScheduleData } from '../../../../../scripts/pages/shared/courses/class-schedule/course-class-schedule';

export default function CourseClassSchedule({ role }) {
    const { 
        courseCompletion
    } = useCourseClassScheduleData();

    return (
    <>
    <div className="course-class-schedule-container">
        <div className="course-class-schedule-header-section">
            <h1 className="course-class-schedule-header">Class Schedule</h1>
            <div className="course-class-schedule-progress-bar-section">
                <svg className="course-class-schedule-progress-icon" xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60" fill="none">
                    <path fill-rule="evenodd" clip-rule="evenodd" d="M29.464 4.28575C29.464 2.80718 30.664 1.60718 32.1426 1.60718H51.4283C55.2769 1.60718 58.3926 4.72718 58.3926 8.57146V34.2858C58.3926 38.13 55.2769 41.25 51.4283 41.25H34.2854C33.575 41.25 32.8937 40.9678 32.3914 40.4655C31.8891 39.9632 31.6069 39.2819 31.6069 38.5715C31.6069 37.8611 31.8891 37.1798 32.3914 36.6774C32.8937 36.1751 33.575 35.8929 34.2854 35.8929H51.4283C51.8545 35.8929 52.2633 35.7236 52.5647 35.4222C52.8661 35.1208 53.0354 34.712 53.0354 34.2858V8.57146C53.0354 8.14522 52.8661 7.73644 52.5647 7.43504C52.2633 7.13365 51.8545 6.96432 51.4283 6.96432H32.1426C31.4322 6.96432 30.7509 6.68212 30.2485 6.17979C29.7462 5.67746 29.464 4.99615 29.464 4.28575ZM17.1426 2.14289C15.1672 2.14109 13.2518 2.82167 11.7204 4.06949C10.189 5.31732 9.13559 7.0558 8.7384 8.99086C8.3412 10.9259 8.62458 12.9388 9.5406 14.689C10.4566 16.4392 11.949 17.8192 13.7654 18.5958C10.4607 19.3594 7.51228 21.2206 5.40139 23.8755C3.2905 26.5305 2.14175 29.8225 2.14258 33.2143V39.6429C2.14258 40.2112 2.36834 40.7563 2.77021 41.1581C3.17207 41.56 3.71712 41.7858 4.28544 41.7858H8.83687L10.7312 55.9972C10.7997 56.5122 11.0531 56.9848 11.4442 57.327C11.8352 57.6692 12.3373 57.8576 12.8569 57.8572H23.5712C24.1116 57.8577 24.6323 57.6539 25.0289 57.2867C25.4255 56.9196 25.6687 56.4161 25.7097 55.8772L27.6983 30H36.964C38.5269 30 40.0258 29.3792 41.1309 28.2741C42.236 27.1689 42.8569 25.6701 42.8569 24.1072C42.8569 22.5443 42.236 21.0454 41.1309 19.9403C40.0258 18.8352 38.5269 18.2143 36.964 18.2143H21.2954C22.9584 17.2942 24.2684 15.8476 25.0195 14.1017C25.7706 12.3559 25.9201 10.41 25.4447 8.5699C24.9692 6.72981 23.8956 5.09993 22.3928 3.93653C20.89 2.77312 19.0431 2.14218 17.1426 2.14289Z"/>
                </svg>
                <div className="course-class-schedule-progress-bar-list">
                    {courseCompletion.items.map((filled, index) => (
                        <div 
                            key={index} 
                            className="course-class-schedule-progress-bar-item"
                            id={filled ? "course-class-schedule-progress-bar-item-done" : ""}
                        ></div>
                    ))}
                </div>
                <p className="course-class-schedule-progress-percentage">{courseCompletion.percentage}%</p>
            </div>

        {role === 'lecturer' && (
            <>
            {/* PSW - Throw NavLink here, in course-class-schedule-tab-section */}
            <div className="course-class-schedule-tab-section">
                <NavLink to="/lecturer/courses-layout/course-layout/course-class-schedule/course-time-table" className={({ isActive }) =>`course-class-schedule-tab ${isActive ? "active-tab" : ""}`} id="time-table">Time Table</NavLink>
                <NavLink to="/lecturer/courses-layout/course-layout/course-class-schedule/course-pending-requests" className={({ isActive }) =>`course-class-schedule-tab ${isActive ? "active-tab" : ""}`} id="pending-requests">Pending Requests</NavLink>
                <NavLink to="/lecturer/courses-layout/course-layout/course-class-schedule/course-processed-requests" className={({ isActive }) =>`course-class-schedule-tab ${isActive ? "active-tab" : ""}`} id="processed-requests">Processed Requests</NavLink>
            </div>
            </>
        )}

        {role === 'academic-coordinator' && (
            <>
            <div className="course-class-schedule-tab-section">
                <NavLink to="/academic-coordinator/courses-layout/course-layout/course-class-schedule/course-time-table" className={({ isActive }) =>`course-class-schedule-tab ${isActive ? "active-tab" : ""}`} id="time-table">Time Table</NavLink>
                <NavLink to="/academic-coordinator/courses-layout/course-layout/course-class-schedule/course-pending-requests" className={({ isActive }) =>`course-class-schedule-tab ${isActive ? "active-tab" : ""}`} id="pending-requests">Pending Requests</NavLink>
                <NavLink to="/academic-coordinator/courses-layout/course-layout/course-class-schedule/course-processed-requests" className={({ isActive }) =>`course-class-schedule-tab ${isActive ? "active-tab" : ""}`} id="processed-requests">Processed Requests</NavLink>
            </div>
            </>
        )}
            
        </div>
        <Outlet></Outlet>
        </div>
    </>
    );
}
