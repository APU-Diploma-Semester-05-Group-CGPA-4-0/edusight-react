export async function displayCourseSpecialCaseStudentProfile(studentId, runningCourseId) {
    // fetch student personal info
    const studentData = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        'user_id',
        studentId,
        'user_full_name, user_email, student_intake_id, user_gender, student_risk_flag_frequency'
    )
    if (!studentData.success) {
        return { success: false, error: studentData.error };
    };

    const extractedStudentData = studentData.result[0];

    // fetch student special case
    const studentSpecialCase = await window.electronAPI.conditionalFetchRow(
        'SPECIAL_CASE_SOLUTION_TRACKING_T',
        'student_code',
        studentId,
        'special_case_id, special_case_description'
    )
    if (!studentSpecialCase.success) {
        return { success: false, error: studentSpecialCase.error };
    };

    // fetch student attendance
    const studentScheduledCourse = await window.electronAPI.conditionalFetchRow(
        'INTAKE_COURSE_SCHEDULE_T',
        'running_course_id',
        runningCourseId,
        'schedule_id, schedule_start_time, schedule_end_time'
    );
    if (!studentScheduledCourse.success) {
        return { success: false, error: studentScheduledCourse.error };
    };

    const scheduleId = studentScheduledCourse.result.map(c => c.schedule_id);
    const courseClass = await window.electronAPI.conditionalFetchRow(
        'COURSE_CLASS_T',
        'schedule_id',
        scheduleId,
        'schedule_id, class_id, class_topic, week'
    );
    if (!courseClass.success) {
        return { success: false, error: courseClass.error };
    };

    const classId = courseClass.result.map(c => c.class_id);
    const attendanceCourseClass = await window.electronAPI.conditionalFetchRow(
        'COURSE_CLASS_ATTENDANCE_T',
        'course_class_id',
        classId,
        'course_class_id, attendance_id, class_date'
    );
    if (!attendanceCourseClass.success) {
        return { success: false, error: attendanceCourseClass.error };
    };

    const attendanceId = attendanceCourseClass.result.map(a => a.attendance_id);
    const studentAttendance = await window.electronAPI.conditionalFetchRow(
        'STUDENT_ATTENDANCE_T',
        null,
        { attendance_id: attendanceId, student_number: studentId },
        'attendance_id, attendance_status'
    );
    if (!studentAttendance.success) {
        return { success: false, error: studentAttendance.error };
    };

    // map the result obtain and get the final attendance data
    const scheduleMap = Object.fromEntries(
        studentScheduledCourse.result.map(s => [s.schedule_id, s])
    );

    const classMap = Object.fromEntries(
        courseClass.result.map(c => [c.class_id, c])
    );

    const attendanceMap = Object.fromEntries(
        attendanceCourseClass.result.map(a => [a.attendance_id, a])
    );

    if (!scheduleMap || Object.keys(scheduleMap).length === 0) {
        return { success: false, error: "No schedule found for this course." };
    }


    console.log('scheduleMap:', scheduleMap);
    console.log('classMap:', classMap);
    console.log('attendanceMap:', attendanceMap);
    console.log('studentAttendance.result:', studentAttendance.result);

    const finalAttendanceResult = studentAttendance.result
        .map(sa => {
            const attendance = attendanceMap[sa.attendance_id];
            const classInfo = classMap[attendance.course_class_id];
            const scheduleInfo = scheduleMap[classInfo.schedule_id];

            return {
                week: classInfo.week,
                date: attendance.class_date,
                topic: classInfo.class_topic,
                start_time: scheduleInfo.schedule_start_time,
                end_time: scheduleInfo.schedule_end_time,
                attendance_status: sa.attendance_status
            };
        })
        .sort(
            (a, b) => a.week - b.week
        );

    // calculate average attendance percentage
    const totalAttendance = finalAttendanceResult.length;
    const presentCount = finalAttendanceResult.filter(
        record => record.attendance_status === 'present').length;

    const attendancePercentage = totalAttendance > 0
        ? ((presentCount / totalAttendance) * 100).toFixed(2)
        : 0;


    // fetch student grade
    const courseAssessment = await window.electronAPI.conditionalFetchRow(
        'COURSE_ASSESSMENT_T',
        null,
        { running_course_id: runningCourseId, assessments_grading_status: 'graded' },
        'assessment_id, assessment_details'
    );
    if (!courseAssessment.success) {
        return { success: false, error: courseAssessment.error };
    };

    const assessmentID = courseAssessment.result.map(id => id.assessment_id);
    const studentAssessments = await window.electronAPI.conditionalFetchRow(
        'STUDENT_COURSE_ASSESSMENT_T',
        null,
        { assessment_id: assessmentID, student_number: studentId },
        'assessment_id, student_assessment_marks'
    );

    // calculate the average marks of student
    let total = 0;
    for (const mark of studentAssessments.result) {
        total += mark.student_assessment_marks;
    }
    const average = studentAssessments.result.length > 0 ? total / courseAssessment.result.length : 0;

    // map the result obtain and get the final assessment data
    const marksMap = Object.fromEntries(
        studentAssessments.result.map(s => [s.assessment_id, s])
    );

    const finalMarks = courseAssessment.result
        .map(ca => {
            const marks = marksMap[ca.assessment_id]?.student_assessment_marks ?? null;
            return {
                assessment_details: ca.assessment_details,
                mark: marks,
                created_datetime: ca.assessments_created_date_time
            };
        })
        .sort((a, b) => new Date(a.created_datetime) - new Date(b.created_datetime));

    // fetch remedial solution
    const remedialSolutions = await window.electronAPI.conditionalFetchRow(
        'SPECIAL_CASE_SOLUTION_TRACKING_T',
        'student_code',
        studentId,
        'special_case_solution_id, special_case_recommended_at, special_case_id'
    );
    if (!remedialSolutions.success) {
        return { success: false, error: remedialSolutions.error };
    };

    const solutionID = remedialSolutions.result.map(r => r.special_case_solution_id);

    const solutionDetails = await window.electronAPI.conditionalFetchRow(
        'SPECIAL_CASE_SOLUTION_T',
        'special_case_solution_id',
        solutionID,
        'special_case_solution_id, special_case_solution_title, special_case_solution_template                                        '
    );
    if (!solutionDetails.success) {
        return { success: false, error: solutionDetails.error };
    };

    const solutionDetailsMap = Object.fromEntries(
        solutionDetails.result.map(s => [s.special_case_solution_id, s])
    );

    const combinedSolutions = remedialSolutions.result.map(r => {
        const details = solutionDetailsMap[r.special_case_solution_id] || {};
        const date = new Date(r.special_case_recommended_at);
        const specialCaseID = r.special_case_id;
        const formattedDate = isNaN(date.getTime())
            ? null
            : date.toISOString().replace('T', ' ').split('.')[0];

        return {
            title: details.special_case_solution_title,
            template: details.special_case_solution_template,
            recommended_at: formattedDate,
            id: specialCaseID
        };
    });

    return {
        success: true,
        student: extractedStudentData,
        specialCase: studentSpecialCase.result,
        attendance: finalAttendanceResult,
        attendancePercentage: attendancePercentage,
        assessment: finalMarks,
        assessmentPercentage: average,
        remedialSolutions: combinedSolutions
    };
}