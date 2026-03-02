export async function displayCourseSpecialCaseStudentList(runningCourseId) {
    // fetch all at-risk students
    const studentList = await window.electronAPI.fetchAllRows('HIGH_RISK_SOLUTION_TRACKING_T');
    if (!studentList.success) {
        return { success: false, error: studentList.error };
    }
    console.log('student list: ', studentList)

    const allStudents = Array.isArray(studentList.result) ? studentList.result : [];

    const matchedStudents = allStudents
        .filter(student => Array.isArray(student.running_course_id) && student.running_course_id.includes(runningCourseId))
        .map(student => student.student_code);

    if (matchedStudents.length === 0) {
        return { success: true, result: [] };
    }

    // fetch special case students (only if they are also high-risk in this course)
    const specialCaseStudents = await window.electronAPI.conditionalFetchRow(
        'SPECIAL_CASE_SOLUTION_TRACKING_T',
        'student_code',
        matchedStudents,
        'student_code'
    );
    if (!specialCaseStudents.success) {
        return { success: false, error: specialCaseStudents.error };
    }

    const specialCaseStudentIDs = specialCaseStudents.result.map(s => s.student_code);

    // fetch student info
    const studentInfo = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        'user_id',
        specialCaseStudentIDs,
        'user_id, user_full_name, student_intake_id, student_risk_flag_frequency'
    );
    if (!studentInfo.success) {
        return { success: false, error: studentInfo.error };
    };

    return { success: true, students: studentInfo.result };
}