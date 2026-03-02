import { useState, useEffect } from 'react';
import { NavLink} from "react-router-dom";
// import default_profile from "../../../frontend/assets/png/default_profile.png";
import { IntakeDropdown } from './academic-coordinator-dashboard-data';

export function DepartmentStudentList({ students }) {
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
            {students.map((student, index) => (
                <NavLink to={`/academic-coordinator/user-directory/student-directory-layout/student-profile/${student.studentId}`} key={index}>
                    <div className="student-list-each-student">
                        <img src={default_profile} alt="default-profile-picture" className="student-list-default-profile" />
                        <div className="student-name-intake">
                            <div className="name-tag">
                                <p>{student.studentName}</p>
                                {student.studentRiskFlag != null && (
                                    <div className="student-directory-student-list-at-risk-tag"><b>At-Risk</b></div>
                                )}
                                {student.studentSpecialCaseId != null && (
                                    <div className="student-directory-student-list-special-case-tag"><b>Special Case</b></div>
                                )}
                            </div>
                            <p>{student.studentIntake}</p>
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

export function SearchCoordinatorStudent() {
    const [ students, setStudents ] = useState([]);
    const [ searchResults, setSearchResults ] = useState([]);
    const [ keywords, setKeywords ] = useState("");
    const [ noResults, setNoResults ] = useState("");
    const [ selectedIntake, setSelectedIntake ] = useState("all-intakes");
    const [ filteredStudent, setFilteredStudent ] = useState([]);
    const [ allIntakes, setAllIntakes ] = useState([]);
    const [ currentPage, setCurrentPage ] = useState(1);
    const [ loading, setLoading ] = useState(true);

    const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');

    const usersPerPage = 10;
    let studentList = students;

    if (keywords.trim().length > 0) {
        studentList = searchResults;
    } else if (selectedIntake !== "all-intakes") {
        studentList = filteredStudent;
    }
    
    useEffect(() => {
        setCurrentPage(1);
    }, [studentList.length, selectedIntake, keywords]);
    
    // Pagination logic
    const indexOfLastStudent = currentPage * usersPerPage;
    const indexOfFirstStudent = indexOfLastStudent - usersPerPage;
    const currentStudents = studentList.slice(indexOfFirstStudent, indexOfLastStudent);
    console.log('current students:', currentStudents)

    // Total pages
    const totalPages = Math.ceil(studentList.length / usersPerPage);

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


    const fetchDepartmentStudents = async () => {
        try {
            setLoading(true);
            const users = await window.electronAPI.fetchAllRows("USER_T");
            const userIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result;
            const programme = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(p => p.programme_department.includes(userDepartment));
            const intakeList = userIntakes.filter(i => programme.map(p => p.programme_id).includes(i.programme_id)).map(intake => intake.intake_id);
            console.log('intake list:', intakeList)

            if (intakeList) {     
                const studentData = users.result.filter(user => user.user_role === "student" && intakeList.includes(user.student_intake_id))
                    .map(student => {
                        const intake = intakeList.includes(student.student_intake_id);
                        console.log('intake', intake);
                        return {
                            studentId: student.user_id,
                            studentName: student.user_full_name,
                            studentIntake: intake ? student.student_intake_id :'-',
                            studentRiskFlag: student.student_risk_flag_frequency,
                            studentSpecialCaseId: student.student_special_case_id
                        };
                    })
                    .sort((a, b) => a.studentName.localeCompare(b.studentName));

                setStudents(studentData);
            } 
        } catch (error) {
            console.log('fail to fetch student');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchDepartmentStudents();
    }, []);

    const handleDropdown = async (e) => {
        const selected = e.target.value;
        setSelectedIntake(selected);

        setKeywords("");
        setSearchResults([]);
        setNoResults('');

        if (selected === 'all-intakes') {
            setFilteredStudent(students);
            setNoResults('');
            
        } else {
            try {
                setLoading(true);
                const allIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result;
                const matchedIntakeId = allIntakes.filter(i => i.intake_id === selected).map(i => i.intake_id);

                const filtered = students.filter(s => matchedIntakeId.includes(s.studentIntake));
                setFilteredStudent(filtered);
                console.log('filtered student: ', filtered);

                if (filtered.length === 0) {
                    setFilteredStudent([]);
                    setNoResults('No results found...')
                } else {
                    setFilteredStudent(filtered);
                    setNoResults('');
                }

            } catch(error) {
                console.error('filtering error: ', error);
                setFilteredStudent([]);
                setNoResults("Error while filtering");
            }
            setLoading(false);
        }
    }

    useEffect(() => {
        const fetchIntakeOption = async () => {
            try {
                setLoading(true);
                const response = await window.electronAPI.fetchAllRows("INTAKE_T");
                const programme = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(p => p.programme_department.includes(userDepartment));
                const programme_department = programme.map(p => p.programme_department);
                console.log('programme department:', programme_department)
                
                if (programme_department) {
                    const intakes = response.result.filter(i => programme.map(p => p.programme_id).includes(i.programme_id)).filter(i => i.intake_status === 'open').map(intake => intake.intake_id);
                    const removeDuplicateIntake = [...new Set(intakes)];
                    console.log(`intakes: ${removeDuplicateIntake}`);
                    setAllIntakes(removeDuplicateIntake);
                    
                }
            } catch (error) {
                console.log(error);
                setAllIntakes([]);
            }
            setLoading(false);
        }

        fetchIntakeOption();
    }, []);

    const handleSearch = async (e) => {
        setNoResults('');

        if (e.trim().length === 0) {
            setSearchResults(students);
            return;
        }

        try {
            const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(d => userDepartment.includes(d.programme_department)).map(d => d.programme_id);
            const intakeList = (await window.electronAPI.fetchAllRows("INTAKE_T")).result.filter(d => departmentProgrammes.includes(d.programme_id));
            const userList = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(d => intakeList.map(i => i.intake_id).includes(d.student_intake_id));

            const onlyStudents = userList.filter(user => user.user_role === 'student');
            console.log('only student: ', onlyStudents)
            if (onlyStudents) {
                const response1 = await window.electronAPI.searchResults("USER_T", e, ['user_full_name', 'student_status']);
                const response2 = await window.electronAPI.searchResults("INTAKE_T", e, ['intake_id']);
                console.log('response 1: ', response1)
                console.log('response 2: ', response2)

                if (response1.success && response2.success) {
                    if (response1.result.length === 0 && response2.result.length === 0) {
                        setSearchResults([]);
                        setNoResults("No results found...");
                    } else {
                        const matchedName = response1.result;
                        const matchedIntake = onlyStudents.filter(user => response2.result.some(intake => intake.intake_id === user.student_intake_id));

                        // response for all matched users
                        const allMatchedUsers = [...matchedName, ...matchedIntake];
                        console.log('all match users: ', allMatchedUsers)

                        // filter only students from all matched users
                        const selectedStudents = Array.from(
                            new Map(
                                allMatchedUsers.filter(user => user.user_role === 'student')
                                .filter(user => intakeList.map(i => i.intake_id).includes(user.student_intake_id))
                                .map(student => [student.user_id, student])
                            ).values()
                        );
                        console.log('selected student: ', selectedStudents);

                        let finalResults = selectedStudents;
                        if (selectedIntake !== 'all-intakes') {
                            finalResults = selectedStudents.filter(student => {
                                const intake = intakeList.find(i => i.intake_id === student.student_intake_id);
                                return intake && intake.intake_id === selectedIntake;
                            });
                        }

                        if (finalResults.length === 0) {
                            setNoResults('No results found...');
                            setSearchResults([]);
                        } else {
                            const filteredStudents = selectedStudents
                                .map(student => {
                                    const intake = intakeList.find(i => i.intake_id === student.student_intake_id);
                                    return {
                                        studentId: student.user_id,
                                        studentName: student.user_full_name,
                                        studentIntake: intake ? intake.intake_id :'-',
                                        studentRiskFlag: student.student_risk_flag_frequency,
                                        studentSpecialCaseId: student.student_special_case_id
                                    };
                                })
                                .sort((a, b) => a.studentName.localeCompare(b.studentName));

                            setSearchResults(filteredStudents);                                              
                        }
                    }
                } else {
                    setSearchResults([]);
                    setNoResults("No results found...");
                }
            
            } else {
                setSearchResults([]);
                setNoResults("No results found...");
                console.log('search not found');
            }
        } catch (error) {
            console.log(error);
            setSearchResults([]);
        }
    };
    console.log('student list: ', studentList);

    if (loading) {
        return <i style={{textAlign:'center', fontSize: 20, color:'#686868'}}>Loading student data...</i>
    }

    return (
        <>
            <div id="student-directory-header">
                <b style={{fontSize: 32}}>Student Directory</b>
                <div style={{display: 'flex', gap: 30}} >
                    <div className="user-directory-search-student">
                        <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 31 30" fill="none">
                            <path d="M12.375 20C10.1042 20 8.1825 19.2133 6.61 17.64C5.0375 16.0667 4.25083 14.145 4.25 11.875C4.24917 9.605 5.03583 7.68333 6.61 6.11C8.18417 4.53667 10.1058 3.75 12.375 3.75C14.6442 3.75 16.5663 4.53667 18.1413 6.11C19.7163 7.68333 20.5025 9.605 20.5 11.875C20.5 12.7917 20.3542 13.6562 20.0625 14.4688C19.7708 15.2812 19.375 16 18.875 16.625L25.875 23.625C26.1042 23.8542 26.2188 24.1458 26.2188 24.5C26.2188 24.8542 26.1042 25.1458 25.875 25.375C25.6458 25.6042 25.3542 25.7188 25 25.7188C24.6458 25.7188 24.3542 25.6042 24.125 25.375L17.125 18.375C16.5 18.875 15.7813 19.2708 14.9688 19.5625C14.1563 19.8542 13.2917 20 12.375 20ZM12.375 17.5C13.9375 17.5 15.2658 16.9533 16.36 15.86C17.4542 14.7667 18.0008 13.4383 18 11.875C17.9992 10.3117 17.4525 8.98375 16.36 7.89125C15.2675 6.79875 13.9392 6.25167 12.375 6.25C10.8108 6.24833 9.48292 6.79542 8.39125 7.89125C7.29958 8.98708 6.7525 10.315 6.75 11.875C6.7475 13.435 7.29458 14.7633 8.39125 15.86C9.48792 16.9567 10.8158 17.5033 12.375 17.5Z" fill="black"/>
                        </svg>
                        <input type="text" name="keywords" placeholder="Search..." value={keywords} onChange={(e) => {setKeywords(e.target.value); handleSearch(e.target.value)}} />
                    </div>

                    <div className="header-right-section">
                        <select name="intake" id="user-directory-dropdown" onChange={handleDropdown} value={selectedIntake}>
                            <IntakeDropdown intakeList={allIntakes}/>
                        </select> 

                        <NavLink to="/academic-coordinator/user-directory/student-directory-layout/student-directory-overall-performance" style={{textDecoration: 'none'}}>
                            <button className="student-directory-overall-performance">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 25 24" fill="none">
                                    <path d="M5.5 21C4.95 21 4.47933 20.8043 4.088 20.413C3.69667 20.0217 3.50067 19.5507 3.5 19V5C3.5 4.45 3.696 3.97933 4.088 3.588C4.48 3.19667 4.95067 3.00067 5.5 3H9.7C9.91667 2.4 10.2793 1.91667 10.788 1.55C11.2967 1.18333 11.8673 1 12.5 1C13.1327 1 13.7037 1.18333 14.213 1.55C14.7223 1.91667 15.0847 2.4 15.3 3H19.5C20.05 3 20.521 3.196 20.913 3.588C21.305 3.98 21.5007 4.45067 21.5 5V19C21.5 19.55 21.3043 20.021 20.913 20.413C20.5217 20.805 20.0507 21.0007 19.5 21H5.5ZM7.5 17H14.5V15H7.5V17ZM7.5 13H17.5V11H7.5V13ZM7.5 9H17.5V7H7.5V9ZM12.5 4.25C12.7167 4.25 12.896 4.179 13.038 4.037C13.18 3.895 13.2507 3.716 13.25 3.5C13.2493 3.284 13.1783 3.105 13.037 2.963C12.8957 2.821 12.7167 2.75 12.5 2.75C12.2833 2.75 12.1043 2.821 11.963 2.963C11.8217 3.105 11.7507 3.284 11.75 3.5C11.7493 3.716 11.8203 3.89533 11.963 4.038C12.1057 4.18067 12.2847 4.25133 12.5 4.25Z" fill="white"/>
                                </svg>
                                <b style={{fontSize: 16}}>View overall performance</b>
                            </button>
                        </NavLink>
                    </div>
                    
                </div>

                
            </div>

            <div className="student-directory-student-list"> 

                {studentList.length === 0 && noResults ? (
                    <p style={{fontSize: 25, color: '#686868', textAlign: 'center', fontStyle: 'italic'}}>{noResults}</p>
                ) : (
                    <DepartmentStudentList students={currentStudents} />
                )}

            </div>
{/* ============================================== Paigination ================================================== */}
            
            <div className='student-directory-pagination-container'>
                {totalPages > 1 && (
                    <div className="student-directory-pagination">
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