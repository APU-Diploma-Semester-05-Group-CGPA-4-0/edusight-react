const { getRowById, insertNewRow, searchResults, fetchAllRows, deleteRow, updateRow, conditionalFetchRow, getStudentFinalMarks, getRunningCoursesThisWeek, getAbsentCount, getStudentAssessmentMarksWithDetails, getStudentAssignmentMarksWithDetails, getStudentExamMarksWithDetails, getStudentAtRiskStatus, getStudentSpecialCaseStatus, getStudentIntakeInfo, getStudentIntakeByUserId } = require('./src/backend/services/shared/supabaseServices.js');
const { uploadFile, uploadMultipleFiles, deleteFile, getFileUrl, downloadFile } = require('./src/backend/services/shared/supabaseStorage.js');
const { fetchAllClasses } = require('./src/backend/services/shared/courses/class-schedule/time-table.js');
const { fetchAllPendingExtraClassRequest, fetchAllPendingCancelClassRequest } = require('./src/backend/services/shared/courses/class-schedule/pending-request.js');
const { fetchAllProcessedExtraClassRequest, fetchAllProcessedCancelClassRequest } = require('./src/backend/services/shared/courses/class-schedule/processed-request.js');
const { getStudentAttendanceData, getAttendanceSummary, getCourseAttendanceDetails, getOverallAttendanceStats, getStudentAttendanceDataDirect, validateUserId, handleSupabaseError, testAttendanceFunctions } = require('./src/backend/services/students/attendance/studentAttendanceService.js');
const notificationService = require('./src/backend/services/shared/notification/notificationServices.js');
const { fetchCoursesWithCompleteData } = require('./src/backend/services/shared/courses/courses.js');
const { fetchParticipantsByRunningCourseId } = require('./src/backend/services/shared/courses/specific-courses/all-participants/all-participants.js');
const { fetchRunningCoursesByCourse, updateMultipleRows, getCourseIntakes, generateReportHTML } = require('./src/backend/services/shared/courses/specific-courses/overview/course-overview.js');
const { generateDepartmentReportHTML } = require('./src/backend/services/academic-coordinators/department-performance.js')

const { app, BrowserWindow, screen, ipcMain } = require('electron');
const { dialog } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow() {
    const {width, height} = screen.getPrimaryDisplay().workAreaSize; // Get the work area size of the primary display
    const win = new BrowserWindow({
        width: width,
        height: height,
        frame: false, // Disable the frame for a borderless window
        icon: path.join(__dirname, 'src/frontend/assets/png/logo', 'EduSight-logo.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'), // Preload script for security and functionality
            nodeIntegration: true, // Enable Node.js integration
            contextIsolation: true, // Isolate the context to prevent direct access to Node.js APIs
        }
    });
    // Load React dev server
    win.loadURL('http://localhost:3000');
    // win.loadFile(path.join(__dirname, 'index.html')); // Load the main HTML file
    win.webContents.openDevTools(); // Open DevTools for debugging
}

app.whenReady().then(() => {
    createWindow(); // Create the main window when the app is ready
})

const { shell } = require('electron');

ipcMain.on('minimize-window', (event) => { // Listen for minimize window requests
    // Handle the minimize window request (sent by preload.js) from the renderer process
    const window = BrowserWindow.getFocusedWindow();
    if (window) window.minimize();
})

ipcMain.handle('get-row-by-id', async (event, tableName, idColumnName, id) => {
    try {
        const result = await getRowById(tableName, idColumnName, id);
        return result;
    } catch (err) {
        return { success: false, error: err.message };
    }
});

ipcMain.handle('conditional-fetch-row', async (event, tableName, conditionColumnName, condition, dataToSelect) => {
    try {
        const result = await conditionalFetchRow(tableName, conditionColumnName, condition, dataToSelect);
        console.log("in mainnn", result);
        return result;
    } catch (err) {
        return { success: false, error: err.message };
    }
});

ipcMain.handle('insert-new-row', async (event, tableName, formData) => {
    try {
        const result = await insertNewRow(tableName, formData);
        return result; // need to be careful here, don't nest the result array into another array
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('search-results', async (event, tableName, keywords, columnsToSearch) => {
    try {
        const result = await searchResults(tableName, keywords, columnsToSearch);
        return result; // need to be careful here, don't nest the result array into another array
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('fetch-all-rows', async (event, tableName) => {
    try {
        const result = await fetchAllRows(tableName);
        return result; // need to be careful here, don't nest the result array into another array
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('delete-row', async (event, tableName, rowId) => {
    try {
        const result = await deleteRow(tableName, rowId);
        return { success: true, result };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('update-row', async (event, tableName, column, value, idColumnName, rowId) => {
    try {
        const result = await updateRow(tableName, column, value, idColumnName, rowId);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('upload-file', async (event, file, bucket, folder) => {
    try {
        const result = await uploadFile(file, bucket, folder);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('upload-multiple-files', async (event, files, bucket, folder) => {
    try {
        console.log('Wiii Uploading multiple files in mainnnn:', files);
        const result = await uploadMultipleFiles(files, bucket, folder);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('delete-file', async (event, filePath, bucket) => {
    try {
        const result = await deleteFile(filePath, bucket);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('get-file-url', async (event, filePath, bucket) => {
    try {
        const result = await getFileUrl(filePath, bucket);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('download-file', async (event, filePath, bucket) => {
    try {
        const result = await downloadFile(filePath, bucket);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('fetch-all-classes', async (event, schedule_id, class_type) => {
    try {
        const result = await fetchAllClasses(schedule_id, class_type);
        return result; // need to be careful here, don't nest the result array into another array
    } catch (error) {
        return { success: false, error: error.message };
    }
})

// Paureen added :D
ipcMain.handle('fetch-courses-with-complete-data', async (event, userId, userRole, userDepartment) => {
    try {
        const result = await fetchCoursesWithCompleteData(userId, userRole, userDepartment);
        return result;
    } catch (error) {
        console.error('Error in fetch-courses-with-complete-data:', error);
        return { success: false, error: error.message };
    }
});

ipcMain.handle('fetch-running-courses-by-course', async (event, courseCode) => {
    return await fetchRunningCoursesByCourse(courseCode);
});

ipcMain.handle('update-multiple-rows', async (event, tableName, updateFields, matchFields) => {
    const result = await updateMultipleRows(tableName, updateFields, matchFields);
    return result;
});

ipcMain.handle('get-course-intakes', async (event, courseCode) => {
    const result = await getCourseIntakes(courseCode);
    return result;
});

// ipcMain.handle('fetch-participants-by-course-and-role', async (event, userRole, courseCode, intakeIdArray) => {
//     return await fetchParticipantsByCourseAndRole(userRole, courseCode, intakeIdArray);
// });

ipcMain.handle('fetch-participants-by-running-course-id', async (event, role, runningCourseId) => {
    return await fetchParticipantsByRunningCourseId(role, runningCourseId);
});

ipcMain.handle('export-performance-report', async (event, reportData, fileName) => {
    try {
        const { BrowserWindow, dialog } = require('electron');
        const path = require('path');
        const fs = require('fs').promises;

        const chartData = await event.sender.executeJavaScript(`
            (function() {
                const charts = {};
                
                // Capture Performance Trends Chart
                const trendsChart = document.querySelector('.course-monthly-overall-attendance-chart canvas');
                if (trendsChart) {
                    charts.trendsChart = trendsChart.toDataURL('image/png');
                }
                
                // Capture Grade Distribution Chart  
                const gradeChart = document.querySelector('.course-grade-distribution-chart canvas');
                if (gradeChart) {
                    charts.gradeChart = gradeChart.toDataURL('image/png');
                }
                
                // Capture Performance Ratio Chart
                const ratioChart = document.querySelector('.department-student-performance-ratio canvas');
                if (ratioChart) {
                    charts.ratioChart = ratioChart.toDataURL('image/png');
                }
                
                return charts;
            })();
        `);

        const pdfWindow = new BrowserWindow({
            width: 1200,
            height: 800,
            show: false,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true
            }
        });

        const htmlContent = generateReportHTML({...reportData, charts: chartData});
        
        await pdfWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(htmlContent)}`);
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        await pdfWindow.webContents.executeJavaScript(`
            (function() {
                const charts = ${JSON.stringify(chartData)};
                
                if (charts.trendsChart) {
                    const trendsPlaceholder = document.getElementById('performance-trends-chart');
                    if (trendsPlaceholder) {
                        trendsPlaceholder.innerHTML = '<img src="' + charts.trendsChart + '" style="width: 100%; height: 100%; object-fit: contain;">';
                    }
                }
                
                if (charts.gradeChart) {
                    const gradePlaceholder = document.getElementById('grade-distribution-chart');
                    if (gradePlaceholder) {
                        gradePlaceholder.innerHTML = '<img src="' + charts.gradeChart + '" style="width: 100%; height: 100%; object-fit: contain;">';
                    }
                }
                
                if (charts.ratioChart) {
                    const ratioPlaceholder = document.getElementById('performance-ratio-chart');
                    if (ratioPlaceholder) {
                        ratioPlaceholder.innerHTML = '<img src="' + charts.ratioChart + '" style="width: 100%; height: 100%; object-fit: contain;">';
                    }
                }
            })();
        `);
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const pdfBuffer = await pdfWindow.webContents.printToPDF({
            pageSize: 'A4',
            printBackground: true,
            margins: {
                top: 0.5,
                bottom: 0.5,
                left: 0.5,
                right: 0.5
            }
        });

        const result = await dialog.showSaveDialog({
            defaultPath: fileName,
            filters: [
                { name: 'PDF Files', extensions: ['pdf'] }
            ]
        });

        if (!result.canceled) {
            await fs.writeFile(result.filePath, pdfBuffer);
        }

        pdfWindow.close();
        
        return { success: true };
    } catch (error) {
        console.error('PDF export error:', error);
        return { success: false, error: error.message };
    }
});

// Yvonne
ipcMain.handle('export-department-performance-report', async (event, reportData, fileName) => {
    try {
        const { BrowserWindow, dialog } = require('electron');
        const path = require('path');
        const fs = require('fs').promises;

        const chartData = await event.sender.executeJavaScript(`
            (function() {
                const charts = {};
                
                // Capture Performance Trends Across Assessments Chart
                const assessmentsChart = document.querySelector('.department-student-performance-trend canvas#performanceTrendAssessmentChart');
                if (assessmentsChart) {
                    charts.assessmentsChart = assessmentsChart.toDataURL('image/png');
                }
                
                // Capture Performance Trends Across Assignments Chart 
                const assignmentsChart = document.querySelector('.department-student-performance-trend canvas#performanceTrendAssignmentChart');
                if (assignmentsChart) {
                    charts.assignmentsChart = assignmentsChart.toDataURL('image/png');
                }
                
                // Capture Grade Distribution Chart  
                const gradeChart = document.querySelector('.department-student-grade-distribution canvas#gradeDistributionChart');
                if (gradeChart) {
                    charts.gradeChart = gradeChart.toDataURL('image/png');
                }
                
                // Capture Performance Ratio Chart
                const ratioChart = document.querySelector('.department-student-performance-ratio canvas#departmentStudentPerformanceRatio');
                if (ratioChart) {
                    charts.ratioChart = ratioChart.toDataURL('image/png');
                }
                
                return charts;
            })();
        `);

        const pdfWindow = new BrowserWindow({
            width: 1200,
            height: 800,
            show: false,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                webSecurity: false
            }
        });

        const htmlContent = generateDepartmentReportHTML(reportData);
        
        await pdfWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(htmlContent)}`);
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        await pdfWindow.webContents.executeJavaScript(`
            (function() {
                const charts = ${JSON.stringify(chartData)};
                
                // Replace main performance trends chart placeholder (Assessments)
                if (charts.assessmentsChart) {
                    const assessmentsPlaceholder = document.querySelector('#performance-trends-chart');
                    if (assessmentsPlaceholder) {
                        assessmentsPlaceholder.innerHTML = '<img src="' + charts.assessmentsChart + '" style="width: 100%; height: 100%; object-fit: contain; border-radius: 8px;">';
                        assessmentsPlaceholder.style.background = 'white';
                    }
                }
                
                // Replace assignments chart placeholder (Page 2)
                if (charts.assignmentsChart) {
                    const assignmentsPlaceholder = document.querySelector('#assignments-trends-chart');
                    if (assignmentsPlaceholder) {
                        assignmentsPlaceholder.innerHTML = '<img src="' + charts.assignmentsChart + '" style="width: 100%; height: 100%; object-fit: contain; border-radius: 8px;">';
                        assignmentsPlaceholder.style.background = 'white';
                    }
                }
                
                // Replace grade distribution chart placeholder
                if (charts.gradeChart) {
                    const gradePlaceholder = document.querySelector('#grade-distribution-chart');
                    if (gradePlaceholder) {
                        gradePlaceholder.innerHTML = '<img src="' + charts.gradeChart + '" style="width: 100%; height: 100%; object-fit: contain; border-radius: 8px;">';
                        gradePlaceholder.style.background = 'white';
                    }
                }
                
                // Replace performance ratio chart placeholder
                if (charts.ratioChart) {
                    const ratioPlaceholder = document.querySelector('#performance-ratio-chart');
                    if (ratioPlaceholder) {
                        ratioPlaceholder.innerHTML = '<img src="' + charts.ratioChart + '" style="width: 100%; height: 100%; object-fit: contain; border-radius: 8px;">';
                        ratioPlaceholder.style.background = 'white';
                    }
                }
                
                // Ensure all fonts and styles are loaded
                const style = document.createElement('style');
                style.textContent = \`
                    * {
                        -webkit-print-color-adjust: exact !important;
                        color-adjust: exact !important;
                    }
                    
                    .chart-placeholder img {
                        max-width: 100% !important;
                        max-height: 100% !important;
                        width: auto !important;
                        height: auto !important;
                    }
                \`;
                document.head.appendChild(style);
            })();
        `);
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const pdfBuffer = await pdfWindow.webContents.printToPDF({
            pageSize: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            margins: {
                top: 0.4,
                bottom: 0.4,
                left: 0.4,
                right: 0.4
            },
            scale: 0.9,
            displayHeaderFooter: false,
            landscape: false
        });

        const result = await dialog.showSaveDialog({
            defaultPath: fileName || 'Department-Performance-Report.pdf',
            filters: [
                { name: 'PDF Files', extensions: ['pdf'] },
                { name: 'All Files', extensions: ['*'] }
            ]
        });

        if (result.canceled) {
            pdfWindow.close();
            return { success: false, cancelled: true };
        }

        if (result.filePath) {
            await fs.writeFile(result.filePath, pdfBuffer);
        }
        pdfWindow.close();
        
        return { success: true };
        
    } catch (error) {
        console.error('PDF export error:', error);
        return { success: false, error: error.message };
    }
});

ipcMain.handle('export-file', async (event, filename, dataArray) => {
    if (!dataArray || typeof dataArray !== 'string') {
        return { success: false, error: 'No CSV content to export.' };
    }

    const { canceled, filePath } = await dialog.showSaveDialog({
        defaultPath: `${filename}.csv`,
        filters: [{ name: 'CSV Files', extensions: ['csv'] }]
    });

    if (canceled || !filePath) {
        return { success: false, error: 'User cancelled' };
    }

    try {
        fs.writeFileSync(filePath, dataArray, 'utf8');
        return { success: true };
    } catch (err) {
        return { success: false, error: err.message };
    }
})

// Xin Hui
ipcMain.handle('getStudentFinalMarks', async (event, studentNumber) => {
    try {
        const result = await getStudentFinalMarks(studentNumber);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('getStudentIntakeByUserId', async (event, userId) => {
    try {
        return await getStudentIntakeByUserId(userId);
    } catch (error) {
        console.error(error);
        return null;
    }
});

ipcMain.handle('getRunningCoursesThisWeek', async (event, intakeId) => {
    try {
        const result = await getRunningCoursesThisWeek(intakeId);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('getAbsentCount', async (event, studentNumber) => {
    try {
        const count = await getAbsentCount(studentNumber);
        return count;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('getStudentIntakeInfo', async (event, userId) => {
    try {
        const result = await getStudentIntakeInfo(userId);
        return result;
    } catch (error) {
        console.error(error);
        return { success: false, error: error.message };
    }
});

ipcMain.handle('getStudentAssessmentMarksWithDetails', async (event, studentNumber) => {
    try {
        const result = await getStudentAssessmentMarksWithDetails(studentNumber);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('getStudentAssignmentMarksWithDetails', async (event, studentNumber) => {
    try {
        const result = await getStudentAssignmentMarksWithDetails(studentNumber);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('getStudentExamMarksWithDetails', async (event, studentNumber) => {
    try {
        const result = await getStudentExamMarksWithDetails(studentNumber);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('getStudentAtRiskStatus', async (event, userId) => {
    try {
        const result = await getStudentAtRiskStatus(userId);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('getStudentSpecialCaseStatus', async (event, userId) => {
    try {
        const result = await getStudentSpecialCaseStatus(userId);
        return result;
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Shea Wen
ipcMain.handle('fetch-all-pending-extra-request', async (event, running_course_id) => {
    try {
        const result = await fetchAllPendingExtraClassRequest(running_course_id);
        return result; // need to be careful here, don't nest the result array into another array
    } catch (error) {
        return { success: false, error: error.message };
    }
})

ipcMain.handle('fetch-all-pending-cancel-class-request', async (event, running_course_id) => {
    try {
        const result = await fetchAllPendingCancelClassRequest(running_course_id);
        return result; // need to be careful here, don't nest the result array into another array
    } catch (error) {
        return { success: false, error: error.message };
    }
})

ipcMain.handle('fetch-all-processed-extra-request', async (event, running_course_id) => {
    try {
        const result = await fetchAllProcessedExtraClassRequest(running_course_id);
        return result; // need to be careful here, don't nest the result array into another array
    } catch (error) {
        return { success: false, error: error.message };
    }
})

ipcMain.handle('fetch-all-processed-cancel-class-request', async (event, running_course_id) => {
    try {
        const result = await fetchAllProcessedCancelClassRequest(running_course_id);
        return result; // need to be careful here, don't nest the result array into another array
    } catch (error) {
        return { success: false, error: error.message };
    }
})

// Attendance Data Handlers
ipcMain.handle('get-student-attendance-data', async (event, userId) => {
    try {
        return await getStudentAttendanceData(userId);
    } catch (error) {
        console.error('Error in get-student-attendance-data handler:', error);
        throw error;
    }
});

ipcMain.handle('get-attendance-summary', async (event, userId) => {
    try {
        return await getAttendanceSummary(userId);
    } catch (error) {
        console.error('Error in get-attendance-summary handler:', error);
        throw error;
    }
});

ipcMain.handle('get-course-attendance-details', async (event, userId, courseCode) => {
    try {
        return await getCourseAttendanceDetails(userId, courseCode);
    } catch (error) {
        console.error('Error in get-course-attendance-details handler:', error);
        throw error;
    }
});

ipcMain.handle('get-overall-attendance-stats', async (event, userId) => {
    try {
        return await getOverallAttendanceStats(userId);
    } catch (error) {
        console.error('Error in get-overall-attendance-stats handler:', error);
        throw error;
    }
});

ipcMain.handle('get-student-attendance-data-direct', async (event, userId) => {
    try {
        return await getStudentAttendanceDataDirect(userId);
    } catch (error) {
        console.error('Error in get-student-attendance-data-direct handler:', error);
        throw error;
    }
});

// Helper Function Handlers
ipcMain.handle('validate-user-id', async (event, userId) => {
    try {
        return validateUserId(userId);
    } catch (error) {
        console.error('Error in validate-user-id handler:', error);
        throw error;
    }
});

ipcMain.handle('handle-supabase-error', async (event, error, operation) => {
    try {
        return handleSupabaseError(error, operation);
    } catch (handledError) {
        console.error('Error in handle-supabase-error handler:', handledError);
        throw handledError;
    }
});

ipcMain.handle('test-attendance-functions', async (event, userId) => {
    try {
        return await testAttendanceFunctions(userId);
    } catch (error) {
        console.error('Error in test-attendance-functions handler:', error);
        throw error;
    }
});


function registerNotificationHandlers() {
    // Generate notifications based on user role
    ipcMain.handle('notifications:generate', async (event, userId, role) => {
        try {
            const result = await notificationService.generateNotifications(userId, role);
            return result;
        } catch (error) {
            console.error('Error generating notifications:', error);
            return { success: false, error: error.message };
        }
    });

    // Get notification statistics
    ipcMain.handle('notifications:getStats', async (event, userId, role) => {
        try {
            const result = await notificationService.getNotificationStats(userId, role);
            return result;
        } catch (error) {
            console.error('Error getting notification stats:', error);
            return { success: false, error: error.message };
        }
    });

    // Generate student-specific notifications
    ipcMain.handle('notifications:generateStudent', async (event, studentId) => {
        try {
            const result = await notificationService.generateStudentNotifications(studentId);
            return result;
        } catch (error) {
            console.error('Error generating student notifications:', error);
            return { success: false, error: error.message };
        }
    });

    // Generate lecturer-specific notifications
    ipcMain.handle('notifications:generateLecturer', async (event, lecturerId) => {
        try {
            const result = await notificationService.generateLecturerNotifications(lecturerId);
            return result;
        } catch (error) {
            console.error('Error generating lecturer notifications:', error);
            return { success: false, error: error.message };
        }
    });

    // Generate coordinator-specific notifications
    ipcMain.handle('notifications:generateCoordinator', async (event, coordinatorId) => {
        try {
            const result = await notificationService.generateCoordinatorNotifications(coordinatorId);
            return result;
        } catch (error) {
            console.error('Error generating coordinator notifications:', error);
            return { success: false, error: error.message };
        }
    });

    // Check specific student grades
    ipcMain.handle('notifications:checkGrades', async (event, studentId) => {
        try {
            const result = await notificationService.checkStudentGrades(studentId);
            return { success: true, result };
        } catch (error) {
            console.error('Error checking grades:', error);
            return { success: false, error: error.message };
        }
    });

    // Check specific student attendance
    ipcMain.handle('notifications:checkAttendance', async (event, studentId) => {
        try {
            const result = await notificationService.checkStudentAttendance(studentId);
            return { success: true, result };
        } catch (error) {
            console.error('Error checking attendance:', error);
            return { success: false, error: error.message };
        }
    });

    // Check lecturer grading due dates
    ipcMain.handle('notifications:checkGradingDueDates', async (event, lecturerId) => {
        try {
            const result = await notificationService.checkLecturerGradingDueDates(lecturerId);
            return { success: true, result };
        } catch (error) {
            console.error('Error checking grading due dates:', error);
            return { success: false, error: error.message };
        }
    });

    // Check course compliance for lecturer
    ipcMain.handle('notifications:checkCourseCompliance', async (event, lecturerId) => {
        try {
            const result = await notificationService.checkLecturerCourseCompliance(lecturerId);
            return { success: true, result };
        } catch (error) {
            console.error('Error checking course compliance:', error);
            return { success: false, error: error.message };
        }
    });

    // Check department compliance for coordinator
    ipcMain.handle('notifications:checkDepartmentCompliance', async (event, departmentId) => {
        try {
            const result = await notificationService.checkDepartmentCourseCompliance(departmentId);
            return { success: true, result };
        } catch (error) {
            console.error('Error checking department compliance:', error);
            return { success: false, error: error.message };
        }
    });

    console.log('Notification IPC handlers registered successfully');
}

/**
 * Unregister all notification-related IPC handlers
 */
function unregisterNotificationHandlers() {
    const channels = [
        'notifications:generate',
        'notifications:getStats',
        'notifications:generateStudent',
        'notifications:generateLecturer',
        'notifications:generateCoordinator',
        'notifications:checkGrades',
        'notifications:checkAttendance',
        'notifications:checkGradingDueDates',
        'notifications:checkCourseCompliance',
        'notifications:checkDepartmentCompliance'
    ];

    channels.forEach(channel => {
        ipcMain.removeAllListeners(channel);
    });

    console.log('Notification IPC handlers unregistered');
}

module.exports = {
    registerNotificationHandlers,
    unregisterNotificationHandlers
};