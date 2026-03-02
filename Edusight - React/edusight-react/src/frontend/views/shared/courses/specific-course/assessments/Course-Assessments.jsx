import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import '../../../../../assets/css/shared/courses/specific-courses/assessments/course-assessments.css';
import '../../../../../assets/css/shared/courses/specific-courses/class-schedule/time-table.css';
import { ExpandableFAB } from '../../../../../scripts/pages/shared/courses/assessments/Expandable-FAB.jsx';
import { DeleteAssessment, SetDeadlineModal } from '../../../../../scripts/pages/shared/courses/assessments/course-assessments.jsx';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification.jsx';
import dayjs from 'dayjs';

export default function CourseAssessments({ role }) {
    const running_course_id = localStorage.getItem('running_course_id'); // Get the running course ID from localStorage
    // const running_course_id = JSON.parse(localStorage.getItem('group_running_course_ids') || '[]');

    const [allAssessments, setAllAssessments] = useState([]);
    const [allAssignments, setAllAssignments] = useState([]);
    const [allExams, setAllExams] = useState([]);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
    const [showDeadlineModal, setShowDeadlineModal] = useState(null);

    // Evaluation schedule state
    const [evaluations, setEvaluations] = useState([]);
    const [evaluationError, setEvaluationError] = useState(null);

    const { showToast } = useToast();

    // Fetch evaluation schedule
    const fetchEvaluationSchedule = async () => {
        setEvaluationError(null);

        try {
            const response = await window.electronAPI.conditionalFetchRow(
                "COURSE_EVALUATION_SCHEDULE_T",
                "running_course_id",
                running_course_id,
                "*"
            )

            if (response.success && response.result) {
                // Sort evaluations by week number
                const sortedEvaluations = response.result.sort((a, b) =>
                    a.course_evaluation_week - b.course_evaluation_week
                );
                
                console.log("Sorted evaluations:", sortedEvaluations);
                setEvaluations(sortedEvaluations);
            } else {
                console.log("No evaluations found or error:", response.error);
                setEvaluations([]);
            }
        } catch (error) {
            console.error("Error fetching evaluation schedule:", error);
            setEvaluationError("Failed to load evaluation schedule");
            setEvaluations([]);
        }
    };

    // Format date for display
    const formatDisplayDate = (dateString) => {
        if (!dateString) return "Date not set";
        
        try {
            return dayjs(dateString).format('D MMMM YYYY'); // e.g., "15 July 2025"
        } catch (error) {
            console.error("Error formatting date:", dateString, error);
            return dateString;
        }
    };

    // Render evaluation schedule block
    const renderEvaluationBlock = () => {
        // If no evaluations or error, show "not set" message
        if (evaluationError || !evaluations || evaluations.length === 0) {
            return (
                <div className="course-assessments-assessment-block">
                    <p>Evaluation Schedule not set</p>
                    <p>Please set up the course schedule to generate evaluation dates and assessment requirements.</p>
                </div>
            );
        }

        // Render actual evaluations
        return (
            <div className="course-assessments-assessment-block">
                <p>Please ensure the following minimum number of graded assessments are recorded:</p>
                {evaluations.map((evaluation, index) => (
                    <p key={evaluation.course_evaluation_id || index} className="course-assessments-assessment-line">
                        <span className="course-assessments-assessment-marker">*</span>
                        <span className="course-assessments-assessment-date">
                            By {formatDisplayDate(evaluation.course_evaluation_date_time)}
                        </span>
                        <span className="course-assessments-assessment-mathematical-operational">: at least </span>
                        <span className="course-assessments-assessment-requirement">
                            {evaluation.course_evaluation_threshold} assessments
                        </span>
                    </p>
                ))}
                <p>Incomplete assessment records may affect related processes.</p>
            </div>
        );
    };

    const fetchAllAssessments = async (e) => {
        try {
            if (running_course_id) {
                const response = await window.electronAPI.conditionalFetchRow("COURSE_ASSESSMENT_T", "running_course_id", running_course_id, "*");
                console.log(response);
                if (response.success) {
                    if (response.result.length === 0) {
                        setAllAssessments([]);
                    } else {
                        // Alternative: Sequential loop approach
                        const assessmentWithAverage = [];
                        
                        for (const assessment of response.result) {
                            try {
                                // Check if attendance exists for this class
                                const assessmentGradees = await window.electronAPI.getRowById(
                                    'STUDENT_COURSE_ASSESSMENT_T',
                                    'assessment_id',
                                    assessment.assessment_id
                                );

                                console.log(assessmentGradees);

                                let total = 0;
                                let size = 0;
                                if (assessmentGradees && Array.isArray(assessmentGradees)) {
                                    for (const grade of assessmentGradees) {
                                        total += grade.student_assessment_marks;
                                        size++;
                                    }
                                }

                                const average = `${parseFloat(((total / size) * 100).toFixed(2))}%`;

                                // Add attendance status to the class object
                                assessmentWithAverage.push({
                                    ...assessment,
                                    average: average
                                });
                                
                            } catch (error) {
                                console.error(`Error checking grades for assessment ${assessment.assessment_id}:`, error);
                                showToast("Fetch assessment grades failed", "error");
                                
                                // Add class with attendance as false if error occurs
                                assessmentWithAverage.push({
                                    ...assessment,
                                    average: null
                                });
                            }
                        }
                        setAllAssessments(assessmentWithAverage);
                    }
                } else {
                    setAllAssessments([]);
                    showToast(response.error || "Fetch assessments failed", "error");
                }
            }
        } catch (error) {
            console.log(error);
            setAllAssessments([]);
            showToast("Unexpected error occurred", "error");
        }
    }

    const fetchAllAssignments = async (e) => {
        try {
            if (running_course_id) {
                const response = await window.electronAPI.conditionalFetchRow("COURSE_ASSIGNMENT_T", "running_course_id", running_course_id, "*");
                if (response.success) {
                    if (response.result.length === 0) {
                        setAllAssignments([]);
                    } else {
                        // Alternative: Sequential loop approach
                        const assignmentWithAverage = [];
                        
                        for (const assignment of response.result) {
                            try {
                                // Check if attendance exists for this class
                                const assignmentGrades = await window.electronAPI.getRowById(
                                    'STUDENT_COURSE_ASSIGNMENT_T',
                                    'assignment_id',
                                    assignment.assignment_id
                                );

                                let total = 0;
                                let size = 0;
                                if (assignmentGrades && Array.isArray(assignmentGrades)) {
                                    for (const grade of assignmentGrades) {
                                        total += grade.student_assignment_marks;
                                        size++;
                                    }
                                }

                                const average = `${parseFloat(((total / size) * 100).toFixed(2))}%`;

                                // Add attendance status to the class object
                                assignmentWithAverage.push({
                                    ...assignment,
                                    average: average
                                });
                                
                            } catch (error) {
                                console.error(`Error checking grades for assignment ${assignment.assignment_id}:`, error);
                                showToast("Fetch assignment grades failed", "error");
                                
                                // Add class with attendance as false if error occurs
                                assignmentWithAverage.push({
                                    ...assignment,
                                    average: null
                                });
                            }
                        }
                        setAllAssignments(assignmentWithAverage);
                    }
                } else {
                    setAllAssignments([]);
                    showToast(response.error || "Fetch assignment failed", "error");
                }
            }
        } catch (error) {
            console.log(error);
            setAllAssignments([]);
            showToast("Unexpected error occurred", "error");
        }
    }

    const fetchAllExams = async (e) => {
        try {
            if (running_course_id) {
                const response = await window.electronAPI.conditionalFetchRow("COURSE_EXAM_T", "running_course_id", running_course_id, "*");
                if (response.success) {
                    if (response.result.length === 0) {
                        setAllExams([]);
                    } else {
                        // Alternative: Sequential loop approach
                        const examWithAverage = [];
                        
                        for (const exam of response.result) {
                            try {
                                // Check if attendance exists for this class
                                const examGrades = await window.electronAPI.getRowById(
                                    'STUDENT_COURSE_EXAM_T',
                                    'exam_id',
                                    exam.exam_id
                                );

                                let total = 0;
                                let size = 0;
                                if (examGrades && Array.isArray(examGrades)) {
                                    for (const grade of examGrades) {
                                        total += grade.student_exam_marks;
                                        size++;
                                    }
                                }

                                const average = `${parseFloat(((total / size) * 100).toFixed(2))}%`;
                                console.log("see see averageeee", average);

                                // Add attendance status to the class object
                                examWithAverage.push({
                                    ...exam,
                                    average: average
                                });
                                
                            } catch (error) {
                                console.error(`Error checking grades for exam ${exam.exam_id}:`, error);
                                showToast("Fetch exam grades failed", "error");
                                
                                examWithAverage.push({
                                    ...exam,
                                    average: null
                                });
                            }
                        }
                        setAllExams(examWithAverage);
                    }
                } else {
                    setAllExams([]);
                    showToast(response.error || "Fetch exams failed", "error");
                }
            }
        } catch (error) {
            console.log(error);
            setAllExams([]);
            showToast("Unexpected error occurred", "error");
        }
    }

    const confirmSetDeadline = (item, type) => {
        setShowDeadlineModal({ item, type });
    };

    const confirmDelete = (item, type) => {
        setShowDeleteConfirm({ item, type });
    };

    const renderAssessments = (assessments, index) => {
        return (
            <div key={`class-assessment-${index}`} className="course-assessments-item-wrapper">
                <NavLink
                    to={`/${role}/courses-layout/course-layout/course-assessment-grades`} 
                    className="course-assessments-item"
                    state={{ assessmentData: assessments, type: "assessment" }}
                >
                    <div className="course-assessments-item-title-container">
                        <svg className="course-assessments-item-icon" xmlns="http://www.w3.org/2000/svg" width="23" height="25" viewBox="0 0 23 25" fill="none">
                            <path d="M2.5 25C1.8125 25 1.22417 24.7554 0.735 24.2663C0.245833 23.7771 0.000833333 23.1883 0 22.5V5C0 4.3125 0.245 3.72417 0.735 3.235C1.225 2.74583 1.81333 2.50083 2.5 2.5H7.75C8.02083 1.75 8.47417 1.14583 9.11 0.6875C9.74583 0.229167 10.4592 0 11.25 0C12.0408 0 12.7546 0.229167 13.3913 0.6875C14.0279 1.14583 14.4808 1.75 14.75 2.5H20C20.6875 2.5 21.2763 2.745 21.7663 3.235C22.2563 3.725 22.5008 4.31333 22.5 5V22.5C22.5 23.1875 22.2554 23.7763 21.7663 24.2663C21.2771 24.7563 20.6883 25.0008 20 25H2.5ZM5 20H13.75V17.5H5V20ZM5 15H17.5V12.5H5V15ZM5 10H17.5V7.5H5V10ZM11.25 4.0625C11.5208 4.0625 11.745 3.97375 11.9225 3.79625C12.1 3.61875 12.1883 3.395 12.1875 3.125C12.1867 2.855 12.0979 2.63125 11.9213 2.45375C11.7446 2.27625 11.5208 2.1875 11.25 2.1875C10.9792 2.1875 10.7554 2.27625 10.5788 2.45375C10.4021 2.63125 10.3133 2.855 10.3125 3.125C10.3117 3.395 10.4004 3.61917 10.5788 3.7975C10.7571 3.97583 10.9808 4.06417 11.25 4.0625Z"/>
                        </svg>
                        <p className="course-assessments-item-title">{assessments.assessment_details || "NULL"}</p>
                    </div>
                </NavLink>
                {role === 'lecturer' && (
                    <button
                        className="course-assessments-delete-btn"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            confirmDelete(assessments, 'assessment');
                        }}
                        title="Delete Assessment"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </button>
                )}
                
                {role === 'academic-coordinator' && (
                    <button
                        className="course-assessments-deadline-btn"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            confirmSetDeadline(assessments, 'assessment');
                        }}
                        title="Set Deadline"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16ZM8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM8.5 4.25a.75.75 0 0 0-1.5 0v3.5c0 .2.08.39.22.53l2.5 2.5a.75.75 0 1 0 1.06-1.06L8.5 7.44V4.25Z" fill="currentColor"/>
                        </svg>
                    </button>
                )}
            </div>
        );
    }

    const renderAssignments = (assignment, index) => {
        return (
            <div key={`class-assignment-${index}`} className="course-assessments-item-wrapper">
                <NavLink
                    to={`/${role}/courses-layout/course-layout/course-assessment-grades`} 
                    className="course-assessments-item"
                    state={{ assessmentData: assignment, type: "assignment" }}
                >
                    <div className="course-assessments-item-title-container">
                        <svg className="course-assessments-item-icon" xmlns="http://www.w3.org/2000/svg" width="23" height="23" viewBox="0 0 23 23" fill="none">
                            <path fillRule="evenodd" clipRule="evenodd" d="M3.825 0H18.675C19.6895 0 20.6624 0.40299 21.3797 1.12032C22.097 1.83764 22.5 2.81055 22.5 3.825V18.675C22.5 19.6895 22.097 20.6624 21.3797 21.3797C20.6624 22.097 19.6895 22.5 18.675 22.5H3.825C2.81055 22.5 1.83764 22.097 1.12032 21.3797C0.40299 20.6624 0 19.6895 0 18.675V3.825C0 2.81055 0.40299 1.83764 1.12032 1.12032C1.83764 0.40299 2.81055 0 3.825 0ZM5.625 3.375C5.92337 3.375 6.20952 3.49353 6.4205 3.7045C6.63147 3.91548 6.75 4.20163 6.75 4.5V13.5C6.75 13.7984 6.63147 14.0845 6.4205 14.2955C6.20952 14.5065 5.92337 14.625 5.625 14.625C5.32663 14.625 5.04048 14.5065 4.8295 14.2955C4.61853 14.0845 4.5 13.7984 4.5 13.5V4.5C4.5 4.20163 4.61853 3.91548 4.8295 3.7045C5.04048 3.49353 5.32663 3.375 5.625 3.375ZM11.25 3.375C11.5484 3.375 11.8345 3.49353 12.0455 3.7045C12.2565 3.91548 12.375 4.20163 12.375 4.5V11.25C12.375 11.5484 12.2565 11.8345 12.0455 12.0455C11.8345 12.2565 11.5484 12.375 11.25 12.375C10.9516 12.375 10.6655 12.2565 10.4545 12.0455C10.2435 11.8345 10.125 11.5484 10.125 11.25V4.5C10.125 4.20163 10.2435 3.91548 10.4545 3.7045C10.6655 3.49353 10.9516 3.375 11.25 3.375ZM18 4.5C18 4.20163 17.8815 3.91548 17.6705 3.7045C17.4595 3.49353 17.1734 3.375 16.875 3.375C16.5766 3.375 16.2905 3.49353 16.0795 3.7045C15.8685 3.91548 15.75 4.20163 15.75 4.5V15.75C15.75 16.0484 15.8685 16.3345 16.0795 16.5455C16.2905 16.7565 16.5766 16.875 16.875 16.875C17.1734 16.875 17.4595 16.7565 17.6705 16.5455C17.8815 16.3345 18 16.0484 18 15.75V4.5Z"/>
                        </svg>
                        <p className="course-assessments-item-title">{assignment.assignment_title || "NULL"}</p>
                    </div>
                </NavLink>
                {role === 'lecturer' && (
                    <button
                        className="course-assessments-delete-btn"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            confirmDelete(assignment, 'assignment');
                        }}
                        title="Delete Assignment"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </button>
                )}
                
                {role === 'academic-coordinator' && (
                    <button
                        className="course-assessments-deadline-btn"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            confirmSetDeadline(assignment, 'assignment');
                        }}
                        title="Set Deadline"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16ZM8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM8.5 4.25a.75.75 0 0 0-1.5 0v3.5c0 .2.08.39.22.53l2.5 2.5a.75.75 0 1 0 1.06-1.06L8.5 7.44V4.25Z" fill="currentColor"/>
                        </svg>
                    </button>
                )}
            </div>
        );
    }

    const renderExams = (exam, index) => {
        return (
            <div key={`class-exam-${index}`} className="course-assessments-item-wrapper">
                <NavLink
                    to={`/${role}/courses-layout/course-layout/course-assessment-grades`}
                    className="course-assessments-item"
                    state={{ assessmentData: exam, type: "exam" }}
                >
                    <div className="course-assessments-item-title-container">
                        <svg className="course-assessments-item-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <path fillRule="evenodd" clipRule="evenodd" d="M22 4.66667C21.4696 4.66667 20.9609 4.87738 20.5858 5.25245C20.2107 5.62753 20 6.13623 20 6.66667V8H24V6.66667C24 6.13623 23.7893 5.62753 23.4142 5.25245C23.0391 4.87738 22.5304 4.66667 22 4.66667ZM24 9.33333H20V20.3333L22 23.3333L24 20.3333V9.33333ZM0 2V22C0 22.5304 0.210714 23.0391 0.585787 23.4142C0.960859 23.7893 1.46957 24 2 24H16.6667C17.1971 24 17.7058 23.7893 18.0809 23.4142C18.456 23.0391 18.6667 22.5304 18.6667 22V2C18.6667 1.46957 18.456 0.960859 18.0809 0.585787C17.7058 0.210714 17.1971 0 16.6667 0H2C1.46957 0 0.960859 0.210714 0.585787 0.585787C0.210714 0.960859 0 1.46957 0 2ZM9.33333 6C9.33333 5.82319 9.40357 5.65362 9.52859 5.5286C9.65362 5.40357 9.82319 5.33333 10 5.33333H15.3333C15.5101 5.33333 15.6797 5.40357 15.8047 5.5286C15.9298 5.65362 16 5.82319 16 6C16 6.17681 15.9298 6.34638 15.8047 6.4714C15.6797 6.59643 15.5101 6.66667 15.3333 6.66667H10C9.82319 6.66667 9.65362 6.59643 9.52859 6.4714C9.40357 6.34638 9.33333 6.17681 9.33333 6ZM10 8C9.82319 8 9.65362 8.07024 9.52859 8.19526C9.40357 8.32029 9.33333 8.48986 9.33333 8.66667C9.33333 8.84348 9.40357 9.01305 9.52859 9.13807C9.65362 9.2631 9.82319 9.33333 10 9.33333H15.3333C15.5101 9.33333 15.6797 9.2631 15.8047 9.13807C15.9298 9.01305 16 8.84348 16 8.66667C16 8.48986 15.9298 8.32029 15.8047 8.19526C15.6797 8.07024 15.5101 8 15.3333 8H10ZM9.33333 14.6667C9.33333 14.4899 9.40357 14.3203 9.52859 14.1953C9.65362 14.0702 9.82319 14 10 14H15.3333C15.5101 14 15.6797 14.0702 15.8047 14.1953C15.9298 14.3203 16 14.4899 16 14.6667C16 14.8435 15.9298 15.013 15.8047 15.1381C15.6797 15.2631 15.5101 15.3333 15.3333 15.3333H10C9.82319 15.3333 9.65362 15.2631 9.52859 15.1381C9.40357 15.013 9.33333 14.8435 9.33333 14.6667ZM10 16.6667C9.82319 16.6667 9.65362 16.7369 9.52859 16.8619C9.40357 16.987 9.33333 17.1565 9.33333 17.3333C9.33333 17.5101 9.40357 17.6797 9.52859 17.8047C9.65362 17.9298 9.82319 18 10 18H15.3333C15.5101 18 15.6797 17.9298 15.8047 17.8047C15.9298 17.6797 16 17.5101 16 17.3333C16 17.1565 15.9298 16.987 15.8047 16.8619C15.6797 16.7369 15.5101 16.6667 15.3333 16.6667H10ZM4 14.6667V16.6667H6V14.6667H4ZM3.33333 13.3333H6.66667C6.84348 13.3333 7.01305 13.4036 7.13807 13.5286C7.2631 13.6536 7.33333 13.8232 7.33333 14V17.3333C7.33333 17.5101 7.2631 17.6797 7.13807 17.8047C7.01305 17.9298 6.84348 18 6.66667 18H3.33333C3.15652 18 2.98695 17.9298 2.86193 17.8047C2.7369 17.6797 2.66667 17.5101 2.66667 17.3333V14C2.66667 13.8232 2.7369 13.6536 2.86193 13.5286C2.98695 13.4036 3.15652 13.3333 3.33333 13.3333ZM7.80467 6.47133C7.92611 6.3456 7.9933 6.1772 7.99178 6.0024C7.99026 5.8276 7.92015 5.66039 7.79655 5.53679C7.67294 5.41318 7.50573 5.34307 7.33093 5.34155C7.15614 5.34003 6.98773 5.40723 6.862 5.52867L4.66667 7.724L3.80467 6.862C3.67893 6.74056 3.51053 6.67336 3.33573 6.67488C3.16093 6.6764 2.99373 6.74652 2.87012 6.87012C2.74652 6.99373 2.6764 7.16093 2.67488 7.33573C2.67337 7.51053 2.74056 7.67893 2.862 7.80467L4.66667 9.60933L7.80467 6.47133Z"/>
                        </svg>
                        <p className="course-assessments-item-title">{exam.exam_details || "NULL"}</p>
                    </div>
                </NavLink>
                {role === 'lecturer' && (
                    <button
                        className="course-assessments-delete-btn"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            confirmDelete(exam, 'exam');
                        }}
                        title="Delete Exam"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </button>
                )}
                
                {role === 'academic-coordinator' && (
                    <button
                        className="course-assessments-deadline-btn"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            confirmSetDeadline(exam, 'exam');
                        }}
                        title="Set Deadline"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16ZM8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM8.5 4.25a.75.75 0 0 0-1.5 0v3.5c0 .2.08.39.22.53l2.5 2.5a.75.75 0 1 0 1.06-1.06L8.5 7.44V4.25Z" fill="currentColor"/>
                        </svg>
                    </button>
                )}
            </div>
        );
    }

    const handleReachLecturer = async () => {
        try {
            // Fetch the running course data to get lecturer_number
            const runningCourse = await window.electronAPI.getRowById(
                'RUNNING_COURSE_T',
                'running_course_id',
                running_course_id
            );
            
            if (!runningCourse) {
                alert('Course information not found');
                return;
            }
            // Fetch the lecturer's user data to get email
            const lecturer = await window.electronAPI.getRowById(
                'USER_T',
                'user_id',
                runningCourse.result.lecturer_number
            );
            if (!lecturer || !lecturer.result.user_email) {
                alert('Lecturer email not found');
                return;
            }
            
            // Open Outlook with pre-filled email
            const subject = encodeURIComponent('Course Inquiry'); // You can customize this
            const body = encodeURIComponent('Dear Lecturer,\n\nI hope this email finds you well.\n\nBest regards,'); // Customize as needed
            
            const mailtoLink = `mailto:${lecturer.result.user_email}?subject=${subject}&body=${body}`;
            
            // Open the default email client (Outlook if it's the default)
            if (window.electronAPI && window.electronAPI.openExternal) {
                await window.electronAPI.openExternal(mailtoLink);
            } else if (window.electronAPI && window.electronAPI.openOutlook) {
                await window.electronAPI.openOutlook({
                    to: lecturer.data.user_email,
                    subject: subject,
                    body: body
                });
            } else {
                window.open(mailtoLink, '_blank');
            }
            
        } catch (error) {
            console.log('Error fetching lecturer information:', error);
            alert('Failed to get lecturer information. Please try again.');
        }
    };

    useEffect(() => {
        if (running_course_id) {
            fetchEvaluationSchedule();
            fetchAllAssessments();
            fetchAllAssignments();
            fetchAllExams();
        }
    }, [running_course_id]);

    return (
        <>
        <div className="course-assessments-container">
            <div className="course-assessments-header-section">
                <h1 className="course-assessments-header">Assessments</h1>
                <div className="course-assessments-assessment-info">
                    {renderEvaluationBlock()}
                </div>
            </div>
            <div className="course-assessments-list">
                <div className="course-assessments-subs">
                    <div className="course-assessments-sub-section" id="course-assessments-tutorial-assessments">
                        <p className="course-assessments-sub-title">Tutorial Assessments</p>
                        {role === 'academic-coordinator' && (
                            <>
                                <p className="course-assessments-threshold-met">Threshold met: {allAssessments.length} / 6</p>
                            </>
                        )}
                        <div className="course-assessments-items">
                            {allAssessments.map((assessment, index) => {
                                return renderAssessments(assessment, index);
                            })}
                            {allAssessments.length === 0 && (
                                <p className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-no-data">
                                    No Assessments
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="course-assessments-sub-section" id="course-assessments-assignment">
                        <p className="course-assessments-sub-title">Assignment</p>
                        <div className="course-assessments-items">
                            {allAssignments.map((assignment, index) => {
                                return renderAssignments(assignment, index);
                            })}
                            {allAssignments.length === 0 && (
                                <p className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-no-data">
                                    No Assignments
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="course-assessments-sub-section" id="course-assessments-examination">
                        <p className="course-assessments-sub-title">Examination</p>
                        <div className="course-assessments-items">
                            {allExams.map((exam, index) => {
                                return renderExams(exam, index);
                            })}
                            {allExams.length === 0 && (
                                <p className="course-class-schedule-time-table-info" id="course-class-schedule-time-table-no-data">
                                    No Exams
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
            <DeleteAssessment showDeleteConfirm={showDeleteConfirm} setShowDeleteConfirm={setShowDeleteConfirm} reloadTable={[fetchAllAssessments, fetchAllAssignments, fetchAllExams]} />
        )}

        {/* Set Deadline Modal */}
        {showDeadlineModal && (
            <SetDeadlineModal showDeadlineModal={showDeadlineModal} setShowDeadlineModal={setShowDeadlineModal} reloadTable={[fetchAllAssessments, fetchAllAssignments, fetchAllExams]} />
        )}

        { role === "lecturer" && (
            <ExpandableFAB
                running_course_id={running_course_id}
                reloadTable={() => {
                    fetchEvaluationSchedule();
                    fetchAllAssessments();
                    fetchAllAssignments();
                    fetchAllExams();
                }}
            />
        )}
        {role === 'academic-coordinator' && (
            <>
                <div className="course-assessments-reach-lecturer-button-container">
                    <button
                        className="course-assessments-reach-lecturer-button"
                        onClick={handleReachLecturer}
                    >
                        <svg className="course-assessments-reach-lecturer-right-arrow-color" xmlns="http://www.w3.org/2000/svg" width="12" height="21" viewBox="0 0 12 21" fill="none">
                            <path d="M1 20.5L11 10.5L1 0.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <p>Reach Lecturer</p>
                    </button>
                </div>
            </>
        )}
        </>
    )
}