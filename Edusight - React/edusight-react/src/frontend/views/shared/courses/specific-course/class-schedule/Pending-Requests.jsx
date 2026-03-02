import { useEffect, useState } from 'react';
import { formatDate, formatTimeString, formatTimestamp } from '../../../../../../backend/utils/utils.js';
import '../../../../../assets/css/shared/courses/specific-courses/class-schedule/pending-requests.css';
import { CancelClassRequestView, ExtraClassRequestView } from '../../../../../scripts/pages/shared/courses/class-schedule/course-pending-requests.jsx';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification.jsx';

export default function ProcessedRequests({ role }) {
    // const user_id = localStorage.getItem('user_id');
    const running_course_id = localStorage.getItem('running_course_id'); // Get the running course ID from localStorage
    // academic coordinator
    const user_id = "TP 001122";
    // const running_course_id = 52; // testing, replace with actual running course ID

    const [allRequests, setAllRequests] = useState([]);
    const [extraClassRequest, setExtraClassRequest] = useState([]);
    const [cancelClassRequest, setCancelClassRequest] = useState([]);

    const { showToast } = useToast();
    
    const fetchAllClassRequest = async (e) => {
        try {
            if (running_course_id) {
                const response1 = await window.electronAPI.fetchAllPendingExtraClassRequest(running_course_id);
                const response2 = await window.electronAPI.fetchAllPendingCancelClassRequest(running_course_id);
                
                console.log(response1, response2);
                
                let combinedRequests = [];
                
                // Add extra class requests with type identifier
                if (response1.success && response1.result) {
                    const extraClassRequests = response1.result.map(request => ({
                        ...request,
                        form_type: 'extra_class'
                    }));
                    combinedRequests = [...combinedRequests, ...extraClassRequests];
                }
                
                // Add cancel class requests with type identifier
                if (response2.success && response2.result) {
                    const cancelClassRequests = response2.result.map(request => ({
                        ...request,
                        form_type: 'cancel_class'
                    }));
                    combinedRequests = [...combinedRequests, ...cancelClassRequests];
                }
                
                // Sort by created_at in descending order (newest first)
                combinedRequests.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                
                setAllRequests(combinedRequests);
                
                // Handle errors
                if (!response1.success) {
                    showToast(response1.error || "Fetch extra class requests failed", "error");
                }
                if (!response2.success) {
                    showToast(response2.error || "Fetch cancel class requests failed", "error");
                }
            }
        } catch (error) {
            console.log(error);
            setAllRequests([]); // Fixed: should set allRequests instead of extraClassRequest
            showToast("Unexpected error occurred", "error");
        }
    }

    const [ viewExtraClassRequest, setViewExtraClassRequest ] = useState(false);
    const [ viewCancelClassRequest, setViewCancelClassRequest ] = useState(false);

    // continueee hereeeeeee
    const handleViewExtraClassRequestDetail = (request) => {
        setViewExtraClassRequest(true);
        setExtraClassRequest({
            request_id: request.extra_request_id,
            selected_date: formatDate(request.extra_class_date),
            extra_class_start_time: formatTimeString(request.extra_class_start_time),
            extra_class_end_time: formatTimeString(request.extra_class_end_time),
            class_type: request.extra_class_request_type,
            extra_class_reason:request.extra_class_reason,
            extra_class_attachment: request.extra_class_attachment
        });
        document.body.style.overflow = "hidden";
    }

    const handleViewCancelClassRequestDetail = (request) => {
        setViewCancelClassRequest(true);
        setCancelClassRequest({
            request_id: request.cancel_request_id,
            selected_class: `Week ${request.COURSE_CLASS_T?.week}, ${formatDate(request.COURSE_CLASS_T?.class_date)}`,
            class_time: `${formatTimeString(request.COURSE_CLASS_T?.class_extra_start_time || request.COURSE_CLASS_T?.INTAKE_COURSE_SCHEDULE_T?.schedule_start_time || '')} - ${formatTimeString(request.COURSE_CLASS_T?.class_extra_end_time || request.COURSE_CLASS_T?.INTAKE_COURSE_SCHEDULE_T?.schedule_end_time || '')}`,
            cancellation_reason:request.cancellation_reason,
            cancellation_solution: request.cancellation_solution,
            cancellation_attachment: request.cancellation_attachment
        });
        document.body.style.overflow = "hidden";
    }

    const closeViewExtraClassRequestDetail = () => {
        setViewExtraClassRequest(false);
        setExtraClassRequest({});
        document.body.style.overflow = "auto";
    }

    const closeViewCancelClassRequestDetail = () => {
        setViewCancelClassRequest(false);
        setCancelClassRequest({});
        document.body.style.overflow = "auto";
    }

    useEffect(() => {
        fetchAllClassRequest();
    }, []); // empty array [] means this will run once on component mount
    const renderExtraClassRequest = (request, index) => {
        return (
            <div key={`extra-${index}`} className="course-class-schedule-pending-requests-item" id="course-class-schedule-pending-extra-class-request">
                <div className="course-class-schedule-pending-requests-item-info">
                    <svg className="course-class-schedule-pending-requests-icon" xmlns="http://www.w3.org/2000/svg" width="41" height="42" viewBox="0 0 41 42">
                        <path d="M2 21C2 23.4623 2.48498 25.9005 3.42726 28.1753C4.36953 30.4502 5.75065 32.5172 7.49175 34.2582C9.23285 35.9993 11.2998 37.3805 13.5747 38.3227C15.8495 39.265 18.2877 39.75 20.75 39.75C23.2123 39.75 25.6505 39.265 27.9253 38.3227C30.2002 37.3805 32.2672 35.9993 34.0082 34.2582C35.7493 32.5172 37.1305 30.4502 38.0727 28.1753C39.015 25.9005 39.5 23.4623 39.5 21C39.5 16.0272 37.5246 11.2581 34.0082 7.74175C30.4919 4.22544 25.7228 2.25 20.75 2.25C15.7772 2.25 11.0081 4.22544 7.49175 7.74175C3.97544 11.2581 2 16.0272 2 21Z"/>
                        <path d="M20.75 10.5833V21L27 27.25" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="course-class-schedule-pending-requests-item-details">
                        <p className="course-class-schedule-pending-requests-item-title">Extra Class Request</p>
                        <div className="course-class-schedule-pending-requests-item-request-details">
                            <p className="course-class-schedule-pending-requests-item-request-details-selected-slot">Selected Time</p>
                            <svg className="course-class-schedule-pending-requests-right-arrow" xmlns="http://www.w3.org/2000/svg" width="19" height="12" viewBox="0 0 19 12" fill="none">
                                <path d="M17.5 6H1.5M17.5 6L12.9286 10.5M17.5 6L12.9286 1.5"/>
                            </svg>
                            <p className="course-class-schedule-pending-requests-item-request-details-selected-datetime">
                                {formatDate(request.extra_class_date)}, {formatTimeString(request.extra_class_start_time)} - {formatTimeString(request.extra_class_end_time)}
                            </p>
                        </div>
                    </div>
                    <button style={{ maxWidth: '120px' }} onClick={() => handleViewExtraClassRequestDetail(request)} className="course-class-schedule-pending-requests-item-view-details-button">View details</button>
                </div>
                <div className="course-class-schedule-pending-requests-item-requested-datetime">
                    <p>Requested at {formatTimestamp(request.extra_class_created_at)}</p>
                </div>
            </div>
        );
    }

    // Fixed: Added return statement
    const renderCancelClassRequest = (request, index) => {
        return (
            <div key={`cancel-${index}`} className="course-class-schedule-pending-requests-item" id="course-class-schedule-pending-class-cancellation-request">
                <div className="course-class-schedule-pending-requests-item-info">
                    <svg className="course-class-schedule-pending-requests-icon" xmlns="http://www.w3.org/2000/svg" width="41" height="42" viewBox="0 0 41 42">
                        <path d="M2 21C2 23.4623 2.48498 25.9005 3.42726 28.1753C4.36953 30.4502 5.75065 32.5172 7.49175 34.2582C9.23285 35.9993 11.2998 37.3805 13.5747 38.3227C15.8495 39.265 18.2877 39.75 20.75 39.75C23.2123 39.75 25.6505 39.265 27.9253 38.3227C30.2002 37.3805 32.2672 35.9993 34.0082 34.2582C35.7493 32.5172 37.1305 30.4502 38.0727 28.1753C39.015 25.9005 39.5 23.4623 39.5 21C39.5 16.0272 37.5246 11.2581 34.0082 7.74175C30.4919 4.22544 25.7228 2.25 20.75 2.25C15.7772 2.25 11.0081 4.22544 7.49175 7.74175C3.97544 11.2581 2 16.0272 2 21Z"/>
                        <path d="M20.75 10.5833V21L27 27.25" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="course-class-schedule-pending-requests-item-details">
                        <p className="course-class-schedule-pending-requests-item-title">Class Cancellation Request</p>
                        <div className="course-class-schedule-pending-requests-item-request-details">
                            <p className="course-class-schedule-pending-requests-item-request-details-selected-slot">Selected Class</p>
                            <svg className="course-class-schedule-pending-requests-right-arrow" xmlns="http://www.w3.org/2000/svg" width="19" height="12" viewBox="0 0 19 12" fill="none">
                                <path d="M17.5 6H1.5M17.5 6L12.9286 10.5M17.5 6L12.9286 1.5"/>
                            </svg>
                            <p className="course-class-schedule-pending-requests-item-request-details-selected-datetime">
                                Week {request.COURSE_CLASS_T?.week}, {formatDate(request.COURSE_CLASS_T?.class_date)}, {formatTimeString(request.COURSE_CLASS_T?.INTAKE_COURSE_SCHEDULE_T?.cancellation_start_time)} - {formatTimeString(request.COURSE_CLASS_T?.INTAKE_COURSE_SCHEDULE_T?.cancellation_end_time)}
                            </p>
                        </div>
                    </div>
                    <button style={{ maxWidth: '120px' }} onClick={() => handleViewCancelClassRequestDetail(request)} className="course-class-schedule-pending-requests-item-view-details-button">View details</button>
                </div>
                <div className="course-class-schedule-pending-requests-item-requested-datetime">
                    <p>Requested at {formatTimestamp(request.cancellation_created_at)}</p>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="course-class-schedule-specific-tab-section" id="course-class-schedule-specific-tab-pending-requests">
                <div className="course-class-schedule-pending-requests-list">
                    {allRequests.map((request, index) => (
                        request.form_type === 'extra_class'
                            ? renderExtraClassRequest(request, index)
                            : renderCancelClassRequest(request, index)
                    ))}
                    {allRequests.length === 0 && (
                        <p className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-no-data">
                            No pending requests
                        </p>
                    )}
                </div>
            </div>

            {viewExtraClassRequest && (
                <ExtraClassRequestView isOpen={viewExtraClassRequest} onClose={closeViewExtraClassRequestDetail} request={extraClassRequest} role={role} reloadTable={fetchAllClassRequest} />
            )}

            {viewCancelClassRequest && (
                <CancelClassRequestView isOpen={viewCancelClassRequest} onClose={closeViewCancelClassRequestDetail} request={cancelClassRequest} role={role} reloadTable={fetchAllClassRequest} />
            )}
        </>
    );
}