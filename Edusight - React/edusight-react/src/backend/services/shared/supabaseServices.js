// src/backend/config/supabaseService.js
const supabase = require('../../config/supabaseClient.js');

// READ
async function getRowById(tableName, idColumnName, id) {
    try {
        const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

        if (!tables.includes(tableName)) {
            throw new Error(`Table "${tableName}" is not found...`);
        }

        const { data, error } = await supabase.from(tableName).select('*').eq(idColumnName, id).single();
        if (error) throw error;
        return { success: true, result: data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function conditionalFetchRow(tableName, conditionColumnName, condition, dataToSelect) {
    try {
        // Input validation
        if (
            !tableName ||
            (!conditionColumnName && typeof condition !== 'object') ||
            condition === undefined ||
            !dataToSelect
        ) {
            return { success: false, error: "Missing required parameters" };
        }

        const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

        if (!tables.includes(tableName)) {
            return { success: false, error: `Table "${tableName}" is not found...` };
        }

        console.log('condition:', condition, 'type:', typeof condition);

        let data, error;

        if (Array.isArray(condition)) {
            // Multiple values in one column
            ({ data, error } = await supabase
                .from(tableName)
                .select(dataToSelect)
                .in(conditionColumnName, condition)
            );
        } else if (typeof condition === 'object' && !Array.isArray(condition)) {
            // Multiple AND conditions
            let query = supabase.from(tableName).select(dataToSelect);

            console.log('Condition object detected:', condition);

            const keys = Object.keys(condition);
            console.log('Keys:', keys);

            keys.forEach(key => {
                const value = condition[key];
                if (Array.isArray(value)) {
                    console.log(`Adding filter: ${key} IN`, value);
                    query = query.in(key, value);
                } else {
                    console.log(`Adding filter: ${key} = ${value}`);
                    query = query.eq(key, value);
                }
            });

            ({ data, error } = await query);
        } else {
            // Single value in one column
            ({ data, error } = await supabase
                .from(tableName)
                .select(dataToSelect)
                .eq(conditionColumnName, condition)
            );
        }

        if (error) {
            return { success: false, error: error.message };
        }

        return { success: true, result: data };

    } catch (error) {
        return { success: false, error: error.message };
    }
}


// async function conditionalFetchRow(tableName, conditionColumnName, condition, dataToSelect) {
//     try {
//         // Input validation
//         if (!tableName || !conditionColumnName || condition === undefined || !dataToSelect) {
//             return { success: false, error: "Missing required parameters" };
//         }

//         const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

//         if (!tables.includes(tableName)) {
//             return { success: false, error: `Table "${tableName}" is not found...` };
//         }

//         const { data, error } = await supabase.from(tableName).select(dataToSelect).eq(conditionColumnName, condition);

//         if (error) {
//             return { success: false, error: error.message };
//         }

//         return { success: true, result: data };

//     } catch (error) {
//         return { success: false, error: error.message };
//     }
// }

async function insertNewRow(tableName, rowData) {
    try {
        const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

        if (!tables.includes(tableName)) {
            throw new Error(`Table "${tableName}" is not found...`);
        }

        const { data: result, error } = await supabase.from(tableName).insert([rowData]).select();

        if (error) {
            throw new Error(`Failed to insert new row into Table ${tableName}: ${error.message}`);
        }

        return { success: true, result: result };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function searchResults(tableName, keywords, columnsToSearch) {
    try {
        const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

        const results = [];

        if (!tables.includes(tableName)) {
            throw new Error(`Table "${tableName}" is not found...`);
        }

        if (keywords.trim() === '') {
            return { success: true, result: [] };
        }

        for (const column of columnsToSearch) {
            const { data, error } = await supabase
                .from(tableName)
                .select('*')
                .ilike(column, `%${keywords}%`); // careful, ilike don't work for UUID

            if (error) {
                console.error(`Error searching ${column}:`, error.message);
                continue;
            }

            if (data.length > 0) {
                results.push(...data); // flatten all matches into one array, ...data uses spread operator, pushes all individual item in the data array (avoid nested array), e.g. results.push(data[0], data[1]);
            }

        }

        const uniqueResults = Array.from(
            new Map(results.map(item => [item.id, item])).values() // new Map remove duplicate objects in array
        );

        return { success: true, result: uniqueResults };
    } catch (error) {
        return { success: false, error: error.message };
    }

}

async function fetchAllRows(tableName) {
    try {
        const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

        if (!tables.includes(tableName)) {
            throw new Error(`Table "${tableName}" is not found...`);
        }

        const { data: result, error } = await supabase.from(tableName).select('*');

        if (error) {
            throw new Error(`Failed to fetch all rows from Table ${tableName}: ${error.message}`);
        }

        return { success: true, result: result };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// async function deleteRow(tableName, rowId) {
//     try {
//         const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

//         if (!tables.includes(tableName)) {
//             throw new Error(`Table "${tableName}" is not found...`);
//         }

//         const { data:result, error } = await supabase.from(tableName).delete().match(rowId);

//         if (error) {
//             throw new Error(`Failed to delete row from Table ${tableName}: ${error.message}`);
//         }

//         return result;
//     } catch (error) {
//         return { success: false, error: error.message };
//     }
// }

async function deleteRow(tableName, rowId) {
    try {
        const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

        if (!tables.includes(tableName)) {
            return { success: false, error: `Table "${tableName}" is not found...` };
        }

        // Ensure rowId is a proper object with column names as keys
        if (typeof rowId !== 'object' || rowId === null || Array.isArray(rowId)) {
            return { success: false, error: 'rowId must be an object with column names as keys' };
        }

        const { data: result, error } = await supabase
            .from(tableName)
            .delete()
            .match(rowId);

        if (error) {
            return { success: false, error: `Failed to delete row from Table ${tableName}: ${error.message}` };
        }

        return { success: true, data: result };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function updateRow(tableName, columns, values, conditionColumn, conditionValue) {
    try {
        const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

        if (!tables.includes(tableName)) {
            throw new Error(`Table "${tableName}" is not found...`);
        }

        // Build update data
        let updateData = {};
        if (Array.isArray(columns) && Array.isArray(values)) {
            columns.forEach((col, i) => {
                updateData[col] = values[i];
            });
        } else {
            updateData[columns] = values;
        }

        let query = supabase.from(tableName).update(updateData);

        // Handle conditions
        if (typeof conditionColumn === "string") {
            // single condition
            query = query.eq(conditionColumn, conditionValue);
        } else if (typeof conditionColumn === "object" && conditionColumn !== null) {
            // multiple conditions (object of key: value)
            for (const [col, val] of Object.entries(conditionColumn)) {
                query = query.eq(col, val);
            }
        } else {
            throw new Error("Invalid condition format");
        }

        const { data, error } = await query.select();

        if (error) {
            return { success: false, error: error.message };
        }

        return { success: true, result: data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// async function updateRow(tableName, column, value, idColumnName, rowId) {
//     try {
//         const tables = ["CLASS_CANCELLATION_REQUEST_T", "COURSE_ASSESSMENT_T", "COURSE_ASSIGNMENT_T", "COURSE_CLASS_ATTENDANCE_T", "COURSE_CLASS_T", "COURSE_EVALUATION_SCHEDULE_T", "COURSE_EXAM_T", "COURSE_T", "DEPARTMENT_T", "EXTRA_CLASS_REQUEST_T", "HIGH_RISK_SOLUTION_T", "HIGH_RISK_SOLUTION_TRACKING_T", "INTAKE_COURSE_SCHEDULE_T", "INTAKE_SPECIALISM_T", "INTAKE_T", "PROGRAMME_T", "RUNNING_COURSE_T", "RUNNING_COURSE_INTAKE_T", "SPECIAL_CASE_SOLUTION_T", "SPECIAL_CASE_SOLUTION_TRACKING_T", "SPECIAL_CASE_T", "STUDENT_ATTENDANCE_T", "STUDENT_COURSE_ASSESSMENT_T", "STUDENT_COURSE_ASSIGNMENT_T", "STUDENT_COURSE_EXAM_T", "STUDENT_COURSE_FINAL_MARK_T", "USER_T"];

//         if (!tables.includes(tableName)) {
//             throw new Error(`Table "${tableName}" is not found...`);
//         }

//         const { data, error } = await supabase
//             .from(tableName) // your table name
//             .update({ [column]: value }) // dynamic key update
//             .eq(idColumnName, rowId)
//             .select();

//         console.log(rowId);

//         if (error) {
//             return { success: false, error: error.message };
//         }

//         return { success: true, result: data };
//     } catch (error) {
//         return { success: false, error: error.message };
//     }
// }

async function getStudentFinalMarks(studentNumber) {
    const { data, error } = await supabase
        .from('STUDENT_COURSE_FINAL_MARK_T')
        .select('*')
        .eq('student_number', studentNumber);

    if (error) throw error;
    return data;
}

async function getStudentIntakeInfo(userId) {
    const { data, error } = await supabase
        .from('USER_T')
        .select('student_intake_id')
        .eq('user_id', userId)
        .single();

    if (error) throw error;
    return data;
}

async function getRunningCoursesThisWeek(intakeId) {
    const today = new Date().toISOString().split('T')[0];
    const { data, error } = await supabase
        .from('RUNNING_COURSE_T')
        .select('*')
        .eq('intake_id', intakeId)
        .lte('running_course_start_date', today)
        .gte('running_course_end_date', today);

    if (error) throw error;
    return data;
}

async function getStudentIntakeByUserId(userId) {
    const { data, error } = await supabase
        .from('USER_T')
        .select('student_intake_id')
        .eq('user_id', userId)
        .single();

    if (error) throw error;

    return { intake_id: data.student_intake_id };
}

async function getAbsentCount(studentNumber) {
    const today = new Date();
    const day = today.getDay() || 7;
    const monday = new Date(today);
    monday.setDate(today.getDate() - day + 1);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const start = monday.toISOString().split('T')[0];
    const end = sunday.toISOString().split('T')[0];

    const { count, error } = await supabase
        .from('STUDENT_ATTENDANCE_T')
        .select('attendance_status', { count: 'exact' })
        .eq('student_number', studentNumber)
        .eq('attendance_status', 'absent')
        .gte('updated_at', start)
        .lte('updated_at', end);

    if (error) throw error;
    return count ?? 0;
}

async function getStudentAssignmentMarksWithDetails(studentNumber) {
    const { data, error } = await supabase
        .from('STUDENT_COURSE_ASSIGNMENT_T')
        .select(`
            student_number,
            student_assignment_marks,
            assignment_id,
            COURSE_ASSIGNMENT_T (
                assignment_id,
                assignment_title
            )
        `)
        .eq('student_number', studentNumber);

    if (error) throw error;

    return data.map(item => ({
        student_number: item.student_number,
        student_assignment_marks: item.student_assignment_marks,
        assignment_id: item.assignment_id,
        assignment_title: item.COURSE_ASSIGNMENT_T?.assignment_title || null
    }));
}

async function getStudentAssessmentMarksWithDetails(studentNumber) {
    try {
        const { data: assessmentData, error: assessmentError } = await supabase
            .from('STUDENT_COURSE_ASSESSMENT_T')
            .select('student_number, student_assessment_marks, assessment_id')
            .eq('student_number', studentNumber);

        if (assessmentError) throw assessmentError;
        if (!assessmentData || assessmentData.length === 0) return [];
        const assessmentIds = assessmentData.map(a => a.assessment_id);
        const { data: detailsData, error: detailsError } = await supabase
            .from('COURSE_ASSESSMENT_T')
            .select('assessment_id, assessment_details')
            .in('assessment_id', assessmentIds);

        if (detailsError) throw detailsError;
        return assessmentData.map(a => {
            const match = detailsData.find(d => d.assessment_id === a.assessment_id);
            return {
                ...a,
                assessment_details: match ? match.assessment_details : null
            };
        });
    } catch (err) {
        console.error('Error fetching assessment marks with details:', err);
        return [];
    }
}

async function getStudentExamMarksWithDetails(studentNumber) {
    const { data: userData, error: userError } = await supabase
        .from('USER_T')
        .select('user_id')
        .eq('user_id', studentNumber)
        .limit(1);

    if (userError) throw userError;
    if (!userData || userData.length === 0) {
        return [];
    }

    const userId = userData[0].user_id;
    const { data: examData, error: examError } = await supabase
        .from('STUDENT_COURSE_EXAM_T')
        .select('student_number, student_exam_marks, exam_id')
        .eq('student_number', userId);

    if (examError) throw examError;
    if (!examData || examData.length === 0) return [];

    const examIds = Array.from(new Set(examData.map(e => e.exam_id).filter(Boolean)));
    let courseExamData = [];
    if (examIds.length > 0) {
        const { data, error } = await supabase
            .from('COURSE_EXAM_T')
            .select('exam_id, exam_details')
            .in('exam_id', examIds);

        if (error) throw error;
        courseExamData = data || [];
    }

    const merged = examData.map(item => {
        const match = courseExamData.find(c => String(c.exam_id) === String(item.exam_id));
        return {
            exam_id: item.exam_id,
            exam_details: match ? match.exam_details : null,
            student_exam_marks: item.student_exam_marks,
            student_number: item.student_number
        };
    });

    return merged;
}

async function getStudentAtRiskStatus(userId) {
    const { data, error } = await supabase
        .from('USER_T')
        .select('user_id, student_status')
        .eq('user_id', userId);

    if (error) throw error;
    return data;
}

async function getStudentSpecialCaseStatus(userId) {
    const { data, error } = await supabase
        .from('SPECIAL_CASE_SOLUTION_TRACKING_T')
        .select('student_code')
        .eq('student_code', userId);

    if (error) throw error;
    return data;
}

module.exports = { getRowById, conditionalFetchRow, insertNewRow, searchResults, fetchAllRows, deleteRow, updateRow, getStudentFinalMarks, getRunningCoursesThisWeek, getAbsentCount, getStudentAssignmentMarksWithDetails, getStudentAssessmentMarksWithDetails, getStudentExamMarksWithDetails, getStudentAtRiskStatus, getStudentSpecialCaseStatus, getStudentIntakeInfo, getStudentIntakeByUserId };