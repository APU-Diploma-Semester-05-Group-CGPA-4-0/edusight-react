import supabase from '../../../../config/supabaseClient.js';

export async function fetchAllProcessedExtraClassRequest(running_course_id) {
    try {
        const { data, error } = await supabase
        .from("EXTRA_CLASS_REQUEST_T")
        .select(`*`)
        .eq("running_course_id", running_course_id)
        .in("extra_class_request_status", ["approved", "rejected"]) // Get both approved and rejected
        .order("extra_class_created_at", { ascending: true });
        
        if (error) throw error;
        return { success: true, result: data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

export async function fetchAllProcessedCancelClassRequest(running_course_id) {
    try {
        const { data, error } = await supabase
        .from("CLASS_CANCELLATION_REQUEST_T")
        .select(`
            *,
            USER_T!inner(*),
            COURSE_CLASS_T!inner(
                *,
                INTAKE_COURSE_SCHEDULE_T!inner(*)
            )
        `)
        .eq("COURSE_CLASS_T.INTAKE_COURSE_SCHEDULE_T.running_course_id", running_course_id)
        .in("cancellation_request_status", ["approved", "rejected"]) // Get both approved and rejected
        .order("cancellation_created_at", { ascending: true });
        
        if (error) throw error;
        return { success: true, result: data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}