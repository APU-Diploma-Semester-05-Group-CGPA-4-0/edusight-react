import { useState } from 'react';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification.jsx';
import { DesktopDatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { useRef } from 'react';
import dayjs from 'dayjs';

export const CreateNewAssessment = ( { isOpen, onClose, running_course_id, reloadTable } ) => {
    const [createAssessmentFormData, setCreateAssessmentFormData] = useState({
        running_course_id: running_course_id,
        assessment_details: null,
        assessments_description: null,
    });

    const { showToast } = useToast();

    const handleTitleChange = (e) => {
        setCreateAssessmentFormData({
            ...createAssessmentFormData,
            assessment_details: e.target.value,
        });
    }

    const handleDescriptionChange = (e) => {
        setCreateAssessmentFormData({
            ...createAssessmentFormData,
            assessments_description: e.target.value,
        });
    }

    // Handle Submit - Backend
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Step 1: Insert new assessment record
            const assessmentResponse = await window.electronAPI.insertNewRow('COURSE_ASSESSMENT_T', createAssessmentFormData);
            
            if (!assessmentResponse.success) {
                showToast("Failed to create assessment record", "error");
                return;
            }

            const assessmentId = assessmentResponse.result[0].assessment_id;
            
            // Step 2: Get intake_id from running_course_id
            const runningCourse = await window.electronAPI.getRowById('RUNNING_COURSE_T', 'running_course_id', running_course_id);
            
            if (!runningCourse.result) {
                showToast("Failed to get course information", "error");
                return;
            }

            const intakeId = runningCourse.result.intake_id;

            // Step 3: Fetch all students from USER_T based on student_intake_id
            const studentsResponse = await window.electronAPI.conditionalFetchRow('USER_T', 'student_intake_id', intakeId, "*");
            
            if (!studentsResponse.success) {
                showToast("Failed to fetch students", "error");
                return;
            }

            const students = studentsResponse.result || [];

            if (students.length === 0) {
                showToast("No students found for this intake", "warning");
                // Still proceed as assessment record is created
            } else {
                // Step 4: Insert all students into STUDENT_COURSE_ASSESSMENT_T
                const studentAssessmentPromises = students.map(student => {
                    const studentAssessmentData = {
                        assessment_id: assessmentId,
                        student_number: student.user_id,
                    };
                    return window.electronAPI.insertNewRow('STUDENT_COURSE_ASSESSMENT_T', studentAssessmentData);
                });

                // Wait for all student assessment records to be inserted
                const results = await Promise.allSettled(studentAssessmentPromises);
                
                // Check if any insertions failed
                const failedInsertions = results.filter(result =>
                    result.status === 'rejected' || !result.value?.success
                );

                if (failedInsertions.length > 0) {
                    console.error('Failed insertions:', failedInsertions);
                    showToast(`Failed to create ${failedInsertions.length} student assessment records`, "error");
                }
            }

            onClose();
            if (reloadTable) {
                reloadTable();
            }

            showToast("Assessment created successfully", "success");
            return { success: true, assessmentId };

        } catch (error) {
            console.error("Error creating assessment:", error);
            showToast("Unexpected error occurred while creating assessment", "error");
            return { success: false, error };
        }
    }

    if (!isOpen) return null; // If isOpen is false, don't render the form

    return (
        <>
        <div id="overlay">
            <form className="form request-class-pop-up" onSubmit={handleSubmit}>
                <p className="form-heading">New Tutorial Assessment</p>
                <div>
                    <div>
                        <label htmlFor="assessment-title">Title</label>
                        <input name="assessment-title" id="assessment-title" style={{ cursor: 'default'}} onChange={handleTitleChange} autoFocus></input>
                    </div>
                    <div>
                        <label htmlFor="description">Description</label>
                        <textarea name="description" id="description" style={{ resize: 'none', height: '100px' }} placeholder='Type...' onChange={handleDescriptionChange}></textarea>
                    </div>
                </div>
                <div className="button">
                    <button type="button" className="form-button" id="create-assessment-cancel" onClick={onClose}>Cancel</button>
                    <button type="submit" className="form-button" id="create-assessment-submit">Create</button>
                </div>
            </form>
        </div>
        </>
    )
}

export const CreateNewAssignment = ( { isOpen, onClose, running_course_id, reloadTable } ) => {
    const [createAssignmentFormData, setCreateAssignmentFormData] = useState({
        running_course_id: running_course_id,
        assignment_title: null,
        assignments_description: null,
    });

    const { showToast } = useToast();

    const handleTitleChange = (e) => {
        setCreateAssignmentFormData({
            ...createAssignmentFormData,
            assignment_title: e.target.value,
        });
    }

    const handleDescriptionChange = (e) => {
        setCreateAssignmentFormData({
            ...createAssignmentFormData,
            assignments_description: e.target.value,
        });
    }

    // Handle Submit - Backend
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Step 1: Insert new assessment record
            const assignmentResponse = await window.electronAPI.insertNewRow('COURSE_ASSIGNMENT_T', createAssignmentFormData);
            
            if (!assignmentResponse.success) {
                console.log(assignmentResponse.error);
                showToast("Failed to create assignment record", "error");
                return;
            }

            const assignmentId = assignmentResponse.result[0].assignment_id;
            
            // Step 2: Get intake_id from running_course_id
            const runningCourse = await window.electronAPI.getRowById('RUNNING_COURSE_T', 'running_course_id', running_course_id);
            
            if (!runningCourse.result) {
                showToast("Failed to get course information", "error");
                return;
            }

            const intakeId = runningCourse.result.intake_id;

            // Step 3: Fetch all students from USER_T based on student_intake_id
            const studentsResponse = await window.electronAPI.conditionalFetchRow('USER_T', 'student_intake_id', intakeId, "*");
            
            if (!studentsResponse.success) {
                showToast("Failed to fetch students", "error");
                return;
            }

            const students = studentsResponse.result || [];

            if (students.length === 0) {
                showToast("No students found for this intake", "warning");
                // Still proceed as assessment record is created
            } else {
                // Step 4: Insert all students into STUDENT_COURSE_ASSESSMENT_T
                const studentAssignmentPromises = students.map(student => {
                    const studentAssignmentData = {
                        assignment_id: assignmentId,
                        student_number: student.user_id,
                    };
                    return window.electronAPI.insertNewRow('STUDENT_COURSE_ASSIGNMENT_T', studentAssignmentData);
                });

                // Wait for all student assessment records to be inserted
                const results = await Promise.allSettled(studentAssignmentPromises);
                
                // Check if any insertions failed
                const failedInsertions = results.filter(result =>
                    result.status === 'rejected' || !result.value?.success
                );

                if (failedInsertions.length > 0) {
                    console.error('Failed insertions:', failedInsertions);
                    showToast(`Failed to create ${failedInsertions.length} student assessment records`, "error");
                }
            }

            onClose();
            if (reloadTable) {
                reloadTable();
            }

            showToast("Assignment created successfully", "success");
            return { success: true, assignmentId };

        } catch (error) {
            console.error("Error creating assignment:", error);
            showToast("Unexpected error occurred while creating assignment", "error");
            return { success: false, error };
        }
    }

    if (!isOpen) return null; // If isOpen is false, don't render the form

    return (
        <>
        <div id="overlay">
            <form className="form request-class-pop-up" onSubmit={handleSubmit}>
                <p className="form-heading">New Assignment</p>
                <div>
                    <div>
                        <label htmlFor="assignment-title">Title</label>
                        <input name="assignment-title" id="assignment-title" style={{ cursor: 'default'}} onChange={handleTitleChange} autoFocus></input>
                    </div>
                    <div>
                        <label htmlFor="description">Description</label>
                        <textarea name="description" id="description" style={{ resize: 'none', height: '100px' }} placeholder='Type...' onChange={handleDescriptionChange}></textarea>
                    </div>
                </div>
                <div className="button">
                    <button type="button" className="form-button" id="create-assignment-cancel" onClick={onClose}>Cancel</button>
                    <button type="submit" className="form-button" id="create-assignment-submit">Create</button>
                </div>
            </form>
        </div>
        </>
    )
}

export const CreateNewExam = ( { isOpen, onClose, running_course_id, reloadTable } ) => {
    const [createExamFormData, setCreateExamFormData] = useState({
        running_course_id: running_course_id,
        exam_details: null,
        exams_description: null,
    });

    const { showToast } = useToast();

    const handleTitleChange = (e) => {
        setCreateExamFormData({
            ...createExamFormData,
            exam_details: e.target.value,
        });
    }

    const handleDescriptionChange = (e) => {
        setCreateExamFormData({
            ...createExamFormData,
            exams_description: e.target.value,
        });
    }

    // Handle Submit - Backend
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Step 1: Insert new assessment record
            const examResponse = await window.electronAPI.insertNewRow('COURSE_EXAM_T', createExamFormData);
            
            if (!examResponse.success) {
                showToast("Failed to create exam record", "error");
                return;
            }

            const examId = examResponse.result[0].exam_id;
            
            // Step 2: Get intake_id from running_course_id
            const runningCourse = await window.electronAPI.getRowById('RUNNING_COURSE_T', 'running_course_id', running_course_id);
            
            if (!runningCourse.result) {
                showToast("Failed to get course information", "error");
                return;
            }

            const intakeId = runningCourse.result.intake_id;

            // Step 3: Fetch all students from USER_T based on student_intake_id
            const studentsResponse = await window.electronAPI.conditionalFetchRow('USER_T', 'student_intake_id', intakeId, "*");
            
            if (!studentsResponse.success) {
                showToast("Failed to fetch students", "error");
                return;
            }

            const students = studentsResponse.result || [];

            if (students.length === 0) {
                showToast("No students found for this intake", "warning");
                // Still proceed as assessment record is created
            } else {
                // Step 4: Insert all students into STUDENT_COURSE_ASSESSMENT_T
                const studentExamPromises = students.map(student => {
                    const studentExamData = {
                        exam_id: examId,
                        student_number: student.user_id,
                    };
                    return window.electronAPI.insertNewRow('STUDENT_COURSE_EXAM_T', studentExamData);
                });

                // Wait for all student assessment records to be inserted
                const results = await Promise.allSettled(studentExamPromises);
                
                // Check if any insertions failed
                const failedInsertions = results.filter(result =>
                    result.status === 'rejected' || !result.value?.success
                );

                if (failedInsertions.length > 0) {
                    console.error('Failed insertions:', failedInsertions);
                    showToast(`Failed to create ${failedInsertions.length} student exam records`, "error");
                }
            }

            onClose();
            if (reloadTable) {
                reloadTable();
            }

            showToast("Exam created successfully", "success");
            return { success: true, examId };

        } catch (error) {
            console.error("Error creating exam:", error);
            showToast("Unexpected error occurred while creating exam", "error");
            return { success: false, error };
        }
    }

    if (!isOpen) return null; // If isOpen is false, don't render the form

    return (
        <>
        <div id="overlay">
            <form className="form request-class-pop-up" onSubmit={handleSubmit}>
                <p className="form-heading">New Examination</p>
                <div>
                    <div>
                        <label htmlFor="exam-title">Title</label>
                        <input name="exam-title" id="exam-title" style={{ cursor: 'default'}} onChange={handleTitleChange} autoFocus></input>
                    </div>
                    <div>
                        <label htmlFor="description">Description</label>
                        <textarea name="description" id="description" style={{ resize: 'none', height: '100px' }} placeholder='Type...' onChange={handleDescriptionChange}></textarea>
                    </div>
                </div>
                <div className="button">
                    <button type="button" className="form-button" id="create-exam-cancel" onClick={onClose}>Cancel</button>
                    <button type="submit" className="form-button" id="create-exam-submit">Create</button>
                </div>
            </form>
        </div>
        </>
    )
}

export const DeleteAssessment = ( { showDeleteConfirm, setShowDeleteConfirm, isOpen, onClose, running_course_id, reloadTable } ) => {

    const { showToast } = useToast();
    const handleDeleteAssessment = async (assessmentId) => {
        try {
            // Delete the assessment itself
            console.log("nehhh", assessmentId);
            const deleteAssessment = await window.electronAPI.deleteRow(
                'COURSE_ASSESSMENT_T',
                {'assessment_id': assessmentId}
            );

            if (deleteAssessment.result.success) {
                showToast("Assessment deleted successfully", "success");
                if (Array.isArray(reloadTable)) {
                    for (const func of reloadTable) {
                        if (typeof func === 'function') {
                            func();
                        }
                    }
                }
            } else {
                showToast(deleteAssessment.result.error || "Failed to delete assessment", "error");
            }
        } catch (error) {
            console.error("Error deleting assessment:", error);
            showToast("Unexpected error occurred", "error");
        }
    };

    const handleDeleteAssignment = async (assignmentId) => {
        try {
            // Delete the assignment itself
            const deleteAssignment = await window.electronAPI.deleteRow(
                'COURSE_ASSIGNMENT_T',
                {'assignment_id': assignmentId}
            );

            if (deleteAssignment.success) {
                for (const reload of reloadTable) {
                    reload();
                }
                showToast("Assignment deleted successfully", "success");
            } else {
                showToast(deleteAssignment.error || "Failed to delete assignment", "error");
            }
        } catch (error) {
            console.error("Error deleting assignment:", error);
            showToast("Unexpected error occurred", "error");
        }
    };

    const handleDeleteExam = async (examId) => {
        try {
            // Delete the exam itself
            const deleteExam = await window.electronAPI.deleteRow(
                'COURSE_EXAM_T',
                {'exam_id': examId}
            );

            if (deleteExam.success) {
                for (const reload of reloadTable) {
                    reload();
                }
                showToast("Exam deleted successfully", "success");
            } else {
                showToast(deleteExam.error || "Failed to delete exam", "error");
            }
        } catch (error) {
            console.error("Error deleting exam:", error);
            showToast("Unexpected error occurred", "error");
        }
    };

    const handleConfirmDelete = () => {
        const { item, type } = showDeleteConfirm;
        
        switch (type) {
            case 'assessment':
                handleDeleteAssessment(item.assessment_id);
                break;
            case 'assignment':
                handleDeleteAssignment(item.assignment_id);
                break;
            case 'exam':
                handleDeleteExam(item.exam_id);
                break;
            default:
                break;
        }
        
        setShowDeleteConfirm(null);
    };

    return (
        <>
        <div className="delete-confirmation-overlay">
            <div className="delete-confirmation-modal">
                <div className="delete-confirmation-header">
                    <h3>Confirm Delete</h3>
                </div>
                <div className="delete-confirmation-body">
                    <p>Are you sure you want to delete this {showDeleteConfirm.type}?</p>
                    <p className="delete-confirmation-item-name">
                        "{showDeleteConfirm.item.assessment_details ||
                        showDeleteConfirm.item.assignment_title ||
                        showDeleteConfirm.item.exam_details || 'Item'}"
                    </p>
                    <p className="delete-confirmation-warning">This action cannot be undone.</p>
                </div>
                <div className="delete-confirmation-actions">
                    <button
                        className="delete-confirmation-cancel"
                        onClick={() => setShowDeleteConfirm(null)}
                    >
                        Cancel
                    </button>
                    <button
                        className="delete-confirmation-confirm"
                        onClick={handleConfirmDelete}
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
        </>
    )
}

export const SetDeadlineModal = ({ showDeadlineModal, setShowDeadlineModal, reloadTable }) => {
    const [deadlineData, setDeadlineData] = useState({
        deadline_date: null,
        deadline_time: null
    });

    const [datePickerOpen, setDatePickerOpen] = useState(false);
    const datePickerRef = useRef(null);

    const { showToast } = useToast();

    const handleDateChange = (newValue) => {
        setDeadlineData({
            ...deadlineData,
            deadline_date: newValue,
        });
    };

    const handleTimeChange = (newValue) => {
        setDeadlineData({
            ...deadlineData,
            deadline_time: newValue,
        });
    };

    const handleSetDeadline = async () => {
        const { item, type } = showDeadlineModal;
        
        if (!deadlineData.deadline_date) {
            showToast("Please select a deadline date", "error");
            return;
        }

        try {
            let tableName = '';
            let idField = '';
            let itemId = '';
            let gradingDueDateField = '';

            // Determine table, ID, and grading due date field based on type
            switch (type) {
                case 'assessment':
                    tableName = 'COURSE_ASSESSMENT_T';
                    idField = 'assessment_id';
                    itemId = item.assessment_id;
                    gradingDueDateField = 'assessment_grading_due_date_time';
                    break;
                case 'assignment':
                    tableName = 'COURSE_ASSIGNMENT_T';
                    idField = 'assignment_id';
                    itemId = item.assignment_id;
                    gradingDueDateField = 'assignment_grading_due_date_time';
                    break;
                case 'exam':
                    tableName = 'COURSE_EXAM_T';
                    idField = 'exam_id';
                    itemId = item.exam_id;
                    gradingDueDateField = 'exam_grading_due_date_time';
                    break;
                default:
                    showToast("Invalid assessment type", "error");
                    return;
            }

            // Combine date and time for deadline
            let deadlineDateTime;
            if (deadlineData.deadline_date) {
                if (deadlineData.deadline_time) {
                    // Combine date and time
                    const combinedDateTime = deadlineData.deadline_date
                        .hour(deadlineData.deadline_time.hour())
                        .minute(deadlineData.deadline_time.minute())
                        .second(0);
                    deadlineDateTime = combinedDateTime.format('YYYY-MM-DD HH:mm:ss');
                } else {
                    deadlineDateTime = deadlineData.deadline_date.format('YYYY-MM-DD');
                }
            }

            const updateResponse = await window.electronAPI.updateRow(
                tableName,
                gradingDueDateField,
                deadlineDateTime,
                idField,
                itemId
            )

            if (updateResponse.success) {
                showToast(`Grading deadline set successfully for ${type}`, "success");
                
                // Reload the tables
                if (Array.isArray(reloadTable)) {
                    for (const func of reloadTable) {
                        if (typeof func === 'function') {
                            func();
                        }
                    }
                }
                
                setShowDeadlineModal(null);
            } else {
                showToast(updateResponse.error || "Failed to set grading deadline", "error");
            }

        } catch (error) {
            console.error("Error setting grading deadline:", error);
            showToast("Unexpected error occurred while setting grading deadline", "error");
        }
    };

    const formatItemTitle = () => {
        const { item, type } = showDeadlineModal;
        switch (type) {
            case 'assessment':
                return item.assessment_details || 'Assessment';
            case 'assignment':
                return item.assignment_title || 'Assignment';
            case 'exam':
                return item.exam_details || 'Exam';
            default:
                return 'Item';
        }
    };

    return (
        <>
        <div className="delete-confirmation-overlay">
            <div className="delete-confirmation-modal" style={{ maxWidth: '500px', minHeight: '400px' }}>
                <div className="delete-confirmation-header">
                    <h3>Set Grading Deadline</h3>
                </div>
                <div className="delete-confirmation-body" style={{ padding: '20px', textAlign: 'left' }}>
                    <p style={{ marginBottom: '15px', fontWeight: '500' }}>
                        Setting grading deadline for: <strong>{formatItemTitle()}</strong>
                    </p>
                    
                    <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                            Grading Deadline Date *
                        </label>
                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                            <DesktopDatePicker
                                ref={datePickerRef}
                                open={datePickerOpen}
                                onOpen={() => setDatePickerOpen(true)}
                                onClose={() => setDatePickerOpen(false)}
                                format="DD MMMM YYYY"
                                inputFormat="DD MMMM YYYY"
                                value={deadlineData.deadline_date || null}
                                onChange={handleDateChange}
                                slots={{
                                    openPickerIcon: () => null,
                                }}
                                slotProps={{
                                    textField: {
                                        className: 'custom-datepicker',
                                        readOnly: false,
                                        onClick: () => {
                                            setDatePickerOpen(true);
                                        },
                                        placeholder: "Select date"
                                    },
                                }}
                                sx={{
                                    width: '100%',
                                    '& .MuiInputBase-root': {
                                        fontSize: '14px'
                                    }
                                }}
                            />
                        </LocalizationProvider>
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                            Grading Deadline Time (Optional)
                        </label>
                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                            <TimePicker
                                ampm={true}
                                localeText={{
                                    timePickerToolbarTitle: 'Select time',
                                }}
                                value={deadlineData.deadline_time}
                                onChange={handleTimeChange}
                                slots={{
                                    openPickerIcon: () => null,
                                }}
                                slotProps={{
                                    textField: {
                                        className: 'custom-timepicker',
                                        readOnly: false,
                                    },
                                }}
                                sx={{
                                    width: '100%',
                                    '& .MuiInputBase-root': {
                                        fontSize: '14px'
                                    }
                                }}
                            />
                        </LocalizationProvider>
                    </div>
                </div>
                <div className="delete-confirmation-actions">
                    <button
                        className="delete-confirmation-cancel"
                        onClick={() => setShowDeadlineModal(null)}
                    >
                        Cancel
                    </button>
                    <button
                        className="delete-confirmation-confirm"
                        onClick={handleSetDeadline}
                        style={{ backgroundColor: '#007bff', color: 'white' }}
                    >
                        Set
                    </button>
                </div>
            </div>
        </div>
        </>
    );
};