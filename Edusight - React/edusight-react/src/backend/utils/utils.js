export const formatTimeString = (timeStr) => {
    if (!timeStr) return '';
    
    const [hours, minutes] = timeStr.split(':');
    const hour24 = parseInt(hours, 10);
    const minute = parseInt(minutes, 10);
    
    const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
    const ampm = hour24 >= 12 ? 'PM' : 'AM';
    
    return `${hour12}:${minute.toString().padStart(2, '0')} ${ampm}`;
};

export function formatTimestamp(timestampz) {
    // Create a Date object from the timestamp
    const date = new Date(timestampz);
    
    const formattedDate = formatDate(timestampz);
    const formattedTime = formatTime(timestampz);
    
    // Combine all parts
    return `${formattedDate}, ${formattedTime}`;
}

export function formatDate(dateStr) {
    // Create a Date object from the timestamp
    const date = new Date(dateStr);

    // Array of month names
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    // Extract date components
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();

    return `${day} ${month} ${year}`;
}

export function formatDate2(dateString) {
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
    };

export function formatTime(timestampz) {
    // Create a Date object from the timestamp
    const time = new Date(timestampz);

    // Extract time components
    let hours = time.getHours();
    const minutes = time.getMinutes().toString().padStart(2, '0');
    
    // Determine AM/PM and convert to 12-hour format
    const period = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 should be 12
    const formattedHours = hours.toString().padStart(2, '0');

    return `${formattedHours}:${minutes} ${period}`;
}

export const capitalizeWords = (str) => {
    if (!str) return str;
    return str.split(' ').map(word =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
}

// Paureen - Running Course IDs

/**
 * Get running course IDs from localStorage
 * @returns {number[]} Array of running course IDs
 */
export const getRunningCourseIds = () => {
    try {
        // First try to get multiple running course IDs (preferred method)
        const storedRunningCourseIds = localStorage.getItem('running_course_ids');
        
        if (storedRunningCourseIds) {
            try {
                const parsedIds = JSON.parse(storedRunningCourseIds);
                if (Array.isArray(parsedIds) && parsedIds.length > 0) {
                    console.log("Retrieved multiple running course IDs:", parsedIds);
                    return parsedIds.map(id => Number(id)); // Ensure all IDs are numbers
                }
            } catch (parseError) {
                console.warn("Failed to parse running_course_ids:", parseError);
            }
        }
        
        // Fallback to single running course ID
        const singleRunningCourseId = localStorage.getItem('running_course_id');
        if (singleRunningCourseId) {
            const singleId = Number(singleRunningCourseId);
            console.log("Using fallback single running course ID:", singleId);
            return [singleId];
        }
        
        console.warn("No running course IDs found in localStorage");
        return [];
        
    } catch (error) {
        console.error("Error getting running course IDs:", error);
        return [];
    }
};

/**
 * Set multiple running course IDs in localStorage
 * @param {number[]} courseIds - Array of running course IDs
 */
export const setRunningCourseIds = (courseIds) => {
    try {
        if (!Array.isArray(courseIds)) {
            console.error("courseIds must be an array");
            return false;
        }
        
        // Store multiple IDs (preferred method)
        localStorage.setItem('running_course_ids', JSON.stringify(courseIds));
        
        // Also store the first ID as fallback for backward compatibility
        if (courseIds.length > 0) {
            localStorage.setItem('running_course_id', courseIds[0].toString());
        }
        
        console.log("Set running course IDs:", courseIds);
        return true;
        
    } catch (error) {
        console.error("Error setting running course IDs:", error);
        return false;
    }
};

/**
 * Set a single running course ID in localStorage
 * @param {number} courseId - Single running course ID
 */
export const setSingleRunningCourseId = (courseId) => {
    try {
        const numericId = Number(courseId);
        if (isNaN(numericId)) {
            console.error("courseId must be a valid number");
            return false;
        }
        
        // Store as both single and array for consistency
        localStorage.setItem('running_course_id', numericId.toString());
        localStorage.setItem('running_course_ids', JSON.stringify([numericId]));
        
        console.log("Set single running course ID:", numericId);
        return true;
        
    } catch (error) {
        console.error("Error setting single running course ID:", error);
        return false;
    }
};

/**
 * Get the primary (first) running course ID
 * @returns {number|null} First running course ID or null if none found
 */
export const getPrimaryRunningCourseId = () => {
    const courseIds = getRunningCourseIds();
    return courseIds.length > 0 ? courseIds[0] : null;
};

/**
 * Check if there are multiple running course IDs
 * @returns {boolean} True if multiple course IDs exist
 */
export const hasMultipleRunningCourses = () => {
    const courseIds = getRunningCourseIds();
    return courseIds.length > 1;
};

/**
 * Clear all running course IDs from localStorage
 */
export const clearRunningCourseIds = () => {
    try {
        localStorage.removeItem('running_course_ids');
        localStorage.removeItem('running_course_id');
        console.log("Cleared all running course IDs");
    } catch (error) {
        console.error("Error clearing running course IDs:", error);
    }
};

/**
 * Add a new running course ID to existing ones
 * @param {number} courseId - Running course ID to add
 */
export const addRunningCourseId = (courseId) => {
    try {
        const existingIds = getRunningCourseIds();
        const numericId = Number(courseId);
        
        if (isNaN(numericId)) {
            console.error("courseId must be a valid number");
            return false;
        }
        
        // Don't add if already exists
        if (existingIds.includes(numericId)) {
            console.log("Course ID already exists:", numericId);
            return true;
        }
        
        const updatedIds = [...existingIds, numericId];
        return setRunningCourseIds(updatedIds);
        
    } catch (error) {
        console.error("Error adding running course ID:", error);
        return false;
    }
};

/**
 * Remove a running course ID from existing ones
 * @param {number} courseId - Running course ID to remove
 */
export const removeRunningCourseId = (courseId) => {
    try {
        const existingIds = getRunningCourseIds();
        const numericId = Number(courseId);
        
        if (isNaN(numericId)) {
            console.error("courseId must be a valid number");
            return false;
        }
        
        const updatedIds = existingIds.filter(id => id !== numericId);
        return setRunningCourseIds(updatedIds);
        
    } catch (error) {
        console.error("Error removing running course ID:", error);
        return false;
    }
};

/**
 * Validate if running course IDs exist
 * @returns {boolean} True if at least one running course ID exists
 */
export const hasRunningCourseIds = () => {
    const courseIds = getRunningCourseIds();
    return courseIds.length > 0;
};