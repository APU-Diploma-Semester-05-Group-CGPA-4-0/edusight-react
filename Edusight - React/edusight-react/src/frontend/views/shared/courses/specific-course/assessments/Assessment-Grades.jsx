import { NavLink, useLocation } from 'react-router-dom';
import { useEffect, useState, useMemo, useRef } from 'react';
import Papa from 'papaparse';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification.jsx';
import { capitalizeWords } from '../../../../../../backend/utils/utils';
import '../../../../../assets/css/shared/courses/specific-courses/assessments/assessment-grades.css';
// import profile from '../../../../../assets/png/default_profile.png';

export default function AssessmentGrades({ role }) {
    const [profile, setDefaultProfile] = useState('');
            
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

    const location = useLocation();
    const { assessmentData, type } = location.state || {};

    const [description, setDescription] = useState(null);
    const [studentGradeList, setStudentGradeList] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIntake, setSelectedIntake] = useState('all-intake');
    const [loading, setLoading] = useState(false);
    const [editingStudent, setEditingStudent] = useState(null);
    const [editingGrade, setEditingGrade] = useState('');
    const [updateLoading, setUpdateLoading] = useState(null);
    const [isUpdateMode, setIsUpdateMode] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [importResults, setImportResults] = useState(null);
    const [intakeOptions, setIntakeOptions] = useState([]);

    // New states for description editing
    const [editingDescription, setEditingDescription] = useState(false);
    const [editingDescriptionText, setEditingDescriptionText] = useState('');
    const [updateDescriptionLoading, setUpdateDescriptionLoading] = useState(false);
    
    const fileInputRef = useRef(null);
    const { showToast } = useToast();

    const inputRef = useRef(null);
    const descriptionInputRef = useRef(null); // New ref for description input

    // Get current description based on type
    const getCurrentDescription = () => {
        if (description !== null) {
            return description;
        }
        
        // Fallback to assessmentData
        return assessmentData?.assessments_description ||
            assessmentData?.assignments_description ||
            assessmentData?.exams_description || '';
    };

    // Handle description edit click
    const handleDescriptionEditClick = () => {
        if (role !== 'lecturer') return;
        
        setEditingDescription(true);
        setEditingDescriptionText(getCurrentDescription());
        
        // Focus input after state update
        setTimeout(() => {
            if (descriptionInputRef.current) {
                descriptionInputRef.current.focus();
                descriptionInputRef.current.select();
            }
        }, 0);
    };

    // Handle description input change
    const handleDescriptionChange = (e) => {
        setEditingDescriptionText(e.target.value);
        autoResizeTextarea(e.target);
    };

    // Handle description key press
    const handleDescriptionKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleDescriptionSave();
        } else if (e.key === 'Escape') {
            handleDescriptionCancel();
        }
    };

    // Save description
    const handleDescriptionSave = async () => {
        if (updateDescriptionLoading) return;
        
        setUpdateDescriptionLoading(true);
        
        try {
            let tableName = '';
            let descriptionField = '';
            let primaryKeyField = '';
            let recordId = '';
            
            // Determine table and fields based on assessment type
            if (type === 'assessment' || assessmentData.assessment_id) {
                tableName = 'COURSE_ASSESSMENT_T';
                descriptionField = 'assessments_description';
                primaryKeyField = 'assessment_id';
                recordId = assessmentData.assessment_id;
            } else if (type === 'assignment' || assessmentData.assignment_id) {
                tableName = 'COURSE_ASSIGNMENT_T';
                descriptionField = 'assignments_description';
                primaryKeyField = 'assignment_id';
                recordId = assessmentData.assignment_id;
            } else if (type === 'exam' || assessmentData.exam_id) {
                tableName = 'COURSE_EXAM_T';
                descriptionField = 'exams_description';
                primaryKeyField = 'exam_id';
                recordId = assessmentData.exam_id;
            }
            
            if (!recordId) {
                throw new Error('Record ID not found');
            }
            
            console.log('Updating description with:', {
                table: tableName,
                descriptionField,
                description: editingDescriptionText,
                primaryKeyField,
                recordId
            });
            
            // Update description in database
            const result = await window.electronAPI.updateRow(
                tableName,
                descriptionField,
                editingDescriptionText,
                primaryKeyField,
                recordId
            );
            
            console.log('Description update result:', result);
            
            if (result && result.success) {
                // Update the local description state
                setDescription(editingDescriptionText);
                
                // Also update the assessmentData object if you're using it elsewhere
                // Create a new object to trigger re-renders
                const updatedAssessmentData = { ...assessmentData };
                if (type === 'assessment' || assessmentData.assessment_id) {
                    updatedAssessmentData.assessments_description = editingDescriptionText;
                } else if (type === 'assignment' || assessmentData.assignment_id) {
                    updatedAssessmentData.assignments_description = editingDescriptionText;
                } else if (type === 'exam' || assessmentData.exam_id) {
                    updatedAssessmentData.exams_description = editingDescriptionText;
                }
                
                // If you need to update the assessmentData state, you might need to:
                // 1. Pass a callback from parent component to update it there, OR
                // 2. Use React Router's location.state replacement (more complex)
                
                showToast('Description updated successfully', 'success');
                console.log('Description updated successfully');
            } else {
                console.error('Failed to update description:', result?.error || 'Unknown error');
                showToast('Failed to update description. Please try again.', 'error');
            }
            
        } catch (error) {
            console.error('Error updating description:', error);
            showToast('Error updating description. Please try again.', 'error');
        } finally {
            setUpdateDescriptionLoading(false);
            setEditingDescription(false);
            setEditingDescriptionText('');
        }
    };

    // Cancel description editing
    const handleDescriptionCancel = () => {
        setEditingDescription(false);
        setEditingDescriptionText('');
    };

    // Handle description blur (save when clicking outside)
    const handleDescriptionBlur = () => {
        // Small delay to allow other click events to register
        setTimeout(() => {
            if (editingDescription) {
                handleDescriptionSave();
            }
        }, 100);
    };

    // Get grading due date based on type
    const getGradingDueDate = () => {
        let dueDateField = '';
        
        if (type === 'assessment' || assessmentData?.assessment_id) {
            dueDateField = assessmentData?.assessment_grading_due_date_time;
        } else if (type === 'assignment' || assessmentData?.assignment_id) {
            dueDateField = assessmentData?.assignment_grading_due_date_time;
        } else if (type === 'exam' || assessmentData?.exam_id) {
            dueDateField = assessmentData?.exam_grading_due_date_time;
        }
        
        if (!dueDateField) return null;
        
        try {
            const date = new Date(dueDateField);
            if (isNaN(date.getTime())) return null;
            
            const options = {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            };
            
            return date.toLocaleDateString('en-US', options);
        } catch (error) {
            console.error('Error formatting due date:', error);
            return null;
        }
    };

    // Calculate statistics
    const calculateStats = () => {
        const total = studentGradeList.length;
        const graded = studentGradeList.filter(student => 
            student.grade !== null && student.grade !== undefined && student.grade !== ''
        ).length;
        const notGraded = total - graded;
        
        const validGrades = studentGradeList.filter(student => 
            student.grade !== null && student.grade !== undefined && student.grade !== '' && !isNaN(student.grade)
        );
        
        const averageGrade = validGrades.length > 0
            ? (validGrades.reduce((sum, student) => sum + parseFloat(student.grade), 0) / validGrades.length).toFixed(1)
            : 0;

        return { total, graded, notGraded, averageGrade };
    };

    // Toggle update mode
    const handleUpdateModeToggle = () => {
        setIsUpdateMode(true);
    };

    // Handle cancel edit mode
    const handleCancelEdit = () => {
        setIsUpdateMode(false);
        setEditingStudent(null);
        setEditingGrade('');
    };

    // Update grade in database
    const updateGrade = async (studentId, newGrade, assessmentType) => {
        setUpdateLoading(studentId);
        try {
            let tableName = '';
            let gradeField = 'grade';
            let primaryKeyField = '';

            // Determine table, field, and primary key based on assessment type
            if (assessmentType === 'assessment' || assessmentData.assessment_id) {
                tableName = 'STUDENT_COURSE_ASSESSMENT_T';
                gradeField = 'student_assessment_marks';
                primaryKeyField = 'student_assessment_id';
            } else if (assessmentType === 'assignment' || assessmentData.assignment_id) {
                tableName = 'STUDENT_COURSE_ASSIGNMENT_T';
                gradeField = 'student_assignment_marks';
                primaryKeyField = 'student_assignment_id';
            } else if (assessmentType === 'exam' || assessmentData.exam_id) {
                tableName = 'STUDENT_COURSE_EXAM_T';
                gradeField = 'student_exam_marks';
                primaryKeyField = 'student_exam_id';
            }

            // Find the specific record to get its primary key
            const currentStudent = studentGradeList.find(student => student.student_number === studentId);
            
            if (!currentStudent) {
                throw new Error('Student record not found');
            }

            // The primary key should be available in the student record
            const recordId = currentStudent[primaryKeyField];
            
            if (!recordId) {
                throw new Error(`Primary key ${primaryKeyField} not found in student record`);
            }

            console.log('Updating with:', {
                table: tableName,
                gradeField,
                newGrade,
                primaryKeyField,
                recordId
            });

            // Use the primary key to update the record
            const updateResult = await window.electronAPI.updateRow(
                tableName,
                gradeField,
                newGrade,
                primaryKeyField,
                recordId
            );

            console.log('Update result:', updateResult);

            if (updateResult && updateResult.success) {
                // Update local state
                setStudentGradeList(prevList => 
                    prevList.map(student => 
                        student.student_number === studentId 
                            ? { ...student, grade: newGrade }
                            : student
                    )
                );
                console.log('Grade updated successfully');
            } else {
                console.error('Failed to update grade:', updateResult?.error || 'Unknown error');
                alert('Failed to update grade. Please try again.');
            }

        } catch (error) {
            console.error('Error updating grade:', error);
            alert('Error updating grade. Please try again.');
        } finally {
            setUpdateLoading(null);
        }
    };

    // Handle click on grade to start editing
    const handleGradeClick = (student) => {
        if (role !== 'lecturer' || !isUpdateMode) return;
        
        setEditingStudent(student.student_number);
        setEditingGrade(student.grade || '');
        
        // Focus input after state update
        setTimeout(() => {
            if (inputRef.current) {
                inputRef.current.focus();
                inputRef.current.select();
            }
        }, 0);
    };

    // Handle grade input change
    const handleGradeChange = (e) => {
        let value = e.target.value;
        
        // Allow only numbers and decimal point
        if (value === '' || /^\d*\.?\d*$/.test(value)) {
            setEditingGrade(value);
        }
    };

    // Handle Enter key press to save grade
    const handleGradeKeyPress = (e, student) => {
        if (e.key === 'Enter') {
            handleGradeSave(student);
        } else if (e.key === 'Escape') {
            handleGradeCancel();
        }
    };

    // Save the edited grade
    const handleGradeSave = async (student) => {
        const numericGrade = parseFloat(editingGrade);
        
        // Validate grade (0-100)
        if (editingGrade !== '' && (isNaN(numericGrade) || numericGrade < 0 || numericGrade > 100)) {
            alert('Please enter a valid grade between 0 and 100');
            return;
        }

        const gradeToSave = editingGrade === '' ? null : numericGrade;
        
        await updateGrade(student.student_number, gradeToSave, type);
        
        setEditingStudent(null);
        setEditingGrade('');
    };

    // Cancel editing
    const handleGradeCancel = () => {
        setEditingStudent(null);
        setEditingGrade('');
    };

    // Handle click outside to save
    const handleGradeBlur = (student) => {
        // Small delay to allow other click events to register
        setTimeout(() => {
            if (editingStudent === student.student_number) {
                handleGradeSave(student);
            }
        }, 100);
    };

    // ... [Keep all the existing fetch functions and CSV handling functions - they remain unchanged] ...

    const fetchStudentAssessmentGrades = async (assessmentId) => {
        setLoading(true);
        try {
            const assessmentRows = await window.electronAPI.conditionalFetchRow(
                'STUDENT_COURSE_ASSESSMENT_T',
                'assessment_id',
                assessmentId,
                '*'
            );

            console.log('Raw assessmentRows:', assessmentRows);

            if (!assessmentRows || !assessmentRows.result) {
                setStudentGradeList([]);
                return;
            }

            let assessmentData = [];
            if (Array.isArray(assessmentRows.result)) {
                assessmentData = assessmentRows.result;
            } else if (assessmentRows.result && typeof assessmentRows.result === 'object') {
                assessmentData = [assessmentRows.result];
            }

            if (assessmentData.length === 0) {
                setStudentGradeList([]);
                return;
            }

            const enrichedAssessment = await Promise.all(
                assessmentData.map(async (record) => {
                    const userResult = await window.electronAPI.conditionalFetchRow(
                        'USER_T',
                        'user_id',
                        record.student_number,
                        '*'
                    );

                    let user_full_name = 'Unknown';
                    let student_intake_id = 'N/A';

                    if (userResult && userResult.result) {
                        const userInfo = Array.isArray(userResult.result) 
                            ? userResult.result[0] 
                            : userResult.result;
                        
                        user_full_name = userInfo.user_full_name || 'Unknown';
                        student_intake_id = userInfo.student_intake_id || 'N/A';
                    }

                    console.log('Assessment record:', record);

                    return {
                        ...record,
                        user_full_name,
                        student_intake_id,
                        grade: record.student_assessment_marks || record.grade || record.score || record.marks || null,
                    };
                })
            );

            enrichedAssessment.sort((a, b) =>
                a.user_full_name.toLowerCase().localeCompare(b.user_full_name.toLowerCase())
            );

            setStudentGradeList(enrichedAssessment);

        } catch (error) {
            console.error("Error fetching student assessment:", error);
            setStudentGradeList([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchStudentAssignmentGrades = async (assignmentId) => {
        setLoading(true);
        try {
            const assignmentRows = await window.electronAPI.conditionalFetchRow(
                'STUDENT_COURSE_ASSIGNMENT_T',
                'assignment_id',
                assignmentId,
                '*'
            );

            if (!assignmentRows || !assignmentRows.result) {
                setStudentGradeList([]);
                return;
            }

            let assignmentData = [];
            if (Array.isArray(assignmentRows.result)) {
                assignmentData = assignmentRows.result;
            } else if (assignmentRows.result && typeof assignmentRows.result === 'object') {
                assignmentData = [assignmentRows.result];
            }

            if (assignmentData.length === 0) {
                setStudentGradeList([]);
                return;
            }

            const enrichedAssignment = await Promise.all(
                assignmentData.map(async (record) => {
                    const userResult = await window.electronAPI.conditionalFetchRow(
                        'USER_T',
                        'user_id',
                        record.student_number,
                        '*'
                    );

                    let user_full_name = 'Unknown';
                    let student_intake_id = 'N/A';

                    if (userResult && userResult.result) {
                        const userInfo = Array.isArray(userResult.result) 
                            ? userResult.result[0] 
                            : userResult.result;
                        
                        user_full_name = userInfo.user_full_name || 'Unknown';
                        student_intake_id = userInfo.student_intake_id || 'N/A';
                    }

                    console.log('Assignment record:', record);

                    return {
                        ...record,
                        user_full_name,
                        student_intake_id,
                        grade: record.student_assignment_marks || record.grade || record.score || record.marks || null,
                    };
                })
            );

            enrichedAssignment.sort((a, b) =>
                a.user_full_name.toLowerCase().localeCompare(b.user_full_name.toLowerCase())
            );

            setStudentGradeList(enrichedAssignment);

        } catch (error) {
            console.error("Error fetching student assignment:", error);
            setStudentGradeList([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchStudentExamGrades = async (examId) => {
        setLoading(true);
        try {
            const examRows = await window.electronAPI.conditionalFetchRow(
                'STUDENT_COURSE_EXAM_T',
                'exam_id',
                examId,
                '*'
            );

            if (!examRows || !examRows.result) {
                setStudentGradeList([]);
                return;
            }

            let examData = [];
            if (Array.isArray(examRows.result)) {
                examData = examRows.result;
            } else if (examRows.result && typeof examRows.result === 'object') {
                examData = [examRows.result];
            }

            if (examData.length === 0) {
                setStudentGradeList([]);
                return;
            }

            const enrichedExam = await Promise.all(
                examData.map(async (record) => {
                    const userResult = await window.electronAPI.conditionalFetchRow(
                        'USER_T',
                        'user_id',
                        record.student_number,
                        '*'
                    );

                    let user_full_name = 'Unknown';
                    let student_intake_id = 'N/A';

                    if (userResult && userResult.result) {
                        const userInfo = Array.isArray(userResult.result)
                            ? userResult.result[0]
                            : userResult.result;
                        
                        user_full_name = userInfo.user_full_name || 'Unknown';
                        student_intake_id = userInfo.student_intake_id || 'N/A';
                    }

                    console.log('Exam record:', record);

                    return {
                        ...record,
                        user_full_name,
                        student_intake_id,
                        grade: record.student_exam_marks || record.grade || record.score || record.marks || null,
                    };
                })
            );

            enrichedExam.sort((a, b) =>
                a.user_full_name.toLowerCase().localeCompare(b.user_full_name.toLowerCase())
            );

            setStudentGradeList(enrichedExam);

        } catch (error) {
            console.error("Error fetching student exam:", error);
            setStudentGradeList([]);
        } finally {
            setLoading(false);
        }
    };

    // Handle CSV Import
    const handleImportCSV = () => {
        console.log('Import CSV button clicked');
        
        // Create a file input element
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.csv';
        fileInput.style.display = 'none';
        
        fileInput.onchange = async (event) => {
            console.log('File input changed:', event);
            const file = event.target.files[0];
            console.log('Selected file:', file);
            
            if (!file) {
                console.log('No file selected');
                return;
            }
            
            console.log('Starting import process for file:', file.name);
            setIsImporting(true);
            
            try {
                // Parse CSV file
                Papa.parse(file, {
                    header: true,
                    skipEmptyLines: true,
                    transformHeader: (header) => {
                        console.log('Processing header:', header);
                        return header.trim().toLowerCase();
                    },
                    complete: async (results) => {
                        console.log('CSV parsing complete:', results);
                        if (results.errors && results.errors.length > 0) {
                            console.error('CSV parsing errors:', results.errors);
                        }
                        await processCSVData(results.data);
                    },
                    error: (error) => {
                        console.error('CSV parsing error:', error);
                        showToast('Error parsing CSV file: ' + error.message, 'error');
                        setIsImporting(false);
                    }
                });
            } catch (error) {
                console.error('File reading error:', error);
                showToast('Error reading CSV file: ' + error.message, 'error');
                setIsImporting(false);
            }
        };
        
        fileInput.onerror = (error) => {
            console.error('File input error:', error);
            showToast('Error with file selection', 'error');
        };
        
        try {
            document.body.appendChild(fileInput);
            console.log('File input appended to body');
            fileInput.click();
            console.log('File input clicked');
            
            setTimeout(() => {
                if (document.body.contains(fileInput)) {
                    document.body.removeChild(fileInput);
                    console.log('File input removed from body');
                }
            }, 1000);
        } catch (error) {
            console.error('Error triggering file dialog:', error);
            showToast('Error opening file dialog', 'error');
            if (document.body.contains(fileInput)) {
                document.body.removeChild(fileInput);
            }
        }
    };

    // Handle Process CSV Data function
    const processCSVData = async (csvData) => {
        try {
            console.log('Processing CSV data:', csvData);
            console.log('Number of rows:', csvData.length);
            console.log('Current student list:', studentGradeList);
            
            if (!csvData || csvData.length === 0) {
                showToast('CSV file is empty or invalid', 'error');
                setIsImporting(false);
                return;
            }
            
            // Log the first row to see the structure
            console.log('First CSV row:', csvData[0]);
            
            // Determine the expected grade field based on assessment type
            let expectedGradeField = '';
            if (type === 'assessment' || assessmentData.assessment_id) {
                expectedGradeField = 'student_assessment_marks';
            } else if (type === 'assignment' || assessmentData.assignment_id) {
                expectedGradeField = 'student_assignment_marks';
            } else if (type === 'exam' || assessmentData.exam_id) {
                expectedGradeField = 'student_exam_marks';
            }
            
            // Validate CSV structure
            const requiredFields = ['student_number', expectedGradeField];
            const csvHeaders = Object.keys(csvData[0] || {});
            console.log('CSV headers:', csvHeaders);
            console.log('Expected grade field:', expectedGradeField);
            
            const missingFields = requiredFields.filter(field => !csvHeaders.includes(field));
            
            if (missingFields.length > 0) {
                console.error('Missing fields:', missingFields);
                showToast(`Missing required columns: ${missingFields.join(', ')}. Found columns: ${csvHeaders.join(', ')}`, 'error');
                setIsImporting(false);
                return;
            }
            
            // Validate grade values
            const invalidRows = csvData.filter(row => {
                const grade = row[expectedGradeField]?.toString().trim();
                if (grade === '' || grade === null || grade === undefined) {
                    return false; // Allow empty grades (will be set to null)
                }
                const numericGrade = parseFloat(grade);
                console.log('Checking grade:', grade, 'numeric:', numericGrade, 'for row:', row);
                return isNaN(numericGrade) || numericGrade < 0 || numericGrade > 100;
            });
            
            if (invalidRows.length > 0) {
                console.error('Invalid rows:', invalidRows);
                showToast('Invalid grades found. Grades must be numbers between 0-100 or empty', 'error');
                setIsImporting(false);
                return;
            }
            
            // Get current student numbers for validation
            const currentStudentNumbers = studentGradeList.map(student => student.student_number);
            console.log('Current student numbers:', currentStudentNumbers);
            
            // Filter CSV data to only include students in current grade list
            const validUpdates = csvData.filter(row => {
                const studentNumber = row.student_number?.toString().trim();
                const isValid = studentNumber && currentStudentNumbers.includes(studentNumber);
                console.log(`Student ${studentNumber}: ${isValid ? 'valid' : 'not found'}`);
                return isValid;
            });
            
            console.log('Valid updates:', validUpdates);
            
            if (validUpdates.length === 0) {
                showToast('No matching student numbers found in current assessment', 'error');
                setIsImporting(false);
                return;
            }
            
            // Process updates with detailed logging
            let successCount = 0;
            let errorCount = 0;
            const errors = [];
            
            for (const row of validUpdates) {
                try {
                    const studentNumber = row.student_number.toString().trim();
                    const gradeValue = row[expectedGradeField]?.toString().trim();
                    
                    // Handle empty grades
                    const gradeToUpdate = (gradeValue === '' || gradeValue === null || gradeValue === undefined) 
                        ? null
                        : parseFloat(gradeValue);
                    
                    console.log(`Processing student ${studentNumber} with grade ${gradeToUpdate}`);
                    
                    // Find the student record
                    const studentRecord = studentGradeList.find(
                        student => student.student_number === studentNumber
                    );
                    
                    if (!studentRecord) {
                        console.error(`Student record not found for ${studentNumber}`);
                        errorCount++;
                        errors.push(`Student ${studentNumber}: not found in assessment`);
                        continue;
                    }
                    
                    console.log('Found student record:', studentRecord);
                    
                    // Determine the correct table and fields based on assessment type
                    let tableName = '';
                    let gradeField = '';
                    let primaryKeyField = '';
                    let recordId = '';
                    
                    if (type === 'assessment' || assessmentData.assessment_id) {
                        tableName = 'STUDENT_COURSE_ASSESSMENT_T';
                        gradeField = 'student_assessment_marks';
                        primaryKeyField = 'student_assessment_id';
                        recordId = studentRecord.student_assessment_id;
                    } else if (type === 'assignment' || assessmentData.assignment_id) {
                        tableName = 'STUDENT_COURSE_ASSIGNMENT_T';
                        gradeField = 'student_assignment_marks';
                        primaryKeyField = 'student_assignment_id';
                        recordId = studentRecord.student_assignment_id;
                    } else if (type === 'exam' || assessmentData.exam_id) {
                        tableName = 'STUDENT_COURSE_EXAM_T';
                        gradeField = 'student_exam_marks';
                        primaryKeyField = 'student_exam_id';
                        recordId = studentRecord.student_exam_id;
                    }
                    
                    if (!recordId) {
                        console.error(`Primary key ${primaryKeyField} not found for student ${studentNumber}`);
                        errorCount++;
                        errors.push(`Student ${studentNumber}: record ID not found`);
                        continue;
                    }
                    
                    console.log('Updating with:', {
                        table: tableName,
                        gradeField,
                        grade: gradeToUpdate,
                        primaryKeyField,
                        recordId
                    });
                    
                    // Update the grade in database
                    const result = await window.electronAPI.updateRow(
                        tableName,
                        gradeField,
                        gradeToUpdate,
                        primaryKeyField,
                        recordId
                    );
                    
                    console.log('Update result:', result);
                    
                    if (result && result.success) {
                        successCount++;
                        console.log(`Successfully updated ${studentNumber}`);
                    } else {
                        errorCount++;
                        errors.push(`Student ${studentNumber}: ${result?.error || 'Unknown error'}`);
                        console.error(`Failed to update ${studentNumber}:`, result?.error);
                    }
                    
                } catch (error) {
                    console.error(`Error processing student ${row.student_number}:`, error);
                    errorCount++;
                    errors.push(`Student ${row.student_number}: ${error.message}`);
                }
            }
            
            console.log(`Import complete: ${successCount} success, ${errorCount} errors`);
            
            // Set import results
            setImportResults({
                total: validUpdates.length,
                success: successCount,
                errors: errorCount,
                errorDetails: errors
            });
            
            // Refresh the grade data
            if (assessmentData.assessment_id) {
                await fetchStudentAssessmentGrades(assessmentData.assessment_id);
            } else if (assessmentData.assignment_id) {
                await fetchStudentAssignmentGrades(assessmentData.assignment_id);
            } else if (assessmentData.exam_id) {
                await fetchStudentExamGrades(assessmentData.exam_id);
            }
            
            // Show summary toast
            if (errorCount === 0) {
                showToast(`Successfully updated ${successCount} grade records`, 'success');
            } else {
                showToast(`Updated ${successCount} records, ${errorCount} errors occurred`, 'warning');
            }
            
        } catch (error) {
            console.error('Error processing CSV:', error);
            showToast('Error processing CSV data: ' + error.message, 'error');
        } finally {
            setIsImporting(false);
        }
    };

    // Handle CSV Download function
    const downloadCSVTemplate = () => {
        // Determine the correct grade field based on assessment type
        let gradeFieldName = '';
        if (type === 'assessment' || assessmentData.assessment_id) {
            gradeFieldName = 'student_assessment_marks';
        } else if (type === 'assignment' || assessmentData.assignment_id) {
            gradeFieldName = 'student_assignment_marks';
        } else if (type === 'exam' || assessmentData.exam_id) {
            gradeFieldName = 'student_exam_marks';
        }
        
        // Create sample data based on current grade list
        const sampleData = studentGradeList.slice(0, 3).map(student => {
            const templateRow = {
                student_number: student.student_number,
                student_name: student.user_full_name, // Optional field for reference
            };
            templateRow[gradeFieldName] = student.grade || '';
            return templateRow;
        });
        
        // Add some example rows if no data available
        if (sampleData.length === 0) {
            const exampleData = [
                { student_number: '12345', student_name: 'John Doe' },
                { student_number: '12346', student_name: 'Jane Smith' },
                { student_number: '12347', student_name: 'Bob Johnson' }
            ];
            
            exampleData.forEach((example, index) => {
                example[gradeFieldName] = index === 2 ? '' : (85 + index * 7).toString();
                sampleData.push(example);
            });
        }
        
        // Convert to CSV
        const csv = Papa.unparse(sampleData);
        
        // Download the file
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `${gradeFieldName}_template_${(assessmentData?.assessment_details || assessmentData?.assignment_title || assessmentData?.exam_details || 'assessment').replace(/\s+/g, '_')}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    useEffect(() => {
        if (assessmentData) {
            const initialDescription = assessmentData?.assessments_description ||
                                    assessmentData?.assignments_description ||
                                    assessmentData?.exams_description || '';
            setDescription(initialDescription);
        }
    }, [assessmentData]);

    useEffect(() => {
        if (editingDescription && descriptionInputRef.current) {
            setTimeout(() => {
                autoResizeTextarea(descriptionInputRef.current);
                descriptionInputRef.current.focus();
                descriptionInputRef.current.select();
            }, 0);
        }
    }, [editingDescription]);

    useEffect(() => {
        let filtered = studentGradeList;

        // Filter by search term
        if (searchTerm) {
            filtered = filtered.filter(student =>
                student.user_full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                student.student_intake_id.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Filter by intake
        if (selectedIntake !== 'all-intake') {
            filtered = filtered.filter(student =>
                student.student_intake_id === selectedIntake
            );
        }

        setFilteredStudents(filtered);
    }, [studentGradeList, searchTerm, selectedIntake]);

    // Fetch data when component mounts
    useEffect(() => {
        if (!assessmentData) return;

        if (assessmentData.assessment_id) {
            fetchStudentAssessmentGrades(assessmentData.assessment_id);
        } else if (assessmentData.assignment_id) {
            fetchStudentAssignmentGrades(assessmentData.assignment_id);
        } else if (assessmentData.exam_id) {
            fetchStudentExamGrades(assessmentData.exam_id);
        }
    }, [assessmentData]);

    // Format grade display
    const formatGrade = (grade) => {
        if (!grade || grade === '' || grade === null || grade === undefined) {
            return { text: 'Not Graded', color: '#dc3545' };
        }
        
        const numericGrade = parseFloat(grade);
        if (isNaN(numericGrade)) {
            return { text: 'Not Graded', color: '#dc3545' };
        }
        
        // Format as percentage
        const percentage = numericGrade > 1 ? numericGrade : numericGrade * 100;
        return {
            text: `${percentage.toFixed(percentage % 1 === 0 ? 0 : 2)}%`,
            color: percentage >= 50 ? '#28a745' : '#dc3545'
        };
    };

    const autoResizeTextarea = (textarea) => {
        if (!textarea) return;
        
        textarea.style.height = 'auto';
        textarea.style.height = Math.max(80, textarea.scrollHeight) + 'px';
        
        // Optional: Handle max height
        if (textarea.scrollHeight > 300) {
            textarea.style.height = '300px';
            textarea.style.overflowY = 'auto';
        } else {
            textarea.style.overflowY = 'hidden';
        }
    };

    // Render student grades function
    const renderStudentGrades = () => {
        if (loading) {
            return <div className="assessment-grades-loading">Loading students...</div>;
        }

        if (filteredStudents.length === 0) {
            return (
                <div className="assessment-grades-no-students">
                    {searchTerm || selectedIntake !== 'all-intake'
                        ? 'No students found matching your criteria.'
                        : 'No students enrolled in this assessment.'}
                </div>
            );
        }

        return filteredStudents.map((student, index) => {
            const gradeInfo = formatGrade(student.grade);
            const isEditing = editingStudent === student.student_number;
            const isUpdating = updateLoading === student.student_number;
            
            return (
                <div key={student.student_number || index} className="assessment-grades-student-item">
                    <img className="assessment-grades-student-profile" src={profile} alt="student-profile"/>
                    <div className="assessment-grades-student-name-intake">
                        <p className="assessment-grades-student-name">{student.user_full_name}</p>
                        <p className="assessment-grades-student-intake">{student.student_intake_id}</p>
                    </div>
                    <div className="assessment-grades-student-status">
                        {isEditing ? (
                            <input
                                ref={inputRef}
                                type="text"
                                value={editingGrade}
                                onChange={handleGradeChange}
                                onKeyDown={(e) => handleGradeKeyPress(e, student)}
                                onBlur={() => handleGradeBlur(student)}
                                placeholder="0-100"
                                className="assessment-grades-edit-input"
                            />
                        ) : (
                            <p
                                className={`assessment-grades-status-text ${
                                    role === 'lecturer' && isUpdateMode ? 'editable' : ''
                                } ${gradeInfo.color === '#28a745' ? 'grade-pass' :
                                    gradeInfo.color === '#dc3545' ? 'grade-fail' : ''}`}
                                onClick={() => handleGradeClick(student)}
                                title={(role === 'lecturer' && isUpdateMode) ? 'Click to edit grade' : ''}
                            >
                                {isUpdating ? 'Saving...' : gradeInfo.text}
                            </p>
                        )}
                    </div>
                </div>
            );
        });
    };

    const stats = calculateStats();

    const fetchIntakeOptions = async () => {
        try {
            const uniqueIntakes = [...new Set(studentGradeList.map(student => student.student_intake_id))];
            setIntakeOptions(uniqueIntakes.filter(intake => intake && intake !== 'N/A'));
        } catch (error) {
            console.error('Failed to fetch intake options:', error);
            setIntakeOptions([]);
        }
    };
    
    useEffect(() => {
        if (studentGradeList.length > 0) {
            fetchIntakeOptions();
        }
    }, [studentGradeList]);

    useEffect(() => {
        let filtered = studentGradeList;

        if (searchTerm) {
            filtered = filtered.filter(student =>
                student.user_full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                student.student_intake_id.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (selectedIntake !== 'all-intake') {
            filtered = filtered.filter(student =>
                student.student_intake_id === selectedIntake
            );
        }

        setFilteredStudents(filtered);
    }, [studentGradeList, searchTerm, selectedIntake]);

    return (
        <>
            <div className="assessment-grades-container">
                <div className="assessment-grades-header-container">
                    <div className="assessment-grades-header-navigation">
                        <NavLink to={`/${role}/courses-layout/course-layout/course-assessments`} id="assessment-grades-header-previous-navigation">Assessment</NavLink>
                        <svg className="assessment-grades-header-right-arrow" xmlns="http://www.w3.org/2000/svg" width="12" height="21" viewBox="0 0 12 21" fill="none">
                            <path d="M1 20.5L11 10.5L1 0.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <p id="assessment-grades-header-current-navigation">{assessmentData?.assessment_details || assessmentData?.assignment_title || assessmentData?.exam_details || 'Assessment'}</p>
                    </div>
                    <h1 className="assessment-grades-header-title">{assessmentData?.assessment_details || assessmentData?.assignment_title || assessmentData?.exam_details || `${capitalizeWords(type)} Grades`}</h1>
                    <div className="assessment-grades-description-container">
                        <div className="assessment-grades-description-header-container">
                            <div className="assessment-grades-description-header-content">
                                <p className="assessment-grades-description-header">Description</p>
                            </div>
                            {role === 'lecturer' && (
                                <svg
                                    className="assessment-grades-description-edit-icon"
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="20"
                                    height="21"
                                    viewBox="0 0 20 21"
                                    fill="none"
                                    onClick={handleDescriptionEditClick}
                                    style={{ cursor: 'pointer' }}
                                    title="Click to edit description"
                                >
                                    <path d="M2.22222 18.2778H3.80556L14.6667 7.41667L13.0833 5.83333L2.22222 16.6944V18.2778ZM1.11111 20.5C0.796296 20.5 0.532593 20.3933 0.32 20.18C0.107408 19.9667 0.000740741 19.703 0 19.3889V16.6944C0 16.3981 0.0555557 16.1156 0.166667 15.8467C0.277778 15.5778 0.435185 15.3419 0.638889 15.1389L14.6667 1.13889C14.8889 0.935185 15.1344 0.777778 15.4033 0.666667C15.6722 0.555556 15.9544 0.5 16.25 0.5C16.5456 0.5 16.8326 0.555556 17.1111 0.666667C17.3896 0.777778 17.6304 0.944444 17.8333 1.16667L19.3611 2.72222C19.5833 2.92593 19.7452 3.16667 19.8467 3.44444C19.9481 3.72222 19.9993 4 20 4.27778C20 4.57407 19.9489 4.85667 19.8467 5.12556C19.7444 5.39444 19.5826 5.63963 19.3611 5.86111L5.36111 19.8611C5.15741 20.0648 4.92111 20.2222 4.65222 20.3333C4.38333 20.4444 4.10111 20.5 3.80556 20.5H1.11111ZM13.8611 6.63889L13.0833 5.83333L14.6667 7.41667L13.8611 6.63889Z"/>
                                </svg>
                            )}
                        </div>
                        <div className="assessment-grades-description-info-container">
                            {editingDescription ? (
                                <textarea
                                    ref={descriptionInputRef}
                                    value={editingDescriptionText}
                                    onChange={handleDescriptionChange}
                                    onKeyDown={handleDescriptionKeyPress}
                                    onBlur={handleDescriptionBlur}
                                    className="assessment-grades-description-edit"
                                    placeholder="Enter description..."
                                    disabled={updateDescriptionLoading}
                                    onInput={(e) => autoResizeTextarea(e.target)}
                                />
                            ) : (
                                <p
                                    className="assessment-grades-description"
                                    id="assessment-grades-description-academic-coordinator"
                                    style={{
                                        cursor: role === 'lecturer' ? 'pointer' : 'default',
                                        minHeight: '20px',
                                        padding: '8px 0',
                                    }}
                                    onClick={handleDescriptionEditClick}
                                    title={role === 'lecturer' ? 'Click to edit description' : ''}
                                >
                                    {updateDescriptionLoading ? 'Saving...' : (getCurrentDescription() || 'No description available.')}
                                </p>
                            )}
                        </div>
                    </div>
                    {getGradingDueDate() && (
                        <p className="assessment-grades-due-date">
                            DDL: {getGradingDueDate()}
                        </p>
                    )}
                </div>
                <div className="assessment-grades-content-container">
                    <h1 className="assessment-grades-content-title">{capitalizeWords(type)} Grades</h1>
                    <div className="assessment-grades-search-filter">
                        <div className="assessment-grades-search-container">
                            <svg className="assessment-grades-search-icon" xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none">
                                <path d="M11.875 20C9.60417 20 7.6825 19.2133 6.11 17.64C4.5375 16.0667 3.75083 14.145 3.75 11.875C3.74917 9.605 4.53583 7.68333 6.11 6.11C7.68417 4.53667 9.60583 3.75 11.875 3.75C14.1442 3.75 16.0663 4.53667 17.6413 6.11C19.2163 7.68333 20.0025 9.605 20 11.875C20 12.7917 19.8542 13.6562 19.5625 14.4688C19.2708 15.2812 18.875 16 18.375 16.625L25.375 23.625C25.6042 23.8542 25.7188 24.1458 25.7188 24.5C25.7188 24.8542 25.6042 25.1458 25.375 25.375C25.1458 25.6042 24.8542 25.7188 24.5 25.7188C24.1458 25.7188 23.8542 25.6042 23.625 25.375L16.625 18.375C16 18.875 15.2813 19.2708 14.4688 19.5625C13.6563 19.8542 12.7917 20 11.875 20ZM11.875 17.5C13.4375 17.5 14.7658 16.9533 15.86 15.86C16.9542 14.7667 17.5008 13.4383 17.5 11.875C17.4992 10.3117 16.9525 8.98375 15.86 7.89125C14.7675 6.79875 13.4392 6.25167 11.875 6.25C10.3108 6.24833 8.98292 6.79542 7.89125 7.89125C6.79958 8.98708 6.2525 10.315 6.25 11.875C6.2475 13.435 6.79458 14.7633 7.89125 15.86C8.98792 16.9567 10.3158 17.5033 11.875 17.5Z"/>
                            </svg>
                            <input
                                type="text"
                                className="assessment-grades-search-input"
                                placeholder="Search students..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        {/* <select
                            className="assessment-grades-filter-intake"
                            name='intake-filter'
                            value={selectedIntake}
                            onChange={(e) => setSelectedIntake(e.target.value)}
                        >
                            <option value="all-intake">All Intake</option>
                            <option value="UCDF2309ICT">UCDF2309ICT</option>
                            <option value="UCDF2309ICT(SE)">UCDF2309ICT(SE)</option>
                            <option value="UCDF2309ICT(DI)">UCDF2309ICT(DI)</option>
                            <option value="UCDF2309ICT(ITR)">UCDF2309ICT(ITR)</option>
                        </select> */}
                        <select
                            className="assessment-grades-filter-intake"
                            name='intake-filter'
                            value={selectedIntake}
                            onChange={(e) => setSelectedIntake(e.target.value)}
                        >
                            <option value="all-intake">All Intake</option>
                            {intakeOptions.map(intake => (
                                <option key={intake} value={intake}>{intake}</option>
                            ))}
                        </select>
                    </div>
                    
                    {role === 'lecturer' && (
                        <div className="assessment-grades-action-container">
                            <button
                                className={`assessment-grades-action-button ${isUpdateMode ? 'disabled' : ''}`}
                                onClick={handleUpdateModeToggle}
                                disabled={isUpdateMode}
                            >
                                Update
                            </button>
                            <button
                                className="assessment-grades-action-button"
                                onClick={handleImportCSV}
                                disabled={isImporting}
                            >
                                {isImporting ? 'Importing...' : 'Import CSV'}
                            </button>
                            <button
                                className="assessment-grades-action-button"
                                onClick={downloadCSVTemplate}
                                title="Download CSV template"
                            >
                                Export CSV
                            </button>
                        </div>
                    )}
                    
                    {role === 'academic-coordinator' && (
                        <div className="assessment-grades-overall-performance-container">
                            <div className="assessment-grades-overall-performance-item" id="assessment-grades-overall-performance-total-student">
                                Total Student: {stats.total}
                            </div>
                            <div className="assessment-grades-overall-performance-item" id="assessment-grades-overall-performance-average-grade">
                                Average Grade: {stats.averageGrade}%
                            </div>
                            <div className="assessment-grades-overall-performance-item" id="assessment-grades-overall-performance-graded">
                                Graded: {stats.graded}
                            </div>
                            <div className="assessment-grades-overall-performance-item" id="assessment-grades-overall-performance-not-graded">
                                Not Graded: {stats.notGraded}
                            </div>
                        </div>
                    )}
                    
                    <div className="assessment-grades-student-list">
                        {renderStudentGrades()}
                    </div>
                    
                    {isUpdateMode && (
                        <div className="attendance-edit-actions">
                            <button
                                onClick={handleCancelEdit}
                                className="attendance-action-btn cancel-btn"
                            >
                                Cancel
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}