import { searchStudentName, searchSpecialCase, insertSpecialCaseStudent, displayGeneralSpecialCaseStudent } from '../../../../backend/services/academic-coordinators/academic-coordinator-special-case-student';
import { useToast } from '../../shared/toast-notification/Toast-Notification';
import '../../../assets/css/academic-coordinator/special-case-students/special-case-students.css';
// import defaultProfile from '../../../assets/png/default_profile.png';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SpecialCaseStudent() {
    const [defaultProfile, setDefaultProfile] = useState('');
            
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

    const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');
    console.log('department id: ', userDepartment)
    const navigate = useNavigate();
    const navigateStudentProfile = (studentId) => {
        navigate(`/academic-coordinator/special-case-students-layout/special-case-student-profile/${studentId}`)
    }
    const { showToast } = useToast();

    // show/hide overlay
    const [showOverlay, setShowOverlay] = useState(false);
    const [studentId, setStudentNumber] = useState('');
    const [studentName, setStudentName] = useState('Student Name');
    const [caseType, setCaseType] = useState([]);
    const [caseID, setCaseID] = useState('');
    const [description, setDescription] = useState('');
    const [courseIntakeID, setIntakeID] = useState([]);
    const [specialCaseStudents, setSpecialCaseStudents] = useState(null);
    const [loading, setLoading] = useState(true);

    const openOverlay = () => {
        setShowOverlay(true);
    }

    const closeOverlay = () => {
        setShowOverlay(false);
    }

    async function fetchStudents() {
        setLoading(true);
        const result = await displayGeneralSpecialCaseStudent(userDepartment);
        if (result.success) {
            setSpecialCaseStudents(result.students || []);
            setIntakeID(result.intake || []);
        } else {
            setSpecialCaseStudents([]);
            setIntakeID([]);
            console.error(result.error);
        }
        setLoading(false);
    }

    useEffect(() => {
        fetchStudents();
    }, []);

    // fetch case id and student name when overlay is open
    useEffect(() => {
        if (showOverlay) {
            const fetchInitialData = async () => {
                // fetch special case id
                const response = await searchSpecialCase();
                console.log('special case type: ', response.result);
                if (response.success) {
                    setCaseType(response.result);
                } else {
                    console.error(response.error);
                }

                // fetch student name
                if (studentId.trim() !== '') {
                    handleFetchStudentName(studentId);
                }
            };
            fetchInitialData();
        }
    }, [showOverlay]);

    useEffect(() => {
        if (!showOverlay) return;
        const debounceTimer = setTimeout(() => {
            handleFetchStudentName(studentId);
        }, 500);

        return () => clearTimeout(debounceTimer);
    }, [studentId, showOverlay]);

    const handleFetchStudentName = async () => {
        if (studentId.trim() !== '') {
            const response = await searchStudentName(studentId);
            console.log('student name: ', response.result)

            if (response.success) {
                setStudentName(response.result);
            } else {
                setStudentName('Student not found');
            }
        } else {
            setStudentName('Student Name');
        }
    };

    // exit new special case student form
    const handleCancel = () => {
        setStudentNumber('');
        setStudentName('Student Name');
        setCaseID('');
        setDescription('');
        closeOverlay();
    };

    // save new special case student
    const handleSave = async () => {
        if (!studentId.trim()) {
            showToast('Please enter a student number', 'error');
            return;
        }

        if (studentName === 'Student not found' || studentName === 'Student Name') {
            showToast('Please enter a valid student number', 'error');
            return;
        }

        if (!caseType || caseType.length === 0) {
            showToast('Please select a case type', 'error');
            return;
        }

        if (!description.trim()) {
            showToast('Please enter a description', 'error');
            return;
        }

        const data = {
            student_number: studentId.toUpperCase(),
            case_type: caseID,
            description: description,
        };

        console.log('data passes: ', data)

        const response = await insertSpecialCaseStudent(data);
        if (response.success) {
            showToast('Saved successfully!');
            handleCancel();
            fetchStudents();
        } else if (response.errorType === 'DUPLICATE') {
            showToast(response.error, 'error');
        } else {
            console.error(response.error);
            showToast('Failed to save', 'error');
        }
    }

    // search and filter
    const [query, setQuery] = useState('');
    const [selectedIntake, fetchSelectedIntake] = useState('all-intake');
    let filteredStudents;

    console.log('query: ', query);

    if (query.trim() !== '') {
        console.log('filter by search')
        filteredStudents = (specialCaseStudents || []).filter(student =>
            student.user_full_name.toLowerCase().includes(query.toLowerCase()) ||
            student.student_intake_id.toLowerCase().includes(query.toLowerCase())
        );
    } else {
        console.log('filter by intake')
        filteredStudents = selectedIntake === 'all-intake'
            ? specialCaseStudents
            : specialCaseStudents.filter(student => student.student_intake_id === selectedIntake);
    }

    // display student list
    let content;
    if (loading) {
        content = <p>Loading...</p>;
    } else if (filteredStudents.length > 0) {
        content = filteredStudents.map((student) => (
            <div key={student.user_id} className="special-case-student-student" onClick={() => navigateStudentProfile(student.user_id)}>
                <span className="special-case-student-profile-image">
                    <img src={defaultProfile} alt="default-profile-img" />
                </span>
                <div className="special-case-student-student-info">
                    <p className="special-case-student-name-intake">{student.user_full_name} | {student.student_intake_id}</p>
                    <div className="special-case-student-flag">Flag :
                        {Array.from({ length: student.student_risk_flag_frequency || 0 }).map((_, index) => (
                            <svg key={index} xmlns="http://www.w3.org/2000/svg" width="20" height="22" viewBox="0 0 20 22" fill="none">
                                <path d="M18.6149 1.66192C17.1291 2.80817 15.7931 3.06766 14.5074 2.93002C13.1589 2.78674 11.8309 2.20797 10.3497 1.55587L10.2891 1.52879C8.87772 0.906024 7.31771 0.217821 5.67657 0.0429503C3.94971 -0.140946 2.168 0.241513 0.329143 1.66079C0.226589 1.73996 0.14365 1.84114 0.0866195 1.95667C0.0295894 2.0722 -3.30167e-05 2.19904 2.76157e-08 2.32756V21.1538C3.43906e-08 21.3783 0.0903058 21.5935 0.251051 21.7522C0.411797 21.9109 0.629814 22 0.857143 22C1.08447 22 1.30249 21.9109 1.46323 21.7522C1.62398 21.5935 1.71429 21.3783 1.71429 21.1538V15.585C3.06971 14.643 4.30171 14.4309 5.49257 14.5584C6.84114 14.7005 8.16914 15.2793 9.65029 15.9325L9.71086 15.9585C11.1223 16.5824 12.6823 17.2695 14.3234 17.4443C16.0503 17.6282 17.832 17.2458 19.6709 15.8265C19.7734 15.7473 19.8564 15.6461 19.9134 15.5306C19.9704 15.4151 20 15.2882 20 15.1597V2.32756C19.9998 2.16905 19.9546 2.01377 19.8693 1.87942C19.7841 1.74507 19.6624 1.63705 19.518 1.56768C19.3736 1.4983 19.2124 1.47035 19.0528 1.48701C18.8931 1.50367 18.7413 1.56428 18.6149 1.66192Z" fill="#C95656" />
                            </svg>
                        ))}
                    </div>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44" fill="none">
                    <path d="M18.3333 31.1654L27.5 21.9987L18.3333 12.832" stroke="#686868" stroke-width="1.66667" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
            </div>
        ));
    } else if (selectedIntake !== "all-intake") {
        content = <p className="special-case-student-empty-student-list">No special case students found for this intake.</p>;
    } else {
        content = <p className="special-case-student-empty-student-list">No special case students found for this course.</p>;
    }


    return (
        <>
            <div className="special-case-student-upper-content">
                <p className="special-case-student-title">Special Case Students</p>
                <div className="special-case-student-description">
                    A student is identified as a <strong>special case</strong> when they possess <strong>documented conditions</strong>
                    or circumstances—such as <strong>learning disabilities</strong>, <strong>medical issues</strong>, or <strong>personal hardships</strong>—that
                    may impact their academic performance or classroom participation. This designation ensures the student receives appropriate accommodations,
                    support, or flexibility to create a fair and inclusive learning environment. Ongoing consideration and collaboration between staff and support
                    services are essential to meet the student’s unique needs effectively.
                </div>
                <div className="special-case-student-search-section">
                    <div className="special-case-student-search-bar">
                        <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none">
                            <path d="M11.875 20C9.60417 20 7.6825 19.2133 6.11 17.64C4.5375 16.0667 3.75083 14.145 3.75 11.875C3.74917 9.605 4.53583 7.68333 6.11 6.11C7.68417 4.53667 9.60583 3.75 11.875 3.75C14.1442 3.75 16.0663 4.53667 17.6413 6.11C19.2163 7.68333 20.0025 9.605 20 11.875C20 12.7917 19.8542 13.6562 19.5625 14.4688C19.2708 15.2812 18.875 16 18.375 16.625L25.375 23.625C25.6042 23.8542 25.7188 24.1458 25.7188 24.5C25.7188 24.8542 25.6042 25.1458 25.375 25.375C25.1458 25.6042 24.8542 25.7188 24.5 25.7188C24.1458 25.7188 23.8542 25.6042 23.625 25.375L16.625 18.375C16 18.875 15.2813 19.2708 14.4688 19.5625C13.6563 19.8542 12.7917 20 11.875 20ZM11.875 17.5C13.4375 17.5 14.7658 16.9533 15.86 15.86C16.9542 14.7667 17.5008 13.4383 17.5 11.875C17.4992 10.3117 16.9525 8.98375 15.86 7.89125C14.7675 6.79875 13.4392 6.25167 11.875 6.25C10.3108 6.24833 8.98292 6.79542 7.89125 7.89125C6.79958 8.98708 6.2525 10.315 6.25 11.875C6.2475 13.435 6.79458 14.7633 7.89125 15.86C8.98792 16.9567 10.3158 17.5033 11.875 17.5Z" fill="black" />
                        </svg>
                        <input type="text" placeholder='Search...' value={query} onChange={(e) => setQuery(e.target.value)} />
                    </div>
                    <select className="special-case-student-filter" value={selectedIntake} onChange={(e) => fetchSelectedIntake(e.target.value)}>
                        <option value="all-intake">All Intake</option>
                        {Array.isArray(courseIntakeID) && courseIntakeID.map((id) => (
                            <option key={id} value={id}>{id}</option>
                        ))}
                    </select>
                    <button
                        className="special-case-student-add-new"
                        onClick={openOverlay}
                    >New Special Case Student</button>
                </div>
            </div>
            <div className="special-case-student-student-list">
                {content}
            </div>

            {/* New Special Case Student Overlay */}
            {showOverlay && (
                <div className="special-case-student-form-overlay">
                    <div className="special-case-student-new-form">
                        <p className="special-case-student-new-form-title">New Special Case From</p>
                        <div className="special-case-student-form-content">
                            <div className="special-case-student-form-content-box">
                                <div className="special-case-student-form-student-number">
                                    <p className="special-case-student-form-label">Student Number</p>
                                    <input type="text"
                                        name='special-case-student-student-number'
                                        className="special-case-student-form-input"
                                        placeholder='Type...'
                                        value={studentId}
                                        onChange={(e) => setStudentNumber(e.target.value)}
                                        onBlur={handleFetchStudentName}
                                    />
                                </div>
                                <div className="special-case-student-form-student-name">
                                    <p className="special-case-student-form-label">Student Name</p>
                                    <div className="special-case-student-form-input">{studentName}</div>
                                </div>
                                <div className="special-case-student-form-case-type">
                                    <p className="special-case-student-form-label">Case Type</p>
                                    <select name='special-case-student-case-type'
                                        className="special-case-student-form-input"
                                        value={caseID}
                                        onChange={(e) => setCaseID(e.target.value)}
                                    >
                                        <option value="">Select case type...</option>
                                        {caseType.map((caseItem) => (
                                            <option key={caseItem} value={caseItem}>
                                                {caseItem}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="special-case-student-form-description">
                                    <p className="special-case-student-form-label">Description</p>
                                    <textarea name="special-case-student-description"
                                        className="special-case-student-form-input"
                                        placeholder='Type...'
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                    ></textarea>
                                </div>
                            </div>
                            <div className="special-case-student-form-button">
                                <button
                                    className="special-case-student-form-cancel"
                                    onClick={handleCancel}>
                                    Cancel
                                </button>
                                <button
                                    className="special-case-student-form-save"
                                    onClick={handleSave}
                                >
                                    Save</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
