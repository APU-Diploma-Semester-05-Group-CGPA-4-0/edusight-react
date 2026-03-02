// import '../../../assets/css/shared/courses/courses.css';
// import courses_image from '../../../assets/png/courses/courses.png';
// import { NewCourse, DropdownData, NewCourseSubmit, useCourses } from '../../../scripts/pages/shared/courses';
// import Select from 'react-select';

// export default function Courses({ role }) {
//     console.log('Shared Courses loaded');

//     // Use the custom hook to get course data and functions
//     const {
//         loading,
//         error,
//         expandedSections,
//         categorizedCourses,
//         toggleSection,
//         handleCourseClick,
//         formatProgrammeLevel,
//         refreshCourses
//     } = useCourses(role);
    
//     // Form overlay states
//     const { showOverlay, openOverlay, closeOverlay, formData, setFormData, handleChange, selectedProgramme, setSelectedProgramme } = NewCourse();

//     const { coursesOptions, lecturersOptions, intakesOptions, programmesOptions } = DropdownData('D002', formData.course_code);

//     // const storedUser = JSON.parse(localStorage.getItem('loggedInUser'));
//     // const departmentId = storedUser?.user_department ?? '';
//     // const { lecturersOptions, intakesOptions, programmesOptions } = DropdownData(departmentId);
    
//     const intakeOptionsFiltered = intakesOptions
//         .filter(intake => intake.programme_id === selectedProgramme)
//         .map(intake => ({
//             value: intake.id,
//             label: intake.label
//         }));
//     const handleSubmit = NewCourseSubmit(formData, closeOverlay, setFormData);

//     // Helper function to get course image
//     const getCourseImage = (runningCourseCoverImg) => {
//         return runningCourseCoverImg || courses_image;
//     };

//     // Helper function to format course code display
//     const formatCourseDisplay = (course) => {
//         const programmeLevel = formatProgrammeLevel(
//             course?.COURSE_T?.PROGRAMME_T?.programme_level
//         );
//         return `${programmeLevel} | ${course?.course_code}`;
//     };


//     // Helper function to determine compliance status
//     const getComplianceStatus = (programmeStatus) => {
//         return programmeStatus === 'compliant' ? 'compliant' : 'non-compliant';
//     };

//     // Render course item
//     const renderCourseItem = (course) => {
//         const complianceStatus = getComplianceStatus(course.running_course_status);
//         const isNonCompliant = complianceStatus === 'non-compliant';
//         return (
//             <div 
//                 key={course.courseCode}
//                 className="course-item" 
//                 id="courses-ongoing-item" 
//                 onClick={() => handleCourseClick(course.courseCode, course.intake_id)}
//             >
//                 {/* Show non-compliant indicator only for academic coordinators and non-compliant courses */}
//                 {role === 'academic-coordinator' && isNonCompliant && (
//                     <div className="course-non-compliant-container">
//                         <div className="course-non-compliant-content">
//                             <svg className="course-non-compliant-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
//                                 <path d="M8 15C11.866 15 15 11.866 15 8C15 4.13401 11.866 1 8 1C4.13401 1 1 4.13401 1 8C1 11.866 4.13401 15 8 15Z" strokeLinecap="round" strokeLinejoin="round"/>
//                                 <path d="M8 11.4844H8.00778V11.4922H8V11.4844Z" strokeLinejoin="round"/>
//                                 <path d="M8 9.50651V4.83984" strokeLinecap="round" strokeLinejoin="round"/>
//                             </svg>
//                             <p className="course-non-compliant-text">Non-Compliant</p>
//                         </div>
//                     </div>
//                 )}
                
//                 <img 
//                     className="course-image" 
//                     src={getCourseImage(course.runningCourseCoverImg)} 
//                     alt="course-image" 
//                     onError={(e) => {
//                         e.target.src = courses_image; // Fallback to default image if URL fails
//                     }}
//                 />
                
//                 <div className="course-info-section">
//                     <div className="course-info">
//                         <p className="course-name">{course.courseName}</p>
//                         <p className="course-intake">{formatCourseDisplay(course)}</p>
//                     </div>
//                 </div>  
//             </div>
//         );
//     };

//     // Loading state
//     if (loading) {
//         return (
//             <div className='courses-main-content'>
//                 <div className="loading-container">
//                     <p>Loading courses...</p>
//                 </div>
//             </div>
//         );
//     }

//     // Error state
//     if (error) {
//         return (
//             <div className='courses-main-content'>
//                 <div className="error-container">
//                     <p>Error loading courses: {error}</p>
//                     <button onClick={refreshCourses} className="retry-button">
//                         Retry
//                     </button>
//                 </div>
//             </div>
//         );
//     }

//     // Loading state
//     if (loading) {
//         return (
//             <div className='courses-main-content'>
//                 <div className="loading-container">
//                     <p>Loading courses...</p>
//                 </div>
//             </div>
//         );
//     }

//     // Error state
//     if (error) {
//         return (
//             <div className='courses-main-content'>
//                 <div className="error-container">
//                     <p>Error loading courses: {error}</p>
//                     <button onClick={refreshCourses} className="retry-button">
//                         Retry
//                     </button>
//                 </div>
//             </div>
//         );
//     }


//     return (
//         <div className='courses-main-content'>
//             <div className="all-courses-container">
//                 {/* Ongoing Courses Section */}
//                 <div className="courses-section" id="courses-ongoing">
//                     <div className="courses-header" id="courses-ongoing-header" onClick={() => toggleSection('ongoing')}>
//                         <svg className="courses-header-down-arrow" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" style={{transform: expandedSections.ongoing ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.3s ease'}}>
//                             <path fillRule="evenodd" clipRule="evenodd" d="M11.2924 16.7072C11.48 16.8947 11.7343 17 11.9994 17C12.2646 17 12.5189 16.8947 12.7064 16.7072L20.7064 8.70721C20.8886 8.51861 20.9894 8.26601 20.9871 8.00381C20.9848 7.74162 20.8797 7.4908 20.6942 7.3054C20.5088 7.11999 20.258 7.01482 19.9958 7.01254C19.7336 7.01026 19.481 7.11105 19.2924 7.29321L11.9994 14.5862L4.70643 7.29321C4.51783 7.11105 4.26523 7.01026 4.00303 7.01254C3.74083 7.01482 3.49002 7.11999 3.30461 7.3054C3.1192 7.4908 3.01403 7.74162 3.01176 8.00381C3.00948 8.26601 3.11027 8.51861 3.29243 8.70721L11.2924 16.7072Z"/>
//                         </svg>
//                         <p className="courses-header-title">Ongoing</p>
//                     </div>
//                     {expandedSections.ongoing && (
//                         <div className="course-list" id="courses-ongoing-list">
//                             {categorizedCourses.ongoing.length > 0 ? (
//                                 categorizedCourses.ongoing.map(course => renderCourseItem(course))
//                             ) : (
//                                 <div className="courses-no-course-data">
//                                     <p>No ongoing courses found</p>
//                                 </div>
//                             )}
//                         </div>
//                     )}
//                 </div>

//                 {/* Future Courses Section */}
//                 <div className="courses-section" id="courses-future">
//                     <div className="courses-header" id="courses-future-header" onClick={() => toggleSection('future')}>
//                         <svg className="courses-header-down-arrow" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" style={{transform: expandedSections.future ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.3s ease'}}>
//                             <path fillRule="evenodd" clipRule="evenodd" d="M11.2924 16.7072C11.48 16.8947 11.7343 17 11.9994 17C12.2646 17 12.5189 16.8947 12.7064 16.7072L20.7064 8.70721C20.8886 8.51861 20.9894 8.26601 20.9871 8.00381C20.9848 7.74162 20.8797 7.4908 20.6942 7.3054C20.5088 7.11999 20.258 7.01482 19.9958 7.01254C19.7336 7.01026 19.481 7.11105 19.2924 7.29321L11.9994 14.5862L4.70643 7.29321C4.51783 7.11105 4.26523 7.01026 4.00303 7.01254C3.74083 7.01482 3.49002 7.11999 3.30461 7.3054C3.1192 7.4908 3.01403 7.74162 3.01176 8.00381C3.00948 8.26601 3.11027 8.51861 3.29243 8.70721L11.2924 16.7072Z"/>
//                         </svg>
//                         <p className="courses-header-title">Future</p>
//                     </div>
//                     {expandedSections.future && (
//                         <div className="course-list" id="courses-future-list">
//                             {categorizedCourses.future.length > 0 ? (
//                                 categorizedCourses.future.map(course => renderCourseItem(course))
//                             ) : (
//                                 <div className="courses-no-course-data">
//                                     <p>No future courses found</p>
//                                 </div>
//                             )}
//                         </div>
//                     )}
//                 </div>

//                 {/* Past Courses Section */}
//                 <div className="courses-section" id="courses-past">
//                     <div className="courses-header" id="courses-past-header" onClick={() => toggleSection('past')}>
//                         <svg className="courses-header-down-arrow" ma="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" style={{transform: expandedSections.past ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.3s ease'}}>
//                             <path fillRule="evenodd" clipRule="evenodd" d="M11.2924 16.7072C11.48 16.8947 11.7343 17 11.9994 17C12.2646 17 12.5189 16.8947 12.7064 16.7072L20.7064 8.70721C20.8886 8.51861 20.9894 8.26601 20.9871 8.00381C20.9848 7.74162 20.8797 7.4908 20.6942 7.3054C20.5088 7.11999 20.258 7.01482 19.9958 7.01254C19.7336 7.01026 19.481 7.11105 19.2924 7.29321L11.9994 14.5862L4.70643 7.29321C4.51783 7.11105 4.26523 7.01026 4.00303 7.01254C3.74083 7.01482 3.49002 7.11999 3.30461 7.3054C3.1192 7.4908 3.01403 7.74162 3.01176 8.00381C3.00948 8.26601 3.11027 8.51861 3.29243 8.70721L11.2924 16.7072Z"/>
//                         </svg>
//                         <p className="courses-header-title">Past</p>
//                     </div>
//                     {expandedSections.past && (
//                         <div className="course-list" id="courses-past-list">
//                             {categorizedCourses.past.length > 0 ? (
//                                 categorizedCourses.past.map(course => renderCourseItem(course))
//                             ) : (
//                                 <div className="courses-no-course-data">
//                                     <p>No past courses found</p>
//                                 </div>
//                             )}
//                         </div>
//                     )}
//                 </div>

//                 {/* Action buttons based on role */}
//                 {/* { role === 'lecturer' && (
//                     <Link to="/lecturer/courses-layout/course-layout">Click me</Link>
//                 )} */}

//                 { role === 'academic-coordinator' && (
//                     <>
//                         <button className="courses-create-course-button" onClick={openOverlay}>
//                             <svg className="courses-create-course-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
//                                 <path d="M11 13H5V11H11V5H13V11H19V13H13V19H11V13Z"/>
//                             </svg>
//                             <p className="courses-create-course-title">Create Course</p>
//                         </button>
//                         {/* <Link to="/academic-coordinator/courses-layout/course-layout">Click me</Link> */}
//                     </>
//                 )}

//                 {/* New Course Overlay */}
//                 {showOverlay && (
//                     <div id="overlay">
//                         <form className="form courses-create-course-pop-up" onSubmit={handleSubmit}>
//                             <p className="courses-create-course-header">New Course Creation Form</p>
//                             <div className="courses-content-container">
//                                 <div className="courses-content-input-container">
//                                     <div className="courses-input-container">
//                                         <label htmlFor="courses-content-code" className="courses-input-label required-label">
//                                             Course Code
//                                         </label>
//                                         <select
//                                             name='course_code'
//                                             className="courses-dropdown"
//                                             value={formData.course_code}
//                                             onChange={async (e) => {
//                                                 const selectedCode = e.target.value;
//                                                 const selectedCourse = coursesOptions.find(c => c.id === selectedCode);
//                                                 const courseDetails = await window.electronAPI.getRowById("COURSE_T", "course_code", selectedCode);
//                                                 setFormData(prev => ({
//                                                     ...prev,
//                                                     course_code: selectedCode,
//                                                     course_name: selectedCourse ? selectedCourse.name : '',
//                                                     course_year: courseDetails?.result?.course_year || courseDetails?.course_year || '',
//                                                     course_semester: courseDetails?.result?.course_semester || courseDetails?.course_semester || ''
//                                                 }));
//                                             }}
//                                             required
//                                         >
//                                             <option className="courses-dropdown-option" key="default" value="" disabled hidden>
//                                                 Select Course...
//                                             </option>
//                                             {coursesOptions.map((course) => (
//                                                 <option key={course.id} value={course.id}>
//                                                     {course.id}
//                                                 </option>
//                                             ))}
//                                         </select>
//                                         {/* <input type="text" name='course_code' value={formData.course_code} onChange={handleChange} className="courses-label-input" placeholder="Type..." required/> */}
//                                     </div>
//                                     <div className="courses-input-container">
//                                         <label htmlFor="courses-content-name" className="courses-input-label required-label">
//                                             Course Name
//                                         </label>
//                                         <input
//                                             type="text"
//                                             name='course_name'
//                                             value={formData.course_name}
//                                             onChange={handleChange}
//                                             className="courses-label-input"
//                                             placeholder="Type..."
//                                             readOnly
//                                             required
//                                         />
//                                         {/* <input type="text" name='course_name' value={formData.course_name} onChange={handleChange} className="courses-label-input" placeholder="Type..."required/> */}
//                                     </div>
//                                     <div className="courses-input-container">
//                                         <label htmlFor="courses-content-lecturer" className="courses-input-label required-label">
//                                             Lecturer
//                                         </label>
//                                         <select name="lecturer_number" className="courses-dropdown" value={formData.lecturer_number} onChange={handleChange} required>
//                                             <option className="courses-dropdown-option" key="default" value="" disabled hidden>Select Lecturer...</option>
//                                             {lecturersOptions.map((lecturer) => (
//                                                 <option key={lecturer.id} value={lecturer.id}>
//                                                     {lecturer.name}
//                                                 </option>
//                                             ))}
//                                         </select>
//                                     </div>
//                                     <div className="courses-input-two-col-container">
//                                         <div className="courses-input-container courses-input-two-col-section">
//                                             <label htmlFor="courses-content-programme" className="courses-input-label required-label">
//                                                 Programme
//                                             </label>
//                                             <select name="course_programme" className="courses-dropdown" value={selectedProgramme} onChange={(e) => {setSelectedProgramme(e.target.value); setFormData((prev) => ({...prev, programme_id: e.target.value,}));}} required>
//                                                 <option value="" disabled hidden>Select Programme...</option>
//                                                 {programmesOptions.map((prog) => (
//                                                     <option key={prog.id} value={prog.id}>
//                                                         {prog.id}
//                                                     </option>
//                                                 ))}
//                                             </select>
//                                         </div>
//                                         <div className="courses-input-container courses-input-two-col-section">
//                                             <label htmlFor="courses-content-intake" className="courses-input-label required-label">
//                                                 Intake
//                                             </label>
//                                             {/* <select name="intake_id" className="courses-dropdown" value={formData.intake_id} onChange={handleChange} required>
//                                                 <option className="courses-dropdown-option" value="" disabled hidden>Select Intake...</option>
//                                                 {intakesOptions
//                                                     .filter(intake => intake.programme_id === selectedProgramme)
//                                                     .map(intake => (
//                                                         <option key={intake.id} value={intake.id}>
//                                                         {intake.label}
//                                                         </option>
//                                                     ))
//                                                 }
//                                             </select> */}
//                                             <Select
//                                                 isMulti
//                                                 name="intake_id"
//                                                 className="courses-dropdown select-scroll"
//                                                 classNamePrefix="select"
//                                                 options={intakeOptionsFiltered}
//                                                 value={intakeOptionsFiltered.filter(opt => formData.intake_id.includes(opt.value))}
//                                                 onChange={(selectedOptions) => {
//                                                 const selectedIds = selectedOptions.map(option => option.value);
//                                                 setFormData(prev => ({
//                                                     ...prev,
//                                                     intake_id: selectedIds
//                                                 }));
//                                                 }}
//                                                 placeholder="Select Intake..."
//                                             />
//                                         </div>
//                                     </div>
//                                     <div className="courses-input-two-col-container">
//                                         {/* <div className="courses-input-container courses-input-two-col-section">
//                                             <label htmlFor="courses-content-semester" className="courses-input-label required-label">
//                                                 Semester
//                                             </label>
//                                             <select name="course_semester" className="courses-dropdown" value={formData.course_semester} onChange={handleChange} required>
//                                                 <option className="courses-dropdown-option" value="" disabled hidden>Select Semester...</option>
//                                                 <option className="courses-dropdown-option" value="1">Semester 1</option>
//                                                 <option className="courses-dropdown-option" value="2">Semester 2</option>
//                                                 <option className="courses-dropdown-option" value="3">Semester 3</option>
//                                             </select>
//                                         </div> */}
//                                         <div className="courses-input-container courses-input-two-col-section">
//                                             <label htmlFor="courses-content-semester" className="courses-input-label required-label">
//                                                 Semester
//                                             </label>
//                                             <input
//                                                 type="text"
//                                                 name="course_semester"
//                                                 value={formData.course_semester ? `Semester ${formData.course_semester}` : ''}
//                                                 className="courses-label-input"
//                                                 placeholder="Select Semester..."
//                                                 readOnly
//                                                 required
//                                             />
//                                         </div>
//                                         {/* <div className="courses-input-container courses-input-two-col-section">
//                                             <label htmlFor="courses-content-year" className="courses-input-label required-label">
//                                                 Year
//                                             </label>
//                                             <select name="course_year" className="courses-dropdown" value={formData.course_year} onChange={handleChange} required>
//                                                 <option className="courses-dropdown-option" value="" disabled hidden>Select Year...</option>
//                                                 <option className="courses-dropdown-option" value="1">Year 1</option>
//                                                 <option className="courses-dropdown-option" value="2">Year 2</option>
//                                                 <option className="courses-dropdown-option" value="3">Year 3</option>
//                                                 <option className="courses-dropdown-option" value="4">Year 4</option>
//                                             </select>
//                                         </div> */}
//                                         <div className="courses-input-container courses-input-two-col-section">
//                                             <label htmlFor="courses-content-year" className="courses-input-label required-label">
//                                                 Year
//                                             </label>
//                                             <input
//                                                 type="text"
//                                                 name="course_year"
//                                                 value={formData.course_year ? `Year ${formData.course_year}` : ''}
//                                                 className="courses-label-input"
//                                                 placeholder="Select Year..."
//                                                 readOnly
//                                                 required
//                                             />
//                                         </div>
//                                     </div>
//                                     <div className="courses-input-two-col-container">
//                                         <div className="courses-input-container courses-input-two-col-section">
//                                             <label htmlFor="courses-content-start-date" className="courses-input-label required-label">
//                                                 Start Date
//                                             </label>
//                                             <input type="date" name="course_start_date" className="courses-label-input" min={new Date().toISOString().split("T")[0]} value={formData.course_start_date} onChange={handleChange} required></input>
//                                         </div>
//                                         <div className="courses-input-container courses-input-two-col-section">
//                                             <label htmlFor="courses-content-end-date" className="courses-input-label required-label">
//                                                 End Date
//                                             </label>
//                                             <input type="date" name="course_end_date" className="courses-label-input" min={new Date().toISOString().split("T")[0]} value={formData.course_end_date} onChange={handleChange} required disabled></input>
//                                         </div>
//                                     </div>
//                                     <div className="courses-input-container">
//                                         <label htmlFor="courses-content-description" className="courses-input-label">
//                                             Course Description
//                                         </label>
//                                         <textarea name='course_description' value={formData.course_description} onChange={handleChange} className="courses-label-input" id="courses-label-input-description" placeholder="Type..." rows={4}></textarea>
//                                     </div>
//                                 </div>
//                                 <div className="courses-content-action-button-container">
//                                     <button className="courses-content-action-button" onClick={closeOverlay}>Cancel</button>
//                                     <button className="courses-content-action-button" type="submit">Create</button>
//                                 </div>
//                             </div>
                            
//                         </form>
//                     </div>
                    
//                 )}
//                 </div>
//             </div>
//         );
//     }
import '../../../assets/css/shared/courses/courses.css';
import courses_image from '../../../assets/png/courses/courses.png';
import { NewCourse, DropdownData, NewCourseSubmit, useCourses } from '../../../scripts/pages/shared/courses';

export default function Courses({ role }) {
    console.log('Shared Courses loaded');

    const {
        loading,
        error,
        expandedSections,
        categorizedCourses,
        toggleSection,
        handleCourseClick,
        formatProgrammeLevel,
        refreshCourses
    } = useCourses(role);
    
    const { showOverlay, openOverlay, closeOverlay, formData, setFormData, handleChange, selectedProgramme, setSelectedProgramme } = NewCourse();

    const { coursesOptions, lecturersOptions, intakesOptions, programmesOptions } = DropdownData(formData.course_code);
    
    const intakeOptionsFiltered = intakesOptions
        .filter(intake => intake.programme_id === selectedProgramme)
        .map(intake => ({
            value: intake.id,
            label: intake.label
        }));
        
    const handleSubmit = NewCourseSubmit(formData, closeOverlay, setFormData, refreshCourses);

    const getCourseImage = (runningCourseCoverImg) => {
        return runningCourseCoverImg || courses_image;
    };

    const formatCourseDisplay = (course) => {
        const programmeLevel = formatProgrammeLevel(course?.programme_level || 'unknown');
        return `${programmeLevel} | ${course?.courseCode}`;
    };

    const getComplianceStatus = (programmeStatus) => {
        return programmeStatus === 'compliant' ? 'compliant' : 'non-compliant';
    };

    const renderCourseItem = (course) => {
        const complianceStatus = getComplianceStatus(course.runningCourseStatus);
        const isNonCompliant = complianceStatus === 'non-compliant';
        
        return (
            <div 
                key={course.running_course_id}
                className="course-item" 
                id="courses-ongoing-item" 
                onClick={() => handleCourseClick(course.running_course_id)}
            >
                {role === 'academic-coordinator' && isNonCompliant && (
                    <div className="course-non-compliant-container">
                        <div className="course-non-compliant-content">
                            <svg className="course-non-compliant-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M8 15C11.866 15 15 11.866 15 8C15 4.13401 11.866 1 8 1C4.13401 1 1 4.13401 1 8C1 11.866 4.13401 15 8 15Z" strokeLinecap="round" strokeLinejoin="round"/>
                                <path d="M8 11.4844H8.00778V11.4922H8V11.4844Z" strokeLinejoin="round"/>
                                <path d="M8 9.50651V4.83984" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                            <p className="course-non-compliant-text">Non-Compliant</p>
                        </div>
                    </div>
                )}
                
                <img 
                    className="course-image" 
                    src={getCourseImage(course.runningCourseCoverImg)} 
                    alt="course-image" 
                    onError={(e) => {
                        e.target.src = courses_image;
                    }}
                />
                
                <div className="course-info-section">
                    <div className="course-info">
                        <p className="course-name">{course.courseName}</p>
                        <p className="course-intake">{formatCourseDisplay(course)}</p>
                    </div>
                </div>  
            </div>
        );
    };

    if (loading) {
        return (
            <div className='courses-main-content'>
                <div className="loading-container">
                    <p>Loading courses...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className='courses-main-content'>
                <div className="error-container">
                    <p>Error loading courses: {error}</p>
                    <button onClick={refreshCourses} className="retry-button">
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className='courses-main-content'>
            <div className="all-courses-container">
                {/* Ongoing Courses Section */}
                <div className="courses-section" id="courses-ongoing">
                    <div className="courses-header" id="courses-ongoing-header" onClick={() => toggleSection('ongoing')}>
                        <svg className="courses-header-down-arrow" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" style={{transform: expandedSections.ongoing ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.3s ease'}}>
                            <path fillRule="evenodd" clipRule="evenodd" d="M11.2924 16.7072C11.48 16.8947 11.7343 17 11.9994 17C12.2646 17 12.5189 16.8947 12.7064 16.7072L20.7064 8.70721C20.8886 8.51861 20.9894 8.26601 20.9871 8.00381C20.9848 7.74162 20.8797 7.4908 20.6942 7.3054C20.5088 7.11999 20.258 7.01482 19.9958 7.01254C19.7336 7.01026 19.481 7.11105 19.2924 7.29321L11.9994 14.5862L4.70643 7.29321C4.51783 7.11105 4.26523 7.01026 4.00303 7.01254C3.74083 7.01482 3.49002 7.11999 3.30461 7.3054C3.1192 7.4908 3.01403 7.74162 3.01176 8.00381C3.00948 8.26601 3.11027 8.51861 3.29243 8.70721L11.2924 16.7072Z"/>
                        </svg>
                        <p className="courses-header-title">Ongoing</p>
                    </div>
                    {expandedSections.ongoing && (
                        <div className="course-list" id="courses-ongoing-list">
                            {categorizedCourses.ongoing.length > 0 ? (
                                categorizedCourses.ongoing.map(course => renderCourseItem(course))
                            ) : (
                                <div className="courses-no-course-data">
                                    <p>No ongoing courses found</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Future Courses Section */}
                <div className="courses-section" id="courses-future">
                    <div className="courses-header" id="courses-future-header" onClick={() => toggleSection('future')}>
                        <svg className="courses-header-down-arrow" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" style={{transform: expandedSections.future ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.3s ease'}}>
                            <path fillRule="evenodd" clipRule="evenodd" d="M11.2924 16.7072C11.48 16.8947 11.7343 17 11.9994 17C12.2646 17 12.5189 16.8947 12.7064 16.7072L20.7064 8.70721C20.8886 8.51861 20.9894 8.26601 20.9871 8.00381C20.9848 7.74162 20.8797 7.4908 20.6942 7.3054C20.5088 7.11999 20.258 7.01482 19.9958 7.01254C19.7336 7.01026 19.481 7.11105 19.2924 7.29321L11.9994 14.5862L4.70643 7.29321C4.51783 7.11105 4.26523 7.01026 4.00303 7.01254C3.74083 7.01482 3.49002 7.11999 3.30461 7.3054C3.1192 7.4908 3.01403 7.74162 3.01176 8.00381C3.00948 8.26601 3.11027 8.51861 3.29243 8.70721L11.2924 16.7072Z"/>
                        </svg>
                        <p className="courses-header-title">Future</p>
                    </div>
                    {expandedSections.future && (
                        <div className="course-list" id="courses-future-list">
                            {categorizedCourses.future.length > 0 ? (
                                categorizedCourses.future.map(course => renderCourseItem(course))
                            ) : (
                                <div className="courses-no-course-data">
                                    <p>No future courses found</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Past Courses Section */}
                <div className="courses-section" id="courses-past">
                    <div className="courses-header" id="courses-past-header" onClick={() => toggleSection('past')}>
                        <svg className="courses-header-down-arrow" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" style={{transform: expandedSections.past ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.3s ease'}}>
                            <path fillRule="evenodd" clipRule="evenodd" d="M11.2924 16.7072C11.48 16.8947 11.7343 17 11.9994 17C12.2646 17 12.5189 16.8947 12.7064 16.7072L20.7064 8.70721C20.8886 8.51861 20.9894 8.26601 20.9871 8.00381C20.9848 7.74162 20.8797 7.4908 20.6942 7.3054C20.5088 7.11999 20.258 7.01482 19.9958 7.01254C19.7336 7.01026 19.481 7.11105 19.2924 7.29321L11.9994 14.5862L4.70643 7.29321C4.51783 7.11105 4.26523 7.01026 4.00303 7.01254C3.74083 7.01482 3.49002 7.11999 3.30461 7.3054C3.1192 7.4908 3.01403 7.74162 3.01176 8.00381C3.00948 8.26601 3.11027 8.51861 3.29243 8.70721L11.2924 16.7072Z"/>
                        </svg>
                        <p className="courses-header-title">Past</p>
                    </div>
                    {expandedSections.past && (
                        <div className="course-list" id="courses-past-list">
                            {categorizedCourses.past.length > 0 ? (
                                categorizedCourses.past.map(course => renderCourseItem(course))
                            ) : (
                                <div className="courses-no-course-data">
                                    <p>No past courses found</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Action buttons based on role */}
                { role === 'academic-coordinator' && (
                    <>
                        <button className="courses-create-course-button" onClick={openOverlay}>
                            <svg className="courses-create-course-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                                <path d="M11 13H5V11H11V5H13V11H19V13H13V19H11V13Z"/>
                            </svg>
                            <p className="courses-create-course-title">Create Course</p>
                        </button>
                    </>
                )}

                {/* New Course Overlay */}
                {showOverlay && (
                    <div id="overlay">
                        <form className="form courses-create-course-pop-up" onSubmit={handleSubmit}>
                            <p className="courses-create-course-header">New Course Creation Form</p>
                            <div className="courses-content-container">
                                <div className="courses-content-input-container">
                                    <div className="courses-input-container">
                                        <label htmlFor="courses-content-code" className="courses-input-label required-label">
                                            Course Code
                                        </label>
                                        <select
                                            name='course_code'
                                            className="courses-dropdown"
                                            value={formData.course_code}
                                            onChange={async (e) => {
                                                const selectedCode = e.target.value;
                                                const selectedCourse = coursesOptions.find(c => c.id === selectedCode);
                                                const courseDetails = await window.electronAPI.getRowById("COURSE_T", "course_code", selectedCode);
                                                
                                                // Set the programme automatically based on the selected course
                                                const courseProgrammeId = selectedCourse?.programme_id || courseDetails?.result?.programme_id || courseDetails?.programme_id || '';
                                                
                                                setFormData(prev => ({
                                                    ...prev,
                                                    course_code: selectedCode,
                                                    course_name: selectedCourse ? selectedCourse.name : '',
                                                    course_year: courseDetails?.result?.course_year || courseDetails?.course_year || '',
                                                    course_semester: courseDetails?.result?.course_semester || courseDetails?.course_semester || '',
                                                    programme_id: courseProgrammeId, // Auto-set the programme
                                                    intake_id: '' // Reset intake selection when course changes
                                                }));
                                                
                                                // Set the selected programme state
                                                setSelectedProgramme(courseProgrammeId);
                                            }}
                                            required
                                        >
                                            <option className="courses-dropdown-option" key="default" value="" disabled hidden>
                                                Select Course...
                                            </option>
                                            {coursesOptions.map((course) => (
                                                <option key={course.id} value={course.id}>
                                                    {course.id}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    
                                    <div className="courses-input-container">
                                        <label htmlFor="courses-content-name" className="courses-input-label required-label">
                                            Course Name
                                        </label>
                                        <input
                                            type="text"
                                            name='course_name'
                                            value={formData.course_name}
                                            onChange={handleChange}
                                            className="courses-label-input"
                                            placeholder="Type..."
                                            readOnly
                                            required
                                        />
                                    </div>
                                    
                                    <div className="courses-input-container">
                                        <label htmlFor="courses-content-lecturer" className="courses-input-label required-label">
                                            Lecturer
                                        </label>
                                        <select name="lecturer_number" className="courses-dropdown" value={formData.lecturer_number} onChange={handleChange} required>
                                            <option className="courses-dropdown-option" key="default" value="" disabled hidden>Select Lecturer...</option>
                                            {lecturersOptions.map((lecturer) => (
                                                <option key={lecturer.id} value={lecturer.id}>
                                                    {lecturer.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    
                                    <div className="courses-input-two-col-container">
                                        <div className="courses-input-container courses-input-two-col-section">
                                            <label htmlFor="courses-content-programme" className="courses-input-label required-label">
                                                Programme
                                            </label>
                                            <select 
                                                name="course_programme" 
                                                className="courses-dropdown" 
                                                value={selectedProgramme} 
                                                onChange={(e) => {
                                                    setSelectedProgramme(e.target.value); 
                                                    setFormData((prev) => ({
                                                        ...prev, 
                                                        programme_id: e.target.value,
                                                        intake_id: '' // Reset intake when programme changes
                                                    }));
                                                }} 
                                                required
                                                disabled={formData.course_code !== ''} // Disable when course is selected
                                            >
                                                <option value="" disabled hidden>
                                                    {formData.course_code ? 'Programme auto-selected' : 'Select Programme...'}
                                                </option>
                                                {programmesOptions.map((prog) => (
                                                    <option key={prog.id} value={prog.id}>
                                                        {prog.id}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        
                                        <div className="courses-input-container courses-input-two-col-section">
                                            <label htmlFor="courses-content-intake" className="courses-input-label required-label">
                                                Intake
                                            </label>
                                            <select 
                                                name="intake_id" 
                                                className="courses-dropdown" 
                                                value={formData.intake_id} 
                                                onChange={handleChange} 
                                                required
                                            >
                                                <option value="" disabled hidden>Select Intake...</option>
                                                {intakeOptionsFiltered.map((intake) => (
                                                    <option key={intake.value} value={intake.value}>
                                                        {intake.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                    
                                    <div className="courses-input-two-col-container">
                                        <div className="courses-input-container courses-input-two-col-section">
                                            <label htmlFor="courses-content-semester" className="courses-input-label required-label">
                                                Semester
                                            </label>
                                            <input
                                                type="text"
                                                name="course_semester"
                                                value={formData.course_semester ? `Semester ${formData.course_semester}` : ''}
                                                className="courses-label-input"
                                                placeholder="Select Semester..."
                                                readOnly
                                                required
                                            />
                                        </div>
                                        
                                        <div className="courses-input-container courses-input-two-col-section">
                                            <label htmlFor="courses-content-year" className="courses-input-label required-label">
                                                Year
                                            </label>
                                            <input
                                                type="text"
                                                name="course_year"
                                                value={formData.course_year ? `Year ${formData.course_year}` : ''}
                                                className="courses-label-input"
                                                placeholder="Select Year..."
                                                readOnly
                                                required
                                            />
                                        </div>
                                    </div>
                                    
                                    <div className="courses-input-two-col-container">
                                        <div className="courses-input-container courses-input-two-col-section">
                                            <label htmlFor="courses-content-start-date" className="courses-input-label required-label">
                                                Start Date
                                            </label>
                                            <input type="date" name="course_start_date" className="courses-label-input" min={new Date().toISOString().split("T")[0]} value={formData.course_start_date} onChange={handleChange} required />
                                        </div>
                                        
                                        <div className="courses-input-container courses-input-two-col-section">
                                            <label htmlFor="courses-content-end-date" className="courses-input-label required-label">
                                                End Date
                                            </label>
                                            <input type="date" name="course_end_date" className="courses-label-input" min={new Date().toISOString().split("T")[0]} value={formData.course_end_date} onChange={handleChange} required disabled />
                                        </div>
                                    </div>
                                    
                                    <div className="courses-input-container">
                                        <label htmlFor="courses-content-description" className="courses-input-label">
                                            Course Description
                                        </label>
                                        <textarea name='course_description' value={formData.course_description} onChange={handleChange} className="courses-label-input" id="courses-label-input-description" placeholder="Type..." rows={4} />
                                    </div>
                                </div>
                                
                                <div className="courses-content-action-button-container">
                                    <button className="courses-content-action-button" onClick={closeOverlay}>Cancel</button>
                                    <button className="courses-content-action-button" type="submit">Create</button>
                                </div>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
}