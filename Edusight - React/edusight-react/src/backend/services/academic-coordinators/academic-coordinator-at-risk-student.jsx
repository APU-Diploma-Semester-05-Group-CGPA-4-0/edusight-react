export async function displayGeneralAtRiskStudentList(userDepartment) {
    // fetch all at-risk student
    const departmentStudent = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        null,
        { user_department: userDepartment, user_role: 'student'},
        'user_id'
    );
    if (!departmentStudent.success) {
        return { success: false, error: departmentStudent.error };
    }

    const departmentStudentIds = departmentStudent.result.map(d => d.user_id);
    console.log('department student id: ', departmentStudentIds)

    const studentList = await window.electronAPI.conditionalFetchRow(
        'HIGH_RISK_SOLUTION_TRACKING_T',
        null,
        { student_code: departmentStudentIds, general_flag: true},
        'student_code'
    );
    if (!studentList.success) {
        return { success: false, error: studentList.error };
    }

    const studentID = studentList.result.map(s => s.student_code);
    console.log('filtered student id: ', studentID);

    if (studentID.length === 0) {
        return { success: true, result: [] };
    }

     // fetch the intake_id
    const intakeCodeResults = await window.electronAPI.fetchAllRows(
        'INTAKE_T'
    );
    if (!intakeCodeResults.success) {
        return { success: false, error: intakeCodeResults.error };
    };

    const intakeCode = intakeCodeResults.result.map(i => i.intake_id);    

    // fetch student info
    const studentInfo = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        'user_id',
        studentID,
        'user_id, user_full_name, student_intake_id, student_risk_flag_frequency'
    )
    if (!studentInfo.success) {
        return { success: false, error: studentInfo.error };
    };

    console.log('student name: ', studentInfo.result);


    return { success: true, students: studentInfo.result, intake: intakeCode };
}