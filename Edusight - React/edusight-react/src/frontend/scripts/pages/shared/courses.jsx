import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../../views/shared/toast-notification/Toast-Notification';

async function getUserData() {
    try {
        const userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
        if (!userId) {
            console.error('No userId found in localStorage');
            return null;
        }

        // Fetch user data from database
        const response = await window.electronAPI.conditionalFetchRow(
            "USER_T", 
            "user_id", 
            userId, 
            "user_id, user_role, user_department, user_full_name"
        );

        if (response.success && response.result && response.result.length > 0) {
            return response.result[0]; // Return the first (and should be only) user record
        } else {
            console.error('Failed to fetch user data:', response.error);
            return null;
        }
    } catch (error) {
        console.error('Error fetching user data:', error);
        return null;
    }
}

export function NewCourse() {
    const [showOverlay, setShowOverlay] = useState(false);
    const [selectedProgramme, setSelectedProgramme] = useState("");
    const [formData, setFormData] = useState({
        course_code: '',
        course_name: '',
        programme_id: '',
        course_description: '',
        course_year: '',
        course_semester: '',
        intake_id: [],
        lecturer_number: '',
        course_start_date: '',
        course_end_date: ''
    });
    const openOverlay = () => setShowOverlay(true);
    const closeOverlay = () => {
        setShowOverlay(false);
        setFormData({
            course_code: '',
            course_name: '',
            programme_id: '',
            course_description: '',
            course_year: '',
            course_semester: '',
            intake_id: [],
            lecturer_number: '',
            course_start_date: '',
            course_end_date: ''
        });
        setSelectedProgramme("");
    };

    const handleChange = (e) => {
        const { name, value, multiple, options } = e.target;

        if (multiple) {
            const selectedValues = Array.from(options)
                .filter(option => option.selected)
                .map(option => option.value);

            setFormData((prev) => ({
                ...prev,
                [name]: selectedValues
            }));
        }

        else if (name === "course_start_date") {
            const startDate = new Date(value);
            const endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 98);
            const formattedEndDate = endDate.toISOString().split("T")[0]; // YYYY-MM-DD
            setFormData((prev) => ({
                ...prev,
                course_start_date: value,
                course_end_date: formattedEndDate
            }));
        }

        else {
            setFormData((prev) => ({
                ...prev,
                [name]: value
            }));
        }
    };

    return {
        showOverlay, openOverlay, closeOverlay,
        formData, setFormData,
        handleChange, selectedProgramme, setSelectedProgramme
    };
}

export function DropdownData(courseCode) {
    const [coursesOptions, setCoursesOptions] = useState([]);
    const [lecturersOptions, setLecturersOptions] = useState([]);
    const [intakesOptions, setIntakesOptions] = useState([]);
    const [programmesOptions, setProgrammesOptions] = useState([]);

    useEffect(() => {
        const fetchDropdowns = async () => {
            try {
                // Get current user data from database using userId from localStorage
                const currentUser = await getUserData();
                if (!currentUser) {
                    console.error('No user data found');
                    return;
                }

                // Fetch Courses from COURSE_T
                const courseResponse = await window.electronAPI.fetchAllRows("COURSE_T");
                if (courseResponse.success) {
                    const filteredCourses = courseResponse.result
                        .map(course => ({
                            id: course.course_code,
                            name: course.course_name,
                            programme_id: course.programme_id // Add programme_id for filtering
                        }));
                    setCoursesOptions(filteredCourses);
                }

                // Fetch lecturers
                const lecturersResponse = await window.electronAPI.conditionalFetchRow("USER_T", "user_role", "lecturer", "user_id, user_full_name, user_department");
                if (lecturersResponse.success && Array.isArray(lecturersResponse.result)) {
                    const lecturerOptions = lecturersResponse.result
                        .filter(user => user.user_department === currentUser.user_department)
                        .map(user => ({
                            id: user.user_id,
                            name: user.user_full_name
                        }));
                    setLecturersOptions(lecturerOptions);
                } else {
                    console.error("Failed to fetch lecturers:", lecturersResponse.error);
                }

                // Fetch Programmes - Filter based on selected course
                const programmeResponse = await window.electronAPI.fetchAllRows("PROGRAMME_T");
                if (programmeResponse.success) {
                    let programmesToShow = programmeResponse.result.filter(p => p.programme_status === 'active');
                    
                    // If a course is selected, only show the programme for that course
                    if (courseCode) {
                        const selectedCourse = courseResponse.result?.find(c => c.course_code === courseCode);
                        if (selectedCourse) {
                            programmesToShow = programmesToShow.filter(p => p.programme_id === selectedCourse.programme_id);
                        }
                    }
                    
                    const activeProgrammes = programmesToShow.map(p => ({
                        id: p.programme_id,
                        name: p.programme_name
                    }));
                    setProgrammesOptions(activeProgrammes);
                }

                // Fetch Intakes and Running Courses for filtering
                const [intakesResponse, runningCoursesResponse] = await Promise.all([
                    window.electronAPI.fetchAllRows("INTAKE_T"),
                    window.electronAPI.fetchAllRows("RUNNING_COURSE_T")
                ]);

                if (intakesResponse.success && runningCoursesResponse.success) {
                    const rawIntakes = intakesResponse.result || [];
                    const runningCourses = runningCoursesResponse.result || [];

                    console.log('Selected course code:', courseCode);
                    console.log('Running courses:', runningCourses);

                    const now = new Date();

                    // Get all intake IDs that already have this specific course assigned
                    const assignedIntakes = runningCourses
                        .filter(rc => rc.course_code === courseCode)
                        .map(rc => rc.intake_id?.trim())
                        .filter(id => id); // Remove undefined/null values

                    console.log('Assigned intakes for course', courseCode, ':', assignedIntakes);

                    // Filter intakes based on:
                    // 1. Status is 'open'
                    // 2. End date is in the future
                    // 3. Not already assigned to the selected course
                    // 4. If course is selected, only show intakes for that course's programme
                    let filteredIntakes = rawIntakes.filter(intake => {
                        const intakeId = intake.intake_id?.trim();
                        const endDate = new Date(intake.intake_end_date);
                        const isOpen = intake.intake_status === 'open';
                        const isFuture = endDate > now;
                        const notAssigned = !assignedIntakes.includes(intakeId);
                        
                        // Additional filter: if course is selected, only show intakes for that programme
                        let correctProgramme = true;
                        if (courseCode && courseResponse.success) {
                            const selectedCourse = courseResponse.result?.find(c => c.course_code === courseCode);
                            if (selectedCourse) {
                                correctProgramme = intake.programme_id === selectedCourse.programme_id;
                            }
                        }
                        
                        console.log(`Intake ${intakeId}:`, {
                            isOpen,
                            isFuture,
                            notAssigned,
                            correctProgramme,
                            status: intake.intake_status,
                            endDate: intake.intake_end_date,
                            courseCode: courseCode,
                            intakeProgramme: intake.programme_id
                        });

                        return isOpen && isFuture && (courseCode ? notAssigned : true) && correctProgramme;
                    });

                    const transformedIntakes = filteredIntakes.map(intake => ({
                        id: intake.intake_id?.trim(),
                        label: intake.intake_id?.trim(),
                        start: intake.intake_start_date,
                        end: intake.intake_end_date,
                        programme_id: intake.programme_id
                    }));

                    console.log('Filtered intakes:', transformedIntakes);
                    setIntakesOptions(transformedIntakes);
                }

            } catch (error) {
                console.error("Error fetching dropdown data:", error);
                setCoursesOptions([]);
                setLecturersOptions([]);
                setIntakesOptions([]);
                setProgrammesOptions([]);
            }
        };
        
        fetchDropdowns();
    }, [courseCode]); 
    
    return { coursesOptions, lecturersOptions, intakesOptions, programmesOptions };
}

export function NewCourseSubmit(formData, closeOverlay, setFormData, refreshCourses) {
    const { showToast } = useToast();

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            // Validate form data first
            if (!formData.course_code || !formData.lecturer_number || !formData.intake_id) {
                showToast("Missing required fields", "error");
                return;
            }

            const start = new Date(formData.course_start_date);
            let end = formData.course_end_date ? new Date(formData.course_end_date) : null;
            if (!end || isNaN(end.getTime()) || end <= start) {
                end = new Date(start);
                end.setDate(end.getDate() + 98);
            }

            const startDateStr = formData.course_start_date;
            const endDateStr = end.toISOString().slice(0, 10);

            // Check if there's already a running course with the same details
            const existingCourseResponse = await window.electronAPI.fetchAllRows("RUNNING_COURSE_T");
            
            if (existingCourseResponse.success && existingCourseResponse.result) {
                const existingCourse = existingCourseResponse.result.find(course => 
                    course.course_code === formData.course_code &&
                    course.running_course_start_date === startDateStr &&
                    course.running_course_end_date === endDateStr &&
                    course.lecturer_number === formData.lecturer_number &&
                    course.intake_id === formData.intake_id
                );

                if (existingCourse) {
                    showToast("Course with same details already exists", "warning");
                    return;
                }
            }

            // Generate new running course ID
            const response = await window.electronAPI.fetchAllRows("RUNNING_COURSE_T");
            let highestNum = 0;
            
            if (response.success && response.result && Array.isArray(response.result)) {
                const allExistingIds = response.result
                    .map(course => course.running_course_id)
                    .filter(id => id && typeof id === 'string');
                
                for (const id of allExistingIds) {
                    if (id.startsWith('RC')) {
                        const numPart = id.substring(2);
                        const num = parseInt(numPart, 10);
                        if (!isNaN(num) && num > highestNum) {
                            highestNum = num;
                        }
                    }
                }
            }
            
            const runningCourseId = `RC${(highestNum + 1).toString().padStart(3, '0')}`;
            
            // Create the running course data
            const runningCourseData = {
                running_course_id: runningCourseId,
                course_code: formData.course_code,
                lecturer_number: formData.lecturer_number,
                intake_id: formData.intake_id, // Direct relationship now
                running_course_status: "compliant",
                running_course_description: formData.course_description || null,
                running_course_cover_img_url: null,
                running_course_start_date: startDateStr,
                running_course_end_date: endDateStr,
                running_course_created_at: new Date().toISOString()
            };

            const result = await window.electronAPI.insertNewRow("RUNNING_COURSE_T", runningCourseData);
            
            if (!result.success) {
                showToast(`Failed to create running course: ${result.error}`, "error");
                return;
            }
            
            showToast("Course created successfully", "success");
            console.log(`Successfully created running course with ID: ${runningCourseId}`);
            
            // Reset form and close
            closeOverlay();
            setFormData({
                course_code: '',
                course_name: '',
                programme_id: '',
                course_description: '',
                course_year: '',
                course_semester: '',
                intake_id: '', // Now a single value instead of array
                lecturer_number: '',
                course_start_date: '',
                course_end_date: ''
            });

            // Refresh the course list to show the newly created course
            if (refreshCourses) {
                refreshCourses();
            }

        } catch (err) {
            console.error("Unexpected error:", err);
            showToast(`Unexpected error: ${err.message}`, "error");
        }
    };

    return handleSubmit;
}

export function useCourses(role) {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();
    const { showToast } = useToast();
    
    const [expandedSections, setExpandedSections] = useState({
        ongoing: true,
        future: true,
        past: true
    });

    const loadCourses = async () => {
        try {
            setLoading(true);
            setError(null);
            console.log('Loading courses...');
            
            const currentUser = await getUserData();
            if (!currentUser) {
                throw new Error('No user data found or user not logged in');
            }
            
            console.log('Current user:', currentUser);

            // Fetch all required data
            const [runningCoursesResponse, coursesResponse, usersResponse, intakesResponse, programmesResponse] = await Promise.all([
                window.electronAPI.fetchAllRows("RUNNING_COURSE_T"),
                window.electronAPI.fetchAllRows("COURSE_T"),
                window.electronAPI.fetchAllRows("USER_T"),
                window.electronAPI.fetchAllRows("INTAKE_T"),
                window.electronAPI.fetchAllRows("PROGRAMME_T")
            ]);

            console.log('API Responses:', {
                runningCourses: runningCoursesResponse,
                courses: coursesResponse,
                users: usersResponse,
                intakes: intakesResponse,
                programmes: programmesResponse
            });

            // Check if all responses are successful
            if (!runningCoursesResponse.success) {
                throw new Error(`Failed to fetch running courses: ${runningCoursesResponse.error}`);
            }
            if (!coursesResponse.success) {
                throw new Error(`Failed to fetch courses: ${coursesResponse.error}`);
            }
            if (!usersResponse.success) {
                throw new Error(`Failed to fetch users: ${usersResponse.error}`);
            }
            if (!intakesResponse.success) {
                throw new Error(`Failed to fetch intakes: ${intakesResponse.error}`);
            }
            if (!programmesResponse.success) {
                throw new Error(`Failed to fetch programmes: ${programmesResponse.error}`);
            }

            const runningCourses = runningCoursesResponse.result || [];
            const courses = coursesResponse.result || [];
            const users = usersResponse.result || [];
            const intakes = intakesResponse.result || [];
            const programmes = programmesResponse.result || [];

            console.log('Raw data:', {
                runningCoursesCount: runningCourses.length,
                coursesCount: courses.length,
                usersCount: users.length,
                intakesCount: intakes.length,
                programmesCount: programmes.length
            });

            // Create lookup maps for efficient joining
            const courseMap = new Map();
            courses.forEach(course => {
                courseMap.set(course.course_code, course);
            });

            const userMap = new Map();
            users.forEach(user => {
                userMap.set(user.user_id, user);
            });

            const intakeMap = new Map();
            intakes.forEach(intake => {
                intakeMap.set(intake.intake_id?.trim(), intake);
            });

            const programmeMap = new Map();
            programmes.forEach(programme => {
                programmeMap.set(programme.programme_id, programme);
            });

            console.log('Lookup maps created:', {
                courseMapSize: courseMap.size,
                userMapSize: userMap.size,
                intakeMapSize: intakeMap.size,
                programmeMapSize: programmeMap.size
            });

            // Join the data and enrich running courses
            const enrichedCourses = runningCourses.map(rc => {
                const courseData = courseMap.get(rc.course_code);
                const lecturerData = userMap.get(rc.lecturer_number);
                const intakeData = intakeMap.get(rc.intake_id?.trim());
                const programmeData = courseData ? programmeMap.get(courseData.programme_id) : null;

                return {
                    ...rc,
                    courseData,
                    lecturerData,
                    intakeData,
                    programmeData
                };
            });

            console.log('Enriched courses sample:', enrichedCourses.slice(0, 2));

            // Filter courses based on user role
            let filteredCourses = enrichedCourses;

            if (role === 'lecturer') {
                filteredCourses = enrichedCourses.filter(course => 
                    course.lecturer_number === currentUser.user_id
                );
                console.log(`Filtered for lecturer ${currentUser.user_id}:`, filteredCourses.length);
            } else if (role === 'academic-coordinator') {
                filteredCourses = enrichedCourses.filter(course => 
                    course.lecturerData?.user_department === currentUser.user_department
                );
                console.log(`Filtered for department ${currentUser.user_department}:`, filteredCourses.length);
            }

            // Transform courses for display
            const transformedCourses = filteredCourses.map((course) => {
                return {
                    // Running course data
                    running_course_id: course.running_course_id,
                    runningCourseStatus: course.running_course_status || 'unknown',
                    runningCourseStartDate: course.running_course_start_date,
                    runningCourseEndDate: course.running_course_end_date,
                    runningCourseCoverImg: course.running_course_cover_img_url,
                    runningCourseDescription: course.running_course_description,
                    
                    // Course data
                    courseCode: course.course_code,
                    courseName: course.courseData?.course_name || 'Untitled Course',
                    courseYear: course.courseData?.course_year,
                    courseSemester: course.courseData?.course_semester,
                    
                    // Programme data
                    programme: course.courseData?.programme_id || 'N/A',
                    programme_level: course.programmeData?.programme_level || 'unknown',
                    
                    // Lecturer data
                    lecturerName: course.lecturerData?.user_full_name || 'Unknown Lecturer',
                    lecturerNumber: course.lecturer_number,
                    
                    // Intake data
                    intakeId: course.intake_id,
                    intakeName: course.intakeData?.intake_name || course.intake_id || 'Unknown Intake',
                    
                    // Keep original data for debugging
                    _original: course
                };
            });

            console.log('Final transformed courses:', transformedCourses);
            setCourses(transformedCourses);

        } catch (err) {
            console.error('Error loading courses:', err);
            setError(err.message);
            showToast(`Error loading courses: ${err.message}`, 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCourses();
    }, [role]); // Only depend on role

    const toggleSection = (sectionName) => {
        setExpandedSections(prev => ({
            ...prev,
            [sectionName]: !prev[sectionName]
        }));
    };

    const handleCourseClick = async (runningCourseId) => {
        try {
            const courseData = courses.find(course => course.running_course_id === runningCourseId);
            
            if (courseData) {
                const selectedCourseData = {
                    ...courseData,
                    storedAt: new Date().toISOString()
                };
                
                localStorage.setItem('course_data', JSON.stringify(selectedCourseData));
                localStorage.setItem('running_course_id', runningCourseId);
                
                if (role === 'lecturer') {
                    navigate('/lecturer/courses-layout/course-layout');
                } else if (role === 'academic-coordinator') {
                    navigate('/academic-coordinator/courses-layout/course-layout');
                }
            } else {
                console.error('Course not found:', runningCourseId);
                showToast('Course not found', 'error');
            }
        } catch (error) {
            console.error('Error handling course click:', error);
            showToast('Error navigating to course', 'error');
        }
    };

    // Categorize courses by status/dates
    const now = new Date();

    const categorizedCourses = {
        ongoing: courses.filter(course => {
            const startDate = new Date(course.runningCourseStartDate);
            const endDate = new Date(course.runningCourseEndDate);
            return startDate <= now && endDate >= now;
        }),
        future: courses.filter(course => {
            const startDate = new Date(course.runningCourseStartDate);
            return startDate > now;
        }),
        past: courses.filter(course => {
            const endDate = new Date(course.runningCourseEndDate);
            return endDate < now;
        })
    };

    const formatProgrammeLevel = (level) => {
        if (!level || level === 'unknown') return 'Unknown';
        return level.charAt(0).toUpperCase() + level.slice(1).toLowerCase();
    };

    const refreshCourses = () => {
        loadCourses();
    };

    return {
        loading,
        error,
        expandedSections,
        categorizedCourses,
        toggleSection,
        handleCourseClick,
        formatProgrammeLevel,
        refreshCourses
    };
}


// export function NewCourseSubmit(formData, closeOverlay, setFormData) {
//     const { showToast } = useToast();

//     const handleSubmit = async (e) => {
//         e.preventDefault();

//         const insertedIntakes = [];
//         let runningCourseId = null;

//         try {
//             const start = new Date(formData.course_start_date);
//             let end = formData.course_end_date ? new Date(formData.course_end_date) : null;
//             if (!end || isNaN(end.getTime()) || end <= start) {
//                 end = new Date(start);
//                 end.setDate(end.getDate() + 98);
//             }

//             const startDateStr = formData.course_start_date;
//             const endDateStr = end.toISOString().slice(0, 10);

//             // Check if there's already a running course with the same course code, start date, and end date
//             const existingCourseResponse = await window.electronAPI.fetchAllRows("RUNNING_COURSE_T");
            
//             if (existingCourseResponse.success) {
//                 const existingCourse = existingCourseResponse.result.find(course => 
//                     course.course_code === formData.course_code &&
//                     course.running_course_start_date === startDateStr &&
//                     course.running_course_end_date === endDateStr
//                 );

//                 if (existingCourse) {
//                     // Reuse the existing running course ID
//                     runningCourseId = existingCourse.running_course_id;
//                 } else {
//                     // Generate new running course ID
//                     runningCourseId = await generateNewRunningCourseId();
//                 }
//             } else {
//                 // If we can't fetch existing courses, generate new ID
//                 runningCourseId = await generateNewRunningCourseId();
//             }

//             // Validate form data before processing
//             console.log('Form data validation:', {
//                 course_code: formData.course_code,
//                 lecturer_number: formData.lecturer_number,
//                 intake_id: formData.intake_id,
//                 course_start_date: formData.course_start_date,
//                 runningCourseId: runningCourseId
//             });

//             // Check if all required fields are present
//             if (!formData.course_code || !formData.lecturer_number || !formData.intake_id.length) {
//                 showToast("Missing required fields", "error");
//                 return;
//             }

//             // Insert course for each selected intake
//             for (const intakeID of formData.intake_id) {
//                 // Validate intake ID
//                 if (!intakeID || intakeID.trim() === '') {
//                     console.error('Invalid intake ID:', intakeID);
//                     continue;
//                 }

//                 // Check if this combination already exists
//                 const existingCombination = await window.electronAPI.fetchAllRows("RUNNING_COURSE_T");
//                 if (existingCombination.success) {
//                     const isDuplicate = existingCombination.result.some(rc => 
//                         rc.intake_id === intakeID && 
//                         rc.course_code === formData.course_code
//                     );
                    
//                     if (isDuplicate) {
//                         showToast(`Course ${formData.course_code} is already assigned to intake ${intakeID}`, "error");
//                         continue;
//                     }
//                 }

//                 const data = {
//                     running_course_id: runningCourseId,
//                     intake_id: intakeID,
//                     course_code: formData.course_code,
//                     lecturer_number: formData.lecturer_number,
//                     running_course_status: "compliant",
//                     running_course_description: formData.course_description,
//                     running_course_cover_img_url: null,
//                     running_course_start_date: startDateStr,
//                     running_course_end_date: endDateStr
//                 };

//                 // Log the data being inserted for debugging
//                 console.log('Inserting data for intake:', intakeID, data);
                
//                 const insertRes = await window.electronAPI.insertNewRow("RUNNING_COURSE_T", data);

//                 if (!insertRes.success) {
//                     // Log detailed error information
//                     console.error('Insert failed for intake:', intakeID);
//                     console.error('Error details:', insertRes.error);
//                     console.error('Data that failed:', data);
                    
//                     // Rollback previous successful inserts
//                     for (const rollbackIntake of insertedIntakes) {
//                         await window.electronAPI.deleteRow("RUNNING_COURSE_T", {
//                             running_course_id: runningCourseId,
//                             intake_id: rollbackIntake,
//                             course_code: formData.course_code
//                         });
//                     }

//                     showToast(`Failed to assign to intake ${intakeID}: ${insertRes.error || 'Unknown error'}`, "error");
//                     return;
//                 }

//                 insertedIntakes.push(intakeID);
//             }

//             showToast("Course assigned to all selected intakes", "success");
//             closeOverlay();
//             setFormData({
//                 course_code: '',
//                 course_name: '',
//                 programme_id: '',
//                 course_description: '',
//                 course_year: '',
//                 course_semester: '',
//                 intake_id: [],
//                 lecturer_number: '',
//                 course_start_date: '',
//                 course_end_date: ''
//             });

//         } catch (err) {
//             console.error("Unexpected error:", err);
//             showToast("Unexpected error", "error");
//         }
//     };

//     // Helper function to generate new running course ID
//     const generateNewRunningCourseId = async () => {
//         try {
//             // Fetch all existing running course IDs
//             const response = await window.electronAPI.fetchAllRows("RUNNING_COURSE_T");
            
//             if (response.success && response.result) {
//                 // Extract all running course IDs that follow the RC### pattern
//                 const existingIds = response.result
//                     .map(course => course.running_course_id)
//                     .filter(id => id && id.startsWith('RC'))
//                     .map(id => {
//                         const numPart = id.substring(2); // Remove 'RC' prefix
//                         return parseInt(numPart, 10);
//                     })
//                     .filter(num => !isNaN(num)); // Filter out invalid numbers

//                 // Find the highest number
//                 const highestNum = existingIds.length > 0 ? Math.max(...existingIds) : 0;
                
//                 // Generate next ID
//                 const nextNum = highestNum + 1;
//                 const newId = `RC${nextNum.toString().padStart(3, '0')}`; // RC001, RC002, etc.
                
//                 return newId;
//             } else {
//                 // If we can't fetch existing IDs, start with RC001
//                 return 'RC001';
//             }
//         } catch (error) {
//             console.error('Error generating running course ID:', error);
//             // Fallback to timestamp-based ID if there's an error
//             return `RC${Date.now().toString().slice(-6)}`;
//         }
//     };

//     return handleSubmit;
// }

// export function useCourses(role) {
//     const [courses, setCourses] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const navigate = useNavigate();
//     const { showToast } = useToast();
    
//     // Toggle sections state
//     const [expandedSections, setExpandedSections] = useState({
//         ongoing: true,
//         future: true,
//         past: true
//     });

//     // Fetch courses data
//     useEffect(() => {
//         const loadCourses = async () => {
//             try {
//                 setLoading(true);
//                 setError(null);
                
//                 // Get current user data from database using userId from localStorage
//                 const currentUser = await getUserData();
//                 if (!currentUser) {
//                     setError('No user data found or user not logged in');
//                     showToast('User not logged in', 'error');
//                     return;
//                 }

//                 const response = await window.electronAPI.fetchCoursesWithCompleteData(
//                     currentUser.user_id,
//                     currentUser.user_role,
//                     currentUser.user_department
//                 );

//                 if (response.success) {
//                     let filteredCourses = response.result;
        
//                     // Filter based on role
//                     if (role === 'lecturer') {
//                         // Lecturers only see courses they teach (lecturer_number should match user_id)
//                         filteredCourses = response.result.filter(course => 
//                             course.lecturer_number === currentUser.user_id
//                         );
//                     } else if (role === 'academic-coordinator') {
//                         // Academic coordinators see all courses where the lecturer belongs to their department
//                         filteredCourses = response.result.filter(course => 
//                             course.USER_T?.user_department === currentUser.user_department
//                         );
//                     }
                
//                     const transformedCourses = filteredCourses.map((course) => ({
//                         courseCode: course.course_code,
//                         runningCourseStatus: course.running_course_status,
//                         runningCourseStartDate: course.running_course_start_date,
//                         runningCourseEndDate: course.running_course_end_date,
//                         runningCourseCoverImg: course.running_course_cover_img_url,
//                         courseName: course.COURSE_T?.course_name || 'Untitled',
//                         programme: course.COURSE_T?.PROGRAMME_T?.programme_name || 'N/A',
//                         courseYear: course.COURSE_T?.course_year,
//                         courseSemester: course.COURSE_T?.course_semester,
//                         lecturerName: course.USER_T?.user_full_name || 'N/A',
//                         ...course,
//                     }));

//                     setCourses(transformedCourses);
//                 } else {
//                     setError(response.error);
//                     showToast('Failed to load courses', 'error');
//                 }

//             } catch (err) {
//                 setError(err.message);
//                 console.error('Error loading courses:', err);
//                 showToast('Error loading courses', 'error');
//             } finally {
//                 setLoading(false);
//             }
//         };

//         loadCourses();
//     }, [showToast, role]);

//     // Toggle section expansion
//     const toggleSection = (sectionName) => {
//         setExpandedSections(prev => ({
//             ...prev,
//             [sectionName]: !prev[sectionName]
//         }));
//     };

//     // Handle course click and store in localStorage
//     const handleCourseClick = async (courseCode, intakeId) => {
//         localStorage.setItem('selectedCourseCode', courseCode);
//         localStorage.setItem('selectedIntakeId', intakeId);
//         try {
//             // Find the course data from the loaded courses
//             const courseData = courses.find(
//                 course => course.courseCode === courseCode && course.intake_id === intakeId);
            
//             if (courseData) {
//                 // Store comprehensive course information in localStorage
//                 const selectedCourseData = {
//                     ...courseData,
//                     storedAt: new Date().toISOString()
//                 };
                
//                 localStorage.setItem('selectedCourse', JSON.stringify(selectedCourseData));
                
//                 // Navigate without courseCode in the path
//                 if (role === 'lecturer') {
//                     navigate('/lecturer/courses-layout/course-layout');
//                 } else if (role === 'academic-coordinator') {
//                     navigate('/academic-coordinator/courses-layout/course-layout');
//                 }
//             } else {
//                 console.error('Course not found:', courseCode);
//                 showToast('Course not found', 'error');
//             }
//         } catch (error) {
//             console.error('Error handling course click:', error);
//             showToast('Error navigating to course', 'error');
//         }
//     };

//     // Categorize courses by status/dates
//     const now = new Date();

//     // Group by running_course_id instead of composite key
//     const groupedCoursesMap = new Map();
//     courses.forEach(course => {
//         const key = course.running_course_id; // Use running_course_id as the unique key
//         if (!groupedCoursesMap.has(key)) {
//             groupedCoursesMap.set(key, course);
//         }
//     });
//     const groupedCourses = Array.from(groupedCoursesMap.values());

//     const categorizedCourses = {
//         ongoing: groupedCourses.filter(course =>
//             new Date(course.running_course_start_date) <= now &&
//             new Date(course.running_course_end_date) >= now
//         ),
//         future: groupedCourses.filter(course =>
//             new Date(course.running_course_start_date) > now
//         ),
//         past: groupedCourses.filter(course =>
//             new Date(course.running_course_end_date) < now
//         )
//     };

//     const formatProgrammeLevel = (level) => {
//         if (!level) return 'Unknown';
//         return level.charAt(0).toUpperCase() + level.slice(1).toLowerCase();
//     };

//     const refreshCourses = async () => {
//         const loadCourses = async () => {
//             try {
//                 setLoading(true);
                
//                 // Get current user data from database using userId from localStorage
//                 const currentUser = await getUserData();
//                 if (!currentUser) {
//                     setError('No user data found or user not logged in');
//                     showToast('User not logged in', 'error');
//                     return;
//                 }

//                 const response = await window.electronAPI.fetchCoursesWithCompleteData(
//                     currentUser.user_id,
//                     currentUser.user_role,
//                     currentUser.user_department
//                 );
                
//                 if (response.success) {
//                     setCourses(response.result);
//                     showToast('Courses refreshed', 'success');
//                 } else {
//                     setError(response.error);
//                     showToast('Failed to refresh courses', 'error');
//                 }
//             } catch (err) {
//                 setError(err.message);
//                 console.error('Error refreshing courses:', err);
//                 showToast('Error refreshing courses', 'error');
//             } finally {
//                 setLoading(false);
//             }
//         };

//         await loadCourses();
//     };

//     return {
//         loading,
//         error,
//         expandedSections,
//         categorizedCourses,
//         toggleSection,
//         handleCourseClick,
//         formatProgrammeLevel,
//         refreshCourses
//     };
// }