import { useState, useEffect } from 'react';
import { 
    PerformanceTrendsAcrossAssessments,
    PerformanceTrendsAcrossAssignments,
    GradeDistributionChart,
    DepartmentStudentPerformanceRatio } from '../../../frontend/scripts/pages/academic-coordinator/student-directory-overall-performance';
import { useToast } from '../../../frontend/views/shared/toast-notification/Toast-Notification';

export function DisplayOverallPerformance() {
    const { showToast } = useToast();
    const [ department, setDepartment ] = useState({ topStudents: [], topAtRiskStudents: [], highestAttendance: [], lowestAttendance: [] });
    const userDepartment = localStorage.getItem('userDepartment') || sessionStorage.getItem('userDepartment');

    const fetchDepartmentPerformanceData = async() => {
        const selectedDepartment = (await window.electronAPI.fetchAllRows("DEPARTMENT_T")).result.find(d => userDepartment.includes(d.department_id)).department_name;

        console.log('selected department: ', selectedDepartment);

        if (selectedDepartment) {
            const departmentProgrammes = (await window.electronAPI.fetchAllRows("PROGRAMME_T")).result.filter(d => userDepartment.includes(d.programme_department)).map(d => d.programme_id);
            const departmentIntakes = (await window.electronAPI.fetchAllRows("INTAKE_T")).result.filter(d => departmentProgrammes.includes(d.programme_id)).map(d => d.intake_id);
            const departmentStudents = (await window.electronAPI.fetchAllRows("USER_T")).result.filter(d => departmentIntakes.includes(d.student_intake_id));
            const departmentAtRiskStudents = departmentStudents.filter(student => student.student_status === 'at risk');
            const departmentSpecialCaseStudents = departmentStudents.filter(student => student.student_status === 'special case');

            const studentCourseFinalMarkTable = (await window.electronAPI.fetchAllRows("STUDENT_COURSE_FINAL_MARK_T")).result.filter(s => departmentStudents.map(d => d.user_id).includes(s.student_number));
            // join 'STUDENT_COURSE_FINAL_MARK_T' with student_name
            const markTableWithName = studentCourseFinalMarkTable.map(student => {
                const matchedStudent = departmentStudents.find(user => user.user_id === student.student_number);
                return {
                    ...student,
                    student_name: matchedStudent ? matchedStudent.user_full_name : ''
                }
            })

            const studentMarks = {}; // create an object to store students, total and count
            for (const user of markTableWithName) {
                const student = user.student_name;
                // studentMarks[key], if the student didn't exist in 'studentMarks', create the object (e.g. {"TP001": { total: 0, count: 0 }})
                if (!studentMarks[student]) {
                    studentMarks[student] = {total: 0, count: 0};
                }
                // if exist, continue with the operation
                studentMarks[student].total += user.student_final_marks;
                studentMarks[student].count += 1;
            }
            // create an array to store final result of the calculation
            const finalMarks = [];
            for (const student in studentMarks) {
                const total = studentMarks[student].total;
                const count = studentMarks[student].count;
                const average = (total / count).toFixed(2);

                finalMarks.push({
                    student_name: student,
                    final_marks: average
                });
            }
            const topStudents = finalMarks.sort((a, b) => b.final_marks - a.final_marks).slice(0, Math.min(5, finalMarks.length));
            const atRiskStudentTable = markTableWithName.filter(s => departmentAtRiskStudents.map(s => s.user_id).includes(s.student_number));

            const atRiskStudentMarks = {};
            for (const user of atRiskStudentTable) {
                const student = user.student_name;

                if (!atRiskStudentMarks[student]) {
                    atRiskStudentMarks[student] = {total: 0, count: 0};
                }

                atRiskStudentMarks[student].total += user.student_final_marks;
                atRiskStudentMarks[student].count += 1;
            }

            const atRiskfinalMarks = [];
            for (const student in atRiskStudentMarks) {
                const total = atRiskStudentMarks[student].total;
                const count = atRiskStudentMarks[student].count;
                const average = (total / count).toFixed(2);

                atRiskfinalMarks.push({
                    student_name: student,
                    final_marks: average
                });
            }
            const topAtRiskStudents = atRiskfinalMarks.sort((a, b) => a.final_marks - b.final_marks).slice(0, Math.min(5, atRiskfinalMarks.length));

            const departmentRunningcourse = (await window.electronAPI.fetchAllRows("RUNNING_COURSE_T")).result
                .filter(d => departmentIntakes.includes(d.intake_id)).map(d => d.running_course_id);
            const departmentCourseSchedule = (await window.electronAPI.fetchAllRows("INTAKE_COURSE_SCHEDULE_T")).result
                .filter(d => departmentRunningcourse.includes(d.running_course_id)).map(d => d.schedule_id);
            const departmentCourseClass = (await window.electronAPI.fetchAllRows("COURSE_CLASS_T")).result
                .filter(d => departmentCourseSchedule.includes(d.schedule_id)).filter(d => d.class_type === 'class').map(d => d.class_id);
            const departmentCourseClassAttendance = (await window.electronAPI.fetchAllRows("COURSE_CLASS_ATTENDANCE_T")).result.
                filter(d => departmentCourseClass.includes(d.course_class_id)).map(d => d.attendance_id);
            const departmentStudentAttendance = (await window.electronAPI.fetchAllRows("STUDENT_ATTENDANCE_T")).result
                .filter(d => departmentStudents.map(s => s.user_id).includes(d.student_number))
                .filter(d => departmentCourseClassAttendance.includes(d.attendance_id))
                .filter(d => d.attendance_status === 'present' || d.attendance_status === 'late');
            
            const attendanceTableWithName = departmentStudentAttendance.map(student => {
                const matchedStudent = departmentStudents.find(user => user.user_id === student.student_number);
                return {
                    ...student,
                    student_name: matchedStudent ? matchedStudent.user_full_name : ''
                }
            })            
            const studentAttendance = {};
            for (const attendance of attendanceTableWithName) {
                const student = attendance.student_name;

                if (!studentAttendance[student]) {
                    studentAttendance[student] = {count: 0};
                }

                studentAttendance[student].count += 1;
            }

            const finalAttendance = [];
            for (const student in studentAttendance) {
                const count = studentAttendance[student].count;
                const average = (count / attendanceTableWithName.length * 100).toFixed(2);

                finalAttendance.push({
                    student_name: student,
                    final_attendance: average
                });
            }
            const highestAttendance = finalAttendance.sort((a, b) => b.final_attendance - a.final_attendance).slice(0, Math.min(5, finalAttendance.length));
            const lowestAttendance = finalAttendance.sort((a, b) => a.final_attendance - b.final_attendance).slice(0, Math.min(5, finalAttendance.length));

            let sumMarks = 0, grade = '';
            studentCourseFinalMarkTable.map(d => {sumMarks += d.student_final_marks});
            const average = sumMarks / studentCourseFinalMarkTable.length;
            if (average >= 80 && average <= 100) {
                grade = 'A+';
            } else if (average >= 75 && average <= 79.99) {
                grade = 'A';
            } else if (average >= 70 && average <= 74.99) {
                grade = 'B+';
            } else if (average >= 65 && average <= 69.99) {
                grade = 'B';
            } else if (average >= 60 && average <= 64.99) {
                grade = 'C+';
            } else if (average >= 55 && average <= 59.99) {
                grade = 'C';
            } else if (average >= 50 && average <= 54.99) {
                grade = 'C-';
            } else if (average >= 40 && average <= 49.99) {
                grade = 'D';
            } else if (average >= 30 && average <= 39.99) {
                grade = 'F+';
            } else if (average >= 20 && average <= 29.99) {
                grade = 'F';
            } else if (average >= 0 && average <= 19.99) {
                grade = 'F-';
            }
            else {
                grade = 'N/A'
            }

            console.log('department at risk students: ', departmentAtRiskStudents);
            console.log('at risk student table: ', atRiskStudentTable);
            console.log('top at risk students: ', topAtRiskStudents);
            console.log('final attendance:', finalAttendance)

            const departmentData = {
                departmentName: selectedDepartment,
                totalStudent: departmentStudents.length,
                totalAtRisk: departmentAtRiskStudents.length,
                totalSpecialCase: departmentSpecialCaseStudents.length,
                topStudents: topStudents,
                topAtRiskStudents: topAtRiskStudents,
                highestAttendance: highestAttendance,
                lowestAttendance: lowestAttendance,
                averageGrade: average,
                grade: grade
            }
            setDepartment(departmentData);
        }

        
    }

    useEffect(() => {
        fetchDepartmentPerformanceData();
    }, []);

    const handleExport = async () => {
        console.log("department:", department);

        try {
            if (!department.departmentName) {
                showToast("No department data available to export", "warning");
                return;
            }

            const exportData = {
                ...department,
                generatedDate: (() => {
                        const d = new Date();
                        const dateStr = String(d.getDate()).padStart(2, '0') + '/' +
                                        String(d.getMonth() + 1).padStart(2, '0') + '/' +
                                        d.getFullYear();            
                        return `${dateStr}`;
                    })(),
                generatedTime: new Date().toLocaleTimeString()
            };

            const fileName = `${exportData.departmentName || 'Department'}_Performance_Report_${new Date().toISOString().split('T')[0]}.pdf`;        
            const result = await window.electronAPI.exportDepartmentPerformanceReport(exportData, fileName);            
            
            if (result.success) {
                showToast("Department-level Performance report exported successfully", "success");
            } else if (result.cancelled) {
                showToast("Export cancelled", "error");
            }else {
                showToast("Failed to export performance report", "error");
                console.error("Export failed:", result.error);
            }
        } catch (err) {
            console.error("Error exporting department performance report:", err);
            showToast("Failed to export department performance report", "error");
        }
    };

    return (
        <>
{/* ================================================== Header Section ================================================== */}
            <div className='department-student-performance-header'>
                <div className='department-student-performance-header-upper'>
                    <div className='department-student-performance-header-title'>
                        <p style={{fontSize: 32}}><b>Department-Level Student Performance</b></p>
                        <p style={{fontSize: 24}}>{department.departmentName}</p>
                    </div> 
                    <button onClick={handleExport} className='department-student-performance-header-export'><b>Export PDF</b></button>
                </div>
            </div> 
{/* ================================================== First Section ================================================== */}
            <div className='department-student-performance-content'>
                <div className='department-student-performance-content-first-row'>
                    <div className='department-student-performance-first-row-left'>
                        <div style={{border: '1px solid var(--system-blue-border)', backgroundColor: 'var(--system-blue-bg)'}} className='department-student-performance-total-student-container'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="60" height="61" viewBox="0 0 60 61" fill="none">
                                <path d="M40 50.5V33H50V50.5H40ZM25 50.5V10.5H35V50.5H25ZM10 50.5V23H20V50.5H10Z" fill="var(--system-blue-font-color)"/>
                            </svg>
                            <div className='department-student-performance-total-student'>
                                <p style={{color: 'var(--system-blue-font-color)', fontSize: 15}}>Total Students</p>
                                <p style={{color: 'var(--system-blue-font-color)', fontSize: 36}} className='department-student-performance-total-student-number'><b>{department.totalStudent}</b></p>
                            </div>
                        </div>
                        <div style={{border: '1px solid var(--system-red-border)', backgroundColor: 'var(--system-red-bg)'}} className='department-student-performance-total-at-risk-container'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="50" height="50" viewBox="0 0 42 42" fill="none">
                                <path d="M21 39.75C31.3553 39.75 39.75 31.3553 39.75 21C39.75 10.6447 31.3553 2.25 21 2.25C10.6447 2.25 2.25 10.6447 2.25 21C2.25 31.3553 10.6447 39.75 21 39.75Z" stroke="#ED7087" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M21 30.332H21.0208V30.3529H21V30.332Z" stroke="#ED7087" stroke-width="3" stroke-linejoin="round"/>
                                <path d="M21 25.0352V12.5352" stroke="#ED7087" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            <div className='department-student-performance-at-risk'>
                                <p style={{color: "var(--system-red-font-color)", fontSize: 15}}>At-Risk Students</p>
                                <p style={{color: "var(--system-red-font-color)", fontSize: 36}} className='department-student-performance-at-risk-number'><b>{department.totalAtRisk}</b></p>
                            </div>
                        </div>
                        <div style={{border: '1px solid var(--system-orange-border)', backgroundColor: "var(--system-orange-bg)", paddingLeft: 55}} className='department-student-performance-total-special-case-container'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="55" height="55" viewBox="0 0 55 55" fill="none">
                                <path fill-rule="evenodd" clip-rule="evenodd" d="M19.477 11.4583C19.477 10.405 19.6844 9.36203 20.0875 8.38889C20.4906 7.41576 21.0814 6.53155 21.8262 5.78675C22.571 5.04194 23.4552 4.45113 24.4284 4.04805C25.4015 3.64497 26.4445 3.4375 27.4978 3.4375C28.5511 3.4375 29.5941 3.64497 30.5672 4.04805C31.5404 4.45113 32.4246 5.04194 33.1694 5.78675C33.9142 6.53155 34.505 7.41576 34.9081 8.38889C35.3112 9.36203 35.5186 10.405 35.5186 11.4583C35.5186 13.5856 34.6736 15.6257 33.1694 17.1299C31.6652 18.6341 29.6251 19.4792 27.4978 19.4792C25.3705 19.4792 23.3304 18.6341 21.8262 17.1299C20.322 15.6257 19.477 13.5856 19.477 11.4583ZM30.0897 24.8073C31.7772 23.1201 34.0658 22.1723 36.4522 22.1725C38.8385 22.1728 41.1269 23.1209 42.8142 24.8084C44.5014 26.496 45.4491 28.7846 45.4489 31.1709C45.4487 33.5572 44.5005 35.8457 42.813 37.5329L42.7901 37.5558L27.4886 52.855L26.2924 51.6404L12.2055 37.5558L12.1826 37.5329C11.328 36.6806 10.6538 35.665 10.2002 34.5465C9.74657 33.4281 9.52278 32.2298 9.54218 31.023C9.56157 29.8162 9.82376 28.6257 10.3131 27.5225C10.8024 26.4192 11.5089 25.4257 12.3904 24.6013C13.2719 23.7769 14.3104 23.1385 15.4439 22.724C16.5775 22.3095 17.7828 22.1275 18.9882 22.1889C20.1936 22.2502 21.3743 22.5537 22.4599 23.0811C23.5454 23.6085 24.5137 24.3491 25.307 25.2588L27.4978 27.4496L29.5488 25.3985C29.7184 25.1938 29.8987 24.9967 30.0897 24.8073Z" fill="#FFAA0D"/>
                            </svg>
                            <div className='department-student-performance-special-case'>
                                <p style={{color: "var(--system-orange-font-color)", fontSize: 15}}>Special Case Students</p>
                                <p style={{color: "var(--system-orange-font-color)", fontSize: 36}} className='department-student-performance-special-case-number'><b>{department.totalSpecialCase}</b></p>
                            </div>
                        </div>
                    </div>
                    <div className='department-student-performance-first-row-right'>
                        <p><b>Performance Trends across Assessments (%)</b></p>
                        <PerformanceTrendsAcrossAssessments />
                    </div>
                </div>
{/* ================================================== Second Section ================================================== */}
                <div className='department-student-performance-content-second-row'>
                    <div className='department-student-performance-second-row-upper'>
                        <div className='department-student-performance-top-students'>
                            <b>Top Students</b>
                            {department.topStudents.length !== 0 ? (
                                department.topStudents.map((student, index) => (
                                    <div key={index} className='department-student-performance-top-student-data'>
                                        <div style={{display: 'flex', columnGap: 20}} className='department-student-performance-student-name'>
                                            <span><b>{index+1} </b></span><span>{student.student_name}</span>
                                        </div>
                                        <span style={{color: '#26B667'}}><b>{student.final_marks}%</b></span>
                                    </div>
                                ))
                            ) : 
                                <p style={{fontStyle: 'italic', textAlign: 'center', color: '#686868', paddingTop: 60, fontSize: 25}}>No data...</p>
                            }
                            
                        </div>

                        <div className='department-student-performance-top-at-risk'>
                            <b>Top At-Risk Students</b>
                            {department.topAtRiskStudents.length !== 0 ? (
                                department.topAtRiskStudents.map((student, index) => (
                                    <div key={index} className='department-student-performance-top-at-risk-data'>
                                        <div style={{display: 'flex', columnGap: 20}} className='department-student-performance-student-name'>
                                            <span><b>{index+1} </b></span><span>{student.student_name}</span>
                                        </div>
                                        <span style={{color: '#E13838'}}><b>{student.final_marks}%</b></span>
                                    </div>
                                ))
                            ) : 
                                <p style={{fontStyle: 'italic', textAlign: 'center', color: '#686868', paddingTop: 60, fontSize: 25}}>No data...</p>
                            }
                            
                        </div>
                    </div>

                    <div className='department-student-performance-second-row-lower'>
                        <div className='department-student-performance-highest-attendance'>
                            <b>Highest Attendance</b>
                            {department.highestAttendance.length !== 0 ? (
                                department.highestAttendance.map((student, index) => (
                                    <div key={index} className='department-student-performance-highest-attendance-data'>
                                        <div style={{display: 'flex', columnGap: 20}} className='department-student-performance-student-name'>
                                            <span><b>{index+1} </b></span><span>{student.student_name}</span>
                                        </div>
                                        <span style={{color: '#26B667'}}><b>{student.final_attendance}%</b></span>
                                    </div>
                                ))
                            ) : 
                                <p style={{fontStyle: 'italic', textAlign: 'center', color: '#686868', paddingTop: 60, fontSize: 25}}>No data...</p>
                            }
                            
                        </div>   

                        <div className='department-student-performance-lowest-attendance'>
                            <b>Lowest Attendance</b>
                            {department.lowestAttendance.length !== 0 ? (
                                department.lowestAttendance.map((student, index) => (
                                    <div key={index} className='department-student-performance-lowest-attendance-data'>
                                        <div style={{display: 'flex', columnGap: 20}} className='department-student-performance-student-name'>
                                            <span><b>{index+1} </b></span><span>{student.student_name}</span>
                                        </div>
                                        <span style={{color: '#E13838'}}><b>{student.final_attendance}%</b></span>
                                    </div>
                                ))
                            ) : 
                                <p style={{fontStyle: 'italic', textAlign: 'center', color: '#686868', paddingTop: 60, fontSize: 25}}>No data...</p>
                            }
                            
                        </div>
                    </div>
                </div>
{/* ================================================== Third Section ================================================== */}
                <div className='department-student-performance-content-third-row'>
                    <div className='department-student-performance-third-row-left'>
                        <div className='department-student-performance-third-row-left-upper'>
                            <b>Performance Trends across Assignments (%)</b>
                            <PerformanceTrendsAcrossAssignments />
                        </div>
                        <div className='department-student-performance-third-row-left-lower'
                            style={{
                                borderColor: !['D', 'F+', 'F', 'F-'].includes(department.grade) ? 'var(--system-green-border)' : 'var(--system-red-border)',
                                backgroundColor: !['D', 'F+', 'F', 'F-'].includes(department.grade) ? 'var(--system-green-bg)' : 'var(--system-red-bg)'
                            }}>
                            <p style={{color: !['D', 'F+', 'F', 'F-'].includes(department.grade) ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)', fontSize: 18}}><b>Average Grade</b></p>
                            <p style={{color: !['D', 'F+', 'F', 'F-'].includes(department.grade) ? 'var(--system-green-font-color)' : 'var(--system-red-font-color)', fontSize: 64}}><b>{department.grade}</b></p>
                        </div>
                    </div>
    
                    <div className='department-student-performance-third-row-right'>
                        <div style={{gap: 20}} className='department-student-performance-third-row-right-upper'>
                            <b>Grade Distribution</b>
                            <GradeDistributionChart />
                        </div>
                        <div style={{gap: 30}} className='department-student-performance-third-row-right-lower'>
                            <b>Overall Performance Ratio</b>
                            <DepartmentStudentPerformanceRatio />
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}