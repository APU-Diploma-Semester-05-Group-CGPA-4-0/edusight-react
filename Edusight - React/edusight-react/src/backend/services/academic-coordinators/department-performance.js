const supabase = require('../../config/supabaseClient.js');

function generateDepartmentReportHTML(data) {
    const safeData = {
        departmentName: data.departmentName || 'Department Name',
        totalStudent: data.totalStudent || 0,
        totalAtRisk: data.totalAtRisk || 0,
        totalSpecialCase: data.totalSpecialCase || 0,
        topStudents: data.topStudents || [],
        topAtRiskStudents: data.topAtRiskStudents || [],
        highestAttendance: data.highestAttendance || [],
        lowestAttendance: data.lowestAttendance || [],
        grade: data.grade || 'N/A',
        // averageAttendance: data.averageAttendance || '0.0',
        generatedDate: data.generatedDate || (() => {
            const d = new Date();
            const dateStr = String(d.getDate()).padStart(2, '0') + '/' +
                            String(d.getMonth() + 1).padStart(2, '0') + '/' +
                            d.getFullYear();            
            return `${dateStr}`;
        })(),
        generatedTime: data.generatedTime || new Date().toLocaleTimeString()
    };

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Department Performance Report</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
                -webkit-print-color-adjust: exact !important;
                color-adjust: exact !important;
            }
            
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                background: white;
            }
            
            .page {
                width: 210mm;
                min-height: 297mm;
                padding: 20mm;
                margin: 0 auto;
                background: white;
                page-break-after: always;
            }
            
            .page:last-child {
                page-break-after: avoid;
            }
            
            .header {
                text-align: center;
                margin-bottom: 30px;
                border-bottom: 3px solid #2563eb;
                padding-bottom: 20px;
            }
            
            .header h1 {
                color: #2563eb;
                font-size: 28px;
                font-weight: 700;
                margin-bottom: 10px;
            }
            
            .header h2 {
                color: #64748b;
                font-size: 20px;
                font-weight: 500;
            }
            
            .report-info {
                display: flex;
                justify-content: space-between;
                margin-bottom: 30px;
                background: #f8fafc;
                padding: 15px;
                border-radius: 8px;
                border-left: 4px solid #2563eb;
            }
            
            .metrics-grid {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 20px;
                margin-bottom: 30px;
            }
            
            .metric-card {
                background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
                padding: 20px;
                border-radius: 12px;
                text-align: center;
                border: 1px solid #e2e8f0;
                box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            }
            
            .metric-card h3 {
                font-size: 14px;
                color: #64748b;
                margin-bottom: 8px;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            
            .metric-card .value {
                font-size: 24px;
                font-weight: 700;
                color: #1e293b;
            }
            
            .metric-card .sub-value {
                font-size: 12px;
                color: #64748b;
                margin-top: 4px;
            }
            
            .charts-section {
                margin-bottom: 40px;
            }
            
            .chart-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 20px;
                margin-bottom: 30px;
            }
            
            .chart-container {
                background: white;
                border-radius: 12px;
                padding: 20px;
                border: 1px solid #e2e8f0;
                box-shadow: 0 2px 4px rgba(0,0,0,0.05);
            }
            
            .chart-container h3 {
                font-size: 16px;
                color: #1e293b;
                margin-bottom: 15px;
                font-weight: 600;
                text-align: center;
            }
            
            .chart-placeholder {
                width: 100%;
                height: 200px;
                background: #f8fafc;
                border: 2px dashed #cbd5e1;
                border-radius: 8px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #64748b;
                font-size: 14px;
            }
            
            .full-width-chart {
                grid-column: span 2;
                height: 350px;
            }
            
            .full-width-chart .chart-placeholder {
                height: 250px;
            }
            
            .students-section {
                margin-bottom: 40px;
            }
            
            .students-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 20px;
            }
            
            .student-list {
                background: white;
                border-radius: 12px;
                padding: 20px;
                border: 1px solid #e2e8f0;
                box-shadow: 0 2px 4px rgba(0,0,0,0.05);
            }
            
            .student-list h3 {
                font-size: 16px;
                color: #1e293b;
                margin-bottom: 15px;
                font-weight: 600;
                padding-bottom: 10px;
                border-bottom: 2px solid #f1f5f9;
            }
            
            .student-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 10px 0;
                border-bottom: 1px solid #f1f5f9;
            }
            
            .student-item:last-child {
                border-bottom: none;
            }
            
            .student-name {
                font-weight: 500;
                color: #1e293b;
                flex: 1;
            }
            
            .student-score {
                font-weight: 600;
                color: #2563eb;
                background: #eff6ff;
                padding: 4px 8px;
                border-radius: 6px;
                font-size: 12px;
            }

            .footer {
                text-align: center;
                color: #64748b;
                font-size: 12px;
                margin-top: 40px;
                padding-top: 20px;
                border-top: 1px solid #e2e8f0;
            }
            
            .no-data {
                text-align: center;
                color: #64748b;
                font-style: italic;
                padding: 20px;
            }
            
            @media print {
                .page {
                    margin: 0;
                    box-shadow: none;
                }
                
                * {
                    -webkit-print-color-adjust: exact !important;
                    color-adjust: exact !important;
                }
            }
        </style>
    </head>
    <body>
        <!-- Page 1: Overview and Main Charts -->
        <div class="page">
            <div class="header">
                <h1>Department Performance Report</h1>
                <h2>${safeData.departmentName}</h2>
            </div>
            
            <div class="report-info">
                <div>
                    <strong>Report Generated:</strong> ${safeData.generatedDate} at ${safeData.generatedTime}
                </div>
                <div>
                    <strong>Department Average Grade:</strong> ${safeData.grade}
                </div>
            </div>
            
            <div class="metrics-grid">
                <div class="metric-card">
                    <h3>Total Students</h3>
                    <div class="value">${safeData.totalStudent}</div>
                </div>
                <div class="metric-card">
                    <h3>At-Risk Students</h3>
                    <div class="value">${safeData.totalAtRisk}</div>
                </div>
                <div class="metric-card">
                    <h3>Special Cases</h3>
                    <div class="value">${safeData.totalSpecialCase}</div>
                </div>
            </div>
            
            <div class="charts-section">
                <div class="chart-grid">
                    <div class="chart-container full-width-chart">
                        <h3>Performance Trends Across Assessments</h3>
                        <div id="performance-trends-chart" class="chart-placeholder">
                            No data available
                        </div>
                    </div>
                </div>
                
                <div class="chart-grid">
                    <div class="chart-container">
                        <h3>Grade Distribution</h3>
                        <div id="grade-distribution-chart" class="chart-placeholder">
                            No data available
                        </div>
                    </div>
                    <div class="chart-container">
                        <h3>Pass/Fail Ratio</h3>
                        <div id="performance-ratio-chart" class="chart-placeholder">
                            No data available
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Page 2: Student Performance Details -->
        <div class="page">
            <div class="header">
                <h1>Student Performance Details</h1>
                <h2>${safeData.departmentName}</h2>
            </div>
            
            <div class="charts-section">
                <div class="chart-container full-width-chart">
                    <h3>Performance Trends Across Assignments</h3>
                    <div id="assignments-trends-chart" class="chart-placeholder">
                        No data available
                    </div>
                </div>
            </div>
            
            <div class="students-section">
                <div class="students-grid">
                    <div class="student-list">
                        <h3>🏆 Top Performing Students</h3>
                        ${safeData.topStudents.length > 0 ? 
                            safeData.topStudents.map(student => `
                                <div class="student-item">
                                    <span class="student-name">${student.student_name || 'Unknown Student'}</span>
                                    <span class="student-score">${student.final_marks || '0'}%</span>
                                </div>
                            `).join('') : 
                            '<div class="no-data">No data available</div>'
                        }
                    </div>
                    
                    <div class="student-list">
                        <h3>⚠️ At-Risk Students</h3>
                        ${safeData.topAtRiskStudents.length > 0 ? 
                            safeData.topAtRiskStudents.map(student => `
                                <div class="student-item">
                                    <span class="student-name">${student.student_name || 'Unknown Student'}</span>
                                    <span class="student-score">${student.final_marks || '0'}%</span>
                                </div>
                            `).join('') : 
                            '<div class="no-data">No at-risk students</div>'
                        }
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Page 3: Student Performance Details (continue) -->
        <div class="page">
            <div class="students-grid" style="margin-top: 20px;">
                <div class="student-list">
                    <h3>📈 Highest Attendance</h3>
                    ${safeData.highestAttendance.length > 0 ? 
                        safeData.highestAttendance.map(student => `
                            <div class="student-item">
                                <span class="student-name">${student.student_name || 'Unknown Student'}</span>
                                <span class="student-score">${student.final_attendance || '0'}%</span>
                            </div>
                        `).join('') : 
                        '<div class="no-data">No attendance data available</div>'
                    }
                </div>
                
                <div class="student-list">
                    <h3>📉 Lowest Attendance</h3>
                    ${safeData.lowestAttendance.length > 0 ? 
                        safeData.lowestAttendance.map(student => `
                            <div class="student-item">
                                <span class="student-name">${student.student_name || 'Unknown Student'}</span>
                                <span class="student-score">${student.final_attendance || '0'}%</span>
                            </div>
                        `).join('') : 
                        '<div class="no-data">No attendance data available</div>'
                    }
                </div>
            </div>
            
            <div class="footer">
                <p>Report generated on ${safeData.generatedDate}
            </div>
        </div>
    </body>
    </html>
    `;
}

module.exports = { generateDepartmentReportHTML };