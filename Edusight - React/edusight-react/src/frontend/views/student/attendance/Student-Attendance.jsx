import { useCallback, useEffect, useState } from 'react';
import { capitalizeWords, formatDate2 } from '../../../../backend/utils/utils';
import '../../../assets/css/student/attendance/attendance.css';
import { AttendanceBreakdownChart } from '../../../scripts/pages/student/attendance/student-attendance-chart';

export default function StudentAttendance() {
    const [isWeekDropdownOpen, setIsWeekDropdownOpen] = useState(false);
    const [expandedCourses, setExpandedCourses] = useState({});
    
    // Attendance data states
    const [attendanceData, setAttendanceData] = useState({});
    const [overallStats, setOverallStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Get current user ID - you'll need to implement this based on your auth system
    const [currentUserId] = useState(() => {
        // This should be retrieved from your authentication/session management
        // For now, using a placeholder - replace with actual logic
        return localStorage.getItem('userId') || sessionStorage.getItem('userId');
    });

    // Helper function to filter out non-regular classes
    const isRegularClass = (record) => {
        if (!record.class_topic) return true; // If no topic specified, consider it regular
        
        const topic = record.class_topic.toLowerCase();
        
        // Filter out remedial, replacement, and revision classes
        const excludedKeywords = [
            'remedial',
            'replacement',
            'revision'
        ];
        
        return !excludedKeywords.some(keyword => topic.includes(keyword));
    };

    const fetchAttendanceData = useCallback(async () => {
        if (!currentUserId) {
            setError('No user logged in');
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);

            // Fetch attendance data using the exposed API
            const [detailedData, overallData] = await Promise.all([
                window.electronAPI.getStudentAttendanceData(currentUserId),
                window.electronAPI.getOverallAttendanceStats(currentUserId)
            ]);

            // Filter data to only include regular classes
            const filteredDetailedData = detailedData.filter(isRegularClass);

            // Process the filtered data using the grouping function
            const groupedData = groupAttendanceDataByCourse(filteredDetailedData);
            
            // Process overall stats from the grouped data (to avoid double processing)
            const processedOverallStats = processOverallStatsForChart(groupedData);
            
            setAttendanceData(groupedData);
            setOverallStats(processedOverallStats);
        } catch (err) {
            console.error('Error fetching attendance data:', err);
            setError(err.message || 'Failed to load attendance data');
        } finally {
            setLoading(false);
        }
    }, [currentUserId]);

    useEffect(() => {
        fetchAttendanceData();
    }, [fetchAttendanceData]);

    // FIXED: Process overall stats to separate late from present for chart display
    const processOverallStatsForChart = (groupedData) => {
        if (!groupedData || Object.keys(groupedData).length === 0) {
            return {
                present_count: 0,
                late_count: 0,
                absent_count: 0,
                not_recorded_count: 0
            };
        }

        // Calculate totals from the already processed grouped data
        const totals = {
            present: 0,
            late: 0,
            absent: 0,
            notRecorded: 0
        };

        // Debug: Let's log what we're processing
        console.log('Processing grouped data for chart:', groupedData);

        // Count from the unique classes that are already processed in groupedData
        Object.values(groupedData).forEach(course => {
            console.log(`Course ${course.courseCode} has ${course.classes.length} classes:`, course.classes);
            course.classes.forEach(classInfo => {
                const status = classInfo.status?.toLowerCase() || '-';
                console.log(`Class status: "${status}"`);
                switch (status) {
                    case 'present':
                        totals.present++;
                        break;
                    case 'late':
                        totals.late++;
                        break;
                    case 'absent':
                        totals.absent++;
                        break;
                    default:
                        totals.notRecorded++;
                }
            });
        });

        console.log('Final totals for chart:', totals);

        return {
            present_count: totals.present,
            late_count: totals.late,
            absent_count: totals.absent,
            not_recorded_count: totals.notRecorded
        };
    };

    const groupAttendanceDataByCourse = (rawData) => {
        if (!Array.isArray(rawData) || rawData.length === 0) {
            return {};
        }

        const groupedData = {};

        // Only process records that are regular classes (already filtered in fetchAttendanceData)
        rawData.forEach(record => {
            const courseKey = record.course_code;
            
            if (!groupedData[courseKey]) {
                groupedData[courseKey] = {
                    courseName: record.course_name,
                    courseCode: record.course_code,
                    intakeName: record.intake_name,
                    runningCourseStatus: record.running_course_status,
                    classes: new Map(), // Use Map to prevent duplicates
                    summary: {
                        totalClasses: 0,
                        presentCount: 0,
                        lateCount: 0,
                        absentCount: 0,
                        notRecordedCount: 0,
                        attendancePercentage: 0, // Only present counts
                        participationPercentage: 0 // Present + Late counts
                    }
                };
            }

            // Create a unique key for each class (week + date + time)
            const classKey = `${record.week}-${record.class_date}-${record.class_time}`;
            
            // Debug: Log the class key and existing keys
            console.log(`Processing record for ${courseKey}:`);
            console.log(`Class key: "${classKey}"`);
            console.log(`Existing keys:`, Array.from(groupedData[courseKey].classes.keys()));
            console.log(`Status: "${record.attendance_status}"`);
            
            // Check if this class already exists
            if (!groupedData[courseKey].classes.has(classKey)) {
                console.log(`Adding new class: ${classKey}`);
                
                // Add new class
                groupedData[courseKey].classes.set(classKey, {
                    week: record.week,
                    date: formatDate2(record.class_date),
                    topic: record.class_topic || 'NULL',
                    time: formatTime(record.class_time) || 'Time not specified',
                    status: record.attendance_status || '-'
                });

                // Count this class in summary
                const summary = groupedData[courseKey].summary;
                summary.totalClasses++;
                
                switch (record.attendance_status?.toLowerCase()) {
                    case 'present':
                        summary.presentCount++;
                        break;
                    case 'late':
                        summary.lateCount++;
                        break;
                    case 'absent':
                        summary.absentCount++;
                        break;
                    default:
                        summary.notRecordedCount++;
                }
            } else {
                console.log(`Duplicate class found: ${classKey}`);
                
                // FIXED: Handle duplicate by updating the status if needed
                const existingClass = groupedData[courseKey].classes.get(classKey);
                const newStatus = record.attendance_status || '-';
                const oldStatus = existingClass.status || '-';
                
                console.log(`Old status: "${oldStatus}", New status: "${newStatus}"`);
                
                // Update if the new status is different and not null
                if (newStatus !== oldStatus && newStatus !== 'null' && newStatus !== '-') {
                    console.log(`Updating status from "${oldStatus}" to "${newStatus}"`);
                    
                    // Update the status
                    existingClass.status = newStatus;
                    
                    // Update summary counts
                    const summary = groupedData[courseKey].summary;
                    
                    // Remove old status count
                    switch (oldStatus?.toLowerCase()) {
                        case 'present':
                            summary.presentCount--;
                            break;
                        case 'late':
                            summary.lateCount--;
                            break;
                        case 'absent':
                            summary.absentCount--;
                            break;
                        default:
                            summary.notRecordedCount--;
                    }
                    
                    // Add new status count
                    switch (newStatus?.toLowerCase()) {
                        case 'present':
                            summary.presentCount++;
                            break;
                        case 'late':
                            summary.lateCount++;
                            break;
                        case 'absent':
                            summary.absentCount++;
                            break;
                        default:
                            summary.notRecordedCount++;
                    }
                } else {
                    console.log(`No update needed - status unchanged or new status is null`);
                }
            }
        });

        // UPDATED: Calculate both attendance and participation percentages
        Object.values(groupedData).forEach(course => {
            const { summary } = course;
            const recordedClasses = summary.presentCount + summary.lateCount + summary.absentCount;
            
            // Attendance Rate: Only "present" counts as attended
            const attendedClasses = summary.presentCount;
            
            // Participation Rate: Both "present" and "late" count as participated
            const participatedClasses = summary.presentCount + summary.lateCount;
            
            if (recordedClasses > 0) {
                summary.attendancePercentage = Math.round((attendedClasses / recordedClasses) * 100);
                summary.participationPercentage = Math.round((participatedClasses / recordedClasses) * 100);
            } else {
                summary.attendancePercentage = 0;
                summary.participationPercentage = 0;
            }
            
            // Convert Map to array and sort
            course.classes = Array.from(course.classes.values()).sort((a, b) => {
                if (a.week === b.week) {
                    return new Date(a.date) - new Date(b.date);
                }
                return a.week - b.week;
            });
        });

        return groupedData;
    };

    const formatTime = (timeString) => {
        if (!timeString) return 'Time not specified';
        
        const convertTo12Hour = (time24) => {
            const [hours, minutes] = time24.split(':').map(Number);
            const period = hours >= 12 ? 'PM' : 'AM';
            const hours12 = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
            return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
        };
        
        try {
            // If it's already in HH:MM format, convert to 12-hour
            if (/^\d{2}:\d{2}$/.test(timeString)) {
                return convertTo12Hour(timeString);
            }
            
            // If it's in HH:MM:SS format, remove seconds and convert to 12-hour
            if (/^\d{2}:\d{2}:\d{2}$/.test(timeString)) {
                const time24 = timeString.substring(0, 5);
                return convertTo12Hour(time24);
            }
            
            // If it's a time range like "08:00:00 - 10:00:00", format both times
            if (timeString.includes(' - ')) {
                const [startTime, endTime] = timeString.split(' - ');
                const formattedStart = startTime.length > 5 ? startTime.substring(0, 5) : startTime;
                const formattedEnd = endTime.length > 5 ? endTime.substring(0, 5) : endTime;
                return `${convertTo12Hour(formattedStart)} - ${convertTo12Hour(formattedEnd)}`;
            }
            
            return timeString;
        } catch (error) {
            console.error('Error formatting time:', error);
            return timeString || 'Time not specified';
        }
    };

    const getAttendanceStatusClass = (status) => {
        if (!status) return 'student-attendance-attendance-info-not-recorded';
        
        switch (status.toLowerCase()) {
            case 'present':
                return 'student-attendance-info present';
            case 'absent':
                return 'student-attendance-info absent';
            case 'late':
                return 'student-attendance-info late';
            default:
                return 'student-attendance-info not-recorded';
        }
    };

    const toggleCourseExpansion = (courseCode) => {
        setExpandedCourses(prev => ({
            ...prev,
            [courseCode]: !prev[courseCode]
        }));
    };

    // UPDATED: Calculate both overall attendance and participation rates
    const calculateOverallRates = () => {
        if (!overallStats) return { 
            attendance: { attended: 0, total: 0, percentage: 0 },
            participation: { participated: 0, total: 0, percentage: 0 }
        };
        
        // Attendance rate: only present counts
        const attended = overallStats.present_count;
        const total = overallStats.present_count + overallStats.late_count + overallStats.absent_count;
        const attendancePercentage = total > 0 ? Math.round((attended / total) * 100) : 0;
        
        // Participation rate: present + late counts
        const participated = overallStats.present_count + overallStats.late_count;
        const participationPercentage = total > 0 ? Math.round((participated / total) * 100) : 0;
        
        return { 
            attendance: { attended, total, percentage: attendancePercentage },
            participation: { participated, total, percentage: participationPercentage }
        };
    };

    if (loading) {
        return (
            <div className="student-attendance-main-content">
                <div className="loading-container">
                    <p>Loading attendance data...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="student-attendance-main-content">
                <div className="error-container">
                    <p>Error: {error}</p>
                    <button onClick={fetchAttendanceData}>Retry</button>
                </div>
            </div>
        );
    }

    const overallRates = calculateOverallRates();

    return (
        <div className="student-attendance-main-content">
            <p className='student-attendance'>Attendance Breakdown</p>
            
            <div className='student-attendance-chart-content'>
                <div className='weekly-chart-attendance'>
                    <div className='attendance-pie-chart'>
                        <AttendanceBreakdownChart data={overallStats} />
                    </div>
                </div>
            </div>

            {overallStats && (
                <div className='overall-attendance-summary'>
                    <div>
                        <div>
                            <h4>
                                Attendance Rate: {overallRates.attendance.percentage}%
                            </h4>
                            <div>
                                {overallRates.attendance.attended}/{overallRates.attendance.total} (Present only)
                            </div>
                        </div>
                        <div>
                            <h4>
                                Participation Rate: {overallRates.participation.percentage}%
                            </h4>
                            <div>
                                {overallRates.participation.participated}/{overallRates.participation.total} (Present + Late)
                            </div>
                        </div>
                    </div>
                    <div className='overall-attendance-stats'>
                        Present: {overallStats.present_count} | Late: {overallStats.late_count} | Absent: {overallStats.absent_count}
                    </div>
                </div>
            )}
            
            <p className='student-attendance'>Statistics</p>
            <div className='attendance-statistics'>
                {Object.entries(attendanceData).length === 0 ? (
                    <div className="no-data">
                        <p>No attendance data available</p>
                    </div>
                ) : (
                    Object.entries(attendanceData).map(([courseCode, courseData]) => (
                        <div key={courseCode} className='attendance-statistics-subject-topic-table'>
                            <div
                                className='attendance-statistics-subject'
                                onClick={() => toggleCourseExpansion(courseCode)}
                                style={{cursor: 'pointer'}}
                            >
                                <div style={{flex: 1}}>
                                    <p className='attendance-statistics-subject-name'>
                                        {courseData.courseName}
                                    </p>
                                    {/* UPDATED: Show both attendance and participation rates */}
                                    <div className='attendance-participation-rates'>
                                        <div>Attendance: {courseData.summary.presentCount}/{courseData.summary.totalClasses} ({courseData.summary.attendancePercentage}%)</div>
                                        <div>|</div>
                                        <div>Participation: {courseData.summary.presentCount + courseData.summary.lateCount}/{courseData.summary.totalClasses} ({courseData.summary.participationPercentage}%)</div>
                                    </div>
                                </div>
                                <svg
                                    className='list-icon'
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="17"
                                    height="10"
                                    viewBox="0 0 17 10"
                                    style={{
                                        transform: expandedCourses[courseCode] ? 'rotate(0deg)' : 'rotate(180deg)',
                                        transition: 'transform 0.3s ease'
                                    }}
                                >
                                    <path d="M1 8.57617L8.5 1.07617L16 8.57617" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>
                            
                            {expandedCourses[courseCode] && (
                                <div className='attendance-table'>
                                    <table className="student-attendance-table">
                                        <thead>
                                            <tr>
                                                <th className="student-attendance-header" id="student-attendance-week">Week</th>
                                                <th className="student-attendance-header" id="student-attendance-date">Date</th>
                                                <th className="student-attendance-header" id="student-attendance-topic">Topic</th>
                                                <th className="student-attendance-header" id="student-attendance-time">Time</th>
                                                <th className="student-attendance-header" id="student-attendance-attendance">Attendance</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {courseData.classes.length === 0 ? (
                                                <tr>
                                                    <td colSpan="5" className="student-attendance-info">No regular classes recorded</td>
                                                </tr>
                                            ) : (
                                                courseData.classes.map((classInfo, index) => (
                                                    <tr key={`${courseCode}-${classInfo.week}-${classInfo.date}-${index}`}>
                                                        <td className="student-attendance-info" id="student-attendance-week-info">
                                                            Week {classInfo.week}
                                                        </td>
                                                        <td className="student-attendance-info" id="student-attendance-date-info">
                                                            {classInfo.date}
                                                        </td>
                                                        <td className="student-attendance-info" id="student-attendance-topic-info">
                                                            {classInfo.topic}
                                                        </td>
                                                        <td className="student-attendance-info" id="student-attendance-time-info">
                                                            {classInfo.time}
                                                        </td>
                                                        <td className={`student-attendance-info ${getAttendanceStatusClass(classInfo.status)}`}>
                                                            {capitalizeWords(classInfo.status)}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}