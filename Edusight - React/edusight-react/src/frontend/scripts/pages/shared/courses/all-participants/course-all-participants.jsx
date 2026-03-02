// import { useState, useEffect } from 'react';
// import { groupByStartEndDates } from '../overview/course-overview';

// export function FetchUsers(role) {
//     const [users, setUsers] = useState([]);
//     const [intakeOptions, setIntakeOptions] = useState([]);

//     useEffect(() => {
//         const selectedCode = localStorage.getItem('selectedCourseCode');
//         const selectedIntakeId = localStorage.getItem('selectedIntakeId');

//         const loadParticipants = async () => {
//             try {
//                 const response = await window.electronAPI.fetchRunningCoursesByCourse(selectedCode);
//                 if (!response || !response.success) throw new Error("Failed to load running courses");

//                 const grouped = groupByStartEndDates(response.result);
//                 const matchingGroup = grouped.find(group =>
//                     group.intakes.some(intake => intake.intake_id === selectedIntakeId)
//                 );

//                 if (!matchingGroup) throw new Error("No matching intake group found");

//                 const intakeIdArray = matchingGroup.intakes.map(intake => intake.intake_id);
//                 setIntakeOptions(intakeIdArray);

//                 const participants = await window.electronAPI.fetchParticipantsByCourseAndRole(
//                     role,
//                     selectedCode,
//                     intakeIdArray
//                 );
//                 setUsers(participants);
//             } catch (err) {
//                 console.error('Failed to fetch participants:', err.message);
//             }
//         };

//         if (role && selectedCode && selectedIntakeId) {
//             loadParticipants();
//         }
//     }, [role]);

//     return { users, intakeOptions };
// }


// export function Pagination(data = [], usersPerPage = 10) {
//     const [currentPage, setCurrentPage] = useState(1);
//     const totalPages = Math.ceil((data?.length || 0) / usersPerPage);
//     const indexOfLastUser = currentPage * usersPerPage;
//     const indexOfFirstUser = indexOfLastUser - usersPerPage;
//     const currentUsers = data?.slice(indexOfFirstUser, indexOfLastUser) || [];

//     const goPrev = () => setCurrentPage(prev => Math.max(prev - 1, 1));
//     const goNext = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));

//     return {
//         currentPage,
//         setCurrentPage,
//         totalPages,
//         currentUsers,
//         goPrev,
//         goNext
//     };
// }


// export function SearchParticipants() {
//     const [ keywords, setKeywords ] = useState('');
//     const [ searchResults, setSearchResults ] = useState([]);

//     const debounce = (func, delay) => {
//         let timeoutId;
//         return (...args) => {
//             clearTimeout(timeoutId);
//             timeoutId = setTimeout(() => func.apply(null, args), delay);
//         };
//     };

//     const performSearch = async (searchKeywords) => {
//         if (!searchKeywords.trim()) {
//             setSearchResults([]);
//             return;
//         }
        
//         try {
//             const response = await window.electronAPI.searchResults("USER_T", searchKeywords, ['user_full_name']);
//             if (response.success) {
//                 if (response.result.length === 0) {
//                     setSearchResults([]);
//                 } else {
//                     setSearchResults([...response.result]);
//                 }
//             } else {
//                 setSearchResults([]);
//             }
//         } catch (error) {
//             console.log(error);
//             setSearchResults([]);
//         }
//     };

//     const debouncedSearch = debounce(performSearch, 10);

//     const handleChange = (e) => {
//         const value = e.target.value;
//         setKeywords(value);
        
//         debouncedSearch(value);
//     };

//     const handleSearch = async (e) => {
//         e.preventDefault();
//         await performSearch(keywords);
//     };

//     return {
//         keywords,
//         searchResults,
//         handleSearch,
//         handleChange
//     };
// }
import { useState, useEffect } from 'react';

export function FetchUsers(role) {
    const [users, setUsers] = useState([]);
    const [intakeOptions, setIntakeOptions] = useState([]);

    useEffect(() => {
        const runningCourseId = localStorage.getItem('running_course_id');

        const loadParticipants = async () => {
            try {
                console.log('Loading participants with:', { role, runningCourseId });

                if (!runningCourseId) {
                    throw new Error('No running course ID found');
                }

                // Use the existing backend function that gets participants by running course ID
                const participants = await window.electronAPI.fetchParticipantsByRunningCourseId(role, runningCourseId);
                
                console.log('Raw participants response:', participants);
                console.log('Participants type:', typeof participants);
                console.log('Participants length:', participants?.length);
                
                if (!participants) {
                    throw new Error('Failed to fetch participants - null/undefined response');
                }

                if (Array.isArray(participants) && participants.length === 0) {
                    console.warn('No participants found for running course:', runningCourseId);
                }

                // Debug: Check what roles we have
                const roles = participants.map(p => p.user_role);
                console.log('Participant roles found:', roles);
                
                // Debug: Check for lecturers specifically
                const lecturers = participants.filter(p => p.user_role === 'lecturer');
                const students = participants.filter(p => p.user_role === 'student');
                console.log(`Found ${lecturers.length} lecturers and ${students.length} students`);
                
                if (role === 'academic-coordinator' && lecturers.length === 0) {
                    console.warn('⚠️ Academic coordinator role but no lecturers found!');
                    console.log('This might indicate an issue with the backend function or database data');
                }

                console.log('Participants:', participants);
                setUsers(participants);

                // Extract unique intake IDs from the participants for the filter dropdown
                const uniqueIntakeIds = [...new Set(
                    participants
                        .filter(user => user.student_intake_id) // Only students have intake IDs
                        .map(user => user.student_intake_id)
                )];
                
                setIntakeOptions(uniqueIntakeIds);

            } catch (err) {
                console.error('Failed to fetch participants:', err.message);
                setUsers([]);
                setIntakeOptions([]);
            }
        };

        if (runningCourseId) {
            loadParticipants();
        }
    }, [role]);

    return { users, intakeOptions };
}

export function Pagination(data = [], usersPerPage = 10) {
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil((data?.length || 0) / usersPerPage);
    const indexOfLastUser = currentPage * usersPerPage;
    const indexOfFirstUser = indexOfLastUser - usersPerPage;
    const currentUsers = data?.slice(indexOfFirstUser, indexOfLastUser) || [];

    const goPrev = () => setCurrentPage(prev => Math.max(prev - 1, 1));
    const goNext = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));

    // Reset to page 1 when data changes
    useEffect(() => {
        setCurrentPage(1);
    }, [data?.length]);

    return {
        currentPage,
        setCurrentPage,
        totalPages,
        currentUsers,
        goPrev,
        goNext
    };
}

export function SearchParticipants() {
    const [keywords, setKeywords] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    const debounce = (func, delay) => {
        let timeoutId;
        return (...args) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => func.apply(null, args), delay);
        };
    };

    const performSearch = async (searchKeywords) => {
        if (!searchKeywords.trim()) {
            setSearchResults([]);
            setIsSearching(false);
            return;
        }
        
        setIsSearching(true);
        
        try {
            const response = await window.electronAPI.searchResults("USER_T", searchKeywords, ['user_full_name']);
            if (response.success) {
                setSearchResults(response.result || []);
            } else {
                setSearchResults([]);
            }
        } catch (error) {
            console.error('Search error:', error);
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    };

    const debouncedSearch = debounce(performSearch, 300);

    const handleChange = (e) => {
        const value = e.target.value;
        setKeywords(value);
        debouncedSearch(value);
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        await performSearch(keywords);
    };

    const clearSearch = () => {
        setKeywords('');
        setSearchResults([]);
        setIsSearching(false);
    };

    return {
        keywords,
        searchResults,
        isSearching,
        handleSearch,
        handleChange,
        clearSearch
    };
}