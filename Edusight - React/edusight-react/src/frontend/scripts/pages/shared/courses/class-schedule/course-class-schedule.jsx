import { useState, useEffect } from 'react';
import { useToast } from '../../../../../views/shared/toast-notification/Toast-Notification';
import { CourseCompletionPercentage, CourseCompletionPercentageByClasses } from '../../../../../scripts/pages/shared/courses/overview/course-overview';

export function useCourseClassScheduleData() {
    const [scheduleId, setScheduleId] = useState(null);
    const [allClasses, setAllClasses] = useState([]);
    const [courseCompletion, setCourseCompletion] = useState({
        percentage: 0,
        items: Array(50).fill(false),
        completedClasses: 0,
        totalClasses: 0
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [running_course_id, setRunningCourseId] = useState(null);

    useEffect(() => {
        const storedRunningCourseId = localStorage.getItem('running_course_id');
        setRunningCourseId(storedRunningCourseId);
    }, []);

    const fetchScheduleAndClasses = async () => {
        if (!running_course_id) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);
        
        try {
            const courseResponse = await window.electronAPI.getRowById(
                'RUNNING_COURSE_T',
                'running_course_id',
                running_course_id
            );

            const scheduleResponse = await window.electronAPI.getRowById(
                'INTAKE_COURSE_SCHEDULE_T', 
                'running_course_id', 
                running_course_id
            );
            
            if (!scheduleResponse.result) {
                console.warn("No schedule found for running_course_id:", running_course_id);
                setIsLoading(false);
                return;
            }

            const fetchedScheduleId = scheduleResponse.result.schedule_id;
            setScheduleId(fetchedScheduleId);
            
            const classesResponse = await window.electronAPI.fetchAllClasses(fetchedScheduleId, "all");
            
            if (classesResponse.success && classesResponse.result) {
                const classes = classesResponse.result;
                setAllClasses(classes);
                
                if (classes.length > 0) {
                    const completion = CourseCompletionPercentageByClasses(
                        classes,
                        courseResponse.result?.running_course_start_date,
                        courseResponse.result?.running_course_end_date,
                        50
                    );
                    setCourseCompletion(completion);
                } else {
                    setCourseCompletion({
                        percentage: 0,
                        items: Array(50).fill(false),
                        completedClasses: 0,
                        totalClasses: classes.length
                    });
                }
            } else {
                setError("Failed to fetch class data");
            }
            
        } catch (error) {
            console.error("Error fetching schedule and classes:", error);
            setError("Unexpected error occurred while fetching data");
        } finally {
            setIsLoading(false);
        }
    };

    const refreshData = () => {
        fetchScheduleAndClasses();
    };

    useEffect(() => {
        if (running_course_id) {
            fetchScheduleAndClasses();
        }
    }, [running_course_id]);

    return {
        scheduleId,
        allClasses,
        courseCompletion,
        isLoading,
        error,
        refreshData,
        running_course_id
    };
}

export function CourseClassSchedule({ role }) {
    const [scheduleId, setScheduleId] = useState(null);
    const [courseCompletion, setCourseCompletion] = useState({
        percentage: 0,
        items: Array(50).fill(false),
        completedClasses: 0,
        totalClasses: 0
    });

    const fetchCompletionData = async () => {
        const running_course_id = localStorage.getItem('running_course_id');
        
        try {
            const courseResponse = await window.electronAPI.getRowById(
                'RUNNING_COURSE_T',
                'running_course_id', 
                running_course_id
            );

            const schedule = await window.electronAPI.getRowById(
                'INTAKE_COURSE_SCHEDULE_T', 
                'running_course_id', 
                running_course_id
            );
            
            if (schedule.result && courseResponse.result) {
                const scheduleId = schedule.result.schedule_id;
                setScheduleId(scheduleId);
                
                const response = await window.electronAPI.fetchAllClasses(scheduleId, "all");
                
                const completion = CourseCompletionPercentage(
                    courseResponse.result.running_course_start_date,
                    courseResponse.result.running_course_end_date,
                    50
                );

                let completedClasses = 0;
                let totalClasses = 0;
                if (response.success && response.result.length > 0) {
                    const classes = response.result;
                    totalClasses = classes.length;
                    const currentDate = new Date();
                    classes.forEach(classItem => {
                        const classDate = new Date(classItem.class_date);
                        if (classDate <= currentDate) {
                            completedClasses++;
                        }
                    });
                }

                setCourseCompletion({
                    ...completion,
                    completedClasses,
                    totalClasses
                });
            }
        } catch (error) {
            console.error("Error fetching completion data:", error);
        }
    };

    useEffect(() => {
        fetchCompletionData();
    }, []);

    return (courseCompletion)
}

export function useCourseClassScheduleDataWithId(running_course_id) {
    const [scheduleId, setScheduleId] = useState(null);
    const [allClasses, setAllClasses] = useState([]);
    const [courseCompletion, setCourseCompletion] = useState({
        percentage: 0,
        items: Array(50).fill(false),
        completedClasses: 0,
        totalClasses: 0
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchScheduleAndClasses = async () => {
        if (!running_course_id) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);
        
        try {
            const courseResponse = await window.electronAPI.getRowById(
                'RUNNING_COURSE_T',
                'running_course_id',
                running_course_id
            );

            const scheduleResponse = await window.electronAPI.getRowById(
                'INTAKE_COURSE_SCHEDULE_T', 
                'running_course_id', 
                running_course_id
            );
            
            if (!scheduleResponse.result) {
                console.warn("No schedule found for running_course_id:", running_course_id);
                setIsLoading(false);
                return;
            }

            const fetchedScheduleId = scheduleResponse.result.schedule_id;
            setScheduleId(fetchedScheduleId);
            
            const classesResponse = await window.electronAPI.fetchAllClasses(fetchedScheduleId, "all");
            
            if (classesResponse.success && classesResponse.result) {
                const classes = classesResponse.result;
                setAllClasses(classes);
                
                if (courseResponse.result) {
                    const completion = CourseCompletionPercentage(
                        courseResponse.result.running_course_start_date,
                        courseResponse.result.running_course_end_date,
                        50
                    );
                    
                    const currentDate = new Date();
                    let completedClasses = 0;
                    classes.forEach(classItem => {
                        const classDate = new Date(classItem.class_date);
                        if (classDate <= currentDate) {
                            completedClasses++;
                        }
                    });
                    
                    setCourseCompletion({
                        ...completion,
                        completedClasses,
                        totalClasses: classes.length
                    });
                } else {
                    setCourseCompletion({
                        percentage: 0,
                        items: Array(50).fill(false),
                        completedClasses: 0,
                        totalClasses: classes.length
                    });
                }
            } else {
                setError("Failed to fetch class data");
            }
            
        } catch (error) {
            console.error("Error fetching schedule and classes:", error);
            setError("Unexpected error occurred while fetching data");
        } finally {
            setIsLoading(false);
        }
    };

    const refreshData = () => {
        fetchScheduleAndClasses();
    };

    useEffect(() => {
        fetchScheduleAndClasses();
    }, [running_course_id]);

    return {
        scheduleId,
        allClasses,
        courseCompletion,
        isLoading,
        error,
        refreshData
    };
}

export function getRunningCourseId() {
    return localStorage.getItem('running_course_id');
}