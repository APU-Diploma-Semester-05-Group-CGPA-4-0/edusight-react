import supabase from '../../../../config/supabaseClient.js';

export async function fetchAllPendingExtraClassRequest(running_course_id) {
    try {
        const { data, error } = await supabase
        .from("EXTRA_CLASS_REQUEST_T")
        .select(`*`)
        .eq("running_course_id", running_course_id)
        .eq("extra_class_request_status", "pending")
        .order("extra_class_created_at", { ascending: true });
        if (error) throw error;
        return { success: true, result: data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

export async function fetchAllPendingCancelClassRequest(running_course_id) {
    try {
        const { data, error } = await supabase
        .from("CLASS_CANCELLATION_REQUEST_T")
        .select(`
            *,
            COURSE_CLASS_T!inner(
                *,
                INTAKE_COURSE_SCHEDULE_T!inner(*)
            )
        `)
        .eq("COURSE_CLASS_T.INTAKE_COURSE_SCHEDULE_T.running_course_id", running_course_id)
        .eq("cancellation_request_status", "pending")
        .order("cancellation_created_at", { ascending: true });
        if (error) throw error;
        return { success: true, result: data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}