import { useEffect, useState } from 'react';
import { formatDate, formatTimestamp, formatTimeString } from '../../../../../../backend/utils/utils.js';
import '../../../../../assets/css/shared/courses/specific-courses/class-schedule/processed-requests.css';
import { CancelClassRequestView, ExtraClassRequestView } from '../../../../../scripts/pages/shared/courses/class-schedule/course-processed-requests.jsx';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification.jsx';
export default function ProcessedRequests({ role }) {
    // const user_id = localStorage.getItem('user_id');
        const running_course_id = localStorage.getItem('running_course_id'); // Get the running course ID from localStorage
        // academic coordinator
        // const running_course_id = 52; // testing, replace with actual running course ID
    
        const [allRequests, setAllRequests] = useState([]);
        const [extraClassRequest, setExtraClassRequest] = useState([]);
        const [cancelClassRequest, setCancelClassRequest] = useState([]);
    
        const { showToast } = useToast();
        
        const fetchAllClassRequest = async (e) => {
            try {
                if (running_course_id) {
                    const response1 = await window.electronAPI.fetchAllProcessedExtraClassRequest(running_course_id);
                    const response2 = await window.electronAPI.fetchAllProcessedCancelClassRequest(running_course_id);
                    
                    console.log(response1, response2);
                    
                    let combinedRequests = [];
                    
                    // Add extra class requests with type identifier
                    if (response1.success && response1.result) {
                        const extraClassRequests = response1.result.map(request => ({
                            ...request,
                            form_type: 'extra_class',
                            status: request.extra_class_request_status
                        }));
                        combinedRequests = [...combinedRequests, ...extraClassRequests];
                    }
                    
                    // Add cancel class requests with type identifier
                    if (response2.success && response2.result) {
                        const cancelClassRequests = response2.result.map(request => ({
                            ...request,
                            form_type: 'cancel_class',
                            status: request.cancellation_request_status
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
                extra_class_attachment: request.extra_class_attachment,
                extra_class_remark: request.extra_class_remark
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
                cancellation_attachment: request.cancellation_attachment,
                cancellation_remark: request.cancellation_remark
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
    
        // Fixed: Added return statement
        const renderApprovedExtraClassRequest = (request, index) => {
            return (
                <div key={`approved-extra-${index}`} className="course-class-schedule-processed-requests-item" id={`${request.extra_request_id}`}>
                    <div className="course-class-schedule-processed-requests-item-info">
                        <svg xmlns="http://www.w3.org/2000/svg" width="34" height="24" viewBox="0 0 34 24" fill="none">
                            <path d="M2 12.7L12 22.5L32 1.5" stroke="#499F1A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        <div className="course-class-schedule-processed-requests-item-details">
                            <p className="course-class-schedule-processed-requests-item-title">Extra Class Request</p>
                            <div className="course-class-schedule-processed-requests-item-request-details">
                                <p className="course-class-schedule-processed-requests-item-request-details-selected-slot">Selected Time</p>
                                <svg className="course-class-schedule-processed-requests-right-arrow" xmlns="http://www.w3.org/2000/svg" width="19" height="12" viewBox="0 0 19 12" fill="none">
                                    <path d="M17.5 6H1.5M17.5 6L12.9286 10.5M17.5 6L12.9286 1.5"/>
                                </svg>
                                <p className="course-class-schedule-processed-requests-item-request-details-selected-datetime">
                                    {formatDate(request.extra_class_date)}, {formatTimeString(request.extra_class_start_time)} - {formatTimeString(request.extra_class_end_time)}
                                </p>
                            </div>
                        </div>
                        <button style={{ maxWidth: '120px' }} className="course-class-schedule-processed-requests-item-view-details-button" onClick={() => handleViewExtraClassRequestDetail(request)}>View details</button>
                    </div>
                    <div className="course-class-schedule-processed-requests-item-requested-datetime">
                        <p>Approved by {request.USER_T?.full_name} at {formatTimestamp(request.extra_class_updated_at)}</p>
                    </div>
                </div>
            );
        }
        const renderRejectedExtraClassRequest = (request, index) => {
            return (
                <div key={`rejected-extra-${index}`} className="course-class-schedule-processed-requests-item" id="course-class-schedule-processed-extra-class-request">
                    <div className="course-class-schedule-processed-requests-item-info">
                        <svg xmlns="http://www.w3.org/2000/svg" width="25" height="26" viewBox="0 0 25 26" fill="none">
                            <path d="M3.72753 1.11359L12.5 9.88569L21.227 1.15904C21.4198 0.953871 21.652 0.78974 21.9097 0.676492C22.1675 0.563245 22.4455 0.503214 22.727 0.5C23.3297 0.5 23.9078 0.73943 24.334 1.16562C24.7602 1.59181 24.9996 2.16984 24.9996 2.77256C25.0049 3.05118 24.9532 3.32795 24.8477 3.58587C24.7422 3.8438 24.5851 4.07744 24.386 4.27246L15.5454 12.9991L24.386 21.8394C24.7606 22.2058 24.9802 22.702 24.9996 23.2256C24.9996 23.8284 24.7602 24.4064 24.334 24.8326C23.9078 25.2588 23.3297 25.4982 22.727 25.4982C22.4373 25.5102 22.1484 25.4619 21.8784 25.3562C21.6084 25.2506 21.3634 25.09 21.1588 24.8846L12.5 16.1125L3.75026 24.8619C3.55823 25.0602 3.32883 25.2186 3.07528 25.3278C2.82174 25.437 2.54908 25.4949 2.27303 25.4982C1.67028 25.4982 1.09222 25.2588 0.666016 24.8326C0.23981 24.4064 0.000369777 23.8284 0.000369777 23.2256C-0.00492892 22.947 0.0467671 22.6703 0.152286 22.4123C0.257804 22.1544 0.414919 21.9208 0.613988 21.7257L9.45463 12.9991L0.613988 4.15883C0.239419 3.7924 0.0197774 3.29619 0.000369777 2.77256C0.000369777 2.16984 0.23981 1.59181 0.666016 1.16562C1.09222 0.73943 1.67028 0.5 2.27303 0.5C2.81847 0.506818 3.34118 0.727256 3.72753 1.11359Z" fill="#B42929"/>
                        </svg>
                        <div className="course-class-schedule-processed-requests-item-details">
                            <p className="course-class-schedule-processed-requests-item-title">Extra Class Request</p>
                            <div className="course-class-schedule-processed-requests-item-request-details">
                                <p className="course-class-schedule-processed-requests-item-request-details-selected-slot">Selected Time</p>
                                <svg className="course-class-schedule-processed-requests-right-arrow" xmlns="http://www.w3.org/2000/svg" width="19" height="12" viewBox="0 0 19 12" fill="none">
                                    <path d="M17.5 6H1.5M17.5 6L12.9286 10.5M17.5 6L12.9286 1.5"/>
                                </svg>
                                <p className="course-class-schedule-processed-requests-item-request-details-selected-datetime">
                                    {formatDate(request.extra_class_date)}, {formatTimeString(request.extra_class_start_time)} - {formatTimeString(request.extra_class_end_time)}
                                </p>
                            </div>
                        </div>
                        <button style={{ maxWidth: '120px' }} className="course-class-schedule-processed-requests-item-view-details-button" onClick={() => handleViewExtraClassRequestDetail(request)}>View details</button>
                    </div>
                    <div className="course-class-schedule-processed-requests-item-requested-datetime">
                        <p>Rejected by {request.USER_T?.full_name} at {formatTimestamp(request.extra_class_updated_at)}</p>
                    </div>
                </div>
            );
        }
    
        const renderApprovedCancelClassRequest = (request, index) => {
            return (
                <div key={`approved-cancel-${index}`} className="course-class-schedule-processed-requests-item" id={`${request.extra_request_id}`}>
                    <div className="course-class-schedule-processed-requests-item-info">
                        <svg xmlns="http://www.w3.org/2000/svg" width="34" height="24" viewBox="0 0 34 24" fill="none">
                            <path d="M2 12.7L12 22.5L32 1.5" stroke="#499F1A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        <div className="course-class-schedule-processed-requests-item-details">
                            <p className="course-class-schedule-processed-requests-item-title">Class Cancellation Request</p>
                            <div className="course-class-schedule-processed-requests-item-request-details">
                                <p className="course-class-schedule-processed-requests-item-request-details-selected-slot">Selected Class</p>
                                <svg className="course-class-schedule-processed-requests-right-arrow" xmlns="http://www.w3.org/2000/svg" width="19" height="12" viewBox="0 0 19 12" fill="none">
                                    <path d="M17.5 6H1.5M17.5 6L12.9286 10.5M17.5 6L12.9286 1.5"/>
                                </svg>
                                <p className="course-class-schedule-processed-requests-item-request-details-selected-datetime">
                                    Week {request.COURSE_CLASS_T?.week}, {formatDate(request.COURSE_CLASS_T?.class_date)}, {formatTimeString(request.COURSE_CLASS_T?.INTAKE_COURSE_SCHEDULE_T?.cancellation_start_time)} - {formatTimeString(request.COURSE_CLASS_T?.INTAKE_COURSE_SCHEDULE_T?.cancellation_end_time)}
                                </p>
                            </div>
                        </div>
                        <button style={{ maxWidth: '120px' }} className="course-class-schedule-processed-requests-item-view-details-button" onClick={() => handleViewCancelClassRequestDetail(request)}>View details</button>
                    </div>
                    <div className="course-class-schedule-processed-requests-item-requested-datetime">
                        <p>Approved by {request.USER_T?.full_name} at {formatTimestamp(request.cancellation_updated_at)}</p>
                    </div>
                </div>
            );
        }
        const renderRejectedCancelClassRequest = (request, index) => {
            return (
                <div key={`rejected-cancel-${index}`} className="course-class-schedule-processed-requests-item" id="course-class-schedule-processed-extra-class-request">
                    <div className="course-class-schedule-processed-requests-item-info">
                        <svg xmlns="http://www.w3.org/2000/svg" width="25" height="26" viewBox="0 0 25 26" fill="none">
                            <path d="M3.72753 1.11359L12.5 9.88569L21.227 1.15904C21.4198 0.953871 21.652 0.78974 21.9097 0.676492C22.1675 0.563245 22.4455 0.503214 22.727 0.5C23.3297 0.5 23.9078 0.73943 24.334 1.16562C24.7602 1.59181 24.9996 2.16984 24.9996 2.77256C25.0049 3.05118 24.9532 3.32795 24.8477 3.58587C24.7422 3.8438 24.5851 4.07744 24.386 4.27246L15.5454 12.9991L24.386 21.8394C24.7606 22.2058 24.9802 22.702 24.9996 23.2256C24.9996 23.8284 24.7602 24.4064 24.334 24.8326C23.9078 25.2588 23.3297 25.4982 22.727 25.4982C22.4373 25.5102 22.1484 25.4619 21.8784 25.3562C21.6084 25.2506 21.3634 25.09 21.1588 24.8846L12.5 16.1125L3.75026 24.8619C3.55823 25.0602 3.32883 25.2186 3.07528 25.3278C2.82174 25.437 2.54908 25.4949 2.27303 25.4982C1.67028 25.4982 1.09222 25.2588 0.666016 24.8326C0.23981 24.4064 0.000369777 23.8284 0.000369777 23.2256C-0.00492892 22.947 0.0467671 22.6703 0.152286 22.4123C0.257804 22.1544 0.414919 21.9208 0.613988 21.7257L9.45463 12.9991L0.613988 4.15883C0.239419 3.7924 0.0197774 3.29619 0.000369777 2.77256C0.000369777 2.16984 0.23981 1.59181 0.666016 1.16562C1.09222 0.73943 1.67028 0.5 2.27303 0.5C2.81847 0.506818 3.34118 0.727256 3.72753 1.11359Z" fill="#B42929"/>
                        </svg>
                        <div className="course-class-schedule-processed-requests-item-details">
                            <p className="course-class-schedule-processed-requests-item-title">Extra Class Request</p>
                            <div className="course-class-schedule-processed-requests-item-request-details">
                                <p className="course-class-schedule-processed-requests-item-request-details-selected-slot">Selected Time</p>
                                <svg className="course-class-schedule-processed-requests-right-arrow" xmlns="http://www.w3.org/2000/svg" width="19" height="12" viewBox="0 0 19 12" fill="none">
                                    <path d="M17.5 6H1.5M17.5 6L12.9286 10.5M17.5 6L12.9286 1.5"/>
                                </svg>
                                <p className="course-class-schedule-processed-requests-item-request-details-selected-datetime">
                                    Week {request.COURSE_CLASS_T?.week}, {formatDate(request.COURSE_CLASS_T?.class_date)}, {formatTimeString(request.COURSE_CLASS_T?.INTAKE_COURSE_SCHEDULE_T?.cancellation_start_time)} - {formatTimeString(request.COURSE_CLASS_T?.INTAKE_COURSE_SCHEDULE_T?.cancellation_end_time)}
                                </p>
                            </div>
                        </div>
                        <button style={{ maxWidth: '120px' }} className="course-class-schedule-processed-requests-item-view-details-button" onClick={() => handleViewCancelClassRequestDetail(request)}>View details</button>
                    </div>
                    <div className="course-class-schedule-processed-requests-item-requested-datetime">
                        <p>Rejected by {request.USER_T?.full_name} at {formatTimestamp(request.cancellation_updated_at)}</p>
                    </div>
                </div>
            );
        }
    return (
    <>
        <div className="course-class-schedule-specific-tab-section" id="course-class-schedule-specific-tab-processed-requests">
            <div className="course-class-schedule-processed-requests-list">
                {allRequests.map((request, index) => {
                    if (request.form_type === 'extra_class') {
                        return request.status === 'approved'
                            ? renderApprovedExtraClassRequest(request, index)
                            : renderRejectedExtraClassRequest(request, index);
                    } else if (request.form_type === 'cancel_class') {
                        return request.status === 'approved'
                            ? renderApprovedCancelClassRequest(request, index)
                            : renderRejectedCancelClassRequest(request, index);
                    }
                    return null; // fallback for unknown form_type
                })}
                {allRequests.length === 0 && (
                    <p className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-no-data">
                        No processed requests
                    </p>
                )}
            </div>

            {viewExtraClassRequest && (
                <ExtraClassRequestView isOpen={viewExtraClassRequest} onClose={closeViewExtraClassRequestDetail} request={extraClassRequest}  />
            )}

            {viewCancelClassRequest && (
                <CancelClassRequestView isOpen={viewCancelClassRequest} onClose={closeViewCancelClassRequestDetail} request={cancelClassRequest} />
            )}
        </div>
    </>
    );
}