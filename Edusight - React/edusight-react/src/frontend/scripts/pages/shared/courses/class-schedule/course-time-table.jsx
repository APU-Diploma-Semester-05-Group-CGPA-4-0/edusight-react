import { DesktopDatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs from 'dayjs';
import { useRef, useState } from 'react';
import { capitalizeWords } from '../../../../../../backend/utils/utils.js';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification.jsx';
import { FileUpload } from '../../file/File-Upload.jsx';

export const SetScheduleForm = ({ isOpen, onClose, running_course_id, reloadTable }) => {
    const [setScheduleFormData, setSetScheduleFormData] = useState({
        running_course_id: running_course_id,
        schedule_day_of_week: '',
        schedule_start_time: null,
        schedule_end_time: null,
    });

    const { showToast } = useToast();

    const handleDayOfWeekChange = (newValue) => {
        console.log("Day of week changed:", newValue);
        setSetScheduleFormData({
            ...setScheduleFormData,
            schedule_day_of_week: newValue,
        });
    }

    const handleStartTimeChange = (newValue) => {
        console.log("Start time changed:", newValue);
        setSetScheduleFormData({
            ...setScheduleFormData,
            schedule_start_time: newValue,
        });
    }

    const handleEndTimeChange = (newValue) => {
        console.log("End time changed:", newValue);
        setSetScheduleFormData({
            ...setScheduleFormData,
            schedule_end_time: newValue,
        });
    }

    // Handle Submit - Backend
    const handleSubmit = async (e) => {
        e.preventDefault();
        console.log("=== FORM SUBMISSION STARTED ===");
        console.log("Form data:", setScheduleFormData);
        let onSuccess = false;

        try {
            // Check if the required fields are filled
            if (!setScheduleFormData.schedule_day_of_week || !setScheduleFormData.schedule_start_time || !setScheduleFormData.schedule_end_time) {
                showToast("Please fill in all required fields", "error");
                return;
            }

            // Step 1: Prepare form data with dayjs objects
            const submissionData = {
                running_course_id: running_course_id,
                schedule_day_of_week: setScheduleFormData.schedule_day_of_week,
                schedule_start_time: setScheduleFormData.schedule_start_time
                    ? setScheduleFormData.schedule_start_time.format('HH:mm:ss')
                    : null,
                schedule_end_time: setScheduleFormData.schedule_end_time
                    ? setScheduleFormData.schedule_end_time.format('HH:mm:ss')
                    : null,
            };
            console.log("Submission data prepared:", submissionData);

            // Step 2: Insert New Row with detailed logging
            console.log("Calling insertNewRow for INTAKE_COURSE_SCHEDULE_T...");
            const response = await window.electronAPI.insertNewRow("INTAKE_COURSE_SCHEDULE_T", submissionData);
            console.log("Insert response received:", response);
            
            if (response.success && response.result && response.result.length > 0) {
                console.log("Schedule inserted successfully");
                const scheduleId = response.result[0].schedule_id;
                console.log("Schedule ID:", scheduleId);
                
                // Step 3: Generate weekly classes and evaluations
                console.log("Generating weekly classes and evaluations...");
                const { classes, evaluations } = await generateWeeklyClassesAndEvaluations(scheduleId, running_course_id, submissionData.schedule_day_of_week);
                console.log("Generated classes:", classes);
                console.log("Generated evaluations:", evaluations);
                
                // Step 4: Insert classes
                if (classes && classes.length > 0) {
                    console.log(`Inserting ${classes.length} classes...`);
                    
                    for (let i = 0; i < classes.length; i++) {
                        const classData = classes[i];
                        console.log(`Inserting class ${i + 1}/${classes.length}:`, classData);
                        
                        const classResponse = await window.electronAPI.insertNewRow("COURSE_CLASS_T", classData);
                        console.log(`Class ${i + 1} response:`, classResponse);
                        
                        if (!classResponse.success) {
                            console.error(`Failed to insert class ${i + 1}:`, classResponse.error);
                        } else {
                            console.log(`Class ${i + 1} inserted successfully`);
                        }
                    }
                    console.log("All classes processed");
                }
                
                // Step 5: Insert evaluations
                if (evaluations && evaluations.length > 0) {
                    console.log(`Inserting ${evaluations.length} evaluations...`);
                    
                    for (let i = 0; i < evaluations.length; i++) {
                        const evaluationData = evaluations[i];
                        console.log(`Inserting evaluation ${i + 1}/${evaluations.length}:`, evaluationData);
                        
                        const evaluationResponse = await window.electronAPI.insertNewRow("COURSE_EVALUATION_SCHEDULE_T", evaluationData);
                        console.log(`Evaluation ${i + 1} response:`, evaluationResponse);
                        
                        if (!evaluationResponse.success) {
                            console.error(`Failed to insert evaluation ${i + 1}:`, evaluationResponse.error);
                        } else {
                            console.log(`Evaluation ${i + 1} inserted successfully`);
                        }
                    }
                    console.log("All evaluations processed");
                    onSuccess = true;
                } else {
                    console.log("No evaluations generated");
                    onSuccess = classes && classes.length > 0; // Success if at least classes were generated
                }
                
                // Success cleanup
                if (onSuccess) {
                    reloadTable();
                }
                showToast("Course Schedule and Evaluations set successfully", "success");
                
                // Reset form
                setSetScheduleFormData({
                    running_course_id: running_course_id,
                    schedule_day_of_week: '',
                    schedule_start_time: null,
                    schedule_end_time: null,
                });
                
                console.log("🚪 Closing form...");
                onClose();
                console.log("=== FORM SUBMISSION COMPLETED SUCCESSFULLY ===");
                
            } else {
                console.error("Failed to set course schedule:", response.error);
                showToast("Failed to set course schedule", "error");
            }
        } catch (error) {
            console.error("💥 Exception during form submission:", error);
            console.error("Stack trace:", error.stack);
            showToast("Failed to set course schedule", "error");
        }
    }

    async function generateWeeklyClassesAndEvaluations(schedule_id, running_course_id, schedule_day_of_week) {
        console.log("generateWeeklyClassesAndEvaluations called with:", { schedule_id, running_course_id, schedule_day_of_week });
        
        try {
            const classes = [];
            const evaluations = [];
            
            console.log("Fetching course data...");
            const course = await window.electronAPI.getRowById("RUNNING_COURSE_T", "running_course_id", running_course_id);
            console.log("Course data received:", course);
            
            // Check if course exists
            if (!course) {
                console.error("Course not found for running_course_id:", running_course_id);
                return { classes: [], evaluations: [] };
            }
            
            // Convert start_date and end_date to dayjs objects if they're strings
            console.log("Course dates raw:", course.result.running_course_start_date, course.result.running_course_end_date);
            const courseStart = dayjs(course.result.running_course_start_date);
            const courseEnd = dayjs(course.result.running_course_end_date);
            
            console.log("Course dates:", {
                start: courseStart.format('YYYY-MM-DD'),
                end: courseEnd.format('YYYY-MM-DD')
            });
            
            // Validate dates
            if (!courseStart.isValid() || !courseEnd.isValid()) {
                console.error("Invalid course dates:", course.result.running_course_start_date, course.result.running_course_end_date);
                return { classes: [], evaluations: [] };
            }
            
            // Calculate total course duration in weeks
            const courseDurationWeeks = Math.ceil(courseEnd.diff(courseStart, 'week', true));
            console.log("Course duration in weeks:", courseDurationWeeks);
            
            // Convert day_of_week string to number
            const dayMapping = {
                'sun': 0, 'mon': 1, 'tue': 2, 'wed': 3,
                'thu': 4, 'fri': 5, 'sat': 6
            };
            
            const targetDay = dayMapping[schedule_day_of_week.toLowerCase()];
            console.log("Target day mapping:", { schedule_day_of_week, targetDay });
            
            if (targetDay === undefined) {
                console.error("Invalid day_of_week:", schedule_day_of_week);
                return { classes: [], evaluations: [] };
            }
            
            // Find the first occurrence of the specified day_of_week on or after start_date
            let currentDate = courseStart;
            console.log("Finding first occurrence of day", targetDay, "starting from", currentDate.format('YYYY-MM-DD'));
            
            // dayjs uses 0=Sunday, 1=Monday, etc.
            while (currentDate.day() !== targetDay) {
                currentDate = currentDate.add(1, 'day');
                console.log("Checking date:", currentDate.format('YYYY-MM-DD'), "day:", currentDate.day());
            }
            
            console.log("First class date found:", currentDate.format('YYYY-MM-DD'));
            
            let week = 1;
            // Generate classes for each week until end_date
            while (currentDate.isBefore(courseEnd) || currentDate.isSame(courseEnd, 'day')) {
                const classData = {
                    schedule_id: schedule_id,
                    class_date: currentDate.format('YYYY-MM-DD'),
                    week: week,
                    class_type: 'class'
                };
                
                console.log(`Adding class for week ${week}:`, classData);
                classes.push(classData);
                
                // Move to next week
                currentDate = currentDate.add(1, 'week');
                week++;
            }
            
            console.log(`Generated ${classes.length} classes`);
            
            // Generate evaluation schedule
            console.log("Generating evaluation schedule...");
            const evaluationSchedule = determineEvaluationWeeks(courseDurationWeeks);
            console.log("Evaluation schedule:", evaluationSchedule);
            
            // Generate evaluations based on the schedule
            for (let i = 0; i < evaluationSchedule.length; i++) {
                const evalWeek = evaluationSchedule[i];
                
                // Find the Monday of the evaluation week
                const evaluationDate = findMondayOfWeek(courseStart, evalWeek);
                
                if (evaluationDate && evaluationDate.isBefore(courseEnd.add(1, 'day'))) {
                    const evaluationData = {
                        running_course_id: running_course_id,
                        course_evaluation_week: evalWeek,
                        course_evaluation_threshold: getThresholdForEvaluation(i + 1),
                        course_evaluation_date_time: evaluationDate.format('YYYY-MM-DD')
                    };
                    
                    console.log(`Adding evaluation ${i + 1}:`, evaluationData);
                    evaluations.push(evaluationData);
                }
            }
            
            console.log(`Generated ${evaluations.length} evaluations`);
            return { classes, evaluations };
            
        } catch (error) {
            console.error("Error in generateWeeklyClassesAndEvaluations:", error);
            console.error("Stack trace:", error.stack);
            return { classes: [], evaluations: [] };
        }
    }

    // Helper function to determine evaluation weeks based on course duration
    function determineEvaluationWeeks(courseDurationWeeks) {
        console.log("Determining evaluation weeks for course duration:", courseDurationWeeks);
        
        if (courseDurationWeeks < 8) {
            // Short course: weeks 2, 4, 6 (or adjust based on duration)
            const weeks = [
                Math.max(2, Math.floor(courseDurationWeeks * 0.25)),
                Math.max(3, Math.floor(courseDurationWeeks * 0.5)),
                Math.max(4, Math.floor(courseDurationWeeks * 0.75))
            ];
            console.log("Short course evaluation weeks:", weeks);
            return weeks;
        } else if (courseDurationWeeks <= 16) {
            // Standard course: weeks 4, 8, 12 (as per your original plan)
            const weeks = [4, 8, Math.min(12, courseDurationWeeks - 1)];
            console.log("Standard course evaluation weeks:", weeks);
            return weeks;
        } else {
            // Long course: spread evaluations evenly
            const weeks = [
                Math.floor(courseDurationWeeks * 0.25),
                Math.floor(courseDurationWeeks * 0.5),
                Math.floor(courseDurationWeeks * 0.75)
            ];
            console.log("Long course evaluation weeks:", weeks);
            return weeks;
        }
    }

    // Helper function to find Monday of a specific week
    function findMondayOfWeek(courseStart, weekNumber) {
        console.log("Finding Monday of week", weekNumber, "from course start:", courseStart.format('YYYY-MM-DD'));
        
        // Calculate the start of the target week
        const targetWeekStart = courseStart.add((weekNumber - 1), 'week');
        
        // Find the Monday of that week
        let monday = targetWeekStart;
        while (monday.day() !== 1) { // 1 = Monday
            monday = monday.subtract(1, 'day');
        }
        
        // If the Monday is before course start, find the Monday within the course week
        if (monday.isBefore(courseStart)) {
            monday = courseStart;
            while (monday.day() !== 1) {
                monday = monday.add(1, 'day');
            }
        }
        
        console.log("Monday found:", monday.format('YYYY-MM-DD'));
        return monday;
    }

    // Helper function to get threshold based on evaluation number
    function getThresholdForEvaluation(evaluationNumber) {
        const thresholds = [2, 4, 6]; // At least 2, 4, 6 assessments for evaluations 1, 2, 3
        return thresholds[evaluationNumber - 1] || evaluationNumber * 2;
    }

    if (!isOpen) return null; // If isOpen is false, don't render the form

    return (
        <>
        <div id="overlay">
            <form className="form set-schedule-pop-up" onSubmit={handleSubmit}>
                <p className="form-heading">Set Course Schedule Form</p>
                <div>
                    <div>
                        <label htmlFor="day_of_week">Day of Week <span className='required-field'>*</span></label>
                        <select
                            name="day_of_week"
                            id="day_of_week"
                            value={setScheduleFormData.schedule_day_of_week}
                            onChange={(e) => handleDayOfWeekChange(e.target.value)}
                        >
                            <option value="" disabled>Select Day</option>
                            <option value="mon">Monday</option>
                            <option value="tue">Tuesday</option>
                            <option value="wed">Wednesday</option>
                            <option value="thu">Thursday</option>
                            <option value="fri">Friday</option>
                            <option value="sat">Saturday</option>
                            <option value="sun">Sunday</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="start-time">Start Time <span className='required-field'>*</span></label>
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <TimePicker
                                    ampm={true}
                                    localeText={{
                                        timePickerToolbarTitle: 'Select time',
                                    }}
                                    className="custom-time-picker"
                                    id="start-time"
                                    value={setScheduleFormData.schedule_start_time}
                                    onChange={handleStartTimeChange}
                                    slots={{
                                        openPickerIcon: () => null, // Remove clock icon
                                    }}
                                    slotProps={{
                                        textField: {
                                            className: 'custom-timepicker',
                                            readOnly: false,
                                        },
                                    }}
                                />
                            </LocalizationProvider>
                    </div>
                    <div>
                        <label htmlFor="end-time">End Time <span className='required-field'>*</span></label>
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <TimePicker
                                    ampm={true}
                                    localeText={{
                                        timePickerToolbarTitle: 'Select time',
                                    }}
                                    minTime={
                                        setScheduleFormData.schedule_start_time
                                            ? dayjs(setScheduleFormData.schedule_start_time).add(1, 'hour') // Add 1 hour to start time
                                            : null // No restriction if start time is not selected
                                    }
                                    className="custom-time-picker"
                                    id="end-time"
                                    value={setScheduleFormData.schedule_end_time}
                                    onChange={handleEndTimeChange}
                                    slots={{
                                        openPickerIcon: () => null, // Remove clock icon
                                    }}
                                    slotProps={{
                                        textField: {
                                            className: 'custom-timepicker',
                                            readOnly: false,
                                        },
                                    }}
                                />
                            </LocalizationProvider>
                    </div>
                </div>
                <div className="button">
                    <button type="button" className="form-button" id="schedule-class-cancel" onClick={onClose}>Cancel</button>
                    <button type="submit" className="form-button" id="schedule-class-submit">Confirm</button>
                </div>
            </form>
        </div>
        </>
    )
}

export const ScheduleClassForm = ({ isOpen, onClose, schedule_id, reloadTable }) => {
    const [scheduleClassFormData, setScheduleClassFormData] = useState({
        class_date: null, // Default to today's date
        class_extra_start_time: null, // Changed to null for dayjs objects
        class_extra_end_time: null,   // Changed to null for dayjs objects
        class_type: '',
    });

    const [datePickerOpen, setDatePickerOpen] = useState(false);
    const datePickerRef = useRef(null);

    const { showToast } = useToast();

    const handleScheduleDateChange = (newValue) => {
        setScheduleClassFormData({
            ...scheduleClassFormData,
            class_date: newValue, // Keep as dayjs object, don't format here
        });
    }

    // Fixed: Handle dayjs objects for time pickers
    const handleScheduleStartTimeChange = (newValue) => {
        setScheduleClassFormData({
            ...scheduleClassFormData,
            class_extra_start_time: newValue, // newValue is a dayjs object
        });
    }

    const handleScheduleEndTimeChange = (newValue) => {
        setScheduleClassFormData({
            ...scheduleClassFormData,
            class_extra_end_time: newValue, // newValue is a dayjs object
        });
    }

    const handleScheduleClassTypeChange = (e) => {
        setScheduleClassFormData({
            ...scheduleClassFormData,
            class_type: e.target.value,
        });
    }

    // Handle Submit - Backend
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Check if the required fields are filled
            if (!scheduleClassFormData.class_date || !scheduleClassFormData.class_extra_start_time || !scheduleClassFormData.class_extra_end_time || !scheduleClassFormData.class_type) {
                showToast("Please fill in all required fields", "error");
                return;
            }
            // Step 1: Prepare form data with dayjs objects
            const submissionData = {
                schedule_id: schedule_id,
                week: 0,
                class_topic: capitalizeWords(scheduleClassFormData.class_type),
                class_date: scheduleClassFormData.class_date
                    ? scheduleClassFormData.class_date.toISOString()
                    : null,
                class_extra_start_time: scheduleClassFormData.class_extra_start_time
                    ? scheduleClassFormData.class_extra_start_time.format('HH:mm:ss')
                    : null,
                class_extra_end_time: scheduleClassFormData.class_extra_end_time
                    ? scheduleClassFormData.class_extra_end_time.format('HH:mm:ss')
                    : null,
                class_type: scheduleClassFormData.class_type,
            };

            // Step 2: Insert New Row
            const response = await window.electronAPI.insertNewRow("COURSE_CLASS_T", submissionData);
            if (response.success && response.result && response.result.length > 0) {
                reloadTable();
                showToast("Class scheduled successfully", "success");
                setScheduleClassFormData({
                    schedule_id: schedule_id,
                    class_date: null, // Reset to null for dayjs objects
                    class_extra_start_time: null, // Reset to null for dayjs objects
                    class_extra_end_time: null,   // Reset to null for dayjs objects
                    class_type: '',
                });
                onClose(); // Close the form after successful submission
            } else {
                console.error("Failed to insert new scheduled class:", response.error);
                showToast("Failed to schedule class", "error");
            }
        } catch (error) {
            console.error("Failed to insert new scheduled class: ", error.message);
            showToast("Failed to schedule class", "error");
        }
    }

    if (!isOpen) return null; // If isOpen is false, don't render the form

    return (
        <>
        <div id="overlay">
            <form className="form schedule-class-pop-up" onSubmit={handleSubmit}>
                <p className="form-heading">Class Scheduling Form</p>
                <div>
                    <div>
                        <label htmlFor="scheduled-date">Scheduled Date <span className='required-field'>*</span></label>
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <DesktopDatePicker
                                    ref={datePickerRef}
                                    open={datePickerOpen}
                                    onOpen={() => setDatePickerOpen(true)}
                                    onClose={() => setDatePickerOpen(false)}
                                    format="DD MMMM YYYY"
                                    inputFormat="DD MMMM YYYY"
                                    minDate={dayjs()} // Prevent past dates
                                    value={scheduleClassFormData.class_date || null}
                                    onChange={handleScheduleDateChange}
                                    slots={{
                                        openPickerIcon: () => null, // This removes the icon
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
                                />
                            </LocalizationProvider>
                    </div>
                    <div>
                        <label htmlFor="start-time">Start Time <span className='required-field'>*</span></label>
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <TimePicker
                                    ampm={true}
                                    localeText={{
                                        timePickerToolbarTitle: 'Select time',
                                    }}
                                    // minTime={dayjs()} // Prevent past times
                                    minTime={
                                        scheduleClassFormData.extra_class_date &&
                                        dayjs(scheduleClassFormData.extra_class_date).isSame(dayjs(), 'day')
                                            ? dayjs() // If today, use current time
                                            : null    // If future date, no minimum time restriction
                                    }
                                    className="custom-time-picker"
                                    id="start-time"
                                    value={scheduleClassFormData.class_extra_start_time}
                                    onChange={handleScheduleStartTimeChange}
                                    slots={{
                                        openPickerIcon: () => null, // Remove clock icon
                                    }}
                                    slotProps={{
                                        textField: {
                                            className: 'custom-timepicker',
                                            readOnly: false,
                                        },
                                    }}
                                />
                            </LocalizationProvider>
                    </div>
                    <div>
                        <label htmlFor="end-time">End Time <span className='required-field'>*</span></label>
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <TimePicker
                                    ampm={true}
                                    localeText={{
                                        timePickerToolbarTitle: 'Select time',
                                    }}
                                    className="custom-time-picker"
                                    id="end-time"
                                    value={scheduleClassFormData.class_extra_end_time}
                                    onChange={handleScheduleEndTimeChange}
                                    minTime={
                                        scheduleClassFormData.class_extra_start_time
                                            ? dayjs(scheduleClassFormData.class_extra_start_time).add(1, 'hour') // Add 1 hour to start time
                                            : null // No restriction if start time is not selected
                                    }
                                    slots={{
                                        openPickerIcon: () => null, // Remove clock icon
                                    }}
                                    slotProps={{
                                        textField: {
                                            className: 'custom-timepicker',
                                            readOnly: false,
                                        },
                                    }}
                                />
                            </LocalizationProvider>
                    </div>
                    <div>
                        <label htmlFor="class-type">Type <span className='required-field'>*</span></label>
                        <select
                            name="class-type"
                            id="class-type"
                            value={scheduleClassFormData.class_type}
                            onChange={handleScheduleClassTypeChange}
                        >
                            <option value="" disabled>Select Type</option>
                            <option value="replacement class">Replacement Class</option>
                            <option value="remedial class">Remedial Class</option>
                            <option value="revision class">Revision Class</option>
                        </select>
                    </div>
                </div>
                <div className="button">
                    <button type="button" className="form-button" id="schedule-class-cancel" onClick={onClose}>Cancel</button>
                    <button type="submit" className="form-button" id="schedule-class-submit">Schedule Class</button>
                </div>
            </form>
        </div>
        </>
    )
}

export const RequestExtraClassForm = ( { isOpen, onClose, running_course_id } ) => {
    const [requestExtraClassFormData, setRequestExtraClassFormData] = useState({
        // extra_class_date: dayjs(), // Default to today's date
        extra_class_date: null, // Default to today's date
        extra_class_start_time: null, // Changed to null for dayjs objects
        extra_class_end_time: null,   // Changed to null for dayjs objects
        extra_class_request_type: '',
        extra_class_reason: '',
        extra_class_attachment: null, // to handle file uploads later
    });

    const [datePickerOpen, setDatePickerOpen] = useState(false);
    const datePickerRef = useRef(null);

    const { showToast } = useToast();

    const handleRequestDateChange = (newValue) => {
        setRequestExtraClassFormData({
            ...requestExtraClassFormData,
            extra_class_date: newValue, // Keep as dayjs object, don't format here
        });
    }

    // Fixed: Handle dayjs objects for time pickers
    const handleRequestStartTimeChange = (newValue) => {
        setRequestExtraClassFormData({
            ...requestExtraClassFormData,
            extra_class_start_time: newValue, // newValue is a dayjs object
        });
    }

    const handleRequestEndTimeChange = (newValue) => {
        setRequestExtraClassFormData({
            ...requestExtraClassFormData,
            extra_class_end_time: newValue, // newValue is a dayjs object
        });
    }

    const handleRequestClassTypeChange = (e) => {
        setRequestExtraClassFormData({
            ...requestExtraClassFormData,
            extra_class_request_type: e.target.value,
        });
    }

    const handleRequestReasonChange = (e) => {
        setRequestExtraClassFormData({
            ...requestExtraClassFormData,
            extra_class_reason: e.target.value,
        });
    }

    const handleAttachmentsChange = (files) => {
        // Don't wrap in array - files is already an array from FileUpload
        setRequestExtraClassFormData({
            ...requestExtraClassFormData,
            extra_class_attachment: files, // Remove the wrapping array
        });
        console.log("Files received:", files);
    };

    // Handle Submit - Backend
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Check if the required fields are filled
            if (!requestExtraClassFormData.extra_class_date || !requestExtraClassFormData.extra_class_start_time || !requestExtraClassFormData.extra_class_end_time || !requestExtraClassFormData.extra_class_request_type) {
                showToast("Please fill in all required fields", "error");
                return;
            }

            // Upload files first if any to Supabase Storage
            let attachmentMetadata = [];
            // Step 1: Upload files to Supabase Storage (if any files selected)
            if (requestExtraClassFormData.extra_class_attachment && requestExtraClassFormData.extra_class_attachment.length > 0) {
                showToast("Uploading files and submitting form...", "info");

                // Convert FileList into serializable format
                const fileData = await Promise.all(
                    requestExtraClassFormData.extra_class_attachment.map(async (file) => ({
                        name: file.name,
                        type: file.type,
                        size: file.size,
                        lastModified: file.lastModified,
                        data: Array.from(new Uint8Array(await file.arrayBuffer())) // Convert to array
                    }))
                );

                const uploadResult = await window.electronAPI.uploadMultipleFiles(
                    fileData,
                    'attachments',
                    'extra-class-requests'
                );
                console.log("Upload result:", uploadResult);

                if (!uploadResult.success) {
                    throw new Error("File upload failed");
                }
                
                attachmentMetadata = uploadResult.uploaded;
            }

            // Step 2: Prepare form data with file metadata
            const submissionData = {
                running_course_id: running_course_id,
                extra_class_date: requestExtraClassFormData.extra_class_date
                    ? requestExtraClassFormData.extra_class_date.toISOString()
                    : null,
                extra_class_start_time: requestExtraClassFormData.extra_class_start_time
                    ? requestExtraClassFormData.extra_class_start_time.format('HH:mm:ss')
                    : null,
                extra_class_end_time: requestExtraClassFormData.extra_class_end_time
                    ? requestExtraClassFormData.extra_class_end_time.format('HH:mm:ss')
                    : null,
                extra_class_request_type: requestExtraClassFormData.extra_class_request_type,
                extra_class_reason: requestExtraClassFormData.extra_class_reason,
                extra_class_attachment: attachmentMetadata, // Store file metadata in JSONB column
            };

            // Step 3: Insert New Row
            const response = await window.electronAPI.insertNewRow("EXTRA_CLASS_REQUEST_T", submissionData);
            if (response.success && response.result && response.result.length > 0) {
                showToast("Extra class request sent successfully", "success");
                setRequestExtraClassFormData({
                    extra_class_date: null, // Reset to null for dayjs objects
                    extra_class_start_time: null, // Reset to null for dayjs objects
                    extra_class_end_time: null,   // Reset to null for dayjs objects
                    extra_class_request_type: '',
                    extra_class_reason: '',
                    extra_class_attachment: null, // Reset file input
                });
                onClose(); // Close the form after successful submission
            } else {
                console.error("Failed to insert new extra class request:", response.error);
                showToast("Failed to send extra class request", "error");
            }
        } catch (error) {
            console.error("Failed to insert new extra class request: ", error.message);
            showToast("Failed to send extra class request", "error");
        }
    }

    if (!isOpen) return null; // If isOpen is false, don't render the form

    return (
        <>
        <div id="overlay">
            <form className="form request-class-pop-up" onSubmit={handleSubmit}>
                <p className="form-heading">Extra Class Request Form</p>
                <div>
                    <div>
                        <label htmlFor="requested-date">Requested Date <span className='required-field'>*</span></label>
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <DesktopDatePicker
                                    ref={datePickerRef}
                                    open={datePickerOpen}
                                    onOpen={() => setDatePickerOpen(true)}
                                    onClose={() => setDatePickerOpen(false)}
                                    format="DD MMMM YYYY"
                                    inputFormat="DD MMMM YYYY"
                                    minDate={dayjs()} // Prevent past dates
                                    value={requestExtraClassFormData.extra_class_date || null}
                                    onChange={handleRequestDateChange}
                                    slots={{
                                        openPickerIcon: () => null, // This removes the icon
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
                                />
                            </LocalizationProvider>
                    </div>
                    <div>
                        <label htmlFor="start-time">Start Time <span className='required-field'>*</span></label>
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <TimePicker
                                    ampm={true}
                                    localeText={{
                                        timePickerToolbarTitle: 'Select time',
                                    }}
                                    // minTime={dayjs()} // Prevent past times
                                    minTime={
                                        requestExtraClassFormData.extra_class_date &&
                                        dayjs(requestExtraClassFormData.extra_class_date).isSame(dayjs(), 'day')
                                            ? dayjs() // If today, use current time
                                            : null    // If future date, no minimum time restriction
                                    }
                                    className="custom-time-picker"
                                    id="start-time"
                                    value={requestExtraClassFormData.extra_class_start_time}
                                    onChange={handleRequestStartTimeChange}
                                    slots={{
                                        openPickerIcon: () => null, // Remove clock icon
                                    }}
                                    slotProps={{
                                        textField: {
                                            className: 'custom-timepicker',
                                            readOnly: false,
                                        },
                                    }}
                                />
                            </LocalizationProvider>
                    </div>
                    <div>
                        <label htmlFor="end-time">End Time <span className='required-field'>*</span></label>
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <TimePicker
                                    ampm={true}
                                    localeText={{
                                        timePickerToolbarTitle: 'Select time',
                                    }}
                                    className="custom-time-picker"
                                    id="end-time"
                                    value={requestExtraClassFormData.extra_class_end_time}
                                    onChange={handleRequestEndTimeChange}
                                    minTime={
                                        requestExtraClassFormData.extra_class_start_time
                                            ? dayjs(requestExtraClassFormData.extra_class_start_time).add(1, 'hour') // Add 1 hour to start time
                                            : null // No restriction if start time is not selected
                                    }
                                    slots={{
                                        openPickerIcon: () => null, // Remove clock icon
                                    }}
                                    slotProps={{
                                        textField: {
                                            className: 'custom-timepicker',
                                            readOnly: false,
                                        },
                                    }}
                                />
                            </LocalizationProvider>
                    </div>
                    <div>
                        <label htmlFor="class-type">Type <span className='required-field'>*</span></label>
                        <select
                            name="class-type"
                            id="class-type"
                            value={requestExtraClassFormData.extra_class_request_type}
                            onChange={handleRequestClassTypeChange}
                        >
                            <option value="" disabled>Select Type</option>
                            <option value="replacement class">Replacement Class</option>
                            <option value="remedial class">Remedial Class</option>
                            <option value="revision class">Revision Class</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="reason">Reason</label>
                        <textarea name="reason" id="reason" style={{ resize: 'none', height: '100px' }} placeholder='Type...' value={requestExtraClassFormData.extra_class_reason} onChange={handleRequestReasonChange}></textarea>
                    </div>
                    <div>
                        <label htmlFor="attachments-upload">Attachments</label>
                        {/* <input type="file" multiple name="attachments" id="attachments-upload" onChange={handleAttachmentsChange} /> */}
                        <FileUpload
                            onFilesChange={handleAttachmentsChange}
                        />
                    </div>
                </div>
                <div className="button">
                    <button type="button" className="form-button" id="schedule-class-cancel" onClick={onClose}>Cancel</button>
                    <button type="submit" className="form-button" id="schedule-class-submit">Send</button>
                </div>
            </form>
        </div>
        </>
    )
}

export const RequestCancelClassForm = ( { isOpen, onClose, class_item } ) => {
    const [requestCancelClassFormData, setRequestCancelClassFormData] = useState({
        class_id: class_item.class_id,
        cancellation_reason: '',
        cancellation_solution: '',
        cancellation_attachment: null, // to handle file uploads later
    });

    const { showToast } = useToast();

    const handleRequestReasonChange = (e) => {
        setRequestCancelClassFormData({
            ...requestCancelClassFormData,
            cancellation_reason: e.target.value,
        });
    }

    const handleRequestSolutionChange = (e) => {
        setRequestCancelClassFormData({
            ...requestCancelClassFormData,
            cancellation_solution: e.target.value,
        });
    }

    const handleAttachmentsChange = (files) => {
        // Don't wrap in array - files is already an array from FileUpload
        setRequestCancelClassFormData({
            ...requestCancelClassFormData,
            cancellation_attachment: files, // Remove the wrapping array
        });
        console.log("Files received:", files);
    };

    // Handle Submit - Backend
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Check if the required fields are filled
            if (!requestCancelClassFormData.cancellation_reason) {
                showToast("Please fill in all required fields", "error");
                return;
            }

            // Upload files first if any to Supabase Storage
            let attachmentMetadata = [];
            // Step 1: Upload files to Supabase Storage (if any files selected)
            if (requestCancelClassFormData.cancellation_attachment && requestCancelClassFormData.cancellation_attachment.length > 0) {
                showToast("Uploading files and submitting form...", "info");

                // Convert FileList into serializable format
                const fileData = await Promise.all(
                    requestCancelClassFormData.cancellation_attachment.map(async (file) => ({
                        name: file.name,
                        type: file.type,
                        size: file.size,
                        lastModified: file.lastModified,
                        data: Array.from(new Uint8Array(await file.arrayBuffer())) // Convert to array
                    }))
                );

                const uploadResult = await window.electronAPI.uploadMultipleFiles(
                    fileData,
                    'attachments',
                    'cancel-class-requests'
                );
                console.log("Upload result:", uploadResult);

                if (!uploadResult.success) {
                    throw new Error("File upload failed");
                }
                
                attachmentMetadata = uploadResult.uploaded;
            }

            // Step 2: Prepare form data with file metadata
            const submissionData = {
                class_id: class_item.class_id,
                cancellation_reason: requestCancelClassFormData.cancellation_reason,
                cancellation_solution: requestCancelClassFormData.cancellation_solution,
                cancellation_attachment: attachmentMetadata, // Store file metadata in JSONB column
            };

            // Step 3: Insert New Row
            const response = await window.electronAPI.insertNewRow("CLASS_CANCELLATION_REQUEST_T", submissionData);
            if (response.success && response.result && response.result.length > 0) {
                showToast("Extra class request sent successfully", "success");
                setRequestCancelClassFormData({
                    class_id: null,
                    cancellation_reason: '',
                    cancellation_solution: '',
                    cancellation_attachment: null, // Reset file input
                });
                onClose(); // Close the form after successful submission
            } else {
                console.error("Failed to insert new cancel class request:", response.error);
                showToast("Failed to send cancel class request", "error");
            }
        } catch (error) {
            console.error("Failed to insert new cancel class request: ", error.message);
            showToast("Failed to send cancel class request", "error");
        }
    }

    if (!isOpen) return null; // If isOpen is false, don't render the form

    return (
        <>
        <div id="overlay">
            <form className="form request-class-pop-up" onSubmit={handleSubmit}>
                <p className="form-heading">Class Cancellation Request Form</p>
                <div>
                    <div>
                        <label htmlFor="selected-date">Selected Date <span className='required-field'>*</span></label>
                        <input name="selected_date" id="selected_date" style={{ cursor: 'default'}} value={class_item.class_date} disabled></input>
                    </div>
                    <div>
                        <label htmlFor="class-time">Time <span className='required-field'>*</span></label>
                        <input name="class_time" id="class_time" style={{ cursor: 'default'}} value={`${class_item.class_start_time} - ${class_item.class_end_time}`} disabled></input>
                    </div>
                    <div>
                        <label htmlFor="reason">Reason</label>
                        <textarea name="reason" id="reason" style={{ resize: 'none', height: '100px' }} placeholder='Type...' value={requestCancelClassFormData.cancellation_reason} onChange={handleRequestReasonChange}></textarea>
                    </div>
                    <div>
                        <label htmlFor="reason">Proposed Solution</label>
                        <textarea name="reason" id="reason" style={{ resize: 'none', height: '100px' }} placeholder='Type...' value={requestCancelClassFormData.cancellation_solution} onChange={handleRequestSolutionChange}></textarea>
                    </div>
                    <div>
                        <label htmlFor="attachments-upload">Attachments</label>
                        {/* <input type="file" multiple name="attachments" id="attachments-upload" onChange={handleAttachmentsChange} /> */}
                        <FileUpload
                            onFilesChange={handleAttachmentsChange}
                        />
                    </div>
                </div>
                <div className="button">
                    <button type="button" className="form-button" id="schedule-class-cancel" onClick={onClose}>Cancel</button>
                    <button type="submit" className="form-button" id="schedule-class-submit">Send</button>
                </div>
            </form>
        </div>
        </>
    )
}

export const CancelClassForm = ({ isOpen, onClose, class_item, reloadTable }) => {
    const { showToast } = useToast();
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await window.electronAPI.deleteRow("COURSE_CLASS_T", "class_id", class_item.class_id)
            if (response.success) {
                reloadTable();
                showToast("Class cancelled successfully", "success");
                onClose(); // Close the form after successful submission
            } else {
                console.error("Failed to delete class:", response.error);
                showToast("Failed to cancel class", "error");
            }
        } catch (error) {
            console.error("Failed to delete class: ", error.message);
            showToast("Failed to cancel class", "error");
        }
    }

    if (!isOpen) return null; // If isOpen is false, don't render the form

    return (
        <>
        <div id="overlay">
            <form className="form schedule-class-pop-up" onSubmit={handleSubmit}>
                <p className="form-heading">Class Cancellation</p>
                <div>
                    Are you sure you want to cancel this class?
                </div>
                <div className="button">
                    <button type="button" className="form-button" id="delete-class-cancel" onClick={onClose}>Back</button>
                    <button type="submit" className="form-button" id="schedule-class-submit">Confirm</button>
                </div>
            </form>
        </div>
        </>
    )
}

export const EditClassTopicForm = ( { isOpen, onClose, class_item, reloadTable } ) => {
    const [ classTopic, setClassTopic ] = useState(class_item.topic || 'NULL');

    const { showToast } = useToast();

    const handleClassTopicChange = (e) => {
        setClassTopic(e.target.value,);
    }

    // Handle Submit - Backend
    console.log(class_item);
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await window.electronAPI.updateRow(
                    "COURSE_CLASS_T",
                    "class_topic",
                    classTopic,
                    "class_id",
                    class_item.class_id
                );
            if (response.success && response.result) {
                reloadTable();
                showToast("Class topic updated successfully", "success");
                setClassTopic(null);
                onClose(); // Close the form after successful submission
            } else {
                console.error("Failed to update class topic:", response.error);
                showToast("Failed to update class topic", "error");
            }
        } catch (error) {
            console.error("Failed to update class topic: ", error.message);
            showToast("Failed to update class topic", "error");
        }
    }

    if (!isOpen) return null; // If isOpen is false, don't render the form

    return (
        <>
        <div id="overlay">
            <form className="form request-class-pop-up" onSubmit={handleSubmit}>
                <p className="form-heading">Edit Class Topic</p>
                <div>
                    <div>
                        <label htmlFor="selected-date">Selected Date</label>
                        <input name="selected_date" id="selected_date" style={{ cursor: 'default'}} value={class_item.class_date} disabled></input>
                    </div>
                    <div>
                        <label htmlFor="class-time">Time</label>
                        <input name="class_time" id="class_time" style={{ cursor: 'default'}} value={`${class_item.class_start_time} - ${class_item.class_end_time}`} disabled></input>
                    </div>
                    <div>
                        <label htmlFor="class-time">Topic <span className='required-field'>*</span></label>
                        <input name="class_topic" id="class_topic" style={{ cursor: 'default'}} value={classTopic} onChange={handleClassTopicChange} autoFocus></input>
                    </div>
                </div>
                <div className="button">
                    <button type="button" className="form-button" id="schedule-class-cancel" onClick={onClose}>Cancel</button>
                    <button type="submit" className="form-button" id="schedule-class-submit">Save</button>
                </div>
            </form>
        </div>
        </>
    )
}