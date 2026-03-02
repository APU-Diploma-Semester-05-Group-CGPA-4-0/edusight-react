
export async function displayGeneralSpecialCaseStudentProfile(studentId) {
    console.log('studentid: ', studentId);

    // fetch student personal info
    const studentData = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        'user_id',
        studentId,
        'user_full_name, user_email, student_intake_id, user_gender, student_risk_flag_frequency'
    );
    if (!studentData.success) {
        return { success: false, error: studentData.error };
    };

    const extractedStudentData = studentData.result[0];
    const extractedIntakeID = extractedStudentData.student_intake_id;
    console.log('student data: ', extractedStudentData);

    //fetch student intake data
    const intakeData = await window.electronAPI.conditionalFetchRow(
        'INTAKE_T',
        'intake_id',
        extractedIntakeID,
        'intake_name, programme_id'
    );
    if (!intakeData.success || !intakeData.result || intakeData.result.length === 0) {
        return { success: false, error: intakeData.error };
    }
    const { intake_name, programme_id } = intakeData.result[0];

    // fetch student programme data
    const programmeData = await window.electronAPI.conditionalFetchRow(
        'PROGRAMME_T',
        'programme_id',
        programme_id,
        'programme_level, programme_duration, programme_status'
    )
    if (!programmeData.success || !programmeData.result || programmeData.result.length === 0) {
        return { success: false, error: programmeData.error };
    };
    const extractedProgrammeData = programmeData.result[0];
    extractedProgrammeData.intake_name = intake_name;

    // fetch student at risk data
    const studentAtRisk = await window.electronAPI.conditionalFetchRow(
        'HIGH_RISK_SOLUTION_TRACKING_T',
        'student_code',
        studentId,
        'running_course_id'
    )
    if (!studentAtRisk.success) {
        return { success: false, error: studentAtRisk.error };
    };

    const runningCourseIds = studentAtRisk.result.length > 0
        ? studentAtRisk.result[0].running_course_id || '[]'
        : [];

    let studentAtRiskCourse = { success: true, result: [] };

    if (runningCourseIds.length > 0) {
        studentAtRiskCourse = await window.electronAPI.conditionalFetchRow(
            'RUNNING_COURSE_T',
            'running_course_id',
            runningCourseIds,
            'course_code'
        );
    }
    if (!studentAtRiskCourse.success) {
        return { success: false, error: studentAtRiskCourse.error };
    }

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

    const specialCase = studentSpecialCase.result;

    // fetch student attendance
    const studentRunningCourse = await window.electronAPI.conditionalFetchRow(
        'RUNNING_COURSE_T',
        'intake_id',
        extractedIntakeID,
        'course_code, running_course_id'
    )
    if (!studentRunningCourse.success) {
        return { success: false, error: studentRunningCourse.error };
    };

    const courseCode = studentRunningCourse.result.map(s => s.course_code);
    const courseInfo = await window.electronAPI.conditionalFetchRow(
        'COURSE_T',
        'course_code',
        courseCode,
        'course_name, course_code'
    );
    if (!courseInfo.success) {
        return { success: false, error: courseInfo.error };
    };

    const runningCourseID = studentRunningCourse.result.map(r => r.running_course_id);
    const studentScheduledCourse = await window.electronAPI.conditionalFetchRow(
        'INTAKE_COURSE_SCHEDULE_T',
        'running_course_id',
        runningCourseID,
        'schedule_id, running_course_id'
    );
    if (!studentScheduledCourse.success) {
        return { success: false, error: studentScheduledCourse.error };
    };

    const scheduleId = studentScheduledCourse.result.map(c => c.schedule_id);
    const courseClass = await window.electronAPI.conditionalFetchRow(
        'COURSE_CLASS_T',
        'schedule_id',
        scheduleId,
        'schedule_id, class_id'
    );
    if (!courseClass.success) {
        return { success: false, error: courseClass.error };
    };

    const classId = courseClass.result.map(c => c.class_id);
    const attendanceCourseClass = await window.electronAPI.conditionalFetchRow(
        'COURSE_CLASS_ATTENDANCE_T',
        'course_class_id',
        classId,
        'course_class_id, attendance_id'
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
        (studentScheduledCourse.result || []).map(s => [s.schedule_id, s])
    );

    const runningCourseMap = Object.fromEntries(
        (studentRunningCourse.result || []).map(c => [c.running_course_id, c.course_code])
    );

    const classMap = Object.fromEntries(
        (courseClass.result || []).map(c => [c.class_id, c])
    );

    const attendanceMap = Object.fromEntries(
        (attendanceCourseClass.result || []).map(a => [a.attendance_id, a])
    );

    if (!scheduleMap) {
        return { success: false, error: "No schedule found for this course." };
    }

    const courseNameMap = Object.fromEntries(
        studentRunningCourse.result.map(c => [
            c.course_code,
            courseInfo.result.find(ci => ci.course_code === c.course_code)?.course_name || ''
        ])
    );

    console.log('courseNameMap:', courseNameMap);


    const finalAttendanceResult = (studentAttendance.result || []).map(sa => {
        const attendance = attendanceMap[sa.attendance_id];
        if (!attendance) return null;

        const classInfo = classMap[attendance.course_class_id];
        if (!classInfo) return null;

        const scheduleInfo = scheduleMap[classInfo.schedule_id];
        if (!scheduleInfo) return null;

        const course_code = runningCourseMap[scheduleInfo.running_course_id] || '';

        console.log('final attendance result running course id: ', scheduleInfo.running_course_id)

        return {
            running_course_id: scheduleInfo.running_course_id,
            course_code,
            course_name: courseNameMap[course_code] || '',
            attendance_status: sa.attendance_status
        };
    }).filter(Boolean); // remove nulls

    const courseAttendanceStats = finalAttendanceResult.reduce((acc, record) => {
        const { course_code, course_name, attendance_status } = record;
        if (!acc[course_code]) {
            acc[course_code] = { course_name, total: 0, present: 0 };
        }
        acc[course_code].total += 1;
        if (attendance_status === 'present') {
            acc[course_code].present += 1;
        }
        return acc;
    }, {});

    // calculate average attendance percentage per course
    const attendanceDetails = Object.entries(courseAttendanceStats).map(([course_code, stats]) => ({
        running_course_id: finalAttendanceResult.find(r => r.course_code === course_code)?.running_course_id || null,
        course_code,
        course_name: stats.course_name,
        attendance_percentage: stats.total > 0
            ? ((stats.present / stats.total) * 100).toFixed(2)
            : "0.00"
    }));
console.log('return attendance result running course ids: ', attendanceDetails.map(d => d.course_code));


    // calc overall attendance
    const allAttendanceRates = attendanceDetails
        .map(course => parseFloat(course.attendance_percentage))
        .filter(rate => !isNaN(rate));

    const averageAttendance = allAttendanceRates.length > 0
        ? (allAttendanceRates.reduce((sum, rate) => sum + rate, 0) / allAttendanceRates.length).toFixed(2)
        : "0.00";


    // calculate the average marks of final marks, assessment and assignment
    const courseGradesResult = [];
    const allFinalMarks = [];

    for (const runningCourse of studentRunningCourse.result) {
        const { running_course_id, course_code } = runningCourse;
        const course_name = courseNameMap[course_code] || '';

        // fetch student grade (assessments)
        const courseAssessment = await window.electronAPI.conditionalFetchRow(
            'COURSE_ASSESSMENT_T',
            null,
            { running_course_id, assessments_grading_status: 'graded' },
            'assessment_id'
        );
        if (!courseAssessment.success) {
            return { success: false, error: courseAssessment.error };
        };

        let assessmentAvg = 0;
        if (courseAssessment.success && courseAssessment.result.length > 0) {
            const assessmentID = courseAssessment.result.map(id => id.assessment_id);
            const studentAssessments = await window.electronAPI.conditionalFetchRow(
                'STUDENT_COURSE_ASSESSMENT_T',
                null,
                { assessment_id: assessmentID, student_number: studentId },
                'student_assessment_marks'
            );

            if (studentAssessments.success && studentAssessments.result.length > 0) {
                const total = studentAssessments.result.reduce((sum, a) => sum + a.student_assessment_marks, 0);
                assessmentAvg = total / studentAssessments.result.length;
            }
        }


        // fetch student grade (assignments)
        const courseAssignments = await window.electronAPI.conditionalFetchRow(
            'COURSE_ASSIGNMENT_T',
            null,
            { running_course_id, assignments_grading_status: 'graded' },
            'assignment_id'
        );
        if (!courseAssignments.success) {
            return { success: false, error: courseAssignments.error };
        };

        let assignmentAvg = 0;
        if (courseAssignments.success && courseAssignments.result.length > 0) {
            const assignmentID = courseAssignments.result.map(a => a.assignment_id);
            const studentAssignments = await window.electronAPI.conditionalFetchRow(
                'STUDENT_COURSE_ASSIGNMENT_T',
                null,
                { assignment_id: assignmentID, student_number: studentId },
                'student_assignment_marks'
            );

            if (studentAssignments.success && studentAssignments.result.length > 0) {
                const total = studentAssignments.result.reduce((sum, a) => sum + a.student_assignment_marks, 0);
                assignmentAvg = total / studentAssignments.result.length;
            }
        };


        // fetch final marks
        const studentFinalMarks = await window.electronAPI.conditionalFetchRow(
            'STUDENT_COURSE_FINAL_MARK_T',
            null,
            { running_course_id, student_number: studentId },
            'student_final_marks'
        );
        let finalMarks = 0;
        if (studentFinalMarks.success && studentFinalMarks.result.length > 0) {
            finalMarks = studentFinalMarks.result[0].student_final_marks;
            allFinalMarks.push(finalMarks);
        }

        courseGradesResult.push({
            running_course_id,
            course_code,
            course_name,
            final_marks: finalMarks,
            assessments: assessmentAvg,
            assignments: assignmentAvg
        });
    }

    // calculate average final marks
    const averageFinalMarks = allFinalMarks.length > 0
        ? (allFinalMarks.reduce((sum, mark) => sum + mark, 0) / allFinalMarks.length).toFixed(2)
        : "0.00";

    return {
        success: true,
        student: extractedStudentData,
        programme: extractedProgrammeData,
        at_risk_course: studentAtRiskCourse.result,
        specialCase: specialCase,
        attendance: attendanceDetails,
        overall_attendance: averageAttendance,
        grade: courseGradesResult,
        overall_marks: averageFinalMarks
    };

}