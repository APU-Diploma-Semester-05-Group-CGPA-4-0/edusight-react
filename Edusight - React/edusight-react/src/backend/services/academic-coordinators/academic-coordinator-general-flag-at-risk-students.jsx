async function fetchOne(table, conditionCol, conditionVal, select = '*') {
    const res = await window.electronAPI.conditionalFetchRow(table, conditionCol, conditionVal, select);
    return (res.success && res.result?.length > 0) ? res.result[0] : null;
}

async function fetchAll(table, conditionCol, conditionVal, select = '*') {
    const res = await window.electronAPI.conditionalFetchRow(table, conditionCol, conditionVal, select);
    return res.success ? res.result : [];
}

async function updateOne(table, column, value, conditionCol, conditionVal) {
    const res = await window.electronAPI.updateRow(table, column, value, conditionCol, conditionVal);
    if (!res.success) throw new Error(res.error);
    return res.result;
}

async function insertOne(table, newRow) {
    const res = await window.electronAPI.insertNewRow(table, newRow);
    if (!res.success) throw new Error(res.error);
    return res.result;
}

function recommendAtRiskSolution(flagFrequency) {
    const levels = [
        { threshold: 25, title: "Level 10" },
        { threshold: 20, title: "Level 09" },
        { threshold: 18, title: "Level 08" },
        { threshold: 15, title: "Level 07" },
        { threshold: 12, title: "Level 06" },
        { threshold: 10, title: "Level 05" },
        { threshold: 7, title: "Level 04" },
        { threshold: 5, title: "Level 03" },
        { threshold: 3, title: "Level 02" },
        { threshold: 1, title: "Level 01" },
    ];

    for (const level of levels) {
        if (flagFrequency >= level.threshold) {
            return { high_risk_solution_title: level.title };
        }
    }

    return null;
}

function recommendSpecialCaseSolution(flagFrequency) {
    if (flagFrequency == null || (Array.isArray(flagFrequency) && flagFrequency.length === 0)) {
        flagFrequency = 0;
    }
    if (flagFrequency >= 5) return { special_case_solution_level: 'high' };
    if (flagFrequency >= 3) return { special_case_solution_level: 'moderate' };
    return { special_case_solution_level: 'low' };
}

function getCurrentTimestamp() {
    const now = new Date();
    return now.toISOString().slice(0, 19).replace('T', ' ');
}

export async function flagGeneralAtRiskStudents() {
    try {
        console.log('////////////////////////////// FLAGGING STARTED ////////////////////////////');

        // Fetch all students
        const studentsRes = await window.electronAPI.conditionalFetchRow(
            'USER_T', 'user_role', 'student', 'user_id'
        );
        if (!studentsRes.success) return { success: false, error: studentsRes.error };

        const flaggedStudents = [];

        for (const { user_id: studentID } of studentsRes.result) {
            console.log('Processing student:', studentID);

            // ---- calculate average final mark ----
            const finalMarks = await fetchAll('STUDENT_COURSE_FINAL_MARK_T', 'student_number', studentID, 'student_final_marks');
            const totalFinalMarks = finalMarks.reduce((sum, r) => sum + r.student_final_marks, 0);
            const numOfFinalExams = finalMarks.length;
            const avgFinalMark = numOfFinalExams > 0 ? totalFinalMarks / numOfFinalExams : 0;

            // ---- calculate average attendance ----
            const attendance = await fetchAll('STUDENT_ATTENDANCE_T', 'student_number', studentID, 'attendance_status');
            let attendancePercentage = 0;
            if (attendance.length > 0) {
                const total = attendance.length;
                const absent = attendance.filter(r => r.attendance_status === 'absent').length;
                const absentWithReason = attendance.filter(r => r.attendance_status === 'absent with reason').length;
                const attended = total - (absent + absentWithReason);
                attendancePercentage = (attended / total) * 100;
            }

            // ---- check at-risk status ----
            const isAtRisk = avgFinalMark < 50 && attendancePercentage < 80 && numOfFinalExams > 0;

            const userRecord = await fetchOne('USER_T', 'user_id', studentID, 'student_status, student_risk_flag_frequency');
            const existingRecord = await fetchOne('HIGH_RISK_SOLUTION_TRACKING_T', 'student_code', studentID, '*');

            // ---- update DB based on risk ----
            if (isAtRisk) {
                // update flag frequency
                const newFrequency = userRecord.student_risk_flag_frequency + 1;
                console.log('new frequency: ', newFrequency);

                await updateOne('USER_T', 'student_risk_flag_frequency', newFrequency, 'user_id', studentID);

                // update user status if needed
                if (userRecord?.student_status === 'normal') {
                    await updateOne('USER_T', 'student_status', 'at risk', 'user_id', studentID);
                    console.log(`Updated ${studentID} to at risk`);
                }

                // update high risk solution
                const atRiskSolution = recommendAtRiskSolution(newFrequency);
                if (atRiskSolution) {
                    const solution = await fetchOne(
                        'HIGH_RISK_SOLUTION_T',
                        'high_risk_solution_title',
                        atRiskSolution.high_risk_solution_title,
                        'high_risk_solution_id'
                    );
                    console.log('high risk solution id: ', solution)
                    if (solution) {
                        if (existingRecord) {
                            await updateOne('HIGH_RISK_SOLUTION_TRACKING_T', 'general_flag', true, 'student_code', studentID);
                            await updateOne('HIGH_RISK_SOLUTION_TRACKING_T', 'high_risk_solution_id', solution.high_risk_solution_id, 'student_code', studentID);
                            await updateOne('HIGH_RISK_SOLUTION_TRACKING_T', 'high_risk_recommended_at', getCurrentTimestamp(), 'student_code', studentID);
                        } else {
                            await insertOne('HIGH_RISK_SOLUTION_TRACKING_T', {
                                student_code: studentID,
                                high_risk_solution_id: solution.high_risk_solution_id,
                                running_course_id: null,
                                general_flag: true,
                                high_risk_recommended_at: getCurrentTimestamp()
                            });
                            flaggedStudents.push({ student_code: studentID, avgFinalMark, attendancePercentage, general_flag: true });
                        }
                    }
                }

                // update special case solution if existed in SPECIAL_CASE_SOLUTION_TRACKING_T
                const specialCaseSolution = recommendSpecialCaseSolution(newFrequency);
                if (specialCaseSolution) {
                    const specialCaseRecords = await fetchAll(
                        'SPECIAL_CASE_SOLUTION_TRACKING_T',
                        'student_code',
                        studentID,
                        'special_case_id'
                    );

                    for (const { special_case_id } of specialCaseRecords) {
                        const solution = await fetchOne(
                            'SPECIAL_CASE_SOLUTION_T',
                            'special_case_solution_level',
                            specialCaseSolution.special_case_solution_level,
                            'special_case_solution_id'
                        );
                        console.log('special case solution id: ', solution)

                        if (solution) {
                            await updateOne('SPECIAL_CASE_SOLUTION_TRACKING_T', 'special_case_solution_id', solution.special_case_solution_id, { special_case_id, student_code: studentID });
                            await updateOne('SPECIAL_CASE_SOLUTION_TRACKING_T', 'special_case_recommended_at', getCurrentTimestamp(), { special_case_id, student_code: studentID });
                            console.log(`Updated special case solution for ${studentID}`);
                        }
                    }
                }

            } else if (!isAtRisk && existingRecord) {
                // not flagged at risk in general currently but has previous record
                if (existingRecord.general_flag === true) {
                    await updateOne('HIGH_RISK_SOLUTION_TRACKING_T', 'general_flag', false, 'student_code', studentID);
                    console.log(`Updated general_flag=false for ${studentID}`);
                }

                if (existingRecord.general_flag === true && existingRecord.running_course_id === null) {
                    if (userRecord?.student_status === 'at risk') {
                        await updateOne('USER_T', 'student_status', 'normal', 'user_id', studentID);
                        console.log(`Updated ${studentID} back to normal`);
                    }

                    const deleteRecord = await window.electronAPI.deleteRow(
                        'HIGH_RISK_SOLUTION_TRACKING_T',
                        { student_code: studentID }
                    );
                    if (!deleteRecord.success) {
                        return { success: false, error: deleteRecord.error };
                    };
                }
            }
        }

        return { success: true, result: flaggedStudents };

    } catch (error) {
        console.error(error);
        return { success: false, error: error.message };
    }
}
