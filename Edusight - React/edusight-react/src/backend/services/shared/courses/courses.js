const supabase = require('../../../config/supabaseClient.js');

// Paureen added :D

async function fetchCoursesWithCompleteData(currentUserId, currentUserRole, currentUserDepartment) {
    try {
        let query = supabase
            .from('RUNNING_COURSE_T')
            .select(`
                *,
                COURSE_T (
                    course_name,
                    course_year,
                    course_semester,
                    course_description,
                    PROGRAMME_T (
                        programme_name,
                        programme_level,
                        programme_department
                    )
                ),
                USER_T:lecturer_number (
                    user_id,
                    user_full_name,
                    user_department
                )
            `);

        // Apply filters based on role
        if (currentUserRole === 'lecturer') {
            query = query.eq('lecturer_number', currentUserId);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Supabase Query Error:', error);
            throw error;
        }

        // Post-fetch filtering for academic-coordinator
        let filteredData = data;
        if (currentUserRole === 'academic-coordinator') {
            filteredData = data.filter(course =>
                course.USER_T?.user_department === currentUserDepartment
            );
        }

        return { success: true, result: filteredData };

    } catch (err) {
        console.error('Error in fetch-courses-with-complete-data:', err);
        return { success: false, error: err.message };
    }
}


module.exports = {
    fetchCoursesWithCompleteData
};