const supabase = require('../../../../../config/supabaseClient.js');

async function fetchParticipantsByRunningCourseId(role, runningCourseId) {
    try {
        if (!runningCourseId) {
            throw new Error('Invalid running course ID');
        }

        console.log(`Fetching participants for running course: ${runningCourseId}, role: ${role}`);

        const { data: runningCourse, error: rcError } = await supabase
            .from('RUNNING_COURSE_T')
            .select('intake_id, lecturer_number')
            .eq('running_course_id', runningCourseId)
            .single();

        if (rcError) {
            console.error('Error fetching running course:', rcError);
            throw rcError;
        }

        if (!runningCourse) {
            console.log(`No running course found with ID: ${runningCourseId}`);
            return [];
        }

        const intakeId = runningCourse.intake_id;
        console.log('Found intake_id:', intakeId);

        if (!intakeId) {
            console.log(`No intake associated with running course: ${runningCourseId}`);
            return [];
        }

        const { data: students, error: studentError } = await supabase
            .from('USER_T')
            .select('*')
            .eq('student_intake_id', intakeId)
            .eq('user_role', 'student');

        if (studentError) {
            console.error('Error fetching students:', studentError);
            throw studentError;
        }

        console.log(`Found ${students?.length || 0} students`);

        // Format students and sort them alphabetically by name
        let studentResults = (students || []).map(user => ({
            user_id: user.user_id,
            user_full_name: user.user_full_name,
            user_role: 'student',
            user_profile_picture_url: user.user_profile_picture_url,
            student_intake_id: user.student_intake_id,
            student_status: user.student_status,
            user_email: user.user_email,
            user_gender: user.user_gender,
            user_updated_at: user.user_updated_at,
            student_risk_flag_frequency: user.student_risk_flag_frequency || 0,
            student_special_case_id: user.student_special_case_id,
            student_special_case_description: user.student_special_case_description,
            user_department: user.user_department,
            user_created_at: user.user_created_at
        })).sort((a, b) => {
            // Sort students alphabetically by full name (case-insensitive)
            return a.user_full_name.toLowerCase().localeCompare(b.user_full_name.toLowerCase());
        });

        let result = studentResults;

        // Add lecturer(s) at the beginning if role is academic-coordinator
        if (role === 'academic-coordinator' && runningCourse.lecturer_number) {
            
            const { data: lecturers, error: lecturerError } = await supabase
                .from('USER_T')
                .select('user_id, user_full_name, user_profile_picture_url, user_email, user_gender, user_department, user_created_at')
                .eq('user_id', runningCourse.lecturer_number);

            if (lecturerError) {
                console.error('Error fetching lecturer:', lecturerError);
            } else {
                console.log('Lecturer query result:', lecturers);
                
                if (lecturers && lecturers.length > 0) {
                    const lecturerFormatted = lecturers.map(l => ({
                        user_id: l.user_id,
                        user_full_name: l.user_full_name,
                        user_role: 'lecturer',
                        user_profile_picture_url: l.user_profile_picture_url,
                        user_email: l.user_email,
                        user_gender: l.user_gender,
                        user_department: l.user_department,
                        user_created_at: l.user_created_at
                    }));

                    // Put lecturers first, then sorted students
                    result = [...lecturerFormatted, ...studentResults];
                    console.log(`Added ${lecturerFormatted.length} lecturer(s)`);
                    console.log('Lecturer data formatted:', lecturerFormatted);
                } else {
                    console.log('No lecturer found with the given lecturer_number');
                }
            }
        } else {
            if (role !== 'academic-coordinator') {
                console.log('Role is not academic-coordinator, skipping lecturer fetch');
            }
            if (!runningCourse.lecturer_number) {
                console.log('No lecturer_number found in running course data');
            }
        }

        console.log(`Total participants found: ${result.length}`);
        return result;

    } catch (err) {
        console.error('Error fetching participants by running course ID:', err.message);
        return [];
    }
}

module.exports = { fetchParticipantsByRunningCourseId };