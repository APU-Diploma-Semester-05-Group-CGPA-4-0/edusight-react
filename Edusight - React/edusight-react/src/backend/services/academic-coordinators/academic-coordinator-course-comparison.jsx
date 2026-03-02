export async function displayFilterOptions(running_course_id) {
    const intakeRunningCourseID = await window.electronAPI.conditionalFetchRow(
        'RUNNING_COURSE_T',
        'running_course_id',
        running_course_id,
        'course_code'
    );
    if (!intakeRunningCourseID.success) {
        return { success: false, error: intakeRunningCourseID.error };
    };

    const otherIntake = await window.electronAPI.conditionalFetchRow(
        'RUNNING_COURSE_T',
        'course_code',
        intakeRunningCourseID.result[0],
        'intake_id, running_course_id'
    );
    if (!otherIntake.success) {
        return { success: false, error: otherIntake.error };
    };

    return {
        success: true,
        intakeID: otherIntake.result,
    };
}

async function fetchAtRiskCount(runningCourseId) {
    const res = await window.electronAPI.fetchAllRows(
        'HIGH_RISK_SOLUTION_TRACKING_T'
    );
    if (!res.success) {
        return { success: false, errorType: "atRiskStudentError", error: "Failed to fetch at-risk student data" };
    }

    const filtered = res.result.filter(row =>
        Array.isArray(row.running_course_id) && row.running_course_id.includes(runningCourseId)
    );

    return { success: true, count: filtered.length };
}

async function fetchSpecialStudentCount(runningCourseId) {
    const res = await window.electronAPI.fetchAllRows(
        'HIGH_RISK_SOLUTION_TRACKING_T'
    );
    if (!res.success) {
        return { success: false, errorType: "specialCaseStudentError", error: "Failed to fetch special case student data" };
    };

    const filtered = res.result.filter(row =>
        Array.isArray(row.running_course_id) && row.running_course_id.includes(runningCourseId)
    );

    const studentID = filtered.map(row => row.student_code);

    const specialCaseStudents = await window.electronAPI.conditionalFetchRow(
        'SPECIAL_CASE_SOLUTION_TRACKING_T',
        'student_code',
        studentID,
        'student_code'
    );
    if (!specialCaseStudents.success) {
        return { success: false, errorType: "specialCaseStudentError", error: "Failed to fetch special case student data" };
    }

    const specialCaseStudentsID = [...new Set(specialCaseStudents.result.map(row => row.student_code))];
    console.log('specialCaseStudentsID: ', specialCaseStudentsID)


    return { success: true, count: specialCaseStudentsID.length };
}


async function fetchRemedialClass(runningCourseId) {
    const res = await window.electronAPI.conditionalFetchRow(
        'INTAKE_COURSE_SCHEDULE_T',
        'running_course_id',
        runningCourseId,
        'schedule_id'
    );
    if (!res.success) {
        return { success: false, errorType: "remedialClassError", error: "Failed to fetch remedial class data" };
    };

    const scheduleIds = res.result.map(row => row.schedule_id);
    console.log('schedule id: ', scheduleIds)

    const remedialClassesRes = await window.electronAPI.conditionalFetchRow(
        'COURSE_CLASS_T',
        'schedule_id',
        scheduleIds,
        'class_type'
    );
    if (!remedialClassesRes.success) {
        return { success: false, errorType: "remedialClassError", error: "Failed to fetch remedial class data" };
    }

    const remedialClasses = remedialClassesRes.result.filter(
        row => row.class_type !== 'class'
    );

    return { success: true, count: remedialClasses.length };
}

async function fetchPassRate(runningCourseId) {
    const res = await window.electronAPI.conditionalFetchRow(
        'STUDENT_COURSE_FINAL_MARK_T',
        'running_course_id',
        runningCourseId,
        'student_final_marks'
    );
    if (!res.success) {
        return { success: false, errorType: "passRateError", error: "Failed to fetch pass rate" };
    };
    console.log('final marks: ', res)

    const students = res.result;
    const passCount = students.filter(row => row.student_final_marks > 50).length;
    const passRate = students.length > 0 ? (passCount / students.length) * 100 : 0;

    return { success: true, count: passRate };
}

async function fetchTotalStudents(intakeID) {
    const res = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        null,
        { user_role: 'student', student_intake_id: intakeID },
        'user_id'
    );
    if (!res.success) {
        return { success: false, errorType: "totalStudentError", error: "Failed to fetch total student data" };
    };

    const totalStudents = res.result;
    console.log('total student: ', totalStudents)

    return { success: true, count: totalStudents.length };
}

async function fetchTotalLecturer(intakeID) {
    const res = await window.electronAPI.conditionalFetchRow(
        'RUNNING_COURSE_T',
        'intake_id',
        intakeID,
        'lecturer_number'
    );
    if (!res.success) {
        return { success: false, errorType: "totalLecturerError", error: "Failed to fetch total lecturer data" };
    };

    const totalLecturer = res.result;
    console.log('total lecturer: ', totalLecturer)

    return { success: true, count: totalLecturer.length };
}

async function fetchStudentAttendanceRate(runningCourseId) {
    // fetch schedule id for the course
    const res = await window.electronAPI.conditionalFetchRow(
        'INTAKE_COURSE_SCHEDULE_T',
        'running_course_id',
        runningCourseId,
        'schedule_id'
    );
    if (!res.success) {
        return { success: false, errorType: "studentAttendanceRateError", error: "Failed to fetch student attendance data" };
    };

    const scheduleIds = res.result.map(row => row.schedule_id);

    // fetch class id for those schedules
    const courseClassRes = await window.electronAPI.conditionalFetchRow(
        'COURSE_CLASS_T',
        'schedule_id',
        scheduleIds,
        'class_id'
    );
    if (!courseClassRes.success) {
        return { success: false, errorType: "studentAttendanceRateError", error: "Failed to fetch student attendance data" };
    };

    const classIds = courseClassRes.result.map(row => row.class_id);

    // fetch attendance id for those classes
    const attendanceIdRes = await window.electronAPI.conditionalFetchRow(
        'COURSE_CLASS_ATTENDANCE_T',
        'course_class_id',
        classIds,
        'attendance_id'
    );
    if (!attendanceIdRes.success) {
        return { success: false, errorType: "studentAttendanceRateError", error: "Failed to fetch student attendance data" };
    };

    const attendanceIds = attendanceIdRes.result.map(row => row.attendance_id);

    // fetch attendance records for those attendance ids
    const studentAttendance = await window.electronAPI.conditionalFetchRow(
        'STUDENT_ATTENDANCE_T',
        'attendance_id',
        attendanceIds,
        'attendance_status'
    );
    if (!studentAttendance.success) {
        return { success: false, errorType: "studentAttendanceRateError", error: "Failed to fetch student attendance data" };
    };

    const attendanceRecords = studentAttendance.result;

    // calc attendance rate
    const totalRecords = attendanceRecords.length;
    if (totalRecords === 0) {
        return { success: true, count: 0 };
    }

    const attendedCount = attendanceRecords.filter(row =>
        row.attendance_status.toLowerCase() === 'present' ||
        row.attendance_status.toLowerCase() === 'late'
    ).length;

    const attendanceRate = (attendedCount / totalRecords) * 100;


    return { success: true, count: attendanceRate };
}

async function fetchClassCancellationRate(runningCourseId) {
    // fetch schedule id for the course
    const res = await window.electronAPI.conditionalFetchRow(
        'INTAKE_COURSE_SCHEDULE_T',
        'running_course_id',
        runningCourseId,
        'schedule_id'
    );
    if (!res.success) {
        return { success: false, errorType: "classCancellationError", error: "Failed to fetch class cancellation data" };
    };

    const scheduleIds = res.result.map(row => row.schedule_id);

    // fetch class id for those schedules
    const courseClassRes = await window.electronAPI.conditionalFetchRow(
        'COURSE_CLASS_T',
        'schedule_id',
        scheduleIds,
        'class_id'
    );
    if (!courseClassRes.success) {
        return { success: false, errorType: "classCancellationError", error: "Failed to fetch class cancellation data" };
    };

    const classIds = courseClassRes.result.map(row => row.class_id);

    // fetch cancel records for those classIds
    const cancelRecords = await window.electronAPI.conditionalFetchRow(
        'CLASS_CANCELLATION_REQUEST_T',
        'class_id',
        classIds,
        'cancel_request_id'
    );
    if (!cancelRecords.success) {
        return { success: false, errorType: "classCancellationError", error: "Failed to fetch class cancellation data" };
    };

    // calc class cancellation rate
    const totalClasses = classIds.length;
    const cancelledClasses = new Set(cancelRecords.result.map(row => row.class_id)).size;

    const cancellationRate = totalClasses > 0
        ? (cancelledClasses / totalClasses) * 100
        : 0;

    return { success: true, count: cancellationRate };
}

export async function fetchBarChartData(selectedIntake1, selectedIntake2, selectedAspects) {
    let resultData = {};

    // fetch intake id
    const getIntakeID = async (runningCourseID) => {
        const res = await window.electronAPI.conditionalFetchRow(
            'RUNNING_COURSE_T',
            'running_course_id',
            runningCourseID,
            'intake_id'
        );
        if (!res.success) throw new Error(res.error);
        return res.result[0].intake_id;
    };

    let intakeID1, intakeID2;
    try {
        [intakeID1, intakeID2] = await Promise.all([
            getIntakeID(selectedIntake1),
            getIntakeID(selectedIntake2),
        ]);
    } catch (err) {
        return { success: false, error: err.message };
    }

    // Map each aspect to its fetch function
    const aspectFetchers = {
        studentAtRisk: fetchAtRiskCount,
        specialCaseStudent: fetchSpecialStudentCount,
        remedialClassConducted: fetchRemedialClass,
        passRate: fetchPassRate,
        totalStudent: (intakeID) => fetchTotalStudents(intakeID),
        totalLecturer: (intakeID) => fetchTotalLecturer(intakeID),
        studentAttendanceRate: fetchStudentAttendanceRate,
        classCancellationRate: fetchClassCancellationRate,
        courseSatisfactoryRate: fetchClassCancellationRate // assuming same function
    };

    for (const aspect of selectedAspects) {
        const fetcher = aspectFetchers[aspect];
        if (!fetcher) continue; // skip unknown aspect

        try {
            const [res1, res2] = await Promise.all([
                fetcher(aspect === 'totalStudent' || aspect === 'totalLecturer' ? intakeID1 : selectedIntake1),
                fetcher(aspect === 'totalStudent' || aspect === 'totalLecturer' ? intakeID2 : selectedIntake2),
            ]);

            if (!res1.success) return res1;
            if (!res2.success) return res2;

            resultData[aspect] = { intake1: res1.count, intake2: res2.count };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }

    return { success: true, data: resultData };
}

