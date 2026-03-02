import { useEffect, useState, useMemo, useRef } from 'react';
import { NavLink, useLocation, useParams } from 'react-router-dom';
import Papa from 'papaparse'; // for CSV import =D
import { formatDate, formatTimeString } from '../../../../../../backend/utils/utils.js';
import '../../../../../assets/css/shared/courses/specific-courses/attendance/attendance-list.css';
// import profile from '../../../../../assets/png/default_profile.png';
import { CourseAttendanceDistribution } from '../../../../../scripts/pages/shared/courses/attendance/course-attendance.jsx';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification.jsx';

export default function AttendanceList({ role }) {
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

    const { attendanceId } = useParams();
    const location = useLocation();
    const attendanceData = location.state?.attendanceData;
    
    // State management
    const [studentAttendanceList, setStudentAttendanceList] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIntake, setSelectedIntake] = useState('all-intake');
    const [loading, setLoading] = useState(false);
    const [intakeOptions, setIntakeOptions] = useState([]);

    const [classTopic, setClassTopic] = useState('');
    const [classDate, setClassDate] = useState('');
    const [classTime, setClassTime] = useState('');
    // const [presentPercentage, setPresentPercentage] = useState(0.0);
    // const [latePercentage, setLatePercentage] = useState(0.0);
    // const [absentPercentage, setAbsentPercentage] = useState(0.0);
    // const [presentCount, setPresentCount] = useState(0);
    // const [lateCount, setLateCount] = useState(0);
    // const [absentCount, setAbsentCount] = useState(0);
    const [distributionKey, setDistributionKey] = useState(0);
    const [isImporting, setIsImporting] = useState(false);
    const [importResults, setImportResults] = useState(null);
    const fileInputRef = useRef(null);

    const { showToast } = useToast();

    // Update Attendance
    const [isEditMode, setIsEditMode] = useState(false);
    const [editableStudents, setEditableStudents] = useState([]);

    const fetchStudentAttendance = async () => {
        setLoading(true);
        try {
            const attendanceRows = await window.electronAPI.conditionalFetchRow(
                'STUDENT_ATTENDANCE_T',
                'attendance_id',
                attendanceId,
                '*'
            );

            console.log('Raw attendanceRows:', attendanceRows);

            // Handle different possible return types
            let attendanceArray = [];
            
            if (!attendanceRows) {
                setStudentAttendanceList([]);
                return;
            } else if (Array.isArray(attendanceRows)) {
                attendanceArray = attendanceRows;
            } else if (typeof attendanceRows === 'object') {
                attendanceArray = [attendanceRows];
            } else {
                console.error('Unexpected attendanceRows type:', typeof attendanceRows, attendanceRows);
                setStudentAttendanceList([]);
                return;
            }

            if (attendanceArray.length === 0) {
                setStudentAttendanceList([]);
                return;
            }

            console.log(attendanceArray[0].result, 'seeeee');

            const enrichedAttendance = await Promise.all(
                attendanceArray[0].result.map(async (record) => {
                    const userResult = await window.electronAPI.conditionalFetchRow(
                        'USER_T',
                        'user_id',
                        record.student_number,
                        '*'
                    );

                    console.log(userResult.result, "seeeeeeeeeeeee");
                    const userInfo = userResult.result;

                    let user_full_name = 'Unknown';
                    let student_intake_id = 'N/A';

                    if (Array.isArray(userInfo) && userInfo.length > 0) {
                        user_full_name = userInfo[0].user_full_name || 'Unknown';
                        student_intake_id = userInfo[0].student_intake_id || 'N/A';
                    } else if (userInfo && typeof userInfo === 'object') {
                        user_full_name = userInfo.user_full_name || 'Unknown';
                        student_intake_id = userInfo.student_intake_id || 'N/A';
                    }

                    return {
                        ...record,
                        user_full_name: user_full_name,
                        student_intake_id: student_intake_id,
                    };
                })
            );

            // Sort alphabetically by name
            enrichedAttendance.sort((a, b) =>
                a.user_full_name.toLowerCase().localeCompare(b.user_full_name.toLowerCase())
            );

            console.log(enrichedAttendance);

            setStudentAttendanceList(enrichedAttendance);

            // let present = 0;
            // let late = 0;
            // let absent = 0;

            // enrichedAttendance.forEach((student) => {
            //     const status = student.attendance_status?.toLowerCase();
            //     if (status === 'present') present++;
            //     else if (status === 'late') late++;
            //     else absent++;
            // });

            // const total = enrichedAttendance.length;
            // setPresentPercentage(parseFloat(((present / total) * 100).toFixed(2)));
            // setLatePercentage(parseFloat(((late / total) * 100).toFixed(2)));
            // setAbsentPercentage(parseFloat(((absent / total) * 100).toFixed(2)));
            // setPresentCount(present);
            // setLateCount(late);
            // setAbsentCount(absent);
            // setDistributionKey(prev => prev + 1)

        } catch (error) {
            console.error("Error fetching student attendance:", error);
            setStudentAttendanceList([]);
        } finally {
            setLoading(false);
        }
    };

    // Filter students based on search and intake
    // Updated useEffect for filtering - now includes editableStudents
    useEffect(() => {
        // Use editableStudents when in edit mode, otherwise use studentAttendanceList
        let sourceList = isEditMode ? editableStudents : studentAttendanceList;
        let filtered = sourceList;

        // Filter by search term
        if (searchTerm) {
            filtered = filtered.filter(student =>
                student.user_full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                student.student_intake_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                student.student_number.toString().toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Filter by intake
        if (selectedIntake !== 'all-intake') {
            filtered = filtered.filter(student =>
                student.student_intake_id === selectedIntake
            );
        }

        setFilteredStudents(filtered);
    }, [studentAttendanceList, editableStudents, searchTerm, selectedIntake, isEditMode]);


    useEffect(() => {
        if (attendanceId) {
            fetchStudentAttendance();
            setClassTopic(`Week ${attendanceData.week} ${attendanceData.class_topic || "NULL"}`)
            setClassDate(formatDate(attendanceData.class_date));
            setClassTime(`${formatTimeString(attendanceData.class_start_time)} - ${formatTimeString(attendanceData.class_end_time)}`)
        }
    }, [attendanceId]);

    const studentPresent = (student, index) => {
        return (
            <div key={`student-class-attendance-present-${index}`} className="attendance-list-student-item" id="attendance-list-student-present">
                <img className="attendance-list-student-profile" src={profile} alt="attendance-list-student-profile"/>
                <div className="attendance-list-student-name-intake">
                    <p className="attendance-list-student-name">{student.user_full_name}</p>
                    <p className="attendance-list-student-intake">{student.student_intake_id}</p>
                </div>
                <div className="attendance-list-student-status">
                    <p>Present</p>
                </div>
            </div>
        );
    }
    
    const studentLate = (student, index) => {
        return (
            <div key={`student-class-attendance-late-${index}`} className="attendance-list-student-item" id="attendance-list-student-late">
                <img className="attendance-list-student-profile" src={profile} alt="attendance-list-student-profile"/>
                <div className="attendance-list-student-name-intake">
                    <p className="attendance-list-student-name">{student.user_full_name}</p>
                    <p className="attendance-list-student-intake">{student.student_intake_id}</p>
                </div>
                <div className="attendance-list-student-status">
                    <p>Late</p>
                </div>
            </div>
        );
    }
    
    const studentAbsent = (student, index) => {
        return (
            <div key={`student-class-attendance-absent-${index}`} className="attendance-list-student-item" id="attendance-list-student-absent">
                <img className="attendance-list-student-profile" src={profile} alt="attendance-list-student-profile"/>
                <div className="attendance-list-student-name-intake">
                    <p className="attendance-list-student-name">{student.user_full_name}</p>
                    <p className="attendance-list-student-intake">{student.student_intake_id}</p>
                </div>
                <div className="attendance-list-student-status">
                    <p>Absent</p>
                </div>
            </div>
        );
    }

    // Add these functions to your component
    const handleUpdateClick = () => {
        // Copy current student data for editing
        const editableData = studentAttendanceList.map(student => ({
            ...student,
            originalStatus: student.attendance_status
        }));
        setEditableStudents(editableData);
        setIsEditMode(true);
    };

    const updateStudentStatus = async (studentIndex, newStatus, student_attendance_id) => {
        const result = await window.electronAPI.updateRow("STUDENT_ATTENDANCE_T", "attendance_status", newStatus.toLowerCase(), "student_attendance_id", student_attendance_id);
        if (result.success) {
            setEditableStudents(prevStudents =>
                prevStudents.map((student, index) =>
                    index === studentIndex
                        ? { ...student, attendance_status: newStatus }
                        : student
                )
            );

            // Force component re-render
            setDistributionKey(prev => prev + 1);
        } else {
            showToast(result.error, "error");
            console.log(result.error);
        }
    };

    const attendanceStats = useMemo(() => {
        const studentsToAnalyze = isEditMode ? editableStudents : studentAttendanceList;
        
        if (studentsToAnalyze.length === 0) {
            return { present: 0, late: 0, absent: 0 };
        }
        
        let present = 0;
        let late = 0;
        let absent = 0;

        studentsToAnalyze.forEach((student) => {
            const status = student.attendance_status?.toLowerCase();
            if (status === 'present') present++;
            else if (status === 'late') late++;
            else absent++;
        });

        return { present, late, absent };
    }, [isEditMode, editableStudents, studentAttendanceList]);

    const handleCancelEdit = () => {
        setIsEditMode(false);
        setEditableStudents([]);
        fetchStudentAttendance();
    };

    const editableStudentItem = (student, index) => {
        const getItemId = () => {
            switch (student.attendance_status?.toLowerCase()) {
                case 'present':
                    return 'attendance-list-student-present';
                case 'late':
                    return 'attendance-list-student-late';
                case 'absent':
                    return 'attendance-list-student-absent';
                default:
                    return 'attendance-list-student-absent';
            }
        };
        
        return (
            <div key={`editable-student-${index}`} className="attendance-list-student-item" id={getItemId()}>
                <img className="attendance-list-student-profile" src={profile} alt="student-profile"/>
                <div className="attendance-list-student-name-intake">
                    <p className="attendance-list-student-name">{student.user_full_name}</p>
                    <p className="attendance-list-student-intake">{student.student_intake_id}</p>
                </div>
                <div className="attendance-list-student-status-buttons">
                    <button
                        onClick={() => updateStudentStatus(index, 'present', student.student_attendance_id)}
                        className={`attendance-status-btn ${student.attendance_status?.toLowerCase() === 'present' ? 'active' : ''}`}
                    >
                        Present
                    </button>
                    <button
                        onClick={() => updateStudentStatus(index, 'late', student.student_attendance_id)}
                        className={`attendance-status-btn ${student.attendance_status?.toLowerCase() === 'late' ? 'active' : ''}`}
                    >
                        Late
                    </button>
                    <button
                        onClick={() => updateStudentStatus(index, 'absent', student.student_attendance_id)}
                        className={`attendance-status-btn ${student.attendance_status?.toLowerCase() === 'absent' ? 'active' : ''}`}
                    >
                        Absent
                    </button>
                </div>
            </div>
        );
    };

    // Render student attendance function
    const renderStudentAttendance = () => {
        if (loading) {
            return <div className="attendance-list-loading">Loading students...</div>;
        }

        // Always use filteredStudents - the useEffect above handles which source to filter
        const studentsToRender = filteredStudents;

        if (studentsToRender.length === 0) {
            return (
                <div className="attendance-list-no-students">
                    {searchTerm || selectedIntake !== 'all-intake'
                        ? 'No students found matching your criteria.'
                        : 'No attendance records found for this session.'}
                </div>
            );
        }

        if (isEditMode) {
            return studentsToRender.map((student, index) => editableStudentItem(student, index));
        } else {
            return studentsToRender.map((student, index) => {
                switch (student.attendance_status?.toLowerCase()) {
                    case 'present':
                        return studentPresent(student, index);
                    case 'late':
                        return studentLate(student, index);
                    case 'absent':
                        return studentAbsent(student, index);
                    default:
                        return studentAbsent(student, index);
                }
            });
        }
    };

    // Handle CSV Imports
    const handleImportCSV = () => {
        console.log('Import CSV button clicked');
        
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.csv';
        fileInput.style.display = 'none';
        
        console.log('File input created:', fileInput);
        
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

    const handleFileSelect = async (event) => {
        console.log('File selected via ref:', event.target.files[0]);
        const file = event.target.files[0];
        if (!file) return;
        
        setIsImporting(true);
        
        try {
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                transformHeader: (header) => header.trim().toLowerCase(),
                complete: async (results) => {
                    console.log('CSV parsing complete:', results);
                    await processCSVData(results.data);
                },
                error: (error) => {
                    console.error('CSV parsing error:', error);
                    showToast('Error parsing CSV file: ' + error.message, 'error');
                    setIsImporting(false);
                }
            });
        } catch (error) {
            console.error('File processing error:', error);
            showToast('Error processing CSV file: ' + error.message, 'error');
            setIsImporting(false);
        }
        
        event.target.value = '';
    };

    // Process the parsed CSV data
    const processCSVData = async (csvData) => {
        try {
            console.log('Processing CSV data:', csvData);
            console.log('Number of rows:', csvData.length);
            console.log('Current student list:', studentAttendanceList);
            
            if (!csvData || csvData.length === 0) {
                showToast('CSV file is empty or invalid', 'error');
                setIsImporting(false);
                return;
            }
            
            console.log('First CSV row:', csvData[0]);
            
            const requiredFields = ['student_number', 'attendance_status'];
            const csvHeaders = Object.keys(csvData[0] || {});
            console.log('CSV headers:', csvHeaders);
            
            const missingFields = requiredFields.filter(field => !csvHeaders.includes(field));
            
            if (missingFields.length > 0) {
                console.error('Missing fields:', missingFields);
                showToast(`Missing required columns: ${missingFields.join(', ')}. Found columns: ${csvHeaders.join(', ')}`, 'error');
                setIsImporting(false);
                return;
            }
            
            const validStatuses = ['present', 'late', 'absent'];
            const invalidRows = csvData.filter(row => {
                const status = row.attendance_status?.toLowerCase().trim();
                console.log('Checking status:', status, 'for row:', row);
                return !validStatuses.includes(status);
            });
            
            if (invalidRows.length > 0) {
                console.error('Invalid rows:', invalidRows);
                showToast(`Invalid attendance status found. Valid values: ${validStatuses.join(', ')}`, 'error');
                setIsImporting(false);
                return;
            }
            
            const currentStudentNumbers = studentAttendanceList.map(student => student.student_number);
            console.log('Current student numbers:', currentStudentNumbers);
            
            const validUpdates = csvData.filter(row => {
                const studentNumber = row.student_number?.toString().trim();
                const isValid = studentNumber && currentStudentNumbers.includes(studentNumber);
                console.log(`Student ${studentNumber}: ${isValid ? 'valid' : 'not found'}`);
                return isValid;
            });
            
            console.log('Valid updates:', validUpdates);
            
            if (validUpdates.length === 0) {
                showToast('No matching student numbers found in current attendance session', 'error');
                setIsImporting(false);
                return;
            }
            
            let successCount = 0;
            let errorCount = 0;
            const errors = [];
            
            for (const row of validUpdates) {
                try {
                    const studentNumber = row.student_number.toString().trim();
                    const attendanceStatus = row.attendance_status.toLowerCase().trim();
                    
                    console.log(`Processing student ${studentNumber} with status ${attendanceStatus}`);
                    
                    const studentRecord = studentAttendanceList.find(
                        student => student.student_number === studentNumber
                    );
                    
                    if (!studentRecord) {
                        console.error(`Student record not found for ${studentNumber}`);
                        errorCount++;
                        errors.push(`Student ${studentNumber}: not found in attendance session`);
                        continue;
                    }
                    
                    console.log('Found student record:', studentRecord);
                    
                    const result = await window.electronAPI.updateRow(
                        "STUDENT_ATTENDANCE_T",
                        "attendance_status",
                        attendanceStatus,
                        "student_attendance_id",
                        studentRecord.student_attendance_id
                    );
                    
                    console.log('Update result:', result);
                    
                    if (result.success) {
                        successCount++;
                        console.log(`Successfully updated ${studentNumber}`);
                    } else {
                        errorCount++;
                        errors.push(`Student ${studentNumber}: ${result.error}`);
                        console.error(`Failed to update ${studentNumber}:`, result.error);
                    }
                    
                } catch (error) {
                    console.error(`Error processing student ${row.student_number}:`, error);
                    errorCount++;
                    errors.push(`Student ${row.student_number}: ${error.message}`);
                }
            }
            
            console.log(`Import complete: ${successCount} success, ${errorCount} errors`);
            
            setImportResults({
                total: validUpdates.length,
                success: successCount,
                errors: errorCount,
                errorDetails: errors
            });
            
            await fetchStudentAttendance();
            
            if (errorCount === 0) {
                showToast(`Successfully updated ${successCount} attendance records`, 'success');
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

    // Add this function to generate a sample CSV template
    const downloadCSVTemplate = () => {
        const sampleData = studentAttendanceList.slice(0, 3).map(student => ({
            student_number: student.student_number,
            student_name: student.user_full_name,
            attendance_status: student.attendance_status.toLowerCase()
        }));
        
        if (sampleData.length === 0) {
            sampleData.push(
                { student_number: '12345', student_name: 'John Doe', attendance_status: 'present' },
                { student_number: '12346', student_name: 'Jane Smith', attendance_status: 'late' },
                { student_number: '12347', student_name: 'Bob Johnson', attendance_status: 'absent' }
            );
        }
        
        const csv = Papa.unparse(sampleData);
        
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `attendance_template_${classTopic.replace(/\s+/g, '_')}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const fetchIntakeOptions = async () => {
        try {
            const uniqueIntakes = [...new Set(studentAttendanceList.map(student => student.student_intake_id))];
            setIntakeOptions(uniqueIntakes.filter(intake => intake && intake !== 'N/A'));
        } catch (error) {
            console.error('Failed to fetch intake options:', error);
            setIntakeOptions([]);
        }
    };

    useEffect(() => {
        if (attendanceId) {
            fetchStudentAttendance();
            setClassTopic(`Week ${attendanceData.week} ${attendanceData.class_topic || "NULL"}`)
            setClassDate(formatDate(attendanceData.class_date));
            setClassTime(`${formatTimeString(attendanceData.class_start_time)} - ${formatTimeString(attendanceData.class_end_time)}`)
        }
    }, [attendanceId]);

    useEffect(() => {
        if (studentAttendanceList.length > 0) {
            fetchIntakeOptions();
        }
    }, [studentAttendanceList]);

    return (
    <>
        <div className="attendance-list-container">
            <div className="attendance-list-header-container">
                <div className="attendance-list-header-navigation">
                    <NavLink to={`/${role}/courses-layout/course-layout/course-attendance`} id="attendance-list-header-previous-navigation">Attendance</NavLink>
                    <svg className="attendance-list-header-right-arrow" xmlns="http://www.w3.org/2000/svg" width="12" height="21" viewBox="0 0 12 21" fill="none">
                        <path d="M1 20.5L11 10.5L1 0.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <p id="attendance-list-header-current-navigation">{classTopic}</p>
                </div>
                <h1 className="attendance-list-header-title">Attendance Record</h1>
                <div className="attendance-list-search-filter">
                    <div className="attendance-list-search-container">
                        <svg className="attendance-list-search-icon" xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none">
                            <path d="M11.875 20C9.60417 20 7.6825 19.2133 6.11 17.64C4.5375 16.0667 3.75083 14.145 3.75 11.875C3.74917 9.605 4.53583 7.68333 6.11 6.11C7.68417 4.53667 9.60583 3.75 11.875 3.75C14.1442 3.75 16.0663 4.53667 17.6413 6.11C19.2163 7.68333 20.0025 9.605 20 11.875C20 12.7917 19.8542 13.6562 19.5625 14.4688C19.2708 15.2812 18.875 16 18.375 16.625L25.375 23.625C25.6042 23.8542 25.7188 24.1458 25.7188 24.5C25.7188 24.8542 25.6042 25.1458 25.375 25.375C25.1458 25.6042 24.8542 25.7188 24.5 25.7188C24.1458 25.7188 23.8542 25.6042 23.625 25.375L16.625 18.375C16 18.875 15.2813 19.2708 14.4688 19.5625C13.6563 19.8542 12.7917 20 11.875 20ZM11.875 17.5C13.4375 17.5 14.7658 16.9533 15.86 15.86C16.9542 14.7667 17.5008 13.4383 17.5 11.875C17.4992 10.3117 16.9525 8.98375 15.86 7.89125C14.7675 6.79875 13.4392 6.25167 11.875 6.25C10.3108 6.24833 8.98292 6.79542 7.89125 7.89125C6.79958 8.98708 6.2525 10.315 6.25 11.875C6.2475 13.435 6.79458 14.7633 7.89125 15.86C8.98792 16.9567 10.3158 17.5033 11.875 17.5Z"/>
                        </svg>
                        <input
                            type="text"
                            className="attendance-list-search-input"
                            placeholder="Search students..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <select
                        className="attendance-list-filter-intake"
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
                    <div className="attendance-list-action-container">
                        <button className="attendance-list-action-button"
                        disabled={isEditMode}
                        onClick={handleUpdateClick}
                        >Update</button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv"
                            style={{ display: 'none' }}
                            onChange={handleFileSelect}
                        />
                        <button
                            className="attendance-list-action-button"
                            onClick={handleImportCSV}
                            disabled={isImporting}
                        >
                            {isImporting ? 'Importing...' : 'Import CSV'}
                        </button>
                        <button
                            className="attendance-list-action-button"
                            onClick={downloadCSVTemplate}
                            title="Download CSV template"
                        >
                            CSV Template
                        </button>
                    </div>
                )}
            </div>
            <div className="attendance-list-content-container">
                <div className="attendance-list-attendance-overview">
                    <p className="attendance-list-attendance-overview-title">Attendance Overview</p>
                    <div className="attendance-list-attendance-overview-container">
                        <div className="attendance-list-attendance-overview-details-container">
                            <div className="attendance-list-attendance-overview-details-item">
                                <svg className="attendance-list-attendance-overview-details-icon" xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none">
                                    <path d="M23.75 5H22.5V3.75C22.5 3 22 2.5 21.25 2.5C20.5 2.5 20 3 20 3.75V5H10V3.75C10 3 9.5 2.5 8.75 2.5C8 2.5 7.5 3 7.5 3.75V5H6.25C4.125 5 2.5 6.625 2.5 8.75V10H27.5V8.75C27.5 6.625 25.875 5 23.75 5ZM2.5 23.75C2.5 25.875 4.125 27.5 6.25 27.5H23.75C25.875 27.5 27.5 25.875 27.5 23.75V12.5H2.5V23.75ZM21.25 15C22 15 22.5 15.5 22.5 16.25C22.5 17 22 17.5 21.25 17.5C20.5 17.5 20 17 20 16.25C20 15.5 20.5 15 21.25 15ZM21.25 20C22 20 22.5 20.5 22.5 21.25C22.5 22 22 22.5 21.25 22.5C20.5 22.5 20 22 20 21.25C20 20.5 20.5 20 21.25 20ZM15 15C15.75 15 16.25 15.5 16.25 16.25C16.25 17 15.75 17.5 15 17.5C14.25 17.5 13.75 17 13.75 16.25C13.75 15.5 14.25 15 15 15ZM15 20C15.75 20 16.25 20.5 16.25 21.25C16.25 22 15.75 22.5 15 22.5C14.25 22.5 13.75 22 13.75 21.25C13.75 20.5 14.25 20 15 20ZM8.75 15C9.5 15 10 15.5 10 16.25C10 17 9.5 17.5 8.75 17.5C8 17.5 7.5 17 7.5 16.25C7.5 15.5 8 15 8.75 15ZM8.75 20C9.5 20 10 20.5 10 21.25C10 22 9.5 22.5 8.75 22.5C8 22.5 7.5 22 7.5 21.25C7.5 20.5 8 20 8.75 20Z"/>
                                </svg>
                                <p className="attendance-list-attendance-overview-details-text">{classDate}</p>
                            </div>
                            <div className="attendance-list-attendance-overview-details-item">
                                <svg className="attendance-list-attendance-overview-details-icon" xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none">
                                    <path d="M16.25 14.5V10C16.25 9.64583 16.13 9.34917 15.89 9.11C15.65 8.87083 15.3533 8.75083 15 8.75C14.6467 8.74917 14.35 8.86917 14.11 9.11C13.87 9.35083 13.75 9.6475 13.75 10V14.9688C13.75 15.1354 13.7813 15.2971 13.8438 15.4537C13.9063 15.6104 14 15.7508 14.125 15.875L18.25 20C18.4792 20.2292 18.7708 20.3438 19.125 20.3438C19.4792 20.3438 19.7708 20.2292 20 20C20.2292 19.7708 20.3438 19.4792 20.3438 19.125C20.3438 18.7708 20.2292 18.4792 20 18.25L16.25 14.5ZM15 27.5C13.2708 27.5 11.6458 27.1717 10.125 26.515C8.60417 25.8583 7.28125 24.9679 6.15625 23.8438C5.03125 22.7196 4.14084 21.3967 3.485 19.875C2.82917 18.3533 2.50083 16.7283 2.5 15C2.49917 13.2717 2.8275 11.6467 3.485 10.125C4.1425 8.60333 5.03292 7.28042 6.15625 6.15625C7.27958 5.03208 8.6025 4.14167 10.125 3.485C11.6475 2.82833 13.2725 2.5 15 2.5C16.7275 2.5 18.3525 2.82833 19.875 3.485C21.3975 4.14167 22.7204 5.03208 23.8438 6.15625C24.9671 7.28042 25.8579 8.60333 26.5163 10.125C27.1746 11.6467 27.5025 13.2717 27.5 15C27.4975 16.7283 27.1692 18.3533 26.515 19.875C25.8608 21.3967 24.9704 22.7196 23.8438 23.8438C22.7171 24.9679 21.3942 25.8587 19.875 26.5162C18.3558 27.1737 16.7308 27.5017 15 27.5Z" fill="#686868"/>
                                </svg>
                                <p className="attendance-list-attendance-overview-details-text">{classTime}</p>
                            </div>
                            <div className="attendance-list-attendance-overview-details-item">
                                <svg className="attendance-list-attendance-overview-details-icon" xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none">
                                    <path d="M4.375 8.54163C4.375 6.88402 5.03348 5.29431 6.20558 4.12221C7.37769 2.95011 8.9674 2.29163 10.625 2.29163C12.2826 2.29163 13.8723 2.95011 15.0444 4.12221C16.2165 5.29431 16.875 6.88402 16.875 8.54163C16.875 10.1992 16.2165 11.7889 15.0444 12.961C13.8723 14.1331 12.2826 14.7916 10.625 14.7916C8.9674 14.7916 7.37769 14.1331 6.20558 12.961C5.03348 11.7889 4.375 10.1992 4.375 8.54163ZM6.25 17.2916C4.5924 17.2916 3.00269 17.9501 1.83058 19.1222C0.65848 20.2943 0 21.884 0 23.5416L0 26.0416H21.25V23.5416C21.25 21.884 20.5915 20.2943 19.4194 19.1222C18.2473 17.9501 16.6576 17.2916 15 17.2916H6.25ZM30 26.0416H23.75V23.5416C23.75 21.0929 22.745 18.8791 21.125 17.2916H23.75C24.5708 17.2916 25.3835 17.4533 26.1418 17.7674C26.9001 18.0815 27.5891 18.5418 28.1694 19.1222C28.7498 19.7026 29.2102 20.3916 29.5242 21.1499C29.8383 21.9081 30 22.7209 30 23.5416V26.0416ZM19.375 14.7916C18.612 14.792 17.8553 14.6526 17.1425 14.3804C18.5833 12.7773 19.3787 10.697 19.375 8.54163C19.3783 6.38606 18.5825 4.30579 17.1413 2.70288C17.9976 2.37587 18.9153 2.24122 19.8295 2.30847C20.7436 2.37572 21.6318 2.64321 22.431 3.092C23.2303 3.54079 23.921 4.15989 24.4543 4.90541C24.9876 5.65093 25.3503 6.50462 25.5169 7.40598C25.6834 8.30734 25.6497 9.23431 25.418 10.1212C25.1864 11.008 24.7625 11.8331 24.1764 12.5379C23.5903 13.2426 22.8564 13.8099 22.0266 14.1993C21.1969 14.5888 20.2916 14.791 19.375 14.7916Z" fill="#686868"/>
                                </svg>
                                <p className="attendance-list-attendance-overview-details-text">{studentAttendanceList.length}</p>
                            </div>
                            <div className="attendance-list-attendance-overview-details-item">
                                <svg className="attendance-list-attendance-overview-details-icon" xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none">
                                    <path d="M21.8787 5.62251L5.62367 21.8788C5.29281 22.2096 5.10693 22.6584 5.10693 23.1263C5.10693 23.5942 5.29281 24.0429 5.62367 24.3738C5.95452 24.7046 6.40326 24.8905 6.87117 24.8905C7.33907 24.8905 7.78781 24.7046 8.11867 24.3738L24.3737 8.11876C24.6942 7.78577 24.8714 7.34031 24.8671 6.8781C24.8627 6.4159 24.6773 5.97383 24.3505 5.64691C24.0237 5.31998 23.5818 5.13429 23.1196 5.12972C22.6574 5.12516 22.2118 5.3021 21.8787 5.62251ZM8.75242 6.25001C8.42411 6.24968 8.09896 6.31402 7.79552 6.43936C7.49208 6.56469 7.21629 6.74856 6.98392 6.98048C6.75154 7.21239 6.56711 7.48781 6.44117 7.79099C6.31523 8.09418 6.25024 8.41921 6.24992 8.74751C6.24959 9.07582 6.31393 9.40097 6.43926 9.70441C6.56459 10.0079 6.74847 10.2836 6.98038 10.516C7.21229 10.7484 7.48771 10.9328 7.7909 11.0588C8.09409 11.1847 8.41911 11.2497 8.74742 11.25C9.41046 11.2507 10.0466 10.9879 10.5159 10.5195C10.9852 10.0512 11.2493 9.41555 11.2499 8.75251C11.2506 8.08947 10.9878 7.45332 10.5194 6.98401C10.0511 6.5147 9.41546 6.25067 8.75242 6.25001ZM21.2524 18.75C20.5894 18.7493 19.9532 19.0121 19.4839 19.4805C19.0146 19.9488 18.7506 20.5845 18.7499 21.2475C18.7493 21.9106 19.012 22.5467 19.4804 23.016C19.9488 23.4853 20.5844 23.7493 21.2474 23.75C21.5757 23.7503 21.9009 23.686 22.2043 23.5607C22.5078 23.4353 22.7835 23.2515 23.0159 23.0195C23.2483 22.7876 23.4327 22.5122 23.5587 22.209C23.6846 21.9058 23.7496 21.5808 23.7499 21.2525C23.7502 20.9242 23.6859 20.5991 23.5606 20.2956C23.4352 19.9922 23.2514 19.7164 23.0195 19.484C22.7875 19.2516 22.5121 19.0672 22.2089 18.9413C21.9057 18.8153 21.5807 18.7503 21.2524 18.75Z" fill="#686868"/>
                                </svg>
                                <p className="attendance-list-attendance-overview-details-text">
                                    {attendanceStats.present > 0
                                        ? parseFloat(((attendanceStats.present / (attendanceStats.present + attendanceStats.late + attendanceStats.absent)) * 100).toFixed(2))
                                        : 0
                                    }% Attended
                                </p>
                            </div>
                        </div>
                        {!loading && studentAttendanceList.length > 0 && (
                            <CourseAttendanceDistribution
                                key={`dist-${distributionKey}-${isEditMode ? 'edit' : 'view'}`}
                                present={attendanceStats.present}
                                late={attendanceStats.late}
                                absent={attendanceStats.absent}
                            />
                        )}
                    </div>
                </div>
                <div className="attendance-list-student-list">
                    {renderStudentAttendance()}
                    
                    {isEditMode && (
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
        </div>
    </>
    );
}