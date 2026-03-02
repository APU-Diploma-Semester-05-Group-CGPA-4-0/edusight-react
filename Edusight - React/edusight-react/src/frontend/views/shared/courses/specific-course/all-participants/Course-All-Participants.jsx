import { NavLink } from 'react-router-dom';
import { useState, useEffect } from 'react';
import '../../../../../assets/css/shared/courses/specific-courses/all-participants/course-all-participants.css';
// import profile from '../../../../../assets/png/default_profile.png';
import { FetchUsers, SearchParticipants, Pagination } from '../../../../../scripts/pages/shared/courses/all-participants/course-all-participants';

export default function CourseAllParticipants({ role }) {
    const [profile, setDefaultProfile] = useState('');
            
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
    // const { users, intakeOptions } = FetchUsers(role);
    // const [selectedIntake, setSelectedIntake] = useState("all-intake");

    // const filteredUsers = selectedIntake === "all-intake"
    // ? users
    // : users.filter(user => user.student_intake_id === selectedIntake);

    // const { currentPage, setCurrentPage, totalPages, currentUsers, goPrev, goNext } = Pagination(filteredUsers, 10);

    // const { 
    //     keywords, 
    //     searchResults, 
    //     handleSearch, 
    //     handleChange
    // } = SearchParticipants();

    // const dataToDisplay = keywords.trim() ? searchResults : currentUsers;

    // const handleParticipantClick = (user) => {
    //     const participantData = {
    //         user_id: user.user_id,
    //         user_full_name: user.user_full_name,
    //         user_role: user.user_role,
    //         user_profile_picture_url: user.user_profile_picture_url,
    //         student_intake_id: user.student_intake_id,
    //         student_status: user.student_status,
    //         user_email: user.user_email,
    //         user_gender: user.user_gender,
    //         user_updated_at: user.user_updated_at,
    //         student_risk_flag_frequency: user.student_risk_flag_frequency || 0,
    //         student_special_case_id: user.student_special_case_id,
    //         student_special_case_description: user.student_special_case_description,
    //         user_department: user.user_department,
    //         user_created_at: user.user_created_at
    //     };

    //     localStorage.setItem('selectedParticipant', JSON.stringify(participantData));
    //     localStorage.setItem('selectedUserId', user.user_id);

    //     return participantData;
    // };

    const { users, intakeOptions } = FetchUsers(role);
    const [selectedIntake, setSelectedIntake] = useState("all-intake");

    // Filter users based on selected intake
    const filteredUsers = selectedIntake === "all-intake"
        ? users
        : users.filter(user => user.student_intake_id === selectedIntake);

    const { currentPage, setCurrentPage, totalPages, currentUsers, goPrev, goNext } = Pagination(filteredUsers, 10);

    const { 
        keywords, 
        searchResults, 
        handleSearch, 
        handleChange,
        clearSearch
    } = SearchParticipants();

    // Determine what data to display
    const dataToDisplay = keywords.trim() ? searchResults : currentUsers;
    const showPagination = !keywords.trim() && filteredUsers.length > 10;

    const handleParticipantClick = (user) => {
        const participantData = {
            user_id: user.user_id,
            user_full_name: user.user_full_name,
            user_role: user.user_role,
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
        };

        localStorage.setItem('selectedParticipant', JSON.stringify(participantData));
        localStorage.setItem('selectedUserId', user.user_id);

        return participantData;
    };

    const handleIntakeChange = (e) => {
        setSelectedIntake(e.target.value);
        // Clear search when changing intake filter
        if (keywords.trim()) {
            clearSearch();
        }
    };

    return (
    <>
        <div className="courses-all-participants-container">
            <h1 className="courses-all-participants-header">All Participants</h1>
            <div className="courses-all-participants-search-filter">
                <form onSubmit={handleSearch} className="courses-all-participants-search-container">
                    <svg className="courses-all-participants-search-icon" xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none">
                        <path d="M11.875 20C9.60417 20 7.6825 19.2133 6.11 17.64C4.5375 16.0667 3.75083 14.145 3.75 11.875C3.74917 9.605 4.53583 7.68333 6.11 6.11C7.68417 4.53667 9.60583 3.75 11.875 3.75C14.1442 3.75 16.0663 4.53667 17.6413 6.11C19.2163 7.68333 20.0025 9.605 20 11.875C20 12.7917 19.8542 13.6562 19.5625 14.4688C19.2708 15.2812 18.875 16 18.375 16.625L25.375 23.625C25.6042 23.8542 25.7188 24.1458 25.7188 24.5C25.7188 24.8542 25.6042 25.1458 25.375 25.375C25.1458 25.6042 24.8542 25.7188 24.5 25.7188C24.1458 25.7188 23.8542 25.6042 23.625 25.375L16.625 18.375C16 18.875 15.2813 19.2708 14.4688 19.5625C13.6563 19.8542 12.7917 20 11.875 20ZM11.875 17.5C13.4375 17.5 14.7658 16.9533 15.86 15.86C16.9542 14.7667 17.5008 13.4383 17.5 11.875C17.4992 10.3117 16.9525 8.98375 15.86 7.89125C14.7675 6.79875 13.4392 6.25167 11.875 6.25C10.3108 6.24833 8.98292 6.79542 7.89125 7.89125C6.79958 8.98708 6.2525 10.315 6.25 11.875C6.2475 13.435 6.79458 14.7633 7.89125 15.86C8.98792 16.9567 10.3158 17.5033 11.875 17.5Z"/>
                    </svg>
                    <input type="text" className="courses-all-participants-search-input" name="keywords" placeholder="Search ..." value={keywords} onChange={handleChange}/>
                </form>
                {/* <div className="courses-all-participants-filter-intake-container">
                    <select className="courses-all-participants-filter-intake" name='intake-filter' value={selectedIntake} onChange={(e) => setSelectedIntake(e.target.value)}>
                        <option value="all-intake">All Intake</option>
                        {intakeOptions.map(intake => (
                            <option key={intake} value={intake}>{intake}</option>
                        ))}
                    </select>
                </div> */}
            </div>
            <div className="courses-all-participants-list">
                {dataToDisplay.map(user => {
                return (
                <NavLink key={user.user_id} to={`/${role}/courses-layout/course-layout/course-participant-profile`} state={user} className="courses-all-participants-item" onClick={() => handleParticipantClick(user)}>
                    <img className="courses-participant-profile" src={user.user_profile_picture_url? user.user_profile_picture_url : profile} alt="participant-profile" />
                    <div className="courses-participant-info">
                        <div className="courses-participant-name-intake">
                        <p className="courses-participant-name">{user.user_full_name}</p>
                        {user.user_role === 'student' && (
                            <p className="courses-participant-intake">{user.student_intake_id}</p>
                        )}
                        {user.user_role === 'lecturer' && (
                            <p className="courses-participant-intake">Lecturer</p>
                        )}
                        </div>
                    </div>
                    <svg className="courses-participant-detailed-info-right-arrow" xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44" fill="none">
                        <path d="M18.333 31.1668L27.4997 22.0002L18.333 12.8335" strokeWidth="1.66667" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </NavLink>
                );
            })}
            </div>
            {!keywords.trim() && (
                <div className="courses-all-participants-paging-layout">
                    {currentPage > 1 && (
                        <svg onClick={goPrev} className="courses-all-participants-paging-layout-left-arrow" xmlns="http://www.w3.org/2000/svg" width="31" height="30" viewBox="0 0 31 30" fill="none">
                            <path d="M18 21.25L11.75 15L18 8.75" stroke-width="1.66667" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    )}
                    {[...Array(totalPages)].map((_, i) => {
                        const page = i + 1;
                        return (
                            <p
                            key={page}
                            onClick={(e) => {
                                e.preventDefault();
                                setCurrentPage(page);
                            }}
                            className={`courses-all-participants-paging-layout-numbers ${
                                currentPage === page ? 'active' : ''
                            }`}
                            >
                            {page}
                            </p>
                        );
                    })}
                    {currentPage < totalPages && (
                        <svg onClick={goNext} className="courses-all-participants-paging-layout-right-arrow" xmlns="http://www.w3.org/2000/svg" width="31" height="30" viewBox="0 0 31 30" fill="none">
                            <path d="M13 21.25L19.25 15L13 8.75" stroke-width="1.66667" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    )}
                </div>
            )}

            
        </div>
    </>
    );
}
