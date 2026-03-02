import { useState, useCallback } from 'react';
// scripts/attendanceService.js
// Frontend service functions for fetching and processing attendance data

export async function fetchUserAttendanceData(userId) {
    try {
        // Validate input
        window.electronAPI.validateUserId(userId);

        // Fetch raw data from backend
        const rawData = await window.electronAPI.getStudentAttendanceData(userId);
        
        // Process and group the data
        return groupAttendanceDataByCourse(rawData);
    } catch (error) {
        console.error('Error in fetchUserAttendanceData:', error);
        throw window.electronAPI.handleSupabaseError(error, 'fetch user attendance data');
    }
}

/**
 * Fetch attendance summary statistics
 * @param {Object} supabase - Supabase client instance
 * @param {string} userId - The current user's ID
 * @returns {Promise<Array>} - Array of course attendance summaries
 */
export async function fetchAttendanceSummary(userId) {
    try {
        window.electronAPI.validateUserId(userId);
        return await window.electronAPI.getAttendanceSummary(userId);
    } catch (error) {
        console.error('Error in fetchAttendanceSummary:', error);
        throw window.electronAPI.handleSupabaseError(error, 'fetch attendance summary');
    }
}

export async function fetchCourseAttendanceDetails(userId, courseCode) {
    try {
        window.electronAPI.validateUserId(userId);
        
        if (!courseCode || typeof courseCode !== 'string') {
            throw new Error('Valid course code is required');
        }

        return await window.electronAPI.getCourseAttendanceDetails(userId, courseCode);
    } catch (error) {
        console.error('Error in fetchCourseAttendanceDetails:', error);
        throw window.electronAPI.handleSupabaseError(error, 'fetch course attendance details');
    }
}

/**
 * Fetch overall attendance statistics for charts/dashboard
 * @param {Object} supabase - Supabase client instance
 * @param {string} userId - The current user's ID
 * @returns {Promise<Object>} - Overall attendance statistics
 */
export async function fetchOverallAttendanceStats(userId) {
    try {
        window.electronAPI.validateUserId(userId);
        return await window.electronAPI.getOverallAttendanceStats(userId);
    } catch (error) {
        console.error('Error in fetchOverallAttendanceStats:', error);
        throw window.electronAPI.handleSupabaseError(error, 'fetch overall attendance statistics');
    }
}

/**
 * Process and group raw attendance data by course
 * @param {Array} rawData - Raw attendance data from database
 * @returns {Object} - Grouped attendance data
 */
function groupAttendanceDataByCourse(rawData) {
    if (!Array.isArray(rawData) || rawData.length === 0) {
        return {};
    }

    const groupedData = {};

    rawData.forEach(record => {
        const courseKey = record.course_code;
        
        if (!groupedData[courseKey]) {
            groupedData[courseKey] = {
                courseName: record.course_name,
                courseCode: record.course_code,
                intakeName: record.intake_name,
                runningCourseStatus: record.running_course_status,
                classes: [],
                summary: {
                    totalClasses: 0,
                    presentCount: 0,
                    absentCount: 0,
                    notRecordedCount: 0,
                    attendancePercentage: 0
                }
            };
        }

        // Add class information
        groupedData[courseKey].classes.push({
            week: record.week,
            date: formatDate(record.class_date),
            topic: record.class_topic || 'No topic specified',
            time: record.class_time || 'Time not specified',
            status: record.attendance_status || 'Not Recorded'
        });

        // Update summary statistics
        const summary = groupedData[courseKey].summary;
        summary.totalClasses++;
        
        switch (record.attendance_status) {
            case 'present':
                summary.presentCount++;
                break;
            case 'absent':
                summary.absentCount++;
                break;
            default:
                summary.notRecordedCount++;
        }
    });

    // Calculate attendance percentages
    Object.values(groupedData).forEach(course => {
        const { summary } = course;
        const recordedClasses = summary.presentCount + summary.absentCount;
        
        if (recordedClasses > 0) {
            summary.attendancePercentage = Math.round((summary.presentCount / recordedClasses) * 100);
        } else {
            summary.attendancePercentage = 0;
        }
        
        // Sort classes by week
        course.classes.sort((a, b) => {
            if (a.week === b.week) {
                return new Date(a.date) - new Date(b.date);
            }
            return a.week - b.week;
        });
    });

    return groupedData;
}

/**
 * Format date string for display
 * @param {string} dateString - Date string from database
 * @returns {string} - Formatted date
 */
function formatDate(dateString) {
    if (!dateString) return 'No date';
    
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    } catch (error) {
        console.error('Error formatting date:', error);
        return 'Invalid date';
    }
}

/**
 * Format attendance status for display
 * @param {string} status - Raw attendance status
 * @returns {string} - Formatted status
 */
export function formatAttendanceStatus(status) {
    if (!status) return 'Not Recorded';
    
    switch (status.toLowerCase()) {
        case 'present':
            return 'Present';
        case 'absent':
            return 'Absent';
        case 'late':
            return 'Late';
        case 'excused':
            return 'Excused';
        default:
            return 'Not Recorded';
    }
}

/**
 * Get CSS class for attendance status
 * @param {string} status - Raw attendance status
 * @returns {string} - CSS class name
 */
export function getAttendanceStatusClass(status) {
    if (!status) return 'student-attendance-attendance-info-not-recorded';
    
    switch (status.toLowerCase()) {
        case 'present':
            return 'student-attendance-attendance-info-present';
        case 'absent':
            return 'student-attendance-attendance-info-absent';
        case 'late':
            return 'student-attendance-attendance-info-late';
        case 'excused':
            return 'student-attendance-attendance-info-excused';
        default:
            return 'student-attendance-attendance-info-not-recorded';
    }
}

/**
 * Calculate overall statistics from grouped data
 * @param {Object} groupedData - Grouped attendance data
 * @returns {Object} - Overall statistics
 */
export function calculateOverallStatistics(groupedData) {
    const overall = {
        totalClasses: 0,
        presentCount: 0,
        absentCount: 0,
        notRecordedCount: 0,
        attendancePercentage: 0,
        totalCourses: 0
    };

    Object.values(groupedData).forEach(course => {
        const { summary } = course;
        overall.totalClasses += summary.totalClasses;
        overall.presentCount += summary.presentCount;
        overall.absentCount += summary.absentCount;
        overall.notRecordedCount += summary.notRecordedCount;
        overall.totalCourses++;
    });

    const recordedClasses = overall.presentCount + overall.absentCount;
    if (recordedClasses > 0) {
        overall.attendancePercentage = Math.round((overall.presentCount / recordedClasses) * 100);
    }

    return overall;
}

/**
 * React hook for managing attendance data state
 * @param {string} userId - Current user ID
 * @returns {Object} - State and functions for attendance data
 */
export function useAttendanceData(userId) {
    const [attendanceData, setAttendanceData] = useState({});
    const [attendanceSummary, setAttendanceSummary] = useState([]);
    const [overallStats, setOverallStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);

    const loadAttendanceData = useCallback(async () => {
        if (!userId) {
            setError('User ID is required');
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);

            // Fetch all data concurrently
            const [detailedData, summaryData, overallData] = await Promise.all([
                fetchUserAttendanceData(userId),
                fetchAttendanceSummary(userId),
                fetchOverallAttendanceStats(userId)
            ]);

            setAttendanceData(detailedData);
            setAttendanceSummary(summaryData);
            setOverallStats(overallData);
            setLastUpdated(new Date());
        } catch (err) {
            console.error('Error loading attendance data:', err);
            setError(err.message || 'Failed to load attendance data');
        } finally {
            setLoading(false);
        }
    }, [userId]);

    return {
        attendanceData,
        attendanceSummary,
        overallStats,
        loading,
        error,
        lastUpdated,
        loadAttendanceData,
        // Utility functions
        formatAttendanceStatus,
        getAttendanceStatusClass,
        calculateOverallStatistics
    };
}