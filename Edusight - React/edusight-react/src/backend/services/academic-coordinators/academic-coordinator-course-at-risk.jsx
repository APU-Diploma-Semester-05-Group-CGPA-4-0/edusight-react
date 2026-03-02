export async function displayCourseAtRiskStudentList(runningCourseId) {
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

    // fetch student info
    const studentInfo = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        'user_id',
        matchedStudents,
        'user_id, user_full_name, student_intake_id, student_risk_flag_frequency'
    );

    if (!studentInfo.success) {
        return { success: false, error: studentInfo.error };
    }

    console.log('student name: ', studentInfo.result);
    console.log('filtered students: ', matchedStudents);

    return { success: true, students: studentInfo.result };
}
