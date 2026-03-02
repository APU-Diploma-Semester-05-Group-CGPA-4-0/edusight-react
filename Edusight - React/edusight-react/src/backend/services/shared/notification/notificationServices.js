// src/services/notificationService.js
const supabase = require('../../../config/supabaseClient.js');

/**
 * Generate notifications for students based on grades and attendance
 * @param {string} studentId - The student ID
 * @returns {Promise<Object>} - Success status and notifications array
 */
async function generateStudentNotifications(studentId) {
    try {
        const notifications = [];

        // Check for low grades
        const gradeNotification = await checkStudentGrades(studentId);
        if (gradeNotification) {
            notifications.push(gradeNotification);
        }

        // Check for poor attendance
        const attendanceNotification = await checkStudentAttendance(studentId);
        if (attendanceNotification) {
            notifications.push(attendanceNotification);
        }

        return {
            success: true,
            result: {
                notifications,
                unreadCount: notifications.length
            }
        };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Check student grades and return notification if average is below 50%
 * @param {string} studentId - The student ID
 * @returns {Promise<Object|null>} - Notification object or null
 */
async function checkStudentGrades(studentId) {
    try {
        // Get all final marks for the student from assessments, assignments, and exams
        const [assessments, assignments, exams] = await Promise.all([
            supabase
                .from('STUDENT_COURSE_ASSESSMENT_T')
                .select('final_marks')
                .eq('student_number', studentId)
                .not('final_marks', 'is', null),
            
            supabase
                .from('STUDENT_COURSE_ASSIGNMENT_T')
                .select('final_marks')
                .eq('student_number', studentId)
                .not('final_marks', 'is', null),
            
            supabase
                .from('STUDENT_COURSE_EXAM_T')
                .select('final_marks')
                .eq('student_number', studentId)
                .not('final_marks', 'is', null)
        ]);

        // Combine all marks
        const allMarks = [
            ...(assessments.data || []),
            ...(assignments.data || []),
            ...(exams.data || [])
        ].map(item => item.final_marks).filter(mark => mark !== null && mark !== undefined);

        if (allMarks.length === 0) {
            return null; // No grades to evaluate
        }

        // Calculate average
        const average = allMarks.reduce((sum, mark) => sum + parseFloat(mark), 0) / allMarks.length;

        if (average < 50) {
            return {
                id: `low-grades-${studentId}-${Date.now()}`,
                title: "Low Grades Warning",
                message: `Your current average grade is ${average.toFixed(1)}%. This is below the minimum requirement of 50%. Please consider seeking academic support.`,
                type: "warning",
                priority: "high",
                icon_type: "low-icon",
                isRead: false,
                createdAt: new Date().toISOString(),
                actionUrl: "/grades"
            };
        }

        return null;
    } catch (error) {
        console.error('Error checking student grades:', error);
        return null;
    }
}

/**
 * Check student attendance and return notification if below 80%
 * @param {string} studentId - The student ID
 * @returns {Promise<Object|null>} - Notification object or null
 */
async function checkStudentAttendance(studentId) {
    try {
        const { data: attendanceRecords, error } = await supabase
            .from('STUDENT_ATTENDANCE_T')
            .select('attendance_status')
            .eq('student_number', studentId);

        if (error) throw error;

        if (!attendanceRecords || attendanceRecords.length === 0) {
            return null; // No attendance records
        }

        const totalRecords = attendanceRecords.length;
        const presentCount = attendanceRecords.filter(record =>
            record.attendance_status === 'present' || record.attendance_status === 'Present'
        ).length;

        const attendancePercentage = (presentCount / totalRecords) * 100;

        if (attendancePercentage < 80) {
            return {
                id: `poor-attendance-${studentId}-${Date.now()}`,
                title: "Poor Attendance Alert",
                message: `Your attendance is ${attendancePercentage.toFixed(1)}% (${presentCount}/${totalRecords}). Minimum required attendance is 80%. Please improve your attendance to avoid academic penalties.`,
                type: "warning",
                priority: "high",
                icon_type: "people-icon",
                isRead: false,
                createdAt: new Date().toISOString(),
                actionUrl: "/attendance"
            };
        }

        return null;
    } catch (error) {
        console.error('Error checking student attendance:', error);
        return null;
    }
}

/**
 * Generate notifications for lecturers
 * @param {string} lecturerId - The lecturer ID
 * @returns {Promise<Object>} - Success status and notifications array
 */
async function generateLecturerNotifications(lecturerId) {
    try {
        const notifications = [];

        // Check for grading due dates (3 days prior)
        const gradingNotifications = await checkLecturerGradingDueDates(lecturerId);
        notifications.push(...gradingNotifications);

        // Check for non-compliant courses
        const complianceNotifications = await checkLecturerCourseCompliance(lecturerId);
        notifications.push(...complianceNotifications);

        return {
            success: true,
            result: {
                notifications,
                unreadCount: notifications.length
            }
        };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Check for grading due dates 3 days prior
 * @param {string} lecturerId - The lecturer ID
 * @returns {Promise<Array>} - Array of notification objects
 */
async function checkLecturerGradingDueDates(lecturerId) {
    try {
        console.log('🎓 [LECTURER] Starting grading check for lecturer:', lecturerId);
        
        const notifications = [];
        const now = new Date();
        const threeDaysFromNow = new Date();
        threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
        const threeDaysFromNowStr = threeDaysFromNow.toISOString().split('T')[0];
        const todayStr = now.toISOString().split('T')[0];

        console.log('📅 [LECTURER] Date range - Today:', todayStr, 'to Three days from now:', threeDaysFromNowStr);

        // First, let's see ALL assessments for this lecturer (no date filter)
        const { data: allAssessments } = await supabase
            .from('COURSE_ASSESSMENT_T')
            .select('*, RUNNING_COURSE_T!inner(lecturer_number, running_course_id, intake_id)')
            .eq('RUNNING_COURSE_T.lecturer_number', lecturerId);

        console.log(`📚 [LECTURER] Found ${allAssessments?.length || 0} total assessments for lecturer`);
        console.log('📚 [LECTURER] All assessments:', allAssessments);

        // Check assessments with date filtering
        const { data: assessments, error: assessmentError } = await supabase
            .from('COURSE_ASSESSMENT_T')
            .select('*, RUNNING_COURSE_T!inner(lecturer_number, running_course_id, intake_id)')
            .eq('RUNNING_COURSE_T.lecturer_number', lecturerId)
            .lte('assessment_grading_due_date_time', threeDaysFromNowStr)
            .gte('assessment_grading_due_date_time', todayStr);

        console.log(`📊 [LECTURER] Assessments due within 3 days:`, assessments?.length || 0);
        console.log('📊 [LECTURER] Assessment details:', assessments);
        if (assessmentError) console.error('❌ [LECTURER] Assessment query error:', assessmentError);

        // Check assignments
        const { data: assignments, error: assignmentError } = await supabase
            .from('COURSE_ASSIGNMENT_T')
            .select('*, RUNNING_COURSE_T!inner(lecturer_number, running_course_id, intake_id)')
            .eq('RUNNING_COURSE_T.lecturer_number', lecturerId)
            .lte('assignment_grading_due_date_time', threeDaysFromNowStr)
            .gte('assignment_grading_due_date_time', todayStr);

        console.log(`📝 [LECTURER] Assignments due within 3 days:`, assignments?.length || 0);
        console.log('📝 [LECTURER] Assignment details:', assignments);
        if (assignmentError) console.error('❌ [LECTURER] Assignment query error:', assignmentError);

        // Check exams
        const { data: exams, error: examError } = await supabase
            .from('COURSE_EXAM_T')
            .select('*, RUNNING_COURSE_T!inner(lecturer_number, running_course_id, intake_id)')
            .eq('RUNNING_COURSE_T.lecturer_number', lecturerId)
            .lte('exam_grading_due_date_time', threeDaysFromNowStr)
            .gte('exam_grading_due_date_time', todayStr);

        console.log(`📋 [LECTURER] Exams due within 3 days:`, exams?.length || 0);
        console.log('📋 [LECTURER] Exam details:', exams);
        if (examError) console.error('❌ [LECTURER] Exam query error:', examError);

        // Log each assessment's grading status and dates
        if (allAssessments) {
            allAssessments.forEach(assessment => {
                const dueDate = new Date(assessment.assessment_grading_due_date_time);
                const isWithinRange = dueDate >= now && dueDate <= threeDaysFromNow;
                console.log(`🔍 [LECTURER] Assessment "${assessment.assessment_name}":
                    - Due: ${assessment.assessment_grading_due_date_time}
                    - Status: ${assessment.assessment_grading_status || 'Unknown'}
                    - Within range: ${isWithinRange}
                    - Already graded: ${assessment.assessment_grading_status === 'graded' ? 'YES' : 'NO'}`);
            });
        }

        // Create notifications for each type
        if (assessments) {
            assessments.forEach(assessment => {
                // Check if already graded
                if (assessment.assessment_grading_status === 'graded') {
                    console.log(`⏭️ [LECTURER] Skipping assessment "${assessment.assessment_name}" - already graded`);
                    return;
                }
                
                console.log(`✅ [LECTURER] Creating notification for assessment "${assessment.assessment_name}"`);
                notifications.push({
                    id: `assessment-due-${assessment.id}-${Date.now()}`,
                    title: "Assessment Grading Due Soon",
                    message: `Assessment "${assessment.assessment_details}" grading is due on ${new Date(assessment.assessment_grading_due_date_time).toLocaleDateString()}.`,
                    type: "reminder",
                    priority: "medium",
                    icon_type: "time-icon",
                    isRead: false,
                    createdAt: new Date().toISOString(),
                    courseId: assessment.RUNNING_COURSE_T?.running_course_id || 'Unknown',
                    intakeCode: assessment.RUNNING_COURSE_T?.intake_id || 'Unknown'
                });
            });
        }

        if (assignments) {
            assignments.forEach(assignment => {
                if (assignment.assignment_grading_status === 'graded') {
                    console.log(`⏭️ [LECTURER] Skipping assignment "${assignment.assignment_name}" - already graded`);
                    return;
                }
                
                console.log(`✅ [LECTURER] Creating notification for assignment "${assignment.assignment_name}"`);
                notifications.push({
                    id: `assignment-due-${assignment.id}-${Date.now()}`,
                    title: "Assignment Grading Due Soon",
                    message: `Assignment "${assignment.assignment_title}" grading is due on ${new Date(assignment.assignment_grading_due_date_time).toLocaleDateString()}.`,
                    type: "reminder",
                    priority: "medium",
                    icon_type: "time-icon",
                    isRead: false,
                    createdAt: new Date().toISOString(),
                    courseId: assignment.RUNNING_COURSE_T?.running_course_id || 'Unknown',
                    intakeCode: assignment.RUNNING_COURSE_T?.intake_id || 'Unknown'
                });
            });
        }

        if (exams) {
            exams.forEach(exam => {
                if (exam.exam_grading_status === 'graded') {
                    console.log(`⏭️ [LECTURER] Skipping exam "${exam.exam_name}" - already graded`);
                    return;
                }
                
                console.log(`✅ [LECTURER] Creating notification for exam "${exam.exam_name}"`);
                notifications.push({
                    id: `exam-due-${exam.id}-${Date.now()}`,
                    title: "Exam Grading Due Soon",
                    message: `Exam "${exam.exam_details}" grading is due on ${new Date(exam.exam_grading_due_date_time).toLocaleDateString()}.`,
                    type: "reminder",
                    priority: "medium",
                    icon_type: "time-icon",
                    isRead: false,
                    createdAt: new Date().toISOString(),
                    courseId: exam.RUNNING_COURSE_T?.running_course_id || 'Unknown',
                    intakeCode: exam.RUNNING_COURSE_T?.intake_id || 'Unknown'
                });
            });
        }

        console.log(`🎯 [LECTURER] Final result: ${notifications.length} grading notifications created`);
        return notifications;
    } catch (error) {
        console.error('❌ [LECTURER] Error checking grading due dates:', error);
        return [];
    }
}

/**
 * Check for non-compliant courses for lecturer
 * @param {string} lecturerId - The lecturer ID
 * @returns {Promise<Array>} - Array of notification objects
 */
async function checkLecturerCourseCompliance(lecturerId) {
    try {
        const { data: nonCompliantCourses, error } = await supabase
            .from('RUNNING_COURSE_T')
            .select('*, COURSE_T(course_name)')
            .eq('lecturer_number', lecturerId)
            .eq('running_course_status', 'non-compliant');

        if (error) throw error;

        return (nonCompliantCourses || []).map(course => ({
            id: `non-compliant-${course.id}-${Date.now()}`,
            title: "Course Compliance Issue",
            message: `Course "${course.COURSE_T?.course_name}" (${course.course_code || 'Unknown ID'} - Intake: ${course.intake_id || 'Unknown'}) is marked as non-compliant. Please review and take necessary actions.`,
            type: "warning",
            priority: "high",
            icon_type: "alert-icon",
            isRead: false,
            createdAt: new Date().toISOString(),
            courseId: course.running_course_id || 'Unknown',
            intakeCode: course.intake_code || 'Unknown'
        }));
    } catch (error) {
        console.error('Error checking course compliance:', error);
        return [];
    }
}

/**
 * Generate notifications for academic coordinators
 * @param {string} coordinatorId - The coordinator ID
 * @returns {Promise<Object>} - Success status and notifications array
 */
async function generateCoordinatorNotifications(coordinatorId) {
    try {
        const notifications = [];

        // Get coordinator's department first
        const { data: coordinator } = await supabase
            .from('USER_T')
            .select('user_department')
            .eq('user_id', coordinatorId)
            .single();

        if (!coordinator?.user_department) {
            return { success: true, result: { notifications: [], unreadCount: 0 } };
        }

        // Check for grading due dates (same as lecturer)
        const gradingNotifications = await checkLecturerGradingDueDates(coordinatorId);
        notifications.push(...gradingNotifications);

        // Check for non-compliant courses in the same department
        const complianceNotifications = await checkDepartmentCourseCompliance(coordinator.user_department);
        notifications.push(...complianceNotifications);

        return {
            success: true,
            result: {
                notifications,
                unreadCount: notifications.length
            }
        };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Check for non-compliant courses in the same department
 * @param {string} departmentId - The department ID
 * @returns {Promise<Array>} - Array of notification objects
 */
async function checkDepartmentCourseCompliance(departmentId) {
    try {
        // Use console.log instead of alert for backend debugging
        console.log('🔍 [BACKEND] Starting compliance check for department:', departmentId);
        console.log('🔍 [BACKEND] Department ID type:', typeof departmentId);
        
        // First, let's see what's in RUNNING_COURSE_T with non-compliant status
        const { data: allNonCompliant, error: error1 } = await supabase
            .from('RUNNING_COURSE_T')
            .select('*')
            .eq('running_course_status', 'non-compliant');
        
        console.log(`📊 [BACKEND] Found ${allNonCompliant?.length || 0} non-compliant courses total`);
        console.log('📊 [BACKEND] All non-compliant courses:', allNonCompliant);
        
        // Now let's try the full query with joins
        const { data: nonCompliantCourses, error } = await supabase
            .from('RUNNING_COURSE_T')
            .select(`
                *,
                COURSE_T(
                    course_name,
                    programme_id,
                    PROGRAMME_T(
                        programme_name,
                        programme_department
                    )
                )
            `)
            .eq('running_course_status', 'non-compliant');
            
        console.log('🔗 [BACKEND] Non-compliant courses with joins:', nonCompliantCourses);
        
        if (error) {
            console.error('❌ [BACKEND] Query error:', error);
            throw error;
        }

        // Filter by department in JavaScript since the SQL filter might not work
        const filteredCourses = nonCompliantCourses?.filter(course => {
            const deptId = course.COURSE_T?.PROGRAMME_T?.programme_department;
            console.log(`🏢 [BACKEND] Course ${course.course_code} belongs to dept: ${deptId} (type: ${typeof deptId}), looking for: ${departmentId} (type: ${typeof departmentId})`);
            return deptId === departmentId;
        }) || [];
        
        console.log('✅ [BACKEND] Filtered courses for department:', filteredCourses.length, 'courses');
        console.log('✅ [BACKEND] Filtered courses details:', filteredCourses);

        const notifications = filteredCourses.map(course => ({
            id: `dept-non-compliant-${course.running_course_id}-${Date.now()}`,
            title: "Department Course Compliance Issue",
            message: `Course "${course.COURSE_T?.course_name || course.course_code}" (${course.running_course_id || 'Unknown ID'} - Intake: ${course.intake_id || 'Unknown'}) in programme "${course.COURSE_T?.PROGRAMME_T?.programme_name || 'Unknown'}" is non-compliant. Coordinator action may be required.`,
            type: "warning",
            priority: "medium",
            icon_type: "alert-icon",
            isRead: false,
            createdAt: new Date().toISOString(),
            courseId: course.running_course_id || 'Unknown',
            intakeCode: course.intake_id || 'Unknown'
        }));
        
        console.log(`🎯 [BACKEND] Returning ${notifications.length} notifications`);
        return notifications;
    } catch (error) {
        console.error('❌ [BACKEND] Error checking department course compliance:', error);
        return [];
    }
}

/**
 * Main function to generate notifications based on user role
 * @param {string} userId - The user ID
 * @param {string} role - The user role ('student', 'lecturer', 'academic-coordinator')
 * @returns {Promise<Object>} - Success status and notifications
 */
async function generateNotifications(userId, role) {
    try {
        switch (role.toLowerCase()) {
            case 'student':
                return await generateStudentNotifications(userId);
            case 'lecturer':
                return await generateLecturerNotifications(userId);
            case 'academic-coordinator':
                console.log('📚 Calling coordinator notifications...');
                return await generateCoordinatorNotifications(userId);
            default:
                return {
                    success: true,
                    result: { notifications: [], unreadCount: 0 }
                };
        }
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Get notification statistics for a user
 * @param {string} userId - The user ID
 * @param {string} role - The user role
 * @returns {Promise<Object>} - Success status and statistics
 */
async function getNotificationStats(userId, role) {
    try {
        const { success, result, error } = await generateNotifications(userId, role);
        
        if (!success) {
            return { success: false, error };
        }

        const notifications = result.notifications || [];
        const total = notifications.length;
        const highPriority = notifications.filter(n => n.priority === 'high').length;
        const warnings = notifications.filter(n => n.type === 'warning').length;
        const reminders = notifications.filter(n => n.type === 'reminder').length;

        return {
            success: true,
            result: {
                total,
                unread: total, // All generated notifications are considered unread
                highPriority,
                warnings,
                reminders
            }
        };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

module.exports = {
    generateNotifications,
    generateStudentNotifications,
    generateLecturerNotifications,
    generateCoordinatorNotifications,
    getNotificationStats,
    checkStudentGrades,
    checkStudentAttendance,
    checkLecturerGradingDueDates,
    checkLecturerCourseCompliance,
    checkDepartmentCourseCompliance
};