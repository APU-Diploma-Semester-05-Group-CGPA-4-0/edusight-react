import React, { useEffect, useRef, useState } from 'react';
import { Chart } from 'chart.js/auto';
import { useLocation } from 'react-router-dom';
import { groupByStartEndDates } from '../overview/course-overview';
import { getRunningCourseIds, hasRunningCourseIds } from '../../../../../../backend/utils/utils';

export function useParticipantProfile(role) {
    const location = useLocation();
    const [participantData, setParticipantData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchProgrammeData = async (intakeId) => {
        try {
            const intakeResponse = await window.electronAPI.conditionalFetchRow(
                "INTAKE_T", 
                "intake_id", 
                intakeId, 
                "*"
            );
            
            if (intakeResponse && intakeResponse.success && intakeResponse.result.length > 0) {
                const intakeData = intakeResponse.result[0];
                
                const programmeResponse = await window.electronAPI.conditionalFetchRow(
                    "PROGRAMME_T", 
                    "programme_id", 
                    intakeData.programme_id, 
                    "*"
                );
                
                if (programmeResponse && programmeResponse.success && programmeResponse.result.length > 0) {
                    return {
                        intakeData: intakeData,
                        programmeData: programmeResponse.result[0]
                    };
                }
            }
            return null;
        } catch (err) {
            console.error("Error fetching programme data:", err);
            return null;
        }
    };

    const fetchSpecialCaseData = async (studentCode) => {
        try {
            if (!studentCode) return null;
            
            const response = await window.electronAPI.conditionalFetchRow(
                "SPECIAL_CASE_SOLUTION_TRACKING_T", 
                "student_code", 
                studentCode, 
                "*"
            );
            
            if (response && response.success && response.result.length > 0) {
                return response.result[0];
            }
            return null;
        } catch (err) {
            console.error("Error fetching special case data:", err);
            return null;
        }
    };

    const fetchCourseProfileForRunningCourse = async (runningCourseId = null) => {
        try {            
            const targetRunningCourseId = runningCourseId || 
                                        localStorage.getItem('running_course_id') || 
                                        localStorage.getItem('selectedRunningCourseId');
            
            if (!targetRunningCourseId) {
                throw new Error("No running course ID provided or found in localStorage");
            }

            const runningCourseResponse = await window.electronAPI.conditionalFetchRow(
                "RUNNING_COURSE_T", 
                "running_course_id", 
                targetRunningCourseId, 
                "*"
            );
            
            if (!runningCourseResponse.success || runningCourseResponse.result.length === 0) {
                throw new Error("Running course not found");
            }
            
            const runningCourse = runningCourseResponse.result[0];

            const courseResponse = await window.electronAPI.conditionalFetchRow(
                "COURSE_T", 
                "course_code", 
                runningCourse.course_code, 
                "*"
            );
            
            const courseInfo = courseResponse.success && courseResponse.result.length > 0 
                ? courseResponse.result[0] 
                : null;

            let lecturerInfo = null;
            if (runningCourse.lecturer_number) {
                const lecturerResponse = await window.electronAPI.conditionalFetchRow(
                    "USER_T", 
                    "user_id", 
                    runningCourse.lecturer_number, 
                    "*"
                );
                
                if (lecturerResponse.success && lecturerResponse.result.length > 0) {
                    lecturerInfo = lecturerResponse.result[0];
                }
            }

            const allSchedules = await window.electronAPI.fetchAllRows("INTAKE_COURSE_SCHEDULE_T");
            const courseSchedules = allSchedules.result.filter(
                schedule => schedule.running_course_id == targetRunningCourseId || 
                        schedule.running_course_id === parseInt(targetRunningCourseId)
            );

            const scheduleIds = courseSchedules.map(schedule => schedule.schedule_id);

            const allCourseClasses = await window.electronAPI.fetchAllRows("COURSE_CLASS_T");
            const courseClasses = allCourseClasses.result.filter(
                courseClass => scheduleIds.includes(courseClass.schedule_id)
            );
            const classIds = courseClasses.map(cc => cc.class_id);

            const allStudents = await window.electronAPI.fetchAllRows("USER_T");
            const studentsInIntake = allStudents.result.filter(
                user => user.user_role === 'student' && user.student_intake_id === runningCourse.intake_id
            );

            let totalAttendanceRecords = 0;
            let totalPresentRecords = 0;
            
            if (classIds.length > 0) {
                const allAttendance = await window.electronAPI.fetchAllRows("STUDENT_ATTENDANCE_T");
                const courseAttendance = allAttendance.result.filter(
                    attendance => classIds.includes(attendance.class_id)
                );
                
                totalAttendanceRecords = courseAttendance.length;
                totalPresentRecords = courseAttendance.filter(
                    attendance => attendance.attendance_status === 'present'
                ).length;
            }

            const allCancellations = await window.electronAPI.fetchAllRows("CLASS_CANCELLATION_REQUEST_T");
            const courseCancellations = allCancellations.result.filter(
                cancellation => classIds.includes(cancellation.class_id)
            );

            const allExtraClasses = await window.electronAPI.fetchAllRows("EXTRA_CLASS_REQUEST_T");
            const courseExtraClasses = allExtraClasses.result.filter(
                extraClass => extraClass.running_course_id == targetRunningCourseId ||
                            extraClass.running_course_id === parseInt(targetRunningCourseId)
            );

            const attendanceRate = totalAttendanceRecords > 0 
                ? (totalPresentRecords / totalAttendanceRecords) * 100 
                : 0;

            const courseProfileData = {
                runningCourseId: targetRunningCourseId,
                courseCode: runningCourse.course_code,
                courseName: courseInfo?.course_name || 'Unknown Course',
                courseDescription: courseInfo?.course_description || '',
                intakeId: runningCourse.intake_id,
                courseStartDate: runningCourse.running_course_start_date,
                courseEndDate: runningCourse.running_course_end_date,
                courseStatus: runningCourse.running_course_status,
                lecturerNumber: runningCourse.lecturer_number,
                lecturerName: lecturerInfo?.user_full_name || 'Unknown Lecturer',
                totalStudentsInCourse: studentsInIntake.length,
                totalScheduledClasses: courseClasses.length,
                totalSchedules: courseSchedules.length,
                cancelledClasses: courseCancellations.length,
                totalExtraClasses: courseExtraClasses.length,
                totalAttendanceRecords: totalAttendanceRecords,
                totalPresentRecords: totalPresentRecords,
                attendanceRate: Math.round(attendanceRate * 100) / 100,
                studentsDetails: studentsInIntake.map(student => ({
                    studentId: student.user_id,
                    studentName: student.user_full_name,
                    studentEmail: student.user_email
                }))
            };
            
            return courseProfileData;
            
        } catch (error) {
            console.error("Error fetching course profile:", error);
            return null;
        }
    };

    const fetchLecturerProfileForCourse = async (lecturerId) => {
        try {
            const lecturerResponse = await window.electronAPI.conditionalFetchRow(
                "USER_T", 
                "user_id", 
                lecturerId, 
                "*"
            );
            
            if (!lecturerResponse.success || lecturerResponse.result.length === 0) {
                throw new Error("Lecturer not found");
            }
            
            const lecturer = lecturerResponse.result[0];

            const runningCourseId = localStorage.getItem('running_course_id') || 
                                localStorage.getItem('selectedRunningCourseId');
            
            if (!runningCourseId) {
                throw new Error("No running course ID found in localStorage");
            }

            const runningCourseResponse = await window.electronAPI.conditionalFetchRow(
                "RUNNING_COURSE_T", 
                "running_course_id", 
                runningCourseId, 
                "*"
            );
            
            if (!runningCourseResponse.success || runningCourseResponse.result.length === 0) {
                throw new Error("Running course not found");
            }
            
            const runningCourse = runningCourseResponse.result[0];
            
            const courseResponse = await window.electronAPI.conditionalFetchRow(
                "COURSE_T", 
                "course_code", 
                runningCourse.course_code, 
                "*"
            );
            
            const courseInfo = courseResponse.success && courseResponse.result.length > 0 
                ? courseResponse.result[0] 
                : null;

            const allStudents = await window.electronAPI.fetchAllRows("USER_T");
            const studentsInIntake = allStudents.result.filter(
                user => user.user_role === 'student' && user.student_intake_id === runningCourse.intake_id
            );
            
            console.log("Students in intake:", studentsInIntake.length);

            const allSchedules = await window.electronAPI.fetchAllRows("INTAKE_COURSE_SCHEDULE_T");
            const courseSchedules = allSchedules.result.filter(
                schedule => schedule.running_course_id == runningCourseId || 
                        schedule.running_course_id === parseInt(runningCourseId)
            );
            
            console.log("Course schedules found:", courseSchedules.length);

            if (courseSchedules.length === 0) {
                console.warn("No schedules found for running course:", runningCourseId);
                return {
                    courseCode: runningCourse.course_code,
                    courseName: courseInfo?.course_name || 'Unknown Course',
                    totalStudentsInCourse: studentsInIntake.length,
                    cancelledClasses: 0,
                    replacementClasses: 0,
                    remedialClasses: 0,
                    revisionClasses: 0,
                    attendanceRate: 0,
                    intakeId: runningCourse.intake_id,
                    courseStartDate: runningCourse.running_course_start_date,
                    courseEndDate: runningCourse.running_course_end_date,
                    totalScheduledClasses: 0,
                    totalConductedClasses: 0,
                    runningCourseId: runningCourseId,
                    cancellationClassData: [],
                    replacementClassData: [],
                    remedialClassData: [],
                    revisionClassData: [],
                    debugInfo: {
                        noSchedulesFound: true,
                        totalSchedulesInDB: allSchedules.result.length,
                        runningCourseDetails: runningCourse
                    }
                };
            }
            
            const scheduleIds = courseSchedules.map(schedule => schedule.schedule_id);
            
            const allCourseClasses = await window.electronAPI.fetchAllRows("COURSE_CLASS_T");
            const courseClasses = allCourseClasses.result.filter(
                courseClass => scheduleIds.includes(courseClass.schedule_id)
            );
            const classIds = courseClasses.map(cc => cc.class_id);
            
            console.log("Total classes found:", courseClasses.length);

            const currentDate = new Date();
            const conductedClasses = courseClasses.filter(courseClass => {
                const classDate = new Date(courseClass.class_date);
                return classDate <= currentDate;
            });

            const allClassAttendanceLinks = await window.electronAPI.fetchAllRows("COURSE_CLASS_ATTENDANCE_T");
            const allAttendanceData = await window.electronAPI.fetchAllRows("STUDENT_ATTENDANCE_T");
            
            let totalClassAttendanceRate = 0;
            let classesWithAttendance = 0;
            
            for (const courseClass of conductedClasses) {
                const classAttendanceLinks = allClassAttendanceLinks.result.filter(link =>
                    link.course_class_id === courseClass.class_id
                );
                
                if (classAttendanceLinks.length === 0) continue; 
                
                const attendanceIds = classAttendanceLinks.map(link => link.attendance_id);
                const classAttendanceRecords = allAttendanceData.result.filter(attendance =>
                    attendanceIds.includes(attendance.attendance_id)
                );
                
                if (classAttendanceRecords.length > 0) {
                    const presentCount = classAttendanceRecords.filter(
                        record => record.attendance_status?.toLowerCase() === 'present'
                    ).length;
                    
                    const classAttendanceRate = (presentCount / classAttendanceRecords.length) * 100;
                    totalClassAttendanceRate += classAttendanceRate;
                    classesWithAttendance++;
                    
                    console.log(`Class ${courseClass.class_id}: ${presentCount}/${classAttendanceRecords.length} = ${classAttendanceRate.toFixed(2)}%`);
                }
            }
            
            const overallAttendanceRate = classesWithAttendance > 0 
                ? totalClassAttendanceRate / classesWithAttendance 
                : 0;
            
            console.log(`Overall attendance rate: ${overallAttendanceRate.toFixed(2)}% (${classesWithAttendance} classes with attendance)`);

            // Handle cancellations
            const allCancellations = await window.electronAPI.fetchAllRows("CLASS_CANCELLATION_REQUEST_T");
            const approvedCancellations = allCancellations.result.filter(cancellation =>
                classIds.includes(cancellation.class_id) && 
                cancellation.cancellation_request_status?.toLowerCase() === 'approved'
            );
            
            console.log("Approved cancellations:", approvedCancellations.length);

            // FIXED: Extra classes logic with proper status filtering
            const allExtraClasses = await window.electronAPI.fetchAllRows("EXTRA_CLASS_REQUEST_T");
            console.log("Raw extra class data (first record):", allExtraClasses.result[0]);
            
            // Filter for relevant extra classes (matching running course)
            const relevantExtraClasses = allExtraClasses.result.filter(extraClass =>
                (extraClass.running_course_id == runningCourseId || 
                extraClass.running_course_id === parseInt(runningCourseId))
            );
            
            console.log("All relevant extra classes (no status filter):", relevantExtraClasses.length);
            
            // FIXED: Now properly filter by approved status AND type
            const approvedExtraClasses = relevantExtraClasses.filter(extraClass =>
                extraClass.extra_class_request_status?.toLowerCase() === 'approved'
            );
            
            console.log("Approved extra classes only:", approvedExtraClasses.length);
            
            // Categorize approved extra classes by type
            const approvedReplacementClasses = approvedExtraClasses.filter(ec => 
                ec.extra_class_request_type?.toLowerCase().includes('replacement')
            );
            const approvedRemedialClasses = approvedExtraClasses.filter(ec => 
                ec.extra_class_request_type?.toLowerCase().includes('remedial')
            );
            const approvedRevisionClasses = approvedExtraClasses.filter(ec => 
                ec.extra_class_request_type?.toLowerCase().includes('revision')
            );
            
            // Also get ALL extra classes by type for debugging (including rejected/pending)
            const allReplacementClasses = relevantExtraClasses.filter(ec => 
                ec.extra_class_request_type?.toLowerCase().includes('replacement')
            );
            const allRemedialClasses = relevantExtraClasses.filter(ec => 
                ec.extra_class_request_type?.toLowerCase().includes('remedial')
            );
            const allRevisionClasses = relevantExtraClasses.filter(ec => 
                ec.extra_class_request_type?.toLowerCase().includes('revision')
            );
            
            console.log("Class breakdown - ALL statuses:", {
                replacement: allReplacementClasses.length,
                remedial: allRemedialClasses.length,
                revision: allRevisionClasses.length,
                total: relevantExtraClasses.length
            });
            
            console.log("Class breakdown - APPROVED only:", {
                replacement: approvedReplacementClasses.length,
                remedial: approvedRemedialClasses.length,
                revision: approvedRevisionClasses.length,
                total: approvedExtraClasses.length
            });

            // Debug: Show status breakdown
            const statusBreakdown = {};
            relevantExtraClasses.forEach(ec => {
                const status = ec.extra_class_request_status?.toLowerCase() || 'unknown';
                statusBreakdown[status] = (statusBreakdown[status] || 0) + 1;
            });
            console.log("Extra class status breakdown:", statusBreakdown);

            // Create class data arrays (use approved classes for the main data)
            const cancellationClassData = approvedCancellations.map(cancellation => {
                const courseClass = courseClasses.find(cc => cc.class_id === cancellation.class_id);
                const schedule = courseSchedules.find(s => s.schedule_id === courseClass?.schedule_id);
                
                return {
                    ...cancellation,
                    class_date: courseClass?.class_date,
                    class_topic: courseClass?.class_topic,
                    schedule_time: schedule ? `${schedule.schedule_start_time} - ${schedule.schedule_end_time}` : 'N/A',
                    cancellation_reason: cancellation.cancellation_reason || 'No reason provided'
                };
            });

            const replacementClassData = approvedReplacementClasses.map(replacement => ({
                ...replacement,
                extra_class_date: replacement.extra_class_date,
                extra_class_start_time: replacement.extra_class_start_time,
                extra_class_end_time: replacement.extra_class_end_time,
                extra_class_reason: replacement.extra_class_reason || 'No reason provided'
            }));

            const remedialClassData = approvedRemedialClasses.map(remedial => ({
                ...remedial,
                extra_class_date: remedial.extra_class_date,
                extra_class_start_time: remedial.extra_class_start_time,
                extra_class_end_time: remedial.extra_class_end_time,
                extra_class_reason: remedial.extra_class_reason || 'No reason provided'
            }));

            const revisionClassData = approvedRevisionClasses.map(revision => ({
                ...revision,
                extra_class_date: revision.extra_class_date,
                extra_class_start_time: revision.extra_class_start_time,
                extra_class_end_time: revision.extra_class_end_time,
                extra_class_reason: revision.extra_class_reason || 'No reason provided'
            }));

            const result = {
                courseCode: runningCourse.course_code,
                courseName: courseInfo?.course_name || 'Unknown Course',
                intakeId: runningCourse.intake_id,
                courseStartDate: runningCourse.running_course_start_date,
                courseEndDate: runningCourse.running_course_end_date,
                runningCourseId: runningCourseId,
                
                totalStudentsInCourse: studentsInIntake.length,
                totalScheduledClasses: courseClasses.length,
                totalConductedClasses: conductedClasses.length,
                
                attendanceRate: Math.round(overallAttendanceRate * 100) / 100,
                
                // FIXED: Use only approved classes for the counts
                cancelledClasses: approvedCancellations.length,
                replacementClasses: approvedReplacementClasses.length,
                remedialClasses: approvedRemedialClasses.length,
                revisionClasses: approvedRevisionClasses.length,
                
                cancellationClassData: cancellationClassData,
                replacementClassData: replacementClassData,
                remedialClassData: remedialClassData,
                revisionClassData: revisionClassData,
                
                studentsDetails: studentsInIntake.map(student => ({
                    studentId: student.user_id,
                    studentName: student.user_full_name,
                    studentEmail: student.user_email
                })),
                
                debugInfo: {
                    schedulesFound: courseSchedules.length,
                    classesFound: courseClasses.length,
                    conductedClassesFound: conductedClasses.length,
                    classesWithAttendanceData: classesWithAttendance,
                    
                    // Enhanced debug info for extra classes
                    extraClassesDebug: {
                        totalRelevantExtraClasses: relevantExtraClasses.length,
                        totalApprovedExtraClasses: approvedExtraClasses.length,
                        statusBreakdown: statusBreakdown,
                        typeBreakdownAll: {
                            replacement: allReplacementClasses.length,
                            remedial: allRemedialClasses.length,
                            revision: allRevisionClasses.length
                        },
                        typeBreakdownApproved: {
                            replacement: approvedReplacementClasses.length,
                            remedial: approvedRemedialClasses.length,
                            revision: approvedRevisionClasses.length
                        }
                    },
                    
                    totalApprovedCancellations: approvedCancellations.length,
                    overallAttendanceCalculation: {
                        totalClassAttendanceRate: totalClassAttendanceRate,
                        classesWithAttendance: classesWithAttendance,
                        averageRate: overallAttendanceRate
                    }
                }
            };
            
            console.log("Updated lecturer profile result:", result);
            return result;
            
        } catch (error) {
            console.error("Error fetching lecturer profile:", error);
            return null;
        }
    };

    const fetchAttendanceData = async (studentNumber, intakeId) => {
        try {
            console.log('Fetching attendance data for:', { studentNumber, intakeId });
            
            if (!studentNumber || !intakeId) {
                console.log('Missing studentNumber or intakeId');
                return [];
            }
            
            const studentAttendanceResponse = await window.electronAPI.conditionalFetchRow(
                "STUDENT_ATTENDANCE_T", 
                "student_number", 
                studentNumber, 
                "*"
            );
            
            if (!studentAttendanceResponse?.success || !studentAttendanceResponse.result?.length) {
                console.log('No attendance records found for student:', studentNumber);
                return [];
            }
            
            console.log('Found attendance records:', studentAttendanceResponse.result.length);
            
            const runningCoursesResponse = await window.electronAPI.conditionalFetchRow(
                "RUNNING_COURSE_T",
                "intake_id", 
                intakeId,
                "*"
            );
            
            if (!runningCoursesResponse?.success || !runningCoursesResponse.result?.length) {
                console.log('No running courses found for intake:', intakeId);
                return [];
            }
            
            console.log('Found running courses:', runningCoursesResponse.result.length);
            
            const runningCourseIds = runningCoursesResponse.result.map(rc => rc.running_course_id);
            
            const schedulesResponse = await window.electronAPI.fetchAllRows("INTAKE_COURSE_SCHEDULE_T");
            if (!schedulesResponse?.success) {
                console.log('Failed to fetch schedules');
                return [];
            }
            
            const relevantSchedules = schedulesResponse.result.filter(schedule => 
                runningCourseIds.includes(schedule.running_course_id)
            );
            
            console.log('Found relevant schedules:', relevantSchedules.length);
            
            if (relevantSchedules.length === 0) {
                console.log('No schedules found for running courses');
                return [];
            }
            
            const scheduleIds = relevantSchedules.map(s => s.schedule_id);
            
            const courseClassesResponse = await window.electronAPI.fetchAllRows("COURSE_CLASS_T");
            if (!courseClassesResponse?.success) {
                console.log('Failed to fetch course classes');
                return [];
            }
            
            const relevantClasses = courseClassesResponse.result.filter(courseClass => 
                scheduleIds.includes(courseClass.schedule_id)
            );
            
            console.log('Found relevant classes:', relevantClasses.length);
            
            if (relevantClasses.length === 0) {
                console.log('No classes found for schedules');
                return [];
            }
            
            const classIds = relevantClasses.map(c => c.class_id);
            
            const classAttendanceResponse = await window.electronAPI.fetchAllRows("COURSE_CLASS_ATTENDANCE_T");
            if (!classAttendanceResponse?.success) {
                console.log('Failed to fetch class attendance links');
                return [];
            }
            
            const enrichedAttendance = [];
            
            for (const attendance of studentAttendanceResponse.result) {
                const classAttendanceLink = classAttendanceResponse.result.find(ca => 
                    ca.attendance_id === attendance.attendance_id
                );
                
                if (!classAttendanceLink) {
                    console.log('No class attendance link found for attendance:', attendance.attendance_id);
                    continue;
                }
                
                const courseClass = relevantClasses.find(rc => rc.class_id === classAttendanceLink.course_class_id);
                
                if (!courseClass) {
                    console.log('Class not in relevant courses:', classAttendanceLink.course_class_id);
                    continue;
                }
                
                const schedule = relevantSchedules.find(s => s.schedule_id === courseClass.schedule_id);
                
                if (!schedule) {
                    console.log('No schedule found for class:', courseClass.class_id);
                    continue;
                }
                
                const runningCourse = runningCoursesResponse.result.find(rc => 
                    rc.running_course_id === schedule.running_course_id
                );
                
                let courseDetails = null;
                if (runningCourse) {
                    const courseResponse = await window.electronAPI.conditionalFetchRow(
                        "COURSE_T",
                        "course_code",
                        runningCourse.course_code,
                        "*"
                    );
                    
                    if (courseResponse?.success && courseResponse.result?.length > 0) {
                        courseDetails = courseResponse.result[0];
                    }
                }
                
                enrichedAttendance.push({
                    ...attendance,
                    class_date: courseClass.class_date,
                    class_topic: courseClass.class_topic || 'N/A',
                    class_time: schedule ? `${schedule.schedule_start_time || ''} - ${schedule.schedule_end_time || ''}`.trim() || 'N/A' : 'N/A',
                    course_name: courseDetails?.course_name || 'Unknown Course',
                    course_code: runningCourse?.course_code || 'N/A',
                    attendance_status: attendance.attendance_status?.charAt(0).toUpperCase() + 
                                    attendance.attendance_status?.slice(1).toLowerCase() || 'Unknown'
                });
            }
            
            console.log('Final enriched attendance records:', enrichedAttendance.length);
            return enrichedAttendance.sort((a, b) => new Date(a.class_date) - new Date(b.class_date));
            
        } catch (err) {
            console.error("Error fetching attendance data:", err);
            return [];
        }
    };

    const fetchAssessmentData = async (studentNumber, intakeId) => {
        try {
            console.log('Fetching assessment data for:', { studentNumber, intakeId });
            
            if (!studentNumber || !intakeId) {
                console.log('Missing studentNumber or intakeId');
                return [];
            }
            
            const runningCoursesResponse = await window.electronAPI.conditionalFetchRow(
                "RUNNING_COURSE_T",
                "intake_id", 
                intakeId,
                "*"
            );
            
            if (!runningCoursesResponse?.success || !runningCoursesResponse.result?.length) {
                console.log('No running courses found for intake:', intakeId);
                return [];
            }
            
            console.log('Found running courses for assessments:', runningCoursesResponse.result.length);
            
            const runningCourseIds = runningCoursesResponse.result.map(rc => rc.running_course_id);
            
            const allAssessments = [];
            
            for (const runningCourseId of runningCourseIds) {
                const courseAssessmentResponse = await window.electronAPI.conditionalFetchRow(
                    "COURSE_ASSESSMENT_T",
                    "running_course_id",
                    runningCourseId,
                    "*"
                );
                
                if (courseAssessmentResponse?.success && courseAssessmentResponse.result?.length > 0) {
                    console.log(`Found ${courseAssessmentResponse.result.length} assessments for running course:`, runningCourseId);
                    
                    for (const assessment of courseAssessmentResponse.result) {
                        const studentGradeResponse = await window.electronAPI.conditionalFetchRow(
                            "STUDENT_COURSE_ASSESSMENT_T",
                            "assessment_id",
                            assessment.assessment_id,
                            "*"
                        );
                        
                        if (studentGradeResponse?.success && studentGradeResponse.result?.length > 0) {
                            const studentGrade = studentGradeResponse.result.find(
                                grade => grade.student_number?.trim() === studentNumber?.trim()
                            );
                            
                            if (studentGrade) {
                                const runningCourse = runningCoursesResponse.result.find(rc => 
                                    rc.running_course_id === runningCourseId
                                );
                                
                                let courseDetails = null;
                                if (runningCourse) {
                                    const courseResponse = await window.electronAPI.conditionalFetchRow(
                                        "COURSE_T",
                                        "course_code",
                                        runningCourse.course_code,
                                        "*"
                                    );
                                    
                                    if (courseResponse?.success && courseResponse.result?.length > 0) {
                                        courseDetails = courseResponse.result[0];
                                    }
                                }
                                
                                allAssessments.push({
                                    ...studentGrade,
                                    assessment_title: assessment.assessment_details || `Assessment ${assessment.assessment_id}`,
                                    assessment_created_at: assessment.assessments_created_at,
                                    course_name: courseDetails?.course_name || 'Unknown Course',
                                    course_code: runningCourse?.course_code || 'N/A',
                                    assessment_grading_type: assessment.assessment_grading_type || 'percentage',
                                    running_course_id: runningCourseId
                                });
                            }
                        }
                    }
                }
            }
            
            console.log('Final assessment records:', allAssessments.length);
            return allAssessments.sort((a, b) => 
                new Date(b.assessment_created_at || 0) - new Date(a.assessment_created_at || 0)
            );
            
        } catch (err) {
            console.error("Error fetching assessment data:", err);
            return [];
        }
    };

    const fetchUserData = async (userId) => {
        try {
            setLoading(true);
            setError(null);

            const response = await window.electronAPI.conditionalFetchRow(
                "USER_T", 
                "user_id", 
                userId, 
                "*"
            );
            
            if (response && response.success && response.result.length > 0) {
                const userData = response.result[0];
                console.log("User data fetched:", userData);
                
                let programmeInfo = null;
                let specialCaseInfo = null;
                let attendanceData = null;
                let assessmentData = null;
                let lecturerProfileData = null;
                let courseProfileData = null;
                let departmentInfo = null;
                
                if (userData.user_department) {
                    const departmentResponse = await window.electronAPI.conditionalFetchRow(
                        "DEPARTMENT_T",
                        "department_id",
                        userData.user_department,
                        "*"
                    );
                    
                    if (departmentResponse.success && departmentResponse.result.length > 0) {
                        departmentInfo = departmentResponse.result[0];
                    }
                }
                
                if (userData.user_role === 'student') {
                    if (userData.student_intake_id) {
                        programmeInfo = await fetchProgrammeData(userData.student_intake_id);
                    }
                    
                    specialCaseInfo = await fetchSpecialCaseData(userData.user_id);
                    
                    attendanceData = await fetchAttendanceData(userData.user_id, userData.student_intake_id);
                    assessmentData = await fetchAssessmentData(userData.user_id, userData.student_intake_id);
                    
                    if (hasRunningCourseIds()) {
                        courseProfileData = await fetchCourseProfileForRunningCourse();
                        
                        if (!courseProfileData) {
                            console.warn("Failed to fetch course profile data for student");
                        }
                    }
                }
                else if (userData.user_role === 'lecturer') {
                    if (hasRunningCourseIds()) {
                        lecturerProfileData = await fetchLecturerProfileForCourse(userData.user_id);
                        courseProfileData = await fetchCourseProfileForRunningCourse();
                        
                        if (!lecturerProfileData) {
                            console.warn("Failed to fetch lecturer profile data");
                        }
                        if (!courseProfileData) {
                            console.warn("Failed to fetch course profile data for lecturer");
                        }
                    } else {
                        console.warn("No running course data found in localStorage for lecturer");
                    }
                }
                
                const transformedData = {
                    ...userData,
                    user_department_name: departmentInfo?.department_name || 'Unknown Department',
                    isAtRisk: (userData.student_risk_flag_frequency || 0) > 0,
                    isSpecialCase: specialCaseInfo !== null,
                    student_risk_flag_frequency: userData.student_risk_flag_frequency || 0,
                    programmeData: programmeInfo?.programmeData || null,
                    intakeData: programmeInfo?.intakeData || null,
                    specialCaseData: specialCaseInfo || null,
                    attendanceData: attendanceData,
                    assessmentData: assessmentData,
                    attendancePercentage: attendanceData && attendanceData.length > 0 
                        ? Math.round((attendanceData.filter(a => a.attendance_status?.toLowerCase() === 'present').length / attendanceData.length) * 100)
                        : 0,
                    assessmentPercentage: assessmentData && assessmentData.length > 0
                        ? Math.round(assessmentData.reduce((sum, assessment) => sum + (parseFloat(assessment.student_assessment_marks) || 0), 0) / assessmentData.length)
                        : 0,
                    assessmentGrade: assessmentData && assessmentData.length > 0
                        ? calculateGradeFromPercentage(Math.round(assessmentData.reduce((sum, assessment) => sum + (parseFloat(assessment.student_assessment_marks) || 0), 0) / assessmentData.length))
                        : 'N/A',
                    lecturerProfileData: lecturerProfileData,
                    courseProfileData: courseProfileData
                };
                
                return transformedData;
            } else {
                throw new Error(response?.error || "User not found");
            }
        } catch (err) {
            console.error("Error fetching user data:", err);
            setError(err.message);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const calculateGradeFromPercentage = (percentage) => {
        if (percentage >= 80) return 'A+';
        if (percentage >= 75) return 'A';
        if (percentage >= 70) return 'B+';
        if (percentage >= 65) return 'B';
        if (percentage >= 60) return 'C+';
        if (percentage >= 55) return 'C';
        if (percentage >= 50) return 'C-';
        if (percentage >= 40) return 'D';
        if (percentage >= 30) return 'F+';
        if (percentage >= 20) return 'F';
        return 'F';
    };

    useEffect(() => {
        const initializeParticipantData = async () => {
            let userId = null;
            let storedData = null;

            if (location.state?.user_id) {
                userId = location.state.user_id;
                storedData = location.state;
            } 
            else {
                const localStorageUserId = localStorage.getItem('selectedUserId');
                const localStorageParticipant = localStorage.getItem('selectedParticipant');
                
                if (localStorageUserId) {
                    userId = localStorageUserId;
                } else if (localStorageParticipant) {
                    try {
                        const parsedData = JSON.parse(localStorageParticipant);
                        userId = parsedData.user_id;
                        storedData = parsedData;
                    } catch (err) {
                        console.error("Error parsing localStorage data:", err);
                        setError("Invalid participant data");
                        setLoading(false);
                        return;
                    }
                }
            }

            if (!userId) {
                setError("No participant selected");
                setLoading(false);
                return;
            }

            const fetchedUserData = await fetchUserData(userId);
            
            if (fetchedUserData) {
                setParticipantData(fetchedUserData);
                
                localStorage.setItem('selectedParticipant', JSON.stringify(fetchedUserData));
                localStorage.setItem('selectedUserId', fetchedUserData.user_id);

            } else if (storedData) {
                const transformedStoredData = {
                    ...storedData,
                    isAtRisk: (storedData.student_risk_flag_frequency || 0) > 0,
                    isSpecialCase: storedData.student_status === 'special case' || storedData.student_special_case_id !== null,
                    student_risk_flag_frequency: storedData.student_risk_flag_frequency || 0
                };
                setParticipantData(transformedStoredData);
            }
        };

        initializeParticipantData();
    }, [location.state, role]);

    const refreshParticipantData = async () => {
        if (participantData?.user_id) {
            const refreshedData = await fetchUserData(participantData.user_id);
            if (refreshedData) {
                setParticipantData(refreshedData);
                localStorage.setItem('selectedParticipant', JSON.stringify(refreshedData));
            }
        }
    };

    const updateParticipantData = (newData) => {
        const updatedData = {
            ...participantData,
            ...newData
        };
        
        setParticipantData(updatedData);
        
        localStorage.setItem('selectedParticipant', JSON.stringify(updatedData));
        if (updatedData.user_id) {
            localStorage.setItem('selectedUserId', updatedData.user_id);
        }
    };

    return {
        participantData,
        loading,
        error,
        refreshParticipantData,
        updateParticipantData,
        setParticipantData,
        calculateGradeFromPercentage
    };
}


export function PerformanceTrendsAcrossAssessments({ assessmentData }) {
    const chartRef = useRef();
    
    function createChart() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        
        let performanceTrendAssessmentData;
        
        if (assessmentData && assessmentData.length > 0) {
            const labels = ['', ...assessmentData.map((assessment, index) => 
                assessment.assessment_title || `Assessment ${index + 1}`
            )];
            const performances = [null, ...assessmentData.map(assessment => 
                parseFloat(assessment.student_assessment_marks) || 0
            )];
            
            performanceTrendAssessmentData = {
                months: labels,
                performances: performances
            };
        } else {
            performanceTrendAssessmentData = {
                months: ['', 'No Assessment Data'],
                performances: [null, 0]
            };
        }

        const ctx = document.getElementById('performanceTrendAssessmentChart')?.getContext('2d');    

        if (chartRef.current) {
            chartRef.current.destroy();
        }

        chartRef.current = new Chart(ctx, {
            type: 'line',
            data: {
                labels: performanceTrendAssessmentData.months,
                datasets: [{
                    data: performanceTrendAssessmentData.performances,
                    backgroundColor: isDark ? 'rgb(99, 255, 167, 0.2)': 'rgb(179, 255, 193, 0.5)',
                    borderColor: 'rgb(99, 245, 162)',
                    borderWidth: 1.8,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    datalabels: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        min: 0,
                        max: 100,
                        grid: {
                            color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                }
            }
        });
    }
    
    useEffect(() => {
        createChart();

        const themeDetector = new MutationObserver(() => {
            createChart();
        });

        themeDetector.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-theme']
        });

        return() => {
            themeDetector.disconnect();
            if (chartRef.current) {
                chartRef.current.destroy();
            }
        };
    }, [assessmentData]);

    return (
        <div style={{width: '100%', height: '100%'}} className='department-student-performance-trend'>
            <canvas id="performanceTrendAssessmentChart"></canvas>
        </div>
    );
}
