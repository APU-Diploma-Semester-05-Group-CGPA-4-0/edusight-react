import { NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import '../../../../../assets/css/shared/courses/specific-courses/all-participants/participant-profile.css';
// import profile from '../../../../../assets/png/default_profile.png';
import { useParticipantProfile, PerformanceTrendsAcrossAssessments } from '../../../../../scripts/pages/shared/courses/all-participants/participant-profile';

export default function ParticipantProfile( {role} ) {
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
    const {
        participantData,
        loading,
        calculateGradeFromPercentage
    } = useParticipantProfile(role);

    const totalStudents = participantData?.courseProfileData?.totalStudentsInCourse || participantData?.lecturerProfileData?.totalStudentsInCourse || 'N/A';
    const cancelledClasses = participantData?.courseProfileData?.cancelledClasses || participantData?.lecturerProfileData?.cancelledClasses || 0;
    const replacementClasses = participantData?.courseProfileData?.replacementClasses || participantData?.lecturerProfileData?.replacementClasses || 0;
    const remedialClasses = participantData?.courseProfileData?.remedialClasses || participantData?.lecturerProfileData?.remedialClasses || 0;
    const attendanceRate = participantData?.courseProfileData?.attendanceRate || participantData?.lecturerProfileData?.attendanceRate || 0;

    if (loading) {
        return (
            <div className="participant-profile-container">
                <div className="participant-profile-loading-container">
                    <p>Loading participant data</p>
                </div>
            </div>
        );
    }

    if (!participantData) {
        return (
            <div className="participant-profile-container">
                <div className="no-data-container">
                    <p>No participant data available. Please go back and select a participant.</p>
                    <NavLink to={`/${role}/courses-layout/course-layout/course-all-participants`}>
                        Go back to All Participants
                    </NavLink>
                </div>
            </div>
        );
    }

    const isLecturer = participantData.user_role === 'lecturer';

    const getProgrammeDisplayName = () => {
        if (participantData.intakeData?.intake_name) {
            return participantData.intakeData.intake_name;
        }
    };

    const getProgrammeLevel = () => {
        if (participantData.programmeData?.programme_level) {
            const level = participantData.programmeData.programme_level;
            return level.charAt(0).toUpperCase() + level.slice(1).toLowerCase();
        }
    };

    const getProgrammeDuration = () => {
        if (participantData.programmeData?.programme_duration) {
            return `${participantData.programmeData.programme_duration} Years`;
        }
    };

    const getProgrammeStatus = () => {
        if (participantData.programmeData?.programme_status) {
            const status = participantData.programmeData.programme_status;
            return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
        }
    };

    const getSpecialCaseId = () => {
        if (participantData.specialCaseData?.special_case_id) {
            return participantData.specialCaseData.special_case_id;
        }
        return 'No special case assigned';
    };

    const getSpecialCaseDescription = () => {
        if (participantData.specialCaseData?.special_case_description) {
            return participantData.specialCaseData.special_case_description;
        }
        return 'No description provided';
    };

    return (
    <>
        <div className="participant-profile-container">
            <div className="participant-profile-header-section">
                <div className="participant-profile-header-navigation">
                    <NavLink to={`/${role}/courses-layout/course-layout/course-all-participants`} className="participant-profile-header-previous-navigation">All Participants</NavLink>
                    <svg className="participant-profile-header-right-arrow" xmlns="http://www.w3.org/2000/svg" width="12" height="21" viewBox="0 0 12 21" fill="none">
                        <path d="M1 20.5L11 10.5L1 0.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    <p id="participant-profile-header-current-navigation">{participantData.user_full_name}</p>
                </div>
                <div className="participant-profile-header-name-status-container">
                    <h1 className="participant-profile-header" id="participant-profile-header-name">{participantData.user_full_name}</h1>
                    {!isLecturer && (
                    <>
                    {participantData.isAtRisk && (
                    <div className="participant-profile-status" id="participant-profile-at-risk">
                        <p className="participant-profile-status-text" id="participant-profile-at-risk-text">At-Risk</p>
                    </div>
                    )}
                    {participantData.isSpecialCase && (
                    <div className="participant-profile-status" id="participant-profile-special-case">
                        <p className="participant-profile-status-text" id="participant-profile-special-case-text">Special Case</p>
                    </div>
                    )}
                    </>
                    )}
                </div>
                {isLecturer ? (
                <div className="participant-profile-header-info-container" id="participant-profile-lecturer-info-container">
                    <div className="participant-profile-details-col" id="participant-profile-lecturer-details-first-col">
                        <div className="participant-profile-details-info-container" id="participant-profile-details-lecturer-container">
                            <img className="participant-profile-image" src={participantData.user_profile_picture_url? participantData.user_profile_picture_url : profile} alt="participant-profile-image"/>
                            <div className="participant-profile-details-table-section" id="participant-profile-details-lecturer-table-section">
                                <table className="participant-profile-details-table">
                                    <tr>
                                        <th className="participant-profile-details-header">Name</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">{participantData.user_full_name}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-header">Employee Number</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">{participantData.user_id}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-header">Department</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">{participantData.user_department_name}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-header">Email</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info" style={{overflowWrap: 'anywhere'}}>{participantData.user_email}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-header">Gender</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">{participantData.user_gender.charAt(0).toUpperCase() + participantData.user_gender.slice(1).toLowerCase()}</td>
                                    </tr>
                                </table>
                            </div>
                        </div>
                    </div>
                    
                    {/* Lecturer Academic Info */}
                    <div className="participant-profile-details-col" id="participant-profile-details-second-col">
                        <div className="lecturer-profile-academic-info">
                            <div className="lecturer-profile-academic-info-first-row">
                                <div className="lecturer-profile-total-student">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="31" height="31" viewBox="0 0 31 31" fill="none">
                                        <path d="M15.5001 4.65156C14.8835 4.65156 14.2921 4.89652 13.8561 5.33254C13.4201 5.76856 13.1751 6.35993 13.1751 6.97656C13.1751 7.59319 13.4201 8.18456 13.8561 8.62059C14.2921 9.05661 14.8835 9.30156 15.5001 9.30156C16.1167 9.30156 16.7081 9.05661 17.1441 8.62059C17.5801 8.18456 17.8251 7.59319 17.8251 6.97656C17.8251 6.35993 17.5801 5.76856 17.1441 5.33254C16.7081 4.89652 16.1167 4.65156 15.5001 4.65156ZM11.6251 6.97656C11.6251 5.94885 12.0334 4.96323 12.7601 4.23652C13.4868 3.50982 14.4724 3.10156 15.5001 3.10156C16.5278 3.10156 17.5134 3.50982 18.2401 4.23652C18.9668 4.96323 19.3751 5.94885 19.3751 6.97656C19.3751 8.00428 18.9668 8.9899 18.2401 9.7166C17.5134 10.4433 16.5278 10.8516 15.5001 10.8516C14.4724 10.8516 13.4868 10.4433 12.7601 9.7166C12.0334 8.9899 11.6251 8.00428 11.6251 6.97656ZM24.0251 6.20156C23.614 6.20156 23.2198 6.36487 22.9291 6.65555C22.6384 6.94623 22.4751 7.34048 22.4751 7.75156C22.4751 8.16265 22.6384 8.5569 22.9291 8.84758C23.2198 9.13826 23.614 9.30156 24.0251 9.30156C24.4362 9.30156 24.8304 9.13826 25.1211 8.84758C25.4118 8.5569 25.5751 8.16265 25.5751 7.75156C25.5751 7.34048 25.4118 6.94623 25.1211 6.65555C24.8304 6.36487 24.4362 6.20156 24.0251 6.20156ZM20.9251 7.75156C20.9251 6.92939 21.2517 6.14089 21.8331 5.55953C22.4144 4.97817 23.2029 4.65156 24.0251 4.65156C24.8473 4.65156 25.6358 4.97817 26.2171 5.55953C26.7985 6.14089 27.1251 6.92939 27.1251 7.75156C27.1251 8.57373 26.7985 9.36223 26.2171 9.94359C25.6358 10.525 24.8473 10.8516 24.0251 10.8516C23.2029 10.8516 22.4144 10.525 21.8331 9.94359C21.2517 9.36223 20.9251 8.57373 20.9251 7.75156ZM5.4251 7.75156C5.4251 7.34048 5.5884 6.94623 5.87908 6.65555C6.16976 6.36487 6.56401 6.20156 6.9751 6.20156C7.38618 6.20156 7.78043 6.36487 8.07111 6.65555C8.36179 6.94623 8.5251 7.34048 8.5251 7.75156C8.5251 8.16265 8.36179 8.5569 8.07111 8.84758C7.78043 9.13826 7.38618 9.30156 6.9751 9.30156C6.56401 9.30156 6.16976 9.13826 5.87908 8.84758C5.5884 8.5569 5.4251 8.16265 5.4251 7.75156ZM6.9751 4.65156C6.15293 4.65156 5.36443 4.97817 4.78307 5.55953C4.2017 6.14089 3.8751 6.92939 3.8751 7.75156C3.8751 8.57373 4.2017 9.36223 4.78307 9.94359C5.36443 10.525 6.15293 10.8516 6.9751 10.8516C7.79727 10.8516 8.58577 10.525 9.16713 9.94359C9.74849 9.36223 10.0751 8.57373 10.0751 7.75156C10.0751 6.92939 9.74849 6.14089 9.16713 5.55953C8.58577 4.97817 7.79727 4.65156 6.9751 4.65156ZM7.9051 23.2485L7.7501 23.2516C6.92793 23.2516 6.13943 22.925 5.55807 22.3436C4.9767 21.7622 4.6501 20.9737 4.6501 20.1516V14.3391C4.6501 14.2363 4.69092 14.1377 4.76359 14.0651C4.83626 13.9924 4.93483 13.9516 5.0376 13.9516H7.7718C7.8338 13.3827 8.0353 12.8542 8.33755 12.4016H5.0376C3.9681 12.4016 3.1001 13.2696 3.1001 14.3391V20.1516C3.10003 20.8151 3.24198 21.4711 3.51643 22.0752C3.79088 22.6794 4.19146 23.2178 4.69126 23.6544C5.19106 24.0909 5.77849 24.4154 6.4141 24.606C7.04971 24.7967 7.71876 24.8491 8.3763 24.7597C8.16806 24.2734 8.01017 23.767 7.9051 23.2485ZM22.6239 24.7597C22.8285 24.7876 23.0372 24.8016 23.2501 24.8016C24.4834 24.8016 25.6661 24.3117 26.5381 23.4396C27.4102 22.5676 27.9001 21.3848 27.9001 20.1516V14.3391C27.9001 13.2696 27.0321 12.4016 25.9626 12.4016H22.6626C22.9664 12.8542 23.1664 13.3827 23.2284 13.9516H25.9626C26.0654 13.9516 26.1639 13.9924 26.2366 14.0651C26.3093 14.1377 26.3501 14.2363 26.3501 14.3391V20.1516C26.3502 20.5718 26.2649 20.9876 26.0993 21.3738C25.9337 21.7601 25.6913 22.1086 25.3869 22.3982C25.0825 22.6879 24.7223 22.9126 24.3283 23.0588C23.9344 23.2049 23.5148 23.2695 23.0951 23.2485C22.99 23.767 22.8321 24.2734 22.6239 24.7597ZM11.2376 12.4016C10.1681 12.4016 9.3001 13.2696 9.3001 14.3391V21.7016C9.3001 23.3459 9.95331 24.9229 11.116 26.0856C12.2788 27.2483 13.8558 27.9016 15.5001 27.9016C17.1444 27.9016 18.7214 27.2483 19.8842 26.0856C21.0469 24.9229 21.7001 23.3459 21.7001 21.7016V14.3391C21.7001 13.2696 20.8321 12.4016 19.7626 12.4016H11.2376ZM10.8501 14.3391C10.8501 14.2363 10.8909 14.1377 10.9636 14.0651C11.0363 13.9924 11.1348 13.9516 11.2376 13.9516H19.7626C19.8654 13.9516 19.9639 13.9924 20.0366 14.0651C20.1093 14.1377 20.1501 14.2363 20.1501 14.3391V21.7016C20.1501 22.9348 19.6602 24.1176 18.7881 24.9896C17.9161 25.8617 16.7334 26.3516 15.5001 26.3516C14.2668 26.3516 13.0841 25.8617 12.2121 24.9896C11.34 24.1176 10.8501 22.9348 10.8501 21.7016V14.3391Z" fill="black"/>
                                    </svg>
                                    <div className="lecturer-profile-total-student-value">
                                        <b style={{fontSize: 15}}>Total Student</b>
                                        <p style={{fontSize: 32}}>{totalStudents}</p>
                                    </div>
                                </div>

                                <div className="lecturer-profile-course-assigned">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="29" height="29" viewBox="0 0 29 29" fill="none">
                                        <path d="M22.6667 4.0013H20.3333V11.5846L16.8333 8.95964L13.3333 11.5846V4.0013H6.33333V25.0013H22.6667V4.0013ZM15.6667 4.0013V6.91797L16.8333 6.04297L18 6.91797V4.0013H15.6667ZM25 27.3346H4V1.66797H25V27.3346Z" fill="black"/>
                                    </svg>
                                    <div className="lecturer-profile-total-student-value">
                                        <b style={{fontSize: 15}}>Course Assigned</b>
                                        <div style={{textAlign: 'center'}}>
                                            <p>{participantData.courseProfileData?.courseName || 'N/A'}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="lecturer-profile-class-cancellation">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="33" height="33" viewBox="0 0 33 33" fill="none">
                                        <path d="M23.9252 4.94922C25.0192 4.94922 26.0684 5.38382 26.842 6.1574C27.6156 6.93099 28.0502 7.9802 28.0502 9.07422V15.8392C27.5227 15.5697 26.97 15.3525 26.4002 15.1908V11.5492H6.6002V23.9242C6.6002 24.5806 6.86095 25.2102 7.32511 25.6743C7.78926 26.1385 8.41878 26.3992 9.07519 26.3992H15.1917C15.3556 26.9756 15.5718 27.5256 15.8402 28.0492H9.07519C7.98118 28.0492 6.93197 27.6146 6.15838 26.841C5.38479 26.0674 4.9502 25.0182 4.9502 23.9242V9.07422C4.9502 7.9802 5.38479 6.93099 6.15838 6.1574C6.93197 5.38382 7.98118 4.94922 9.07519 4.94922H23.9252ZM23.9252 6.59922H9.07519C8.41878 6.59922 7.78926 6.85998 7.32511 7.32413C6.86095 7.78828 6.6002 8.41781 6.6002 9.07422V9.89922H26.4002V9.07422C26.4002 8.41781 26.1394 7.78828 25.6753 7.32413C25.2111 6.85998 24.5816 6.59922 23.9252 6.59922ZM31.3502 23.9242C31.3502 25.8934 30.5679 27.782 29.1755 29.1745C27.783 30.5669 25.8944 31.3492 23.9252 31.3492C21.956 31.3492 20.0674 30.5669 18.6749 29.1745C17.2825 27.782 16.5002 25.8934 16.5002 23.9242C16.5002 21.955 17.2825 20.0664 18.6749 18.674C20.0674 17.2815 21.956 16.4992 23.9252 16.4992C25.8944 16.4992 27.783 17.2815 29.1755 18.674C30.5679 20.0664 31.3502 21.955 31.3502 23.9242ZM23.9252 25.0908L25.8161 26.9833C25.8928 27.06 25.9839 27.1209 26.0841 27.1624C26.1843 27.2039 26.2917 27.2253 26.4002 27.2253C26.5087 27.2253 26.6161 27.2039 26.7163 27.1624C26.8165 27.1209 26.9076 27.06 26.9843 26.9833C27.061 26.9066 27.1218 26.8155 27.1634 26.7153C27.2049 26.6151 27.2262 26.5077 27.2262 26.3992C27.2262 26.2907 27.2049 26.1833 27.1634 26.0831C27.1218 25.9829 27.061 25.8918 26.9843 25.8151L25.0917 23.9242L26.9843 22.0333C27.1392 21.8784 27.2262 21.6683 27.2262 21.4492C27.2262 21.2301 27.1392 21.02 26.9843 20.8651C26.8294 20.7102 26.6193 20.6232 26.4002 20.6232C26.1811 20.6232 25.971 20.7102 25.8161 20.8651L23.9252 22.7577L22.0343 20.8651C21.8794 20.7102 21.6693 20.6232 21.4502 20.6232C21.2311 20.6232 21.021 20.7102 20.8661 20.8651C20.7112 21.02 20.6242 21.2301 20.6242 21.4492C20.6242 21.6683 20.7112 21.8784 20.8661 22.0333L22.7586 23.9242L20.8661 25.8151C20.7894 25.8918 20.7285 25.9829 20.687 26.0831C20.6455 26.1833 20.6242 26.2907 20.6242 26.3992C20.6242 26.5077 20.6455 26.6151 20.687 26.7153C20.7285 26.8155 20.7894 26.9066 20.8661 26.9833C20.9428 27.06 21.0339 27.1209 21.1341 27.1624C21.2343 27.2039 21.3417 27.2253 21.4502 27.2253C21.5587 27.2253 21.6661 27.2039 21.7663 27.1624C21.8665 27.1209 21.9576 27.06 22.0343 26.9833L23.9252 25.0908Z" fill="black"/>
                                    </svg>
                                    <div className="lecturer-profile-total-student-value">
                                        <b style={{fontSize: 15}}>Class Cancellation</b>
                                        <p style={{fontSize: 32}}>{cancelledClasses}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="lecturer-profile-academic-info-second-row">
                                <div className="lecturer-profile-replacement-class">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="31" height="31" viewBox="0 0 31 31" fill="none">
                                        <path d="M15.5002 10.332H18.7293V2.58203L28.4168 12.2695L18.7293 21.957V15.4987H11.6252V8.39453L2.5835 18.082L11.6252 28.4154V20.6654H14.8543" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                    <div className="lecturer-profile-total-student-value">
                                        <b style={{fontSize: 15}}>Replacement Class</b>
                                        <p style={{fontSize: 32}}>{replacementClasses}</p>
                                    </div>
                                </div>

                                <div className="lecturer-profile-remedial-class">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="27" height="27" viewBox="0 0 27 27" fill="none">
                                        <path d="M20.4999 10.8708C20.8703 10.452 21.2279 10.053 21.5674 9.6855C22.3174 10.185 23.0769 10.6702 23.8453 11.1409C24.83 11.7412 25.8567 11.1077 25.7412 9.96025C25.6264 8.86312 25.475 7.77012 25.2873 6.68309C24.9099 4.44659 24.4549 3.07867 24.1189 2.297C23.9959 2.0014 23.7909 1.74711 23.5282 1.56409C23.2655 1.38106 22.956 1.27691 22.6361 1.26392C21.7844 1.219 20.3395 1.26392 18.103 1.68392C16.7322 1.94058 15.6705 2.1815 14.8655 2.38859C13.7455 2.67617 13.5063 3.8615 14.414 4.57842C15.0032 5.04392 15.7802 5.63484 16.7987 6.37509C16.0467 7.97167 15.1012 9.59159 14.0902 10.9817C14.0902 10.9817 11.7359 9.12142 9.52157 7.56334C9.19265 7.32986 8.78979 7.22455 8.38869 7.26719C7.98759 7.30984 7.61588 7.4975 7.34341 7.79492C4.02307 11.4268 2.10624 14.9431 1.41207 16.3408C1.2079 16.7508 1.16532 17.2257 1.46049 17.5763C1.6279 17.7752 1.87465 18.0108 2.23574 18.2634C2.4924 18.4425 2.72049 18.5703 2.9194 18.6607C3.4724 18.9133 4.03124 18.5965 4.39057 18.1065C5.43474 16.6814 7.69749 13.6493 9.02224 12.2936C9.48657 12.6173 10.0314 13.0403 10.5972 13.4999" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                        <path d="M19.3185 20.3625C20.035 19.8683 20.5748 19.158 20.8592 18.3354C21.1435 17.5127 21.1576 16.6207 20.8993 15.7895C20.641 14.9583 20.1238 14.2314 19.4233 13.7148C18.7227 13.1983 17.8754 12.9191 17.005 12.918C16.1346 12.9169 15.2866 13.1939 14.5848 13.7088C13.883 14.2236 13.364 14.9492 13.1036 15.7797C12.8432 16.6103 12.855 17.5023 13.1373 18.3257C13.4196 19.149 13.9576 19.8606 14.6729 20.3567C13.0932 20.9832 11.8489 22.2321 11.2703 23.7855C10.9623 24.6127 11.4196 25.5606 12.2999 25.6282L12.3588 25.6323C13.4834 25.6965 15.0118 25.7507 16.9881 25.7507C18.9644 25.7507 20.4934 25.6971 21.618 25.6323L21.6775 25.6282C22.5578 25.5606 23.0145 24.6121 22.7065 23.7855C22.1302 22.2367 20.8918 20.9913 19.3185 20.3625Z" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                    <div className="lecturer-profile-total-student-value">
                                        <b style={{fontSize: 15}}>Remedial Class</b>
                                        <p style={{fontSize: 32}}>{remedialClasses}</p>
                                    </div>
                                </div>

                                <div className="lecturer-profile-attendance-rate">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="29" height="29" viewBox="0 0 29 29" fill="none">
                                        <path d="M26.75 4V26.75H2.25V4H5.75V5.75H4V25H25V5.75H23.25V4H26.75ZM21.5 9.25H7.5V0.5H21.5V9.25ZM19.75 2.25H9.25V7.5H19.75V2.25ZM14.5 16.25H16.25V18H12.75V14.5H14.5V16.25ZM8.375 17.125C8.375 16.2773 8.53451 15.4844 8.85352 14.7461C9.17253 14.0078 9.61003 13.3561 10.166 12.791C10.722 12.2259 11.3691 11.7884 12.1074 11.4785C12.8457 11.1686 13.6432 11.0091 14.5 11C15.3477 11 16.1406 11.1595 16.8789 11.4785C17.6172 11.7975 18.2689 12.235 18.834 12.791C19.3991 13.347 19.8366 13.9941 20.1465 14.7324C20.4564 15.4707 20.6159 16.2682 20.625 17.125C20.625 17.9727 20.4655 18.7656 20.1465 19.5039C19.8275 20.2422 19.39 20.8939 18.834 21.459C18.278 22.0241 17.6309 22.4616 16.8926 22.7715C16.1543 23.0814 15.3568 23.2409 14.5 23.25C13.6523 23.25 12.8594 23.0905 12.1211 22.7715C11.3828 22.4525 10.7311 22.015 10.166 21.459C9.60091 20.903 9.16341 20.2559 8.85352 19.5176C8.54362 18.7793 8.38411 17.9818 8.375 17.125ZM18.875 17.125C18.875 16.5234 18.7611 15.9583 18.5332 15.4297C18.3053 14.901 17.9909 14.4408 17.5898 14.0488C17.1888 13.6569 16.724 13.3424 16.1953 13.1055C15.6667 12.8685 15.1016 12.75 14.5 12.75C13.8984 12.75 13.3333 12.8639 12.8047 13.0918C12.276 13.3197 11.8112 13.6341 11.4102 14.0352C11.0091 14.4362 10.6947 14.901 10.4668 15.4297C10.2389 15.9583 10.125 16.5234 10.125 17.125C10.125 17.7266 10.2389 18.2917 10.4668 18.8203C10.6947 19.349 11.0046 19.8138 11.3965 20.2148C11.7884 20.6159 12.2533 20.9303 12.791 21.1582C13.3288 21.3861 13.8984 21.5 14.5 21.5C15.1016 21.5 15.6667 21.3861 16.1953 21.1582C16.724 20.9303 17.1842 20.6204 17.5762 20.2285C17.9681 19.8366 18.2826 19.3717 18.5195 18.834C18.7565 18.2962 18.875 17.7266 18.875 17.125Z" fill="black"/>
                                    </svg>
                                    <div className="lecturer-profile-total-student-value">
                                        <b style={{fontSize: 15}}>Attendance Rate</b>
                                        <p style={{fontSize: 32}}>{attendanceRate}%</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                ) : (
                <div className="participant-profile-header-info-container">
                    <div className="participant-profile-details-col" id="participant-profile-details-first-col">
                        <div className="participant-profile-details-info-container">
                            <img className="participant-profile-image" src={participantData.user_profile_picture_url? participantData.user_profile_picture_url : profile} alt="participant-profile-image"/>
                            <div className="participant-profile-details-table-section">
                                <table className="participant-profile-details-table">
                                    <tr>
                                        <th className="participant-profile-details-header">Name</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">{participantData.user_full_name}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-header">Student Number</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">{participantData.user_id}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-header">Intake</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">{participantData.student_intake_id}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-header">Email</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">{participantData.user_email}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-header">Gender</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">{participantData.user_gender.charAt(0).toUpperCase() + participantData.user_gender.slice(1).toLowerCase()}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-header">At-Risk Flag Frequency</th>
                                        <th className="participant-profile-details-sign">:</th>
                                        <td className="participant-profile-details-info">
                                            <div className="participant-profile-at-risk-flag-frequency">
                                                <svg className="participant-profile-flag-frequency-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="22" viewBox="0 0 20 22" fill="none">
                                                    <path d="M18.6149 1.66192C17.1291 2.80817 15.7931 3.06766 14.5074 2.93002C13.1589 2.78674 11.8309 2.20797 10.3497 1.55587L10.2891 1.52879C8.87772 0.906024 7.31771 0.217821 5.67657 0.0429503C3.94971 -0.140946 2.168 0.241513 0.329143 1.66079C0.226589 1.73996 0.14365 1.84114 0.0866195 1.95667C0.0295894 2.0722 -3.30167e-05 2.19904 2.76157e-08 2.32756V21.1538C3.43906e-08 21.3783 0.0903058 21.5935 0.251051 21.7522C0.411797 21.9109 0.629814 22 0.857143 22C1.08447 22 1.30249 21.9109 1.46323 21.7522C1.62398 21.5935 1.71429 21.3783 1.71429 21.1538V15.585C3.06971 14.643 4.30171 14.4309 5.49257 14.5584C6.84114 14.7005 8.16914 15.2793 9.65029 15.9325L9.71086 15.9585C11.1223 16.5824 12.6823 17.2695 14.3234 17.4443C16.0503 17.6282 17.832 17.2458 19.6709 15.8265C19.7734 15.7473 19.8564 15.6461 19.9134 15.5306C19.9704 15.4151 20 15.2882 20 15.1597V2.32756C19.9998 2.16905 19.9546 2.01377 19.8693 1.87942C19.7841 1.74507 19.6624 1.63705 19.518 1.56768C19.3736 1.4983 19.2124 1.47035 19.0528 1.48701C18.8931 1.50367 18.7413 1.56428 18.6149 1.66192Z"/>
                                                </svg>
                                                <p>{participantData.student_risk_flag_frequency}</p>
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                            </div>
                        </div>
                    </div>
                    <div className="participant-profile-details-col" id="participant-profile-details-second-col">
                        <div className="participant-profile-details-row" id="participant-profile-details-first-row">
                            <p className="participant-profile-details-second-col-title">Programme</p>
                            <div className="participant-profile-details-programme-table-section">
                                <table className="participant-profile-details-programme-table">
                                    <tr>
                                        <th className="participant-profile-details-programme-header">Name</th>
                                        <th className="participant-profile-details-programme-sign">:</th>
                                        <td className="participant-profile-details-programme-info">{getProgrammeDisplayName()}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-programme-header">Level of Study</th>
                                        <th className="participant-profile-details-programme-sign">:</th>
                                        <td className="participant-profile-details-programme-info">{getProgrammeLevel()}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-programme-header">Duration</th>
                                        <th className="participant-profile-details-programme-sign">:</th>
                                        <td className="participant-profile-details-programme-info">{getProgrammeDuration()}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-programme-header">Status</th>
                                        <th className="participant-profile-details-programme-sign">:</th>
                                        <td className="participant-profile-details-programme-info">{getProgrammeStatus()}</td>
                                    </tr>
                                </table>
                            </div>
                        </div>
                        <div className="participant-profile-details-row" id="participant-profile-details-second-row">
                            <p className="participant-profile-details-second-col-title">Special Case</p>
                            <div className="participant-profile-details-special-case-table-section">
                                <table className="participant-profile-details-special-case-table">
                                    <tr>
                                        <th className="participant-profile-details-special-case-header">Special Case ID</th>
                                        <th className="participant-profile-details-special-case-sign">:</th>
                                        <td className="participant-profile-details-special-case-info">{getSpecialCaseId()}</td>
                                    </tr>
                                    <tr>
                                        <th className="participant-profile-details-special-case-header">Description</th>
                                        <th className="participant-profile-details-special-case-sign">:</th>
                                        <td className="participant-profile-details-special-case-info">{getSpecialCaseDescription()}</td>
                                    </tr>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                )}
            </div>
            {!isLecturer && (
            <>
            <div className="participant-profile-sub-section" id="participant-profile-attendance-section">
                <h1 className="participant-profile-header">Attendance <p className="participant-profile-academic-percentage">({participantData.attendancePercentage}%)</p></h1>
                <div className="participant-profile-table-section">
                    <table className="participant-profile-table">
                        <tr>
                            <th className="participant-profile-table-header" id="participant-profile-attendance-table-week">Week</th>
                            <th className="participant-profile-table-header" id="participant-profile-attendance-table-date">Date</th>
                            <th className="participant-profile-table-header" id="participant-profile-attendance-table-topic">Topic</th>
                            <th className="participant-profile-table-header" id="participant-profile-attendance-table-time">Time</th>
                            <th className="participant-profile-table-header" id="participant-profile-attendance-table-attendance">Attendance</th>
                        </tr>
                    {participantData.attendanceData && participantData.attendanceData.length > 0 ? (
                        participantData.attendanceData.map((attendance, index) => {
                            const status = attendance.attendance_status?.toLowerCase();
                            let backgroundColor, color;
                            
                            if (status === 'present') {
                                backgroundColor = 'var(--system-green-bg)';
                                color = 'var(--system-green-font-color)';
                            } else if (status === 'late') {
                                backgroundColor = 'var(--system-orange-bg)';
                                color = 'var(--system-orange-font-color)';
                            } else {
                                backgroundColor = 'var(--system-red-bg)';
                                color = 'var(--system-red-font-color)';
                            }
                            
                            return (
                                <tr key={index}>
                                    <td className="participant-profile-table-info">{`Week ${index + 1}`}</td>
                                    <td className="participant-profile-table-info">{attendance.class_date || 'N/A'}</td>
                                    <td className="participant-profile-table-info">{attendance.class_topic || 'N/A'}</td>
                                    <td className="participant-profile-table-info">{attendance.class_time || 'N/A'}</td>
                                    <td className="participant-profile-table-info" 
                                        style={{
                                            backgroundColor: backgroundColor,
                                            color: color,
                                            fontWeight: '700'
                                        }}>
                                        {attendance.attendance_status || 'N/A'}
                                    </td>
                                </tr>
                            );
                        })
                    ) : (
                        <tr>
                            <td colSpan="5" className="participant-profile-table-info">No attendance data available</td>
                        </tr>
                    )}
                    </table>
                </div>
            </div>
            <div className="participant-profile-sub-section" id="participant-profile-grades-section">
                <h1 className="participant-profile-header">Grades <p className="participant-profile-academic-percentage">({participantData.assessmentPercentage}%, Grade {participantData.assessmentGrade})</p></h1>
                <div className="participant-profile-grades-performance-section">
                    <div className="participant-profile-table-section">
                        <table className="participant-profile-table">
                            <tr>
                                <th className="participant-profile-table-header" id="participant-profile-attendance-table-assessments">Assessments</th>
                                <th className="participant-profile-table-header" id="participant-profile-attendance-table-grades">Grades</th>
                            </tr>
                        {participantData.assessmentData && participantData.assessmentData.length > 0 ? (
                            participantData.assessmentData.map((assessment, index) => (
                            <tr key={index}>
                                <td className="participant-profile-table-info">{assessment.assessment_title || `Assessment ${index + 1}`}</td>
                                <td className="participant-profile-table-info"
                                    style={{
                                        backgroundColor: assessment.student_assessment_marks && parseFloat(assessment.student_assessment_marks) >= 50
                                            ? 'var(--system-green-bg)'
                                            : 'var(--system-red-bg)',
                                        color: assessment.student_assessment_marks && parseFloat(assessment.student_assessment_marks) >= 50
                                            ? 'var(--system-green-font-color)'
                                            : 'var(--system-red-font-color)',
                                        fontWeight: '700'
                                    }}>
                                    {assessment.student_assessment_marks ? calculateGradeFromPercentage(parseFloat(assessment.student_assessment_marks)) : 'N/A'}
                                </td>
                            </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="2" className="participant-profile-table-info">No assessment data available</td>
                            </tr>
                        )}
                        </table>
                    </div>
                    <div className="participant-profile-grade-percentage-section">
                        <div className="participant-profile-grade-average-grade-container">
                            <div id="participant-profile-grade-average-grade-first-row">
                                <div id="participant-profile-grade-average-grade-first-row-content">
                                    <p className="participant-profile-grade-average-grade-header">Average grade</p>
                                    <p className="participant-profile-grade-average-grade-value">{participantData.assessmentGrade}</p>
                                </div>
                                
                            </div>
                            <div id="participant-profile-grade-average-grade-second-row" style={{
                                backgroundColor: participantData.assessmentPercentage >= 50 
                                    ? 'var(--system-green-bg)' 
                                    : 'var(--system-red-bg)'
                            }}>
                                <svg className="participant-profile-grade-average-grade-percentage-bar" xmlns="http://www.w3.org/2000/svg" width="151" height="5" viewBox="0 0 151 5" fill="none">
                                    <path d={`M0.5 0.133514H${Math.max(4.5, (participantData.assessmentPercentage / 100) * 148.5)}C${Math.max(5.605, ((participantData.assessmentPercentage / 100) * 148.5) + 1.105)} 0.133514 ${Math.max(6.5, ((participantData.assessmentPercentage / 100) * 148.5) + 2)} 1.02894 ${Math.max(6.5, ((participantData.assessmentPercentage / 100) * 148.5) + 2)} 2.13351C${Math.max(6.5, ((participantData.assessmentPercentage / 100) * 148.5) + 2)} 3.23808 ${Math.max(5.605, ((participantData.assessmentPercentage / 100) * 148.5) + 1.105)} 4.13351 ${Math.max(4.5, (participantData.assessmentPercentage / 100) * 148.5)} 4.13351H4.5C2.29086 4.13351 0.5 2.34265 0.5 0.133514Z`} fill={participantData.assessmentPercentage >= 50 ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)'}/>
                                </svg>
                                <div className="participant-profile-grade-average-grade-percentage-container">
                                    <p className="participant-profile-grade-average-grade-percentage" style={{
                                color: participantData.assessmentPercentage >= 50 
                                    ? 'var(--system-green-font-color)' 
                                    : 'var(--system-red-font-color)'
                            }}>% of Average grade :   {participantData.assessmentPercentage}%</p>
                                </div>
                            </div>
                        </div>
                        <div className="participant-profile-grade-monthly-overall-attendance-container">
                            <p id="participant-profile-grade-monthly-overall-attendance-header">{participantData.user_full_name}'s Grades across Assessments (%) </p>
                            <div className="participant-profile-grade-monthly-overall-attendance-line-chart">
                                <PerformanceTrendsAcrossAssessments assessmentData={participantData.assessmentData}/>
                            </div>
                        </div>
                    </div>
                </div>
                
            </div>
            </>
            )}
        </div>
        
    </>
    );
}