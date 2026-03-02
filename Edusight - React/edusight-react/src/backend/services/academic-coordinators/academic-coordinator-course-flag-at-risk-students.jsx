function recommendAtRiskSolution(flagFrequency) {
    if (flagFrequency == null || (Array.isArray(flagFrequency) && flagFrequency.length === 0)) {
        flagFrequency = 0;
    }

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

    return { high_risk_solution_title: "Level 01" };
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

function initCourse(runningCourseID) {
    return {
        runningCourseID,
        totalMarks: 0,
        numberOfAssessments: 0,
        totalAttendance: 0,
        absentCount: 0,
        absentWithReasonCount: 0,
        averageMarks: 0,
        averageCourseAttendance: 0,
    };
}

export async function flagCourseAtRiskStudents() {
    try {
        console.log('//////////////////////////////FLAGGING STARTED////////////////////////////');
        //get all users with user_role = 'student'
        const studentResult = await window.electronAPI.conditionalFetchRow(
            'USER_T',
            'user_role',
            'student',
            'user_id'
        );
        if (!studentResult.success || !studentResult.result || studentResult.result.length === 0) {
            return { success: false, error: studentResult.error };
        }

        const students = studentResult.result;
        let flaggedStudents = [];
        let testFlaggedStudent = [];

        for (const student of students) {
            const studentID = student.user_id;
            const courseMap = {};

            //fetch student assessment_id & assessment marks
            const assessmentResult = await window.electronAPI.conditionalFetchRow(
                'STUDENT_COURSE_ASSESSMENT_T',
                'student_number',
                studentID,
                'assessment_id, student_assessment_marks'
            )
            if (!assessmentResult.success) {
                return { success: false, error: assessmentResult.error };
            }

            for (const record of assessmentResult.result) {
                const { assessment_id, student_assessment_marks } = record;

                console.log('assessment id:', assessment_id, 'assessment marks:', student_assessment_marks);

                //fetch running_course_id
                const courseAssessmentResult = await window.electronAPI.conditionalFetchRow(
                    'COURSE_ASSESSMENT_T',
                    'assessment_id',
                    assessment_id,
                    'running_course_id'
                );
                if (!courseAssessmentResult.success || courseAssessmentResult.result.length === 0) {
                    continue;
                }

                const runningCourseID = courseAssessmentResult.result[0].running_course_id;
                console.log('running course id:', runningCourseID);

                if (!courseMap[runningCourseID]) {
                    console.log(`Initialize course map for courseCode: ${runningCourseID}`);
                    courseMap[runningCourseID] = initCourse(runningCourseID);
                }

                console.log(`Before adding: totalMarks=${courseMap[runningCourseID].totalMarks}, numberOfAssessments=${courseMap[runningCourseID].numberOfAssessments}`);
                courseMap[runningCourseID].totalMarks += Number(student_assessment_marks) || 0;
                courseMap[runningCourseID].numberOfAssessments++;
                console.log(`After adding: totalMarks=${courseMap[runningCourseID].totalMarks}, numberOfAssessments=${courseMap[runningCourseID].numberOfAssessments}`);

            }

            //fetch student's attendance
            const attendanceResult = await window.electronAPI.conditionalFetchRow(
                'STUDENT_ATTENDANCE_T',
                'student_number',
                studentID,
                'attendance_id, attendance_status'
            );
            if (!attendanceResult.success) {
                return { success: false, error: attendanceResult.error };
            }

            for (const record of attendanceResult.result) {
                const attendanceID = record.attendance_id;
                const courseClassResult = await window.electronAPI.conditionalFetchRow(
                    'COURSE_CLASS_ATTENDANCE_T',
                    'attendance_id',
                    attendanceID,
                    'course_class_id'
                );
                if (!courseClassResult.success) {
                    console.log(`courseClassResult failed for attendanceID ${attendanceID}`, courseClassResult.error);
                    continue;
                }
                if (courseClassResult.result.length === 0) {
                    console.log(`No course class found for attendanceID ${attendanceID}`);
                    continue;
                }

                const courseClassID = courseClassResult.result[0].course_class_id;
                const scheduleCourseResult = await window.electronAPI.conditionalFetchRow(
                    'COURSE_CLASS_T',
                    'class_id',
                    courseClassID,
                    'schedule_id'
                );
                if (!scheduleCourseResult.success || scheduleCourseResult.result.length === 0) {
                    continue;
                }

                const scheduleID = scheduleCourseResult.result[0].schedule_id;
                const runningCourseResult = await window.electronAPI.conditionalFetchRow(
                    'INTAKE_COURSE_SCHEDULE_T',
                    'schedule_id',
                    scheduleID,
                    'running_course_id'
                );
                if (!runningCourseResult.success || runningCourseResult.result.length === 0) {
                    continue;
                }

                const runningCourseID = runningCourseResult.result[0].running_course_id;

                if (!courseMap[runningCourseID]) {
                    // initialize dataset for attendance
                    courseMap[runningCourseID] = initCourse(runningCourseID);
                    console.log('initialize dataset for attendance')
                }

                console.log('calculate total attendance');
                courseMap[runningCourseID].totalAttendance++;

                if (record.attendance_status === 'absent') {
                    courseMap[runningCourseID].absentCount++;
                } else if (record.attendance_status === 'absent with reason') {
                    courseMap[runningCourseID].absentWithReasonCount++;
                }
            }

            //calculate averages
            const flaggedRunningCourseID = [];

            for (const runningCourseID in courseMap) {
                const course = courseMap[runningCourseID];

                //calculate average assessement result
                if (course.numberOfAssessments > 0) {
                    course.averageMarks = course.totalMarks / course.numberOfAssessments;
                }

                //calculate average attendance
                if (course.totalAttendance > 0) {
                    const realAttendance = course.totalAttendance - (course.absentCount + course.absentWithReasonCount);
                    course.averageCourseAttendance = (realAttendance / course.totalAttendance) * 100;
                }

                if (course.averageMarks < 50 && course.averageCourseAttendance < 80) {
                    flaggedRunningCourseID.push(course.runningCourseID);
                }
            }

            console.log('flagged running course id: ', flaggedRunningCourseID)

            const studentData = {
                student_code: studentID,
                high_risk_solution_id: 1,
                running_course_id: flaggedRunningCourseID,
                courses: courseMap,
                general_flag: false
            };

            testFlaggedStudent.push(studentData);
            console.log('data of all student:', testFlaggedStudent);

            // if student flag at risk for specific courses
            if (flaggedRunningCourseID.length > 0) {
                // ---------------------- increase the student_flag_frequency & update student status if needed -----------------------
                const flagFrequency = await window.electronAPI.conditionalFetchRow(
                    'USER_T',
                    'user_id',
                    studentID,
                    'student_risk_flag_frequency, student_status'
                );
                if (!flagFrequency.success) {
                    return { success: false, error: flagFrequency.error };
                };

                const userData = flagFrequency.result[0];
                let currentFrequency = userData.student_risk_flag_frequency || 0;
                const studentStatus = userData.student_status;

                // add the flag frequency
                const newFrequency = currentFrequency + flaggedRunningCourseID.length;

                // update flag frequency
                const updateFlagResult = await window.electronAPI.updateRow(
                    'USER_T',
                    'student_risk_flag_frequency',
                    newFrequency,
                    'user_id',
                    studentID
                );
                if (!updateFlagResult.success) {
                    return { success: false, error: updateFlagResult.error };
                }
                console.log('update flag frequency successfully!');

                // change the student_status from 'normal' to 'at risk'
                if (studentStatus === 'normal') {
                    const updateStatusResult = await window.electronAPI.updateRow(
                        'USER_T',
                        'student_status',
                        'at risk',
                        'user_id',
                        studentID
                    );
                    if (!updateStatusResult.success) {
                        return { success: false, error: updateStatusResult.error };
                    }
                }
                console.log('change student status successfully!');

                // ------------------ check whether student is existed in HIGH_RISK_SOLUTION_TRACKING_T ---------------
                const existedRecordResult = await window.electronAPI.conditionalFetchRow(
                    'HIGH_RISK_SOLUTION_TRACKING_T',
                    'student_code',
                    studentID,
                    '*'
                );
                if (!existedRecordResult.success) {
                    continue
                };

                const flaggedCoursesNums = flaggedRunningCourseID.map(String);
                const atRiskSolution = recommendAtRiskSolution(newFrequency); // recommend at risk solution

                // if the student existed in high risk solution table
                if (existedRecordResult.result.length > 0) {
                    const record = existedRecordResult.result[0];
                    let existingRunningCourses = record.running_course_id || [];
                    existingRunningCourses = existingRunningCourses.map(String);

                    // check whether the running course id recorded is same as flagged running course id 
                    const isDifferent = existingRunningCourses.length !== flaggedCoursesNums.length
                        || existingRunningCourses.some(id => !flaggedCoursesNums.includes(id));

                    // if there is new flagged running course id
                    if (isDifferent) {
                        const updateResponse = await window.electronAPI.updateRow(
                            'HIGH_RISK_SOLUTION_TRACKING_T',
                            'running_course_id',
                            flaggedCoursesNums,
                            'student_code',
                            studentID
                        );

                        if (updateResponse.success) {
                            console.log(`Updated running_course_id for student ${studentID} with new courses`);
                        } else {
                            console.error(`Failed to update running_course_id for student ${studentID}:`, updateResponse.error);
                        }
                    } else {
                        console.log(`Student ${studentID} already has all flagged courses recorded.`);
                    }

                    // ------------------ update / recommend high risk solution -------------------
                    if (atRiskSolution) {
                        // fetch high_risk_solution_id
                        const highRiskSolutionRes = await window.electronAPI.conditionalFetchRow(
                            'HIGH_RISK_SOLUTION_T',
                            'high_risk_solution_title',
                            atRiskSolution.high_risk_solution_title,
                            'high_risk_solution_id'
                        )
                        if (!highRiskSolutionRes.success) {
                            return { success: false, error: highRiskSolutionRes.error };
                        }

                        const highRiskSolutionId = highRiskSolutionRes.result[0].high_risk_solution_id;
                        const currentTimestamp = getCurrentTimestamp();

                        // update high_risk_solution_id
                        const updateSolutionIdRes = await window.electronAPI.updateRow(
                            'HIGH_RISK_SOLUTION_TRACKING_T',
                            'high_risk_solution_id',
                            highRiskSolutionId,
                            'student_code',
                            studentID
                        );
                        if (!updateSolutionIdRes.success) {
                            return { success: false, error: updateSolutionIdRes.error };
                        }

                        // update high_risk_recommended_at
                        const updateTimestampRes = await window.electronAPI.updateRow(
                            'HIGH_RISK_SOLUTION_TRACKING_T',
                            'high_risk_recommended_at',
                            currentTimestamp,
                            'student_code',
                            studentID
                        );
                        if (!updateTimestampRes.success) {
                            return { success: false, error: updateTimestampRes.error };
                        }
                    }

                } else {
                    let highRiskSolutionId;
                    let currentTimestamp;
                    if (atRiskSolution) {
                        // fetch high_risk_solution_id
                        const highRiskSolutionRes = await window.electronAPI.conditionalFetchRow(
                            'HIGH_RISK_SOLUTION_T',
                            'high_risk_solution_title',
                            atRiskSolution.high_risk_solution_title,
                            'high_risk_solution_id'
                        )
                        if (!highRiskSolutionRes.success) {
                            return { success: false, error: highRiskSolutionRes.error };
                        }

                        highRiskSolutionId = highRiskSolutionRes.result[0].high_risk_solution_id;
                        currentTimestamp = getCurrentTimestamp();
                    }

                    // insert new at risk student
                    const newRow = {
                        student_code: studentID,
                        high_risk_solution_id: highRiskSolutionId,
                        running_course_id: flaggedRunningCourseID,
                        high_risk_recommended_at: currentTimestamp
                    };

                    const response = await window.electronAPI.insertNewRow('HIGH_RISK_SOLUTION_TRACKING_T', newRow);
                    if (response.success) {
                        flaggedStudents.push({
                            studentID,
                            courses: courseMap
                        });
                    } else {
                        console.error(`Insert failed for student ${studentID}:`, response.error);
                    }
                }

                // ------------------ update / recommend special case solution ---------------------
                const specialCaseRecords = await window.electronAPI.conditionalFetchRow(
                    'SPECIAL_CASE_SOLUTION_TRACKING_T',
                    'student_code',
                    studentID,
                    'special_case_id, special_case_solution_id, special_case_recommended_at'
                );
                if (!specialCaseRecords.success) {
                    return { success: false, error: specialCaseRecords.error };
                }

                // if student existed in special case table update the recommend solution
                if (specialCaseRecords.success && specialCaseRecords.result.length > 0) {
                    for (const record of specialCaseRecords.result) {
                        const { special_case_id } = record;
                        const specialCaseSolution = recommendSpecialCaseSolution(newFrequency);

                        if (specialCaseSolution) {
                            // fetch special_case_solution_id
                            console.log('special case solution level: ', specialCaseSolution.special_case_solution_level);

                            const specialCaseSolutionRes = await window.electronAPI.conditionalFetchRow(
                                'SPECIAL_CASE_SOLUTION_T',
                                null,
                                {
                                    special_case_id: special_case_id,
                                    special_case_solution_level: specialCaseSolution.special_case_solution_level,
                                },
                                'special_case_solution_id'
                            )
                            if (!specialCaseSolutionRes.success) {
                                return { success: false, error: specialCaseSolutionRes.error };
                            }

                            const specialCaseSolutionId = specialCaseSolutionRes.result[0].special_case_solution_id;
                            const currentTimestamp = getCurrentTimestamp();

                            // update special_case_solution_id
                            const updateSolutionIdResponse = await window.electronAPI.updateRow(
                                "SPECIAL_CASE_SOLUTION_TRACKING_T",
                                "special_case_solution_id",
                                specialCaseSolutionId,
                                { special_case_id: special_case_id, student_code: studentID }
                            );
                            if (!updateSolutionIdResponse.success) {
                                return { success: false, error: updateSolutionIdResponse.error };
                            }

                            // update special_case_recommended_at
                            const updateRecommendedAtResponse = await window.electronAPI.updateRow(
                                "SPECIAL_CASE_SOLUTION_TRACKING_T",
                                "special_case_recommended_at",
                                currentTimestamp,
                                "special_case_id",
                                special_case_id
                            );
                            if (!updateRecommendedAtResponse.success) {
                                return { success: false, error: updateRecommendedAtResponse.error };
                            }

                        }
                    }
                }
            } else {
                // if no course is flagged this time, check whether the student is exist in at risk table 
                console.log('---------------------------------------------------NO COURSE IS FLAGGED----------------------------------------------------')
                const existedRecordResult = await window.electronAPI.conditionalFetchRow(
                    'HIGH_RISK_SOLUTION_TRACKING_T',
                    'student_code',
                    studentID,
                    '*'
                );
                if (!existedRecordResult.success) {
                    return { success: false, error: existedRecordResult.error };
                };

                if (existedRecordResult.success && existedRecordResult.result.length > 0) {
                    // check whether general_flag = TRUE
                    const generalFlag = existedRecordResult.result[0].general_flag;

                    // if student flagged at risk for final exam, empty the running_course_id
                    if (generalFlag === true) {
                        const updateResponse = await window.electronAPI.updateRow(
                            'HIGH_RISK_SOLUTION_TRACKING_T',
                            'running_course_id',
                            null,
                            'student_code',
                            studentID
                        );
                        if (!updateResponse.success) {
                            return { success: false, error: updateResponse.error };
                        };
                    } else {
                        console.log('------------------------------------------DOES NOT FLAG AT RISK FOR BOTH COURSES AND FINAL EXAM-------------------------------------------')
                        // if student does not flag at risk for both courses and final exam, delete the row
                        const deleteResponse = await window.electronAPI.deleteRow(
                            'HIGH_RISK_SOLUTION_TRACKING_T',
                            { student_code: studentID }
                        );
                        if (!deleteResponse.success) {
                            return { success: false, error: deleteResponse.error };
                        };

                        // change the student status to normal
                        const studentStatusRes = await window.electronAPI.conditionalFetchRow(
                            'USER_T',
                            'user_id',
                            studentID,
                            'student_status'
                        );
                        if (!studentStatusRes.success) {
                            return { success: false, error: studentStatusRes.error };
                        };

                        const studentStatus = studentStatusRes.result[0].student_status;
                        console.log('student status: ', studentStatus);

                        const updateStatus = studentStatus === 'at risk' ? 'normal' : studentStatus;
                        console.log('update status: ', updateStatus);

                        // change the student_status from 'at risk' to 'normal'
                        if (studentStatus === 'at risk') {
                            const updateStatusResult = await window.electronAPI.updateRow(
                                'USER_T',
                                'student_status',
                                'normal',
                                'user_id',
                                studentID
                            );
                            if (!updateStatusResult.success) {
                                return { success: false, error: updateStatusResult.error };
                            }
                        }
                    }
                }
            }
        }

        return { success: true, result: flaggedStudents }

    } catch (error) {
        return { success: false, error: error.message };
    }

}

