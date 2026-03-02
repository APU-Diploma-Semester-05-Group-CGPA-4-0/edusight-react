// supabase-attendance-service.js
import supabase from '../../../config/supabaseClient.js';

// backend/attendanceQueries.js
// Backend functions for Supabase attendance queries

/**
 * Get detailed attendance data for a user using Supabase RPC
 * @param {Object} supabase - Supabase client instance
 * @param {string} userId - The current user's ID
 * @returns {Promise<Array>} - Raw attendance data from database
 */
export async function getStudentAttendanceData(userId) {
    try {
        const { data, error } = await supabase
            .rpc('get_student_attendance_data', {
                p_user_id: userId
            });

        if (error) {
            console.error('Supabase RPC error (getStudentAttendanceData):', error);
            throw new Error(`Failed to fetch attendance data: ${error.message}`);
        }

        return data || [];
    } catch (error) {
        console.error('Error in getStudentAttendanceData:', error);
        throw error;
    }
}

/**
 * Get attendance summary statistics using Supabase RPC
 * @param {Object} supabase - Supabase client instance
 * @param {string} userId - The current user's ID
 * @returns {Promise<Array>} - Array of course attendance summaries
 */
export async function getAttendanceSummary(userId) {
    try {
        const { data, error } = await supabase
            .rpc('get_attendance_summary', {
                p_user_id: userId
            });

        if (error) {
            console.error('Supabase RPC error (getAttendanceSummary):', error);
            throw new Error(`Failed to fetch attendance summary: ${error.message}`);
        }

        return data || [];
    } catch (error) {
        console.error('Error in getAttendanceSummary:', error);
        throw error;
    }
}

/**
 * Get attendance details for a specific course using Supabase RPC
 * @param {Object} supabase - Supabase client instance
 * @param {string} userId - The current user's ID
 * @param {string} courseCode - The course code to get details for
 * @returns {Promise<Array>} - Array of class attendance records for the course
 */
export async function getCourseAttendanceDetails(userId, courseCode) {
    try {
        const { data, error } = await supabase
            .rpc('get_course_attendance_details', {
                p_user_id: userId,
                p_course_code: courseCode
            });

        if (error) {
            console.error('Supabase RPC error (getCourseAttendanceDetails):', error);
            throw new Error(`Failed to fetch course attendance details: ${error.message}`);
        }

        return data || [];
    } catch (error) {
        console.error('Error in getCourseAttendanceDetails:', error);
        throw error;
    }
}

/**
 * Get overall attendance statistics for charts/dashboard using Supabase RPC
 * @param {Object} supabase - Supabase client instance
 * @param {string} userId - The current user's ID
 * @returns {Promise<Object>} - Overall attendance statistics
 */
export async function getOverallAttendanceStats(userId) {
    try {
        const { data, error } = await supabase
            .rpc('get_overall_attendance_stats', {
                p_user_id: userId
            });

        if (error) {
            console.error('Supabase RPC error (getOverallAttendanceStats):', error);
            throw new Error(`Failed to fetch overall attendance stats: ${error.message}`);
        }

        return data?.[0] || {
            total_classes: 0,
            classes_attended: 0,
            classes_missed: 0,
            attendance_percentage: 0,
            present_percentage: 0,
            absent_percentage: 0
        };
    } catch (error) {
        console.error('Error in getOverallAttendanceStats:', error);
        throw error;
    }
}

/**
 * Alternative method: Get attendance data using direct Supabase queries (fallback)
 * @param {Object} supabase - Supabase client instance
 * @param {string} userId - The current user's ID
 * @returns {Promise<Array>} - Raw attendance data
 */
export async function getStudentAttendanceDataDirect(userId) {
    try {
        const { data, error } = await supabase
            .from('USER_T')
            .select(`
                user_id,
                student_intake_id,
                INTAKE_T!inner (
                    intake_id,
                    intake_name,
                    RUNNING_COURSE_T!inner (
                        running_course_id,
                        running_course_status,
                        course_code,
                        COURSE_T!inner (
                            course_name,
                            course_code
                        ),
                        INTAKE_COURSE_SCHEDULE_T!inner (
                            schedule_id,
                            schedule_start_time,
                            schedule_end_time,
                            schedule_day_of_week,
                            COURSE_CLASS_T!inner (
                                class_id,
                                class_date,
                                class_topic,
                                week,
                                COURSE_CLASS_ATTENDANCE_T (
                                    attendance_id,
                                    STUDENT_ATTENDANCE_T!inner (
                                        student_attendance_id,
                                        attendance_status,
                                        student_number
                                    )
                                )
                            )
                        )
                    )
                )
            `)
            .eq('user_id', userId);

        if (error) {
            console.error('Supabase direct query error:', error);
            throw new Error(`Failed to fetch attendance data: ${error.message}`);
        }

        return data || [];
    } catch (error) {
        console.error('Error in getStudentAttendanceDataDirect:', error);
        throw error;
    }
}

/**
 * Helper function to validate user ID
 * @param {string} userId - User ID to validate
 * @returns {boolean} - True if valid, throws error if not
 */
export function validateUserId(userId) {
    if (!userId || typeof userId !== 'string' || userId.trim() === '') {
        throw new Error('Valid user ID is required');
    }
    return true;
}

/**
 * Helper function to handle Supabase errors consistently
 * @param {Object} error - Supabase error object
 * @param {string} operation - Name of the operation that failed
 * @returns {Error} - Formatted error
 */
export function handleSupabaseError(error, operation = 'database operation') {
    console.error(`Supabase error during ${operation}:`, error);
    
    // Handle specific error types
    if (error.code === 'PGRST116') {
        return new Error('No data found for the requested query');
    } else if (error.code === 'PGRST202') {
        return new Error('Database function not found. Please ensure all SQL functions are created.');
    } else if (error.message?.includes('JWT')) {
        return new Error('Authentication error. Please log in again.');
    } else {
        return new Error(`Failed to ${operation}: ${error.message || 'Unknown error'}`);
    }
}

/**
 * Test connection to database and verify functions exist
 * @param {Object} supabase - Supabase client instance
 * @param {string} userId - Test user ID
 * @returns {Promise<Object>} - Test results
 */
export async function testAttendanceFunctions(userId) {
    const results = {
        connection: false,
        functions: {
            get_student_attendance_data: false,
            get_attendance_summary: false,
            get_course_attendance_details: false,
            get_overall_attendance_stats: false
        },
        errors: []
    };

    try {
        // Test basic connection
        const { data: testData, error: testError } = await supabase
            .from('USER_T')
            .select('user_id')
            .limit(1);

        if (!testError) {
            results.connection = true;
        } else {
            results.errors.push(`Connection test failed: ${testError.message}`);
        }

        // Test each function
        for (const [functionName, _] of Object.entries(results.functions)) {
            try {
                const { error } = await supabase.rpc(functionName, {
                    p_user_id: userId,
                    ...(functionName === 'get_course_attendance_details' && { p_course_code: 'TEST' })
                });

                if (!error || error.code !== 'PGRST202') {
                    results.functions[functionName] = true;
                } else {
                    results.errors.push(`Function ${functionName} not found`);
                }
            } catch (err) {
                results.errors.push(`Error testing ${functionName}: ${err.message}`);
            }
        }

    } catch (error) {
        results.errors.push(`General test error: ${error.message}`);
    }

    return results;
}