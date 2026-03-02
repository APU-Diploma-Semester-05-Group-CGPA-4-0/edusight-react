import supabase from '../../../config/supabaseClient.js';
// Batch check attendance for multiple classes
export const batchCheckAttendance = async (classIds) => {
    try {
        const result = await supabase
            .from('COURSE_CLASS_ATTENDANCE_T')
            .select('course_class_id')
            .in('course_class_id', classIds);
        
        // Create a map for quick lookup
        const attendanceMap = {};
        if (result.data) {
            result.data.forEach(row => {
                attendanceMap[row.class_id] = true;
            });
        }
        
        return {
            success: true,
            attendanceMap
        };
    } catch (error) {
        return { success: false, error: error.message };
    }
};