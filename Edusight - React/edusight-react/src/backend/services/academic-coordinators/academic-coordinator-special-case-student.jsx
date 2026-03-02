export async function searchStudentName(studentID) {
    const normalizedInput = studentID.replace(/\s+/g, '').toLowerCase();

    const studentName = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        'user_role',
        'student',
        'user_id, user_full_name'
    );
    if (studentName.success && studentName.result.length > 0) {
        const student = studentName.result.find(
            s => s.user_id.replace(/\s+/g, '').toLowerCase() === normalizedInput
        );

        if (student) {
            return { success: true, result: student.user_full_name };
        } else {
            return { success: false, error: 'Student not found' };
        }
    } else {
        return { success: false, error: studentName.error };
    }
}

export async function searchSpecialCase(params) {
    const specialCases = await window.electronAPI.fetchAllRows(
        'SPECIAL_CASE_T'
    );
    if (!specialCases.success) {
        return { success: false, error: specialCases.error };
    } else {
        const caseIDs = specialCases.result.map(row => row.case_id);
        return { success: true, result: caseIDs };
    }
}

function getCurrentDateTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function recommendSpecialCaseSolution(flagFrequency) {
    if (flagFrequency == null || (Array.isArray(flagFrequency) && flagFrequency.length === 0)) {
        flagFrequency = 0;
    }
    if (flagFrequency >= 5) return { special_case_solution_level: 'high' };
    if (flagFrequency >= 3) return { special_case_solution_level: 'moderate' };
    return { special_case_solution_level: 'low' };
}

export async function insertSpecialCaseStudent(data) {
    // check whether the special casefor that student already existed
    const existingSpecialCase = await window.electronAPI.conditionalFetchRow(
        'SPECIAL_CASE_SOLUTION_TRACKING_T',
        null,
        { student_code: data.student_number, special_case_id: data.case_type },
        'student_code, special_case_id'
    )
    if (!existingSpecialCase.success) {
        return { success: false, error: existingSpecialCase.error };
    }

    if (existingSpecialCase.result.length > 0) {
        return { success: false, errorType: 'DUPLICATE', error: 'This student already has this special case type assigned' };
    }

    // fetch flag frequency
    const flagFrequencyRes = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        'user_id',
        data.student_number,
        'student_risk_flag_frequency'
    );
    if (!flagFrequencyRes.success) {
        return { success: false, error: flagFrequencyRes.error };
    }
    console.log('student number: ', data.student_number)


    const flagFrequency = flagFrequencyRes.result

    // recommend solution based on flag frequency
    const specialCaseSolution = recommendSpecialCaseSolution(flagFrequency);
    console.log("specialCaseSolution raw:", specialCaseSolution);

    if (specialCaseSolution) {
        // fetch special_case_solution_id
        console.log('special case solution level: ', specialCaseSolution.special_case_solution_level);

        const specialCaseSolutionRes = await window.electronAPI.conditionalFetchRow(
            'SPECIAL_CASE_SOLUTION_T',
            null,
            {
                special_case_id: data.case_type,
                special_case_solution_level: specialCaseSolution.special_case_solution_level,
            },
            'special_case_solution_id'
        )
        if (!specialCaseSolutionRes.success) {
            return { success: false, error: specialCaseSolutionRes.error };
        }

        const specialCaseSolutionId = specialCaseSolutionRes.result[0].special_case_solution_id;
        console.log('special case solution id: ', specialCaseSolutionId)

        const newRow = {
            student_code: data.student_number,
            special_case_solution_id: specialCaseSolutionId,
            special_case_recommended_at: getCurrentDateTime(),
            special_case_id: data.case_type,
            special_case_description: data.description
        };

        const response = await window.electronAPI.insertNewRow(
            'SPECIAL_CASE_SOLUTION_TRACKING_T',
            newRow
        );
        if (!response.success) {
            return { success: false, error: response.error };
        } else {
            return { success: true, result: 'Saved successfully!' };
        }
    }
}

export async function displayGeneralSpecialCaseStudent(userDepartment) {
    // fetch all special-case student
    const departmentStudent = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        null,
        { user_department: userDepartment, user_role: 'student' },
        'user_id'
    );
    if (!departmentStudent.success) {
        return { success: false, error: departmentStudent.error };
    }

    const departmentStudentIds = departmentStudent.result.map(d => d.user_id);

    const studentList = await window.electronAPI.conditionalFetchRow(
        'SPECIAL_CASE_SOLUTION_TRACKING_T',
        'student_code',
        departmentStudentIds,
        'student_code'
    );
    if (!studentList.success) {
        return { success: false, error: studentList.error };
    }

    const studentIDList = [...new Set(studentList.result.map(item => item.student_code))];
    console.log('filtered student id: ', studentIDList);

    if (studentIDList.length === 0) {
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
    console.log('intake code: ', intakeCode)

    // fetch student info
    const studentInfo = await window.electronAPI.conditionalFetchRow(
        'USER_T',
        'user_id',
        studentIDList,
        'user_id, user_full_name, student_intake_id, student_risk_flag_frequency'
    )
    if (!studentInfo.success) {
        return { success: false, error: studentInfo.error };
    };

    console.log('student name: ', studentInfo.result);


    return { success: true, students: studentInfo.result, intake: intakeCode };
}