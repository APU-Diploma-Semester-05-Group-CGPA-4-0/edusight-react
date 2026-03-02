import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';

import { ToastProvider } from './views/shared/toast-notification/Toast-Notification.jsx';

import AcademicCoordinatorLayout from './views/academic-coordinator/Academic-Coordinator-Layout';
import LecturerLayout from './views/lecturer/Lecturer-Layout';
import StudentLayout from './views/student/Student-Layout';

import AcademicCoordinatorDashboard from './views/academic-coordinator/dashboard/Academic-Coordinator-Dashboard';
import LecturerDashboard from './views/lecturer/dashboard/Lecturer-Dashboard';
import StudentDashboard from './views/student/dashboard/Student-Dashboard';

import SharedCourses from './views/shared/courses/Courses';

import StudentAttendance from './views/student/attendance/Student-Attendance';
import StudentResults from './views/student/results/Student-Results';

// this course layout wanna be nested under courses anot??
import CourseLayout from './views/shared/courses/Course-Layout';
import CoursesLayout from './views/shared/courses/Courses-Layout';
import CourseAllParticipants from './views/shared/courses/specific-course/all-participants/Course-All-Participants.jsx';
import CourseParticipantProfile from './views/shared/courses/specific-course/all-participants/Participant-Profile';
import CourseAssessments from './views/shared/courses/specific-course/assessments/Course-Assessments.jsx';
import CourseAssessmentGrades from './views/shared/courses/specific-course/assessments/Assessment-Grades';
import CourseAtRisk from './views/shared/courses/specific-course/at-risk/Course-At-Risk.jsx';
import CourseAttendance from './views/shared/courses/specific-course/attendance/Course-Attendance.jsx';
import CourseAttendanceList from './views/shared/courses/specific-course/attendance/Attendance-List';
import CourseClassSchedule from './views/shared/courses/specific-course/class-schedule/Course-Class-Schedule.jsx';
import CourseTimeTable from './views/shared/courses/specific-course/class-schedule/Time-Table';
import CoursePendingRequests from './views/shared/courses/specific-course/class-schedule/Pending-Requests';
import CourseProcessedRequests from './views/shared/courses/specific-course/class-schedule/Processed-Requests';
import CourseOverview from './views/shared/courses/specific-course/overview/Course-Overview.jsx';
import CourseSpecialCase from './views/shared/courses/specific-course/special-case/Course-Special-Case.jsx';

import CourseAtRiskStudent from './views/shared/courses/specific-course/at-risk/Course-At-Risk-Student';
import CourseSpecialCaseStudent from './views/shared/courses/specific-course/special-case/Course-Special-Case-Student';
import CourseComparison from './views/shared/courses/specific-course/course-comparison/Course-Comparison';

import UserDirectoryLayout from './views/shared/user-directory/User-Directory-Layout';
import LecturerDirectory from './views/shared/user-directory/lecturer-directory/Lecturer-Directory';
import LecturerDirectoryLayout from './views/shared/user-directory/lecturer-directory/Lecturer-Directory-Layout';
import LecturerProfile from './views/shared/user-directory/lecturer-directory/Lecturer-Profile';
import StudentDirectory from './views/shared/user-directory/student-directory/Student-Directory';
import StudentDirectoryLayout from './views/shared/user-directory/student-directory/Student-Directory-Layout';
import StudentProfile from './views/shared/user-directory/student-directory/Student-Profile';
import StudentDirectoryOverallPerformance from './views/shared/user-directory/student-directory/Student-Directory-Overall-Performance';

// need to create layout anot if there is sub pages??
import AtRiskStudentLayout from './views/academic-coordinator/at-risk/At-Risk-Student-Layout';
import AtRiskStudent from './views/academic-coordinator/at-risk/At-Risk-Students';
import AtRiskStudentProfile from './views/academic-coordinator/at-risk/At-Risk-Student-Profile';
import SpecialCaseStudentLayout from './views/academic-coordinator/special-case/Special-Case-Student-Layout';
import SpecialCaseStudent from './views/academic-coordinator/special-case/Special-Case-Students';
import SpecialCaseStudentProfile from './views/academic-coordinator/special-case/Special-Case-Student-Profile';

import Profile from './views/shared/profile/Profile.jsx';
import Notification from './views/shared/notifications/Notifications.jsx';
import HelpCentre from './views/shared/help-centre/Help-Centre.jsx';
import Login from '../backend/services/Login.jsx';

import './assets/css/shared/global.css';
import './assets/css/shared/toast-noti.css';

export default function App() {

  const userRole = sessionStorage.getItem("role") || localStorage.getItem("role");

  return (
    <ToastProvider>
      <HashRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/" element={userRole ? <Navigate to={`/${userRole}`} /> : <Navigate to="/login" />} />
          <Route path="/login" element={<Login role='guest' />} />
          {/* !!! Switch roles here */}
          {/* <Route path="/" element={<Navigate to="/academic-coordinator" />} /> */}

          {/* Student */}
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="student-profile" element={<Profile />} />
            <Route path="student-attendance" element={<StudentAttendance />} />
            <Route path="student-results" element={<StudentResults />} />
            <Route path="notification" element={<Notification role="student" />} />
            <Route path="help-centre" element={<HelpCentre role="student" />} />
          </Route>

          {/* Lecturer */}
          <Route path="/lecturer" element={<LecturerLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<LecturerDashboard />} />
            <Route path="lecturer-profile" element={<Profile />} />
            {/* <Route path="courses" element={<LecturerCourses />} />
            <Route path="shared-courses" element={<SharedCourses role="lecturer" />} /> */}
            <Route path="courses-layout" element={<CoursesLayout />} >
              <Route index element={<Navigate to="courses" replace/>} />
              <Route path="courses" element={<SharedCourses role="lecturer" />} />
              <Route path="course-layout" element={<CourseLayout role="lecturer"/>} >
                <Route index element={<Navigate to="course-overview" replace/>} />
                <Route path="course-overview" element={<CourseOverview role="lecturer" />} />
                <Route path="course-all-participants" element={<CourseAllParticipants role="lecturer" />} />
                <Route path="course-participant-profile" element={<CourseParticipantProfile role="lecturer"/>} />

                <Route path="course-class-schedule" element={<CourseClassSchedule role="lecturer" />} >
                    <Route index element={<Navigate to="course-time-table" replace/>} />
                    <Route path="course-time-table" element={<CourseTimeTable role="lecturer" />} />
                    <Route path="course-pending-requests" element={<CoursePendingRequests role="lecturer" />} />
                    <Route path="course-processed-requests" element={<CourseProcessedRequests role="lecturer" />} />
                </Route>

                <Route path="course-attendance" element={<CourseAttendance role="lecturer" />} />
                <Route path="course-attendance-list/:attendanceId" element={<CourseAttendanceList role="lecturer"/>} />
                <Route path="course-assessments" element={<CourseAssessments role="lecturer" />} />
                <Route path="course-assessment-grades" element={<CourseAssessmentGrades role="lecturer" />} />
                <Route path="course-at-risk" element={<CourseAtRisk role="lecturer" />} />
                <Route path="course-special-case" element={<CourseSpecialCase role="lecturer" />} />
                <Route path="course-at-risk-student/:studentId" element={<CourseAtRiskStudent role="lecturer" />} />
                <Route path="course-special-case-student/:studentId" element={<CourseSpecialCaseStudent role="lecturer" />} />
              </Route>
            </Route>
            <Route path="student-directory" element={<UserDirectoryLayout role="lecturer" />}>
              <Route index element={<Navigate to="student-directory-layout" replace />}/>
              <Route path="student-directory-layout" element={<StudentDirectoryLayout />}>
                <Route index element={<Navigate to="student-directory" replace />}/>
                <Route path="student-directory" element={<StudentDirectory role="lecturer" />} />
                <Route path="student-profile/:studentId" element={<StudentProfile role="lecturer"/>} />
              </Route>
            </Route>
            <Route path="notification" element={<Notification role="lecturer" />} />
            <Route path="help-centre" element={<HelpCentre role="lecturer" />} />
          </Route>

          {/* Academic Coordinator */}
          <Route path="/academic-coordinator" element={<AcademicCoordinatorLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AcademicCoordinatorDashboard />} />
            <Route path="academic-coordinator-profile" element={<Profile />} />
            <Route path="courses-layout" element={<CoursesLayout />} >
              <Route index element={<Navigate to="courses" replace/>} />
              <Route path="courses" element={<SharedCourses role="academic-coordinator" />} />
              <Route path="course-layout" element={<CourseLayout role="academic-coordinator"/>} >
                <Route index element={<Navigate to="course-overview" replace/>} />
                <Route path="course-overview" element={<CourseOverview role="academic-coordinator" />} />
                <Route path="course-all-participants" element={<CourseAllParticipants role="academic-coordinator" />} />
                <Route path="course-participant-profile" element={<CourseParticipantProfile role="academic-coordinator"/>} />

                <Route path="course-class-schedule" element={<CourseClassSchedule role="academic-coordinator" />} >
                    <Route index element={<Navigate to="course-time-table" replace/>} />
                    <Route path="course-time-table" element={<CourseTimeTable role="academic-coordinator" />} />
                    <Route path="course-pending-requests" element={<CoursePendingRequests role="academic-coordinator" />} />
                    <Route path="course-processed-requests" element={<CourseProcessedRequests role="academic-coordinator" />} />
                </Route>

                <Route path="course-attendance" element={<CourseAttendance role="academic-coordinator" />} />
                <Route path="course-attendance-list/:attendanceId" element={<CourseAttendanceList role="academic-coordinator"/>} />
                <Route path="course-assessments" element={<CourseAssessments role="academic-coordinator" />} />
                <Route path="course-assessment-grades" element={<CourseAssessmentGrades role="academic-coordinator" />} />
                <Route path="course-at-risk" element={<CourseAtRisk role="academic-coordinator" />} />
                <Route path="course-special-case" element={<CourseSpecialCase role="academic-coordinator" />} />
                <Route path="course-at-risk-student/:studentId" element={<CourseAtRiskStudent role="academic-coordinator" />} />
                <Route path="course-special-case-student/:studentId" element={<CourseSpecialCaseStudent role="academic-coordinator" />} />
                <Route path="course-comparison" element={<CourseComparison role="academic-coordinator" />} />
              </Route>
            </Route>
            {/* need to nest student profile under student directory anot */}
            <Route path="user-directory" element={<UserDirectoryLayout role="academic-coordinator" />}>
              <Route index element={<Navigate to="student-directory-layout" replace />}/>
              <Route path="student-directory-layout" element={<StudentDirectoryLayout />}>
                <Route index element={<Navigate to="student-directory" replace />}/>
                <Route path="student-directory" element={<StudentDirectory role="academic-coordinator" />} />
                <Route path="student-profile/:studentId" element={<StudentProfile role="academic-coordinator" />} />
                <Route path="student-directory-overall-performance" element={<StudentDirectoryOverallPerformance />} />
              </Route>
              <Route path="lecturer-directory-layout" element={<LecturerDirectoryLayout />}>
                <Route index element={<Navigate to="lecturer-directory" replace />}/>
                <Route path="lecturer-directory" element={<LecturerDirectory />} />
                <Route path="lecturer-profile/:lecturerId" element={<LecturerProfile />} />
              </Route>
            </Route>
            {/* rmb to nest at-risk student profile */}
            <Route path="at-risk-students-layout" element={<AtRiskStudentLayout />}>
              <Route index element={<Navigate to="at-risk-students" replace />}/>
              <Route path="at-risk-students" element={<AtRiskStudent />} />
              <Route path="at-risk-student-profile/:studentId" element={<AtRiskStudentProfile />} />
            </Route>
            <Route path="special-case-students-layout" element={<SpecialCaseStudentLayout />}>
              <Route index element={<Navigate to="special-case-students" replace />}/>
              <Route path="special-case-students" element={<SpecialCaseStudent />} />
              <Route path="special-case-student-profile/:studentId" element={<SpecialCaseStudentProfile />} />
            </Route>
            <Route path="notification" element={<Notification role="academic-coordinator" />} />
            <Route path="help-centre" element={<HelpCentre role="academic-coordinator" />} />
          </Route>
        </Routes>
      </HashRouter>
    </ToastProvider>
  );
}