import React, { useState, useEffect } from 'react';
import { PerformanceTrendsAcrossAssessments, CourseGradeDistribution, OverallStudentPerformanceRatio, useCourseOverview, CourseDescriptionEditor, isFutureCourse, useCourseIntakeFetcher, /* ModifyIntake, */ HandleCourseImageUpload, exportCoursePerformanceReportFromUI, useStudentListHeightSync } from '../../../../../scripts/pages/shared/courses/overview/course-overview';
import '../../../../../assets/css/shared/courses/specific-courses/overview/course-overview.css';
import courses_overview from '../../../../../assets/png/courses/course_overview.png';
import { useToast } from '../../../toast-notification/Toast-Notification';
import dayjs from 'dayjs';

export default function CoursesOverview({ role }) {
    const { showToast } = useToast();

    const {
        enrolledIntakes,
        unenrolledIntakes,
        setEnrolledIntakes,
        setUnenrolledIntakes,
        // refreshIntakes,
        atRiskCount,
        specialCaseCount,
        topStudents,
        atRiskStudents,
        specialCaseStudents,
        courseCompletion
    } = useCourseIntakeFetcher();
    
    const {
        showOverlay,
        courseData,
        setCourseData,
        openOverlay,
        closeOverlay,
        handleSubmit,
        isDataLoaded  
    } = useCourseOverview(role);
    
    const { running_course_start_date } = courseData;
    const { percentage, items } = courseCompletion;

    const [evaluations, setEvaluations] = useState([]);
    const [evaluationError, setEvaluationError] = useState(null);
    
    const running_course_id = courseData.running_course_id || localStorage.getItem('running_course_id');

    const {
        isEditing,
        tempValue,
        setTempValue,
        handleEditClick,
        handleKeyPress
    } = CourseDescriptionEditor(courseData, setCourseData); 

    // const {
    //     enrollIntake,
    //     unenrollIntake,
    //     saveChanges
    // } = ModifyIntake(enrolledIntakes, unenrolledIntakes, setEnrolledIntakes, setUnenrolledIntakes, courseData.course_code, courseData.lecturer_number, courseData);

    useStudentListHeightSync([topStudents, atRiskStudents, specialCaseStudents]);

    const handleExportReport = () => {
        exportCoursePerformanceReportFromUI(
            courseData,
            atRiskCount,
            specialCaseCount,
            topStudents,
            atRiskStudents,
            specialCaseStudents,
            showToast
        );
    };

    const fetchEvaluationSchedule = async () => {
        if (!running_course_id) return; 
        
        setEvaluationError(null);

        try {
            const response = await window.electronAPI.conditionalFetchRow(
                "COURSE_EVALUATION_SCHEDULE_T",
                "running_course_id",
                running_course_id,
                "*"
            )

            if (response.success && response.result) {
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

    const formatDisplayDate = (dateString) => {
        if (!dateString) return "TBC";
        
        try {
            return dayjs(dateString).format('D MMMM YYYY [at] h:mm A ');
        } catch (error) {
            console.error("Error formatting date:", dateString, error);
            return "TBC";
        }
    };

    const getEvaluationHeader = (index, total) => {
        if (index === 0) return "1st Evaluation";
        if (index === 1) return "2nd Evaluation";
        if (index === 2) return "3rd Evaluation";
        if (index === total - 1) return "Final Evaluation";
        return `${index + 1}th Evaluation`;
    };

    const renderPerformanceEvaluationBlock = () => {
        if (evaluationError || !evaluations || evaluations.length === 0) {
            return (
                <div className="course-performance-evaluation-info">
                    <div className="course-performance-evaluation-block">
                        <p>Performance evaluations for this course are scheduled as follows:</p>
                        <p className="course-performance-evaluation-line">
                            <span className="course-performance-evaluation-marker">*</span>
                            <span className="course-performance-evaluation-header">Evaluation Schedule</span>
                            <span className="course-performance-evaluation-date">: TBC</span>
                        </p>
                        <p>Please set up the course schedule to generate evaluation dates and assessment requirements.</p>
                    </div>
                </div>
            );
        }

        return (
            <div className="course-performance-evaluation-info">
                <div className="course-performance-evaluation-block">
                    <p>Performance evaluations for this course are scheduled as follows:</p>
                    {evaluations.map((evaluation, index) => (
                        <p key={evaluation.course_evaluation_id || index} className="course-performance-evaluation-line">
                            <span className="course-performance-evaluation-marker">*</span>
                            <span className="course-performance-evaluation-header">
                                {getEvaluationHeader(index, evaluations.length)}
                            </span>
                            <span className="course-performance-evaluation-date">
                                : {formatDisplayDate(evaluation.course_evaluation_date_time)} 
                            </span>
                            <span className="course-performance-evaluation-requirement">
                                [Minimum {evaluation.course_evaluation_threshold} graded assessments]
                            </span>
                        </p>
                    ))}
                    <p>If the required number of graded assessments is not met by the scheduled time, the corresponding evaluation will not be carried out. Please ensure all assessments are created and graded accordingly.</p>
                </div>
            </div>
        );
    };

    useEffect(() => {
        if (running_course_id) {
            fetchEvaluationSchedule();
        }
    }, [running_course_id]);

    const getLastEvaluatedDate = () => {
        if (!evaluations || evaluations.length === 0) {
            return null;
        }

        const currentDateTime = dayjs();
        
        const passedEvaluations = evaluations.filter(evaluation => {
            const evalDate = dayjs(evaluation.course_evaluation_date_time);
            return evalDate.isBefore(currentDateTime) || evalDate.isSame(currentDateTime, 'day');
        });

        if (passedEvaluations.length === 0) {
            return "No evaluations completed yet";
        }

        const lastCompletedEvaluation = passedEvaluations.sort((a, b) => 
            dayjs(b.course_evaluation_date_time).valueOf() - dayjs(a.course_evaluation_date_time).valueOf()
        )[0];
        
        const formattedDate = formatDisplayDate(lastCompletedEvaluation.course_evaluation_date_time);
        
        return `Last evaluated at ${formattedDate}`;
    };

    const shouldShowPerformanceData = (evaluations) => {
        if (!evaluations || evaluations.length === 0) {
            return false; // No evaluations scheduled
        }
        
        const currentDateTime = dayjs();
        const firstEvaluation = evaluations.sort((a, b) => 
            dayjs(a.course_evaluation_date_time).valueOf() - dayjs(b.course_evaluation_date_time).valueOf()
        )[0];
        
        const firstEvalDate = dayjs(firstEvaluation.course_evaluation_date_time);
        
        // Show performance data only if the first evaluation date has passed
        return firstEvalDate.isBefore(currentDateTime) || firstEvalDate.isSame(currentDateTime, 'day');
    };

    const [imageError, setImageError] = useState(false);

    const handleImageError = () => {
        setImageError(true);
    };

    const handleImageLoad = () => {
        setImageError(false);
    };

    useEffect(() => {
        setImageError(false);
    }, [courseData.running_course_cover_img_url]);

    return (
    <>
        <div className="course-overview-container">
            <div className="course-overview-header">
                <div className="course-overview-image-details">
                    <div className="course-overview-image-container">
                    {!isDataLoaded ? (
                        <div style={{ 
                            width: '100%', 
                            height: '100%', 
                            backgroundColor: '#f0f0f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#999'
                        }}>
                            Loading...
                        </div>
                    ) : (
                        <img 
                            className="course-overview-profile"
                            src={
                                !imageError && courseData.running_course_cover_img_url 
                                    ? courseData.running_course_cover_img_url 
                                    : courses_overview
                            }
                            alt="courses-overview-profile"
                            onLoad={handleImageLoad}
                            onError={handleImageError}
                            style={{ 
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                            }}
                        />
                    )}
                    {role === 'academic-coordinator' && (
                        <>
                        <svg onClick={() => document.getElementById("course-img-upload").click()} className="course-overview-profile-edit-icon" xmlns="http://www.w3.org/2000/svg" width="25" height="24" viewBox="0 0 25 24" fill="none">
                            <rect id="course-overview-profile-edit-round-icon" x="0.855713" width="24" height="24" rx="12"/>
                            <path id="course-overview-profile-edit-pen-icon" d="M6.85571 15.6403V17.6667C6.85571 17.8534 7.00236 18 7.189 18H9.21539C9.30205 18 9.3887 17.9667 9.44869 17.9L16.7277 10.6277L14.228 8.12801L6.9557 15.4004C6.88904 15.467 6.85571 15.547 6.85571 15.6403ZM18.6608 8.6946C18.7226 8.63293 18.7716 8.55968 18.805 8.47904C18.8385 8.3984 18.8557 8.31196 18.8557 8.22466C18.8557 8.13736 18.8385 8.05092 18.805 7.97028C18.7716 7.88964 18.7226 7.81639 18.6608 7.75472L17.101 6.19494C17.0393 6.13314 16.9661 6.08412 16.8854 6.05067C16.8048 6.01722 16.7184 6 16.6311 6C16.5438 6 16.4573 6.01722 16.3767 6.05067C16.296 6.08412 16.2228 6.13314 16.1611 6.19494L14.9413 7.41477L17.4409 9.91443L18.6608 8.6946Z"/>
                        </svg>
                        <input type="file" id="course-img-upload" accept="image/*" style={{ display: "none" }} onChange={(e) => {const selectedFile = e.target.files?.[0]; if (selectedFile) {HandleCourseImageUpload(selectedFile, courseData, setCourseData, showToast);}}} />
                        </>
                    )}
                    </div>
                    <div className="course-overview-description">
                        <h1 className="course-overview-title">{courseData.course_name} | {courseData.course_code}</h1>
                        <div className="course-overview-intake-section">
                            <p className="course-overview-intake">Intake: {courseData.course_intake}</p>
                        {/* {role === 'academic-coordinator' && (
                            <button className="course-overview-intake-add-container" onClick={openOverlay}>
                                <p className="course-overview-intake-add-button">+</p>
                            </button>
                        )} */}
                        </div>
                    {role === 'academic-coordinator' && (
                        <div className="course-overview-lecturer-taught">
                            <p className="course-overview-lecturer-taught-name">Taught by: {courseData.lecturer_name}</p>
                        </div>
                    )}
                        <div className="course-completion-rate-section">
                            <div className="course-completion-rate-list">
                                {items.map((filled, index) => (
                                    <div 
                                        key={index} 
                                        className={`course-completion-rate-item ${filled ? 'completed' : ''}`}
                                    ></div>
                                ))}
                            </div>
                            <p className="course-completion-rate-value">{percentage}%</p>
                        </div>
                    </div>
                </div>
                <div className="course-overview-description-container">
                    <div className="course-overview-description-header-container">
                        <div className="course-overview-description-header-content">
                            <p className="course-overview-description-header">Description</p>
                        </div>
                    {role === 'academic-coordinator' && (
                        <svg className="course-overview-description-edit-icon" onClick={handleEditClick} xmlns="http://www.w3.org/2000/svg" width="20" height="21" viewBox="0 0 20 21" fill="none">
                            <path d="M2.22222 18.2778H3.80556L14.6667 7.41667L13.0833 5.83333L2.22222 16.6944V18.2778ZM1.11111 20.5C0.796296 20.5 0.532593 20.3933 0.32 20.18C0.107408 19.9667 0.000740741 19.703 0 19.3889V16.6944C0 16.3981 0.0555557 16.1156 0.166667 15.8467C0.277778 15.5778 0.435185 15.3419 0.638889 15.1389L14.6667 1.13889C14.8889 0.935185 15.1344 0.777778 15.4033 0.666667C15.6722 0.555556 15.9544 0.5 16.25 0.5C16.5456 0.5 16.8326 0.555556 17.1111 0.666667C17.3896 0.777778 17.6304 0.944444 17.8333 1.16667L19.3611 2.72222C19.5833 2.92593 19.7452 3.16667 19.8467 3.44444C19.9481 3.72222 19.9993 4 20 4.27778C20 4.57407 19.9489 4.85667 19.8467 5.12556C19.7444 5.39444 19.5826 5.63963 19.3611 5.86111L5.36111 19.8611C5.15741 20.0648 4.92111 20.2222 4.65222 20.3333C4.38333 20.4444 4.10111 20.5 3.80556 20.5H1.11111ZM13.8611 6.63889L13.0833 5.83333L14.6667 7.41667L13.8611 6.63889Z"/>
                        </svg>
                    )}
                    </div>
                    <div className="course-overview-description-info-container">
                        {isEditing ? (
                            <textarea
                                className="course-overview-description-textarea"
                                value={tempValue}
                                onChange={(e) => setTempValue(e.target.value)}
                                onKeyDown={handleKeyPress}
                                autoFocus
                            />
                            ) : (
                            <p className="course-overview-description">
                                {courseData.running_course_description || 'No description provided.'}
                            </p>
                        )}
                    </div>
                </div>

            </div>
            <div className="course-performance-section">
                <h1 className="course-performance-title">Performance</h1>
                <div className="course-performance-info-section">
                    {!isFutureCourse(running_course_start_date) && shouldShowPerformanceData(evaluations) && (
                    <div className="course-performance-export-report">
                        <div className="course-performance-stats-with-last-evaluated">
                            <div className="course-performance-stats-section">
                                <div className="course-performance-active-students">
                                    <div className="course-performance-students-stats" id="course-performance-at-risk-students-stats">
                                        <svg className="course-performance-at-risk-icon" xmlns="http://www.w3.org/2000/svg" width="78" height="79" viewBox="0 0 78 79" fill="none">
                                            <path d="M39 77.4331C59.7107 77.4331 76.5 60.6438 76.5 39.9331C76.5 19.2224 59.7107 2.43311 39 2.43311C18.2893 2.43311 1.5 19.2224 1.5 39.9331C1.5 60.6438 18.2893 77.4331 39 77.4331Z" stroke="#ED7087" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                                            <path d="M39 58.5999H39.0417V58.6415H39V58.5999Z" stroke="#ED7087" strokeWidth="3" strokeLinejoin="round"/>
                                            <path d="M39 48V23" stroke="#ED7087" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                                        </svg>
                                        <div className="course-performance-at-risk-students-stats-container">
                                            <p className="course-performance-stats-header" id="course-performance-at-risk-students-header">At-Risk Students</p>
                                            <p className="course-performance-stats-value" id="course-performance-at-risk-students-value">{atRiskCount}</p>
                                        </div>
                                    </div>
                                    <div className="course-performance-students-stats" id="course-performance-special-case-students-stats">
                                        <svg className="course-performance-special-students-icon" xmlns="http://www.w3.org/2000/svg" width="101" height="101" viewBox="0 0 101 101" fill="none">
                                            <path fillRule="evenodd" clipRule="evenodd" d="M35.9125 21.7664C35.9125 19.8513 36.2897 17.955 37.0226 16.1856C37.7555 14.4163 38.8297 12.8087 40.1839 11.4545C41.5381 10.1003 43.1457 9.02608 44.9151 8.2932C46.6844 7.56031 48.5808 7.18311 50.4959 7.18311C52.411 7.18311 54.3073 7.56031 56.0767 8.2932C57.846 9.02608 59.4537 10.1003 60.8078 11.4545C62.162 12.8087 63.2362 14.4163 63.9691 16.1856C64.702 17.955 65.0792 19.8513 65.0792 21.7664C65.0792 25.6342 63.5428 29.3435 60.8078 32.0784C58.0729 34.8133 54.3636 36.3498 50.4959 36.3498C46.6281 36.3498 42.9188 34.8133 40.1839 32.0784C37.449 29.3435 35.9125 25.6342 35.9125 21.7664ZM55.2084 46.0373C58.2766 42.9696 62.4378 41.2464 66.7765 41.2468C71.1152 41.2472 75.2761 42.9711 78.3438 46.0394C81.4115 49.1076 83.1346 53.2688 83.1342 57.6075C83.1339 61.9462 81.4099 66.1071 78.3417 69.1748L78.3 69.2164L50.4792 97.0331L48.3042 94.8248L22.6917 69.2164L22.65 69.1748C21.0963 67.6251 19.8705 65.7785 19.0457 63.745C18.2209 61.7115 17.814 59.5327 17.8493 57.3386C17.8845 55.1445 18.3612 52.9799 19.251 50.9739C20.1407 48.968 21.4252 47.1617 23.0279 45.6628C24.6306 44.1639 26.5188 43.003 28.5797 42.2495C30.6407 41.4959 32.8323 41.165 35.0239 41.2766C37.2155 41.3881 39.3622 41.9398 41.336 42.8987C43.3098 43.8577 45.0703 45.2042 46.5125 46.8581L50.4959 50.8414L54.225 47.1123C54.5334 46.7401 54.8611 46.3817 55.2084 46.0373Z" fill="#FFAA0D"/>
                                        </svg>
                                        <div className="course-performance-special-case-students-stats-container">
                                            <p className="course-performance-stats-header" id="course-performance-special-case-students-header">Special Case Students</p>
                                            <p className="course-performance-stats-value" id="course-performance-special-case-students-value">{specialCaseCount}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="course-monthly-overall-attendance">
                                    <p className="course-monthly-overall-attendance-header">Performance Trends across Assessments (%)</p>
                                    <div className="course-monthly-overall-attendance-chart">
                                        <PerformanceTrendsAcrossAssessments />
                                    </div>
                                </div>
                                <div className="course-performance-students-list" id="course-performance-top-students-list">
                                    <p className="course-performance-students-list-header">Top Students</p>
                                    <div className="course-performance-students-list-container">
                                    {topStudents.length > 0 ? (
                                    topStudents.map((student, index) => (
                                        <div className="course-performance-students-list-item" key={student.student_number}>
                                            <div className="course-performance-student-profile-container">
                                                <div className="course-performance-student-profile">
                                                    <p className="number-of-student">{index + 1}</p>
                                                    <p className="student-name">{student.student_name}</p>
                                                </div>
                                                <p 
                                                    className="student-performance"
                                                    style={{
                                                        color: (student.percentage || student.final_mark) >= 50 ? '#26B667' : '#ED7087',
                                                        fontWeight: 'bold'
                                                    }}
                                                >
                                                    {student.percentage || student.final_mark}%
                                                </p>
                                            </div>
                                            <hr className="course-performance-students-list-item-separator" />
                                        </div>
                                    ))
                                    ) : (
                                        <div className="course-performance-students-list-item">
                                            <div className="course-performance-student-profile-container">
                                                <div className="course-performance-student-profile">
                                                    <p className="student-name">No data available</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    </div>
                                </div>
                                <div className="course-performance-students-list" id="course-performance-at-risk-students-list">
                                    <p className="course-performance-students-list-header" id="course-performance-at-risk-students-list-header">At-Risk Students</p>
                                    <div className="course-performance-students-list-container" id="course-performance-at-risk-students-list-container">
                                    {atRiskStudents.length > 0 ? (
                                    atRiskStudents.map((student, index) => (
                                        <div className="course-performance-students-list-item" key={student.student_number}>
                                            <div className="course-performance-student-profile-container" id="course-performance-at-risk-student-1-container">
                                                <div className="course-performance-student-profile" id="course-performance-at-risk-student-1-profile">
                                                    <p className="number-of-student">{index + 1}</p>
                                                    <p className="student-name">{student.student_name}</p>
                                                </div>
                                                <p 
                                                    className="student-performance" 
                                                    id="student-performance-at-risk-student"
                                                    style={{
                                                        color: (student.percentage || student.final_mark) >= 50 ? '#26B667' : '#ED7087',
                                                        fontWeight: 'bold'
                                                    }}
                                                >
                                                    {student.percentage || student.final_mark}%
                                                </p>
                                            </div>
                                            <hr className="course-performance-students-list-item-separator" />
                                        </div>
                                    ))
                                    ) : (
                                        <div className="course-performance-students-list-item">
                                            <div className="course-performance-student-profile-container">
                                                <div className="course-performance-student-profile">
                                                    <p className="student-name">No data available</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    </div>
                                </div>
                                <div className="course-performance-students-list" id="course-performance-special-case-students-list">
                                    <p className="course-performance-students-list-header" id="course-performance-special-case-students-list-header">Special Case Students</p>
                                    <div className="course-performance-students-list-container" id="course-performance-special-case-students-list-container">
                                    {specialCaseStudents.length > 0 ? (
                                    specialCaseStudents.map((student, index) => (
                                        <div className="course-performance-students-list-item" key={student.student_number}>
                                            <div className="course-performance-student-profile-container" id="course-performance-special-case-student-1-container">
                                                <div className="course-performance-student-profile" id="course-performance-special-case-student-1-profile">
                                                    <p className="number-of-student">{index + 1}</p>
                                                    <p className="student-name">{student.student_name}</p>
                                                </div>
                                                <p 
                                                    className="student-performance" 
                                                    id="student-performance-special-case-student"
                                                    style={{
                                                        color: (student.percentage || student.final_mark) >= 50 ? '#26B667' : '#ED7087',
                                                        fontWeight: 'bold'
                                                    }}
                                                >
                                                    {student.percentage || student.final_mark}%
                                                </p>
                                            </div>
                                            <hr className="course-performance-students-list-item-separator" />
                                        </div>
                                    ))
                                    ) : (
                                        <div className="course-performance-students-list-item">
                                            <div className="course-performance-student-profile-container">
                                                <div className="course-performance-student-profile">
                                                    <p className="student-name">No data available</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    </div>
                                </div>
                                <div className="course-performance-active-students-by-intake" id="course-performance-grade-distribution">
                                    <p className="course-performance-active-students-by-intake-header">Grade Distribution</p>
                                    <CourseGradeDistribution/>
                                </div>
                                <div className="course-performance-active-students-by-intake" id="course-performance-overall-performance-ratio">
                                    <p className="course-performance-active-students-by-intake-header">Overall Performance Ratio</p>
                                    <OverallStudentPerformanceRatio/>
                                </div>
                            </div>
                            <p className="course-performance-last-evaluated">{getLastEvaluatedDate()}</p>
                        </div>
                        <button className="course-performance-export-report-button" onClick={handleExportReport}>Export Report</button>
                    </div>
                    )}
                    {renderPerformanceEvaluationBlock()}
                </div>
            </div>
        </div>

        {/* Modify Intake Overlay */}
            {/* {showOverlay && (
                <div id="overlay">
                    <form className="form courses-overview-modify-intake-pop-up" onSubmit={handleSubmit}>
                        <p className="courses-overview-modify-intake-course-header">Modify Intakes Enrolled</p>
                        <div className="courses-overview-modify-intake-content-container">
                            <div className="courses-overview-modify-intake-container">
                                <div className="courses-overview-modify-intake-intakes-container" id="courses-overview-modify-intake-enrolled-container">
                                    <p className="courses-overview-modify-intake-header">Enrolled</p>
                                    <div className="courses-overview-modify-intake-intake-list">
                                        {enrolledIntakes.flatMap((group, groupIndex) =>
                                            group.intakes.map((intake, intakeIndex) => (
                                                <div key={`${group.lecturer_number}-${intakeIndex}`} className="courses-overview-modify-intake-intake-item" id="courses-overview-modify-intake-intake-item-enrolled">
                                                    <p className="courses-overview-modify-intake-name">{intake.intake_id}</p>
                                                    <svg className="courses-overview-modify-intake-close-icon" xmlns="http://www.w3.org/2000/svg" width="10" height="11" viewBox="0 0 10 11" fill="none" onClick={() => unenrollIntake(intake, groupIndex, intakeIndex)} style={{ cursor: 'pointer' }}>
                                                        <path d="M2.66732 8.41732L2.08398 7.83398L4.41732 5.50065L2.08398 3.16732L2.66732 2.58398L5.00065 4.91732L7.33398 2.58398L7.91732 3.16732L5.58398 5.50065L7.91732 7.83398L7.33398 8.41732L5.00065 6.08398L2.66732 8.41732Z"/>
                                                    </svg>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                                <div className="courses-overview-modify-intake-intakes-container" id="courses-overview-modify-intake-unenrolled-container">
                                    <p className="courses-overview-modify-intake-header">Unenrolled</p>
                                    <div className="courses-overview-modify-intake-intake-list">
                                        {unenrolledIntakes.map((intake, index) => (
                                            <div key={index} className="courses-overview-modify-intake-intake-item" id="courses-overview-modify-intake-intake-item-unenrolled" onClick={() => enrollIntake(intake)} style={{ cursor: 'pointer' }}>
                                                <p className="courses-overview-modify-intake-name">{intake.intake_id}</p>
                                            </div>
                                        ))}

                                    </div>
                                </div>
                            </div>
                            <div className="courses-overview-modify-intake-action-button-container">
                                <button className="courses-overview-modify-intake-action-button" onClick={closeOverlay}>Cancel</button>
                                <button className="courses-overview-modify-intake-action-button" type="submit" onClick={saveChanges}>Confirm</button>
                            </div>
                        </div>
                        
                    </form>
                </div>
                
            )} */}
    </>
    );
}
