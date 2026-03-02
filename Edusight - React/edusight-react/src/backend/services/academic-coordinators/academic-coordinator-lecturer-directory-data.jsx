import { useState, useEffect } from 'react';
import { NavLink } from "react-router-dom";
import { CourseDropdown } from './academic-coordinator-dashboard-data';
// import default_profile from "../../../frontend/assets/png/default_profile.png";

export function LecturerList({ lecturers }) {
    const [default_profile, setDefaultProfile] = useState('');
        
        useEffect(() => {
            const loadProfileImage = async () => {
                try {
                    const result = await window.electronAPI.getFileUrl("default_profile.png", "global");
                    console.log("my profileeeeeeeeeeee", result);
                    setDefaultProfile(result);
                } catch (error) {
                    console.error('Failed to load profile image:', error);
                }
            };
            
            loadProfileImage();
        }, []);
    return (
        <>
            {lecturers.map((lecturer, index) => (
                <NavLink to={`/academic-coordinator/user-directory/lecturer-directory-layout/lecturer-profile/${lecturer.lecturerId}`} key={index}>
                    <div className="lecturer-list-each-lecturer">
                        <img src={default_profile} alt="default-profile-picture" className="lecturer-list-default-profile" />
                        <div className="lecturer-name-number">
                            <p>{lecturer.lecturerName}</p>
                            <p>{lecturer.lecturerId}</p>
                        </div>                    
                            <svg xmlns="http://www.w3.org/2000/svg" width="45" height="44" viewBox="0 0 45 44" fill="none">
                                <path d="M18.8333 31.1654L28 21.9987L18.8333 12.832" stroke="#686868" stroke-width="1.66667" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>                                       
                    </div>
                </NavLink>
            ))}  
        </>
    )
}

export function SearchLecturer() {
    const [ lecturers, setLecturers ] = useState([]);
    const [ searchResults, setSearchResults ] = useState([]);
    const [ keywords, setKeywords ] = useState("");
    const [ noResults, setNoResults ] = useState("");
    const [ selectedCourse, setSelectedCourse ] = useState("all-courses");
    const [ filteredLecturer, setFilteredLecturer ] = useState([]);
    const [ allCourses, setAllCourses ] = useState([]);
    const [ currentPage, setCurrentPage ] = useState(1);
    const [ loading, setLoading ] = useState(true);

    const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');

    const usersPerPage = 10;
    let lecturerList = lecturers;

    if (keywords.trim().length > 0) {
        lecturerList = searchResults;
    } else if (selectedCourse !== "all-courses") {
        lecturerList = filteredLecturer;
    }
    
    useEffect(() => {
        setCurrentPage(1);
    }, [lecturerList.length, selectedCourse, keywords]);
    
    // Pagination logic
    const indexOfLastLecturer = currentPage * usersPerPage;
    const indexOfFirstLecturer = indexOfLastLecturer - usersPerPage;
    const currentLecturers = lecturerList.slice(indexOfFirstLecturer, indexOfLastLecturer);
    console.log('current lecturers:', currentLecturers)

    // Total pages
    const totalPages = Math.ceil(lecturerList.length / usersPerPage);

    const generatePageNumbers = () => {
        const maxVisiblePages = 5;
        const pages = [];
        
        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            pages.push(1);
            
            let startPage, endPage;
            
            if (currentPage <= 3) {
                startPage = 2;
                endPage = 4;
            } else if (currentPage >= totalPages - 2) {
                startPage = totalPages - 3;
                endPage = totalPages - 1;
            } else {
                startPage = currentPage - 1;
                endPage = currentPage + 1;
            }
            
            if (startPage > 2) {
                pages.push('...');
            }
            
            for (let i = startPage; i <= endPage; i++) {
                pages.push(i);
            }
            
            if (endPage < totalPages - 1) {
                pages.push('...');
            }
            
            pages.push(totalPages);
        }
        
        return pages;
    };

    const handlePrevPagination = async () => {
        setCurrentPage(prev => Math.max(prev - 1, 1));
    }

    const handleNextPagination = async () => {
        setCurrentPage(prev => Math.min(prev + 1, totalPages));
    }

    
    const fetchLecturers = async () => {
        try {
            setLoading(true);
            const users = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(u => u.user_department === userDepartment);
            console.log('users', users)
            if (users) {     
                const lecturerData = users
                    .filter(user => user.user_role === "lecturer")
                    .map(lecturer => ({
                        lecturerId: lecturer.user_id,
                        lecturerName: lecturer.user_full_name                        
                    }))
                    .sort((a, b) => a.lecturerId.localeCompare(b.lecturerId));
                setLecturers(lecturerData);
            }

        } catch (error) {
            console.log('fail to fetch lecturer');
        }
        setLoading(false);
    }

    useEffect(() => {
        fetchLecturers();
    }, []);

    const handleDropdown = async (e) => {
        const selected = e.target.value;
        setSelectedCourse(selected);

        setKeywords("");
        setSearchResults([]);
        setNoResults('');

        if (selected === 'all-courses') {
            setFilteredLecturer([]);

        } else {
            try {
                setLoading(true);
                const runningCourses = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result;
                const allCourses = (await window.electronAPI.fetchAllRows("COURSE_T")).result;
                const matchedCourseCode = allCourses.filter(c => c.course_name === selected).map(c => c.course_code);
                console.log('matched course: ', matchedCourseCode);

                const matchingLecturerIds = runningCourses
                    .filter(entry => matchedCourseCode.includes(entry.course_code))
                    .map(entry => entry.lecturer_number);
                console.log('match lecturer id: ', matchingLecturerIds);

                const filtered = lecturers.filter(l => matchingLecturerIds.includes(l.lecturerId));
                setFilteredLecturer(filtered);
                console.log('filtered lecturer: ', filtered);

                if (filtered.length === 0) {
                    setNoResults('No results found...')
                } else {
                    setNoResults('');
                }

            } catch(error) {
                console.error('filtering error: ', error);
                setFilteredLecturer([]);
            }
            setLoading(false);
        }
    }

    useEffect(() => {
        const fetchCourseOption = async () => {
            try {
                setLoading(true);
                const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(d => userDepartment.includes(d.programme_department)).map(d => d.programme_id);
                const response = (await window.electronAPI.fetchAllRows("COURSE_T")).result.filter(c => departmentProgrammes.includes(c.programme_id));
                
                if (response) {
                    const courses = response.map(course => course.course_name);
                    const removeDuplicateCourse = [...new Set(courses)];
                    console.log(`courses: ${removeDuplicateCourse}`);
                    setAllCourses(removeDuplicateCourse);                    
                } else {
                    setAllCourses([]);
                }
            } catch (error) {
                console.log(error);
                setAllCourses([]);
            }
            setLoading(false);
        }

        fetchCourseOption();
    }, []);
    const handleSearch = async (e) => {
        setNoResults('');

        if (e.trim().length === 0) {
            setSearchResults(lecturers);
            return;
        }

        try {
            const userList = (await window.electronAPI.fetchAllRows("USER_T")).result || [];

            const onlyLecturers = userList.filter(user => user.user_role === 'lecturer' && user.user_department === userDepartment);
            console.log('only lecturer: ', onlyLecturers)
            if (onlyLecturers) {
                const response1 = await window.electronAPI.searchResults("USER_T", keywords, ['user_full_name', 'user_id']);
                console.log('response 1: ', response1)

                if (response1.success) {
                    if (response1.result.length === 0) {
                        setSearchResults([]);
                        setNoResults("No results found...");
                    } else {
                        const matchedName = response1.result;

                        // response for all matched users
                        const allMatchedUsers = [...matchedName];
                        console.log('all match users: ', matchedName)

                        // filter only lecturers from all matched users
                        const selectedLecturers = Array.from(
                            new Map(
                                allMatchedUsers.filter(user => user.user_role === 'lecturer' && 
                                    user.user_department === userDepartment).map(lecturer => [lecturer.user_id, lecturer])
                            ).values()
                        );
                        console.log('selected lecturer: ', selectedLecturers);

                        let finalResults = selectedLecturers;
                        if (selectedCourse !== 'all-courses') {
                            try {
                                const runningCourses = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result;
                                const allCourses = (await window.electronAPI.fetchAllRows("COURSE_T")).result;
                                const matchedCourseCode = allCourses.filter(c => c.course_name === selectedCourse).map(c => c.course_code);
                                
                                const matchingLecturerIds = runningCourses
                                    .filter(entry => matchedCourseCode.includes(entry.course_code))
                                    .map(entry => entry.lecturer_number);
                                
                                finalResults = selectedLecturers.filter(lecturer => 
                                    matchingLecturerIds.includes(lecturer.user_id)
                                );
                            } catch (error) {
                                console.error('Error filtering by course:', error);
                            }
                        }

                        if (finalResults.length === 0) {
                            setNoResults('No results found...');
                            setSearchResults([]);
                        } else {
                            const filteredLecturers = finalResults // Use finalResults instead of selectedLecturers
                                .map(lecturer => ({                                 
                                    lecturerId: lecturer.user_id,                                 
                                    lecturerName: lecturer.user_full_name                                                     
                                }))                             
                                .sort((a, b) => a.lecturerName.localeCompare(b.lecturerName));                          
                            
                            setSearchResults(filteredLecturers);
                        }                                      
                    }                 
                } else {
                    setSearchResults([]);
                    setNoResults("No results found...");
                }                          
            } else {                 
                setSearchResults([]);
                setNoResults("No results found...");                
            }
        } catch (error) {
            console.log(error);
            setSearchResults([]);
        }
    };
    console.log('lecturer list: ', lecturerList);

    if (loading) {
        return <i style={{textAlign:'center', fontSize: 20, color:'#686868'}}>Loading lecturer data...</i>
    }

    return (
        <>            
            <div id="lecturer-directory-header">
                <b style={{fontSize: 32}}>Lecturer Directory</b>
                <div className='lecturer-directory-header-2'>
                    <div style={{display: 'flex', gap: 30, flex: '1 0 0'}}>
                        <div className="user-directory-search-lecturer">
                            <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 31 30" fill="none">
                                <path d="M12.375 20C10.1042 20 8.1825 19.2133 6.61 17.64C5.0375 16.0667 4.25083 14.145 4.25 11.875C4.24917 9.605 5.03583 7.68333 6.61 6.11C8.18417 4.53667 10.1058 3.75 12.375 3.75C14.6442 3.75 16.5663 4.53667 18.1413 6.11C19.7163 7.68333 20.5025 9.605 20.5 11.875C20.5 12.7917 20.3542 13.6562 20.0625 14.4688C19.7708 15.2812 19.375 16 18.875 16.625L25.875 23.625C26.1042 23.8542 26.2188 24.1458 26.2188 24.5C26.2188 24.8542 26.1042 25.1458 25.875 25.375C25.6458 25.6042 25.3542 25.7188 25 25.7188C24.6458 25.7188 24.3542 25.6042 24.125 25.375L17.125 18.375C16.5 18.875 15.7813 19.2708 14.9688 19.5625C14.1563 19.8542 13.2917 20 12.375 20ZM12.375 17.5C13.9375 17.5 15.2658 16.9533 16.36 15.86C17.4542 14.7667 18.0008 13.4383 18 11.875C17.9992 10.3117 17.4525 8.98375 16.36 7.89125C15.2675 6.79875 13.9392 6.25167 12.375 6.25C10.8108 6.24833 9.48292 6.79542 8.39125 7.89125C7.29958 8.98708 6.7525 10.315 6.75 11.875C6.7475 13.435 7.29458 14.7633 8.39125 15.86C9.48792 16.9567 10.8158 17.5033 12.375 17.5Z" fill="black"/>
                            </svg>
                            <input type="text" name="keywords" placeholder="Search..." value={keywords} onChange={(e) => {setKeywords(e.target.value); handleSearch(e.target.value)}} />
                        </div>
                    </div>
                    <select name="course" id="lecturer-directory-dropdown" onChange={handleDropdown} value={selectedCourse}>
                        <CourseDropdown courseList={allCourses} />
                    </select>  
                </div>           
            </div>
            
            <div className="lecturer-directory-lecturer-list">

                {lecturerList.length === 0 && noResults ? (
                    <p style={{fontSize: 25, color: '#686868', textAlign: 'center',paddingTop: 30, fontStyle: 'italic'}}>{noResults}</p>
                ) : (
                    <LecturerList lecturers={currentLecturers} />
                )}
            </div>
{/* ============================================== Paigination ================================================== */}
            
            <div className='lecturer-directory-pagination-container'>
                {totalPages > 1 && (
                    <div className="lecturer-directory-pagination">
                        <svg className='prev-button' onClick={handlePrevPagination} disabled={currentPage === 1} xmlns="http://www.w3.org/2000/svg" width="31" height="30" viewBox="0 0 31 30" fill="none">
                            <path d="M18 21.25L11.75 15L18 8.75" stroke="#686868" stroke-width="1.66667" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>

                        {generatePageNumbers().map((page, index) => (
                            page === '...' ? (
                                <span key={`ellipsis-${index}`} className="ellipsis">
                                    ...
                                </span>
                            ) : (
                                <button
                                    key={page}
                                    onClick={() => setCurrentPage(page)}
                                    className={currentPage === page ? "active" : ""}
                                >
                                    {page}
                                </button>
                            )
                        ))}
                        
                        <svg className='next-button' onClick={handleNextPagination} disabled={currentPage === totalPages} xmlns="http://www.w3.org/2000/svg" width="31" height="30" viewBox="0 0 31 30" fill="none">
                            <path d="M13 21.25L19.25 15L13 8.75" stroke="#686868" stroke-width="1.66667" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </div>  
                )}
            </div>
        </>
    )
}


