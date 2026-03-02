import supabase from '../../../../config/supabaseClient.js';

export async function fetchAllClasses(schedule_id, class_type) {
    try {
        const validTypes = ["all", "class", "replacement class", "remedial class", "revision class"];

        if (!validTypes.includes(class_type)) {
            throw new Error(`Class type "${class_type}" is not found...`);
        }

        let data, error;

        if (class_type === "all") {
            const result = await supabase.from("COURSE_CLASS_T").select('*').eq("schedule_id", schedule_id).order("class_date", { ascending: true });
            data = result.data;
            error = result.error;
        } else {
            const result = await supabase.from("COURSE_CLASS_T").select('*').eq("schedule_id", schedule_id).eq("class_type", class_type).order("class_date", { ascending: true });
            data = result.data;
            error = result.error;
        }

        if (error) throw error;
        return { success: true, result: data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}
