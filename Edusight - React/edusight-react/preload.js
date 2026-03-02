// This file is used to expose certain Node.js and Electron APIs to the renderer process
// without enabling Node.js integration in the renderer process, which is a security risk.
// This is done using Electron's contextBridge API.
// renderer process -> part of Electron that displays the UI and interacts with the user.

// const path = require('path'); // Import the path module to handle file paths
// const basePath = file:///${__dirname.replace(/\\/g, '/')};
// const encodedBasePath = encodeURI(basePath);
const { contextBridge, ipcRenderer } = require('electron')
const { shell } = require('electron');
// const { getFileUrl, downloadFile } = require('./src/backend/services/shared/supabaseStorage')

contextBridge.exposeInMainWorld('versions', {
    node: () => process.versions.node,
    chrome: () => process.versions.chrome,
    electron: () => process.versions.electron
  // we can also expose variables, not just functions
})

contextBridge.exposeInMainWorld('electronAPI', {
  // Expose a function to minimize the window
  minimizeWindow: () => ipcRenderer.send('minimize-window'), // Send a message to the main process to minimize the window
  getRowById: (tableName, idColumnName, id) => ipcRenderer.invoke('get-row-by-id', tableName, idColumnName, id),
  conditionalFetchRow: (tableName, conditionColumName, condition, dataToSelect) => ipcRenderer.invoke('conditional-fetch-row', tableName, conditionColumName, condition, dataToSelect),
  insertNewRow: (tableName, formData) => ipcRenderer.invoke('insert-new-row', tableName, formData),
  searchResults: (tableName, keywords, columnsToSearch) => ipcRenderer.invoke('search-results', tableName, keywords, columnsToSearch),
  fetchAllRows: (tableName) => ipcRenderer.invoke('fetch-all-rows', tableName),
  deleteRow: (tableName, rowId) => ipcRenderer.invoke('delete-row', tableName, rowId),
  updateRow: (tableName, column, value, idColumnName, rowId) => ipcRenderer.invoke('update-row', tableName, column, value, idColumnName, rowId),  uploadFile: (file, bucket, folder) => ipcRenderer.invoke('upload-file', file, bucket, folder),
  uploadMultipleFiles: (files, bucket, folder) => ipcRenderer.invoke('upload-multiple-files', files, bucket, folder),
  deleteFile: (filePath, bucket) => ipcRenderer.invoke('delete-file', filePath, bucket),
  getFileUrl: (filePath, bucket) => ipcRenderer.invoke('get-file-url', filePath, bucket),
  downloadFile: (filePath, bucket) => ipcRenderer.invoke('download-file', filePath, bucket),
  exportFile: (filename, dataArray) => ipcRenderer.invoke('export-file', filename, dataArray),
  // Course - Class Schedule
  fetchAllClasses: (schedule_id, class_type) => ipcRenderer.invoke('fetch-all-classes', schedule_id, class_type),
  fetchAllClasses: (schedule_id, class_type) => ipcRenderer.invoke('fetch-all-classes', schedule_id, class_type),
  fetchAllPendingExtraClassRequest: (running_course_id) => ipcRenderer.invoke('fetch-all-pending-extra-request', running_course_id),
  fetchAllPendingCancelClassRequest: (running_course_id) => ipcRenderer.invoke('fetch-all-pending-cancel-class-request', running_course_id),
  fetchAllProcessedExtraClassRequest: (running_course_id) => ipcRenderer.invoke('fetch-all-processed-extra-request', running_course_id),
  fetchAllProcessedCancelClassRequest: (running_course_id) => ipcRenderer.invoke('fetch-all-processed-cancel-class-request', running_course_id),
  // Student - Xin Hui
  getRunningCoursesThisWeek: (intakeId) => ipcRenderer.invoke('getRunningCoursesThisWeek', intakeId),
  getAbsentCount: (studentNumber) => ipcRenderer.invoke('getAbsentCount', studentNumber),
  getStudentFinalMarks: (studentNumber) => ipcRenderer.invoke('getStudentFinalMarks', studentNumber),
  getStudentAssessmentMarksWithDetails: (studentNumber) => ipcRenderer.invoke('getStudentAssessmentMarksWithDetails', studentNumber),
  getStudentAssignmentMarksWithDetails: (studentNumber) => ipcRenderer.invoke('getStudentAssignmentMarksWithDetails', studentNumber),
  getStudentExamMarksWithDetails: (studentNumber) => ipcRenderer.invoke('getStudentExamMarksWithDetails', studentNumber),
  getStudentAtRiskStatus: (userId) => ipcRenderer.invoke('getStudentAtRiskStatus', userId),
  getStudentSpecialCaseStatus: (userId) => ipcRenderer.invoke('getStudentSpecialCaseStatus', userId),
  getStudentIntakeInfo: (userId) => ipcRenderer.invoke('getStudentIntakeInfo', userId),
  getStudentIntakeByUserId: (userId) => ipcRenderer.invoke('getStudentIntakeByUserId', userId),
  // Add more APIs as needed
  // can add more APIs here if needed

  // Shea Wen
  openExternal: (url) => shell.openExternal(url),

  // Paureen added :D
  fetchCoursesWithCompleteData: (userId, userRole, userDepartment) => ipcRenderer.invoke('fetch-courses-with-complete-data', userId, userRole, userDepartment),
  fetchRunningCoursesByCourse: (courseCode) => ipcRenderer.invoke('fetch-running-courses-by-course', courseCode),
  updateMultipleRows: (tableName, updateFields, matchFields) => ipcRenderer.invoke('update-multiple-rows', tableName, updateFields, matchFields),
  getCourseIntakes: (courseCode) => ipcRenderer.invoke('get-course-intakes', courseCode),
  // fetchParticipantsByCourseAndRole: (role, courseCode, intakeIdArray) => ipcRenderer.invoke('fetch-participants-by-course-and-role', role, courseCode, intakeIdArray),
  fetchParticipantsByRunningCourseId: (role, runningCourseId) => ipcRenderer.invoke('fetch-participants-by-running-course-id', role, runningCourseId),
  exportPerformanceReport: (reportData, fileName) => ipcRenderer.invoke('export-performance-report', reportData, fileName),
  
  // Attendance Service Functions
  getStudentAttendanceData: (userId) => ipcRenderer.invoke('get-student-attendance-data', userId),
  getAttendanceSummary: (userId) => ipcRenderer.invoke('get-attendance-summary', userId),
  getCourseAttendanceDetails: (userId, courseCode) => ipcRenderer.invoke('get-course-attendance-details', userId, courseCode),
  getOverallAttendanceStats: (userId) => ipcRenderer.invoke('get-overall-attendance-stats', userId),
  getStudentAttendanceDataDirect: (userId) => ipcRenderer.invoke('get-student-attendance-data-direct', userId),
  
  // Attendance Helper Functions
  validateUserId: (userId) => ipcRenderer.invoke('validate-user-id', userId),
  handleSupabaseError: (error, operation) => ipcRenderer.invoke('handle-supabase-error', error, operation),
  testAttendanceFunctions: (userId) => ipcRenderer.invoke('test-attendance-functions', userId),

  // Generate notifications based on user role
  generateNotifications: (userId, role) => ipcRenderer.invoke('notifications:generate', userId, role),
  // Get notification statistics
  getNotificationStats: (userId, role) => ipcRenderer.invoke('notifications:getStats', userId, role),
  // Generate student-specific notifications
  generateStudentNotifications: (studentId) => ipcRenderer.invoke('notifications:generateStudent', studentId),
  // Generate lecturer-specific notifications
  generateLecturerNotifications: (lecturerId) => ipcRenderer.invoke('notifications:generateLecturer', lecturerId),
  // Generate coordinator-specific notifications
  generateCoordinatorNotifications: (coordinatorId) => ipcRenderer.invoke('notifications:generateCoordinator', coordinatorId),
  // Check specific conditions
  checkStudentGrades: (studentId) => ipcRenderer.invoke('notifications:checkGrades', studentId),
  checkStudentAttendance: (studentId) => ipcRenderer.invoke('notifications:checkAttendance', studentId),
  checkLecturerGradingDueDates: (lecturerId) => ipcRenderer.invoke('notifications:checkGradingDueDates', lecturerId),
  checkCourseCompliance: (lecturerId) => ipcRenderer.invoke('notifications:checkCourseCompliance', lecturerId),
  checkDepartmentCompliance: (departmentId) => ipcRenderer.invoke('notifications:checkDepartmentCompliance', departmentId),
  //Department performance pdf export
  exportDepartmentPerformanceReport: (reportData, fileName) => ipcRenderer.invoke('export-department-performance-report', reportData, fileName),
  openExternal: (url) => shell.openExternal(url)
})
