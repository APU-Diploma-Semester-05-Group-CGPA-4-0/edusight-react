const supabase = require('../../../../../config/supabaseClient.js');


async function fetchRunningCoursesByCourse(courseCode) {
    try {
        const { data, error } = await supabase
            .from("RUNNING_COURSE_T")
            .select(`
                *,
                USER_T (
                    user_full_name
                ),
                COURSE_T (
                    course_name
                )
            `)
            .eq('course_code', courseCode);

        if (error) throw error;

        if (!data || data.length === 0) {
            return { success: false, error: "No data found for the given course." };
        }

        return { success: true, result: data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function updateMultipleRows(tableName, updatedFields, matchFields) {
    const trimmedMatchFields = {};
    for (const key in matchFields) {
        const value = matchFields[key];
        trimmedMatchFields[key] = typeof value === 'string' ? value.trim() : value;
    }

    const { data, error } = await supabase
        .from(tableName)
        .update(updatedFields)
        .match(trimmedMatchFields)
        .select();

    if (error) {
        return { success: false, updatedRows: null, error: error.message };
    }

    if (!data || data.length === 0) {
        return { success: false, updatedRows: [], error: 'No matching rows found.' };
    }

    return { success: true, updatedRows: data, error: null };
}

async function getCourseIntakes(courseCode) {
  // 1. Get enrolled intakes from RUNNING_COURSE_T
    const { data: enrolled, error: enrolledError } = await supabase
        .from('RUNNING_COURSE_T')
        .select('intake_id, INTAKE_T(intake_name)')
        .eq('course_code', courseCode);

    if (enrolledError) throw enrolledError;

    const enrolledIntakeIds = enrolled.map(item => item.intake_id);

    // 2. Get all intakes from INTAKE_T
    const { data: allIntakes, error: allError } = await supabase
        .from('INTAKE_T')
        .select('intake_id, intake_name');

    if (allError) throw allError;

    // 3. Filter unenrolled
    const unenrolled = allIntakes.filter(
        intake => !enrolledIntakeIds.includes(intake.intake_id)
    );

    return {
        enrolled: enrolled.map(item => ({
        intake_id: item.intake_id,
        intake_name: item.INTAKE_T.intake_name
        })),
        unenrolled
    };
}

function generateReportHTML(data) {
    const { courseData, atRiskCount, specialCaseCount, topStudents, atRiskStudents, specialCaseStudents, generatedDate, generatedTime } = data;
    
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            @page {
                size: A4;
                margin: 15mm;
            }
            
            body { 
                font-family: Arial, sans-serif; 
                margin: 0; 
                padding: 0;
                color: #333; 
                background: white;
                font-size: 12px;
                line-height: 1.4;
            }
            
            .page-break { 
                page-break-before: always; 
            }
            
            .no-break { 
                page-break-inside: avoid; 
            }
            
            .header { 
                text-align: center; 
                margin-bottom: 20px; 
                padding-bottom: 15px;
                border-bottom: 2px solid #eee;
            }
            
            .title { 
                font-size: 22px; 
                font-weight: bold; 
                margin-bottom: 8px; 
                color: #333;
            }
            
            .subtitle { 
                font-size: 16px; 
                color: #666; 
                margin-bottom: 5px; 
            }
            
            .meta { 
                font-size: 11px; 
                color: #999; 
            }
            
            .stats-container { 
                display: flex; 
                gap: 15px; 
                margin: 15px 0; 
                page-break-inside: avoid;
            }
            
            .stat-card { 
                flex: 1; 
                padding: 20px; 
                border-radius: 12px; 
                text-align: center;
                border: 2px solid;
            }
            
            .at-risk-card { 
                background: #fce7ea; 
                border-color: #ed7087;
                color: #ed7087;
            }
            
            .special-case-card { 
                background: #fff3cd; 
                border-color: #ffaa0d;
                color: #ffaa0d;
            }
            
            .stat-number { 
                font-size: 36px; 
                font-weight: bold; 
                margin: 10px 0; 
            }
            
            .stat-icon { 
                font-size: 24px; 
                margin-bottom: 8px; 
            }
            
            .stat-label {
                font-size: 14px;
                font-weight: 600;
            }
            
            .chart-container { 
                background: #f8f9fa; 
                border-radius: 12px; 
                padding: 20px; 
                margin: 15px 0;
                border: 1px solid #dee2e6;
                page-break-inside: avoid;
            }
            
            .chart-title { 
                color: #333; 
                font-size: 16px; 
                font-weight: bold; 
                margin-bottom: 15px; 
                text-align: center;
            }
            
            .chart-placeholder { 
                height: 250px; 
                background: white; 
                border-radius: 8px; 
                display: flex; 
                align-items: center; 
                justify-content: center; 
                color: #666;
                border: 1px solid #dee2e6;
            }
            
            .students-section {
                margin: 20px 0;
            }
            
            .students-grid { 
                display: grid; 
                grid-template-columns: 1fr 1fr 1fr; 
                gap: 15px; 
                margin: 15px 0;
            }
            
            .student-list { 
                background: #f8f9fa; 
                border-radius: 12px; 
                padding: 15px;
                border: 1px solid #dee2e6;
                min-height: 200px;
            }
            
            .list-title { 
                font-weight: bold; 
                margin-bottom: 15px; 
                font-size: 14px;
                text-align: center;
                padding-bottom: 8px;
                border-bottom: 2px solid #dee2e6;
            }
            
            .at-risk-title { 
                color: #ed7087; 
                border-bottom-color: #ed7087;
            }
            
            .special-case-title { 
                color: #ffaa0d; 
                border-bottom-color: #ffaa0d;
            }
            
            .student-item { 
                display: flex; 
                justify-content: space-between; 
                align-items: center;
                padding: 8px 0; 
                border-bottom: 1px solid #dee2e6;
                font-size: 11px;
            }
            
            .student-item:last-child { 
                border-bottom: none; 
            }
            
            .student-name-container {
                display: flex;
                align-items: center;
            }
            
            .student-rank { 
                color: #666; 
                margin-right: 8px;
                font-weight: bold;
                min-width: 20px;
            }
            
            .student-name {
                color: #333;
            }
            
            .student-score { 
                font-weight: bold; 
                color: #333;
                background: #e9ecef;
                padding: 2px 6px;
                border-radius: 4px;
                font-size: 10px;
            }
            
            .charts-grid { 
                display: grid; 
                grid-template-columns: 1fr 1fr; 
                gap: 15px; 
                margin: 15px 0;
            }
            
            .course-info { 
                margin: 15px 0; 
                padding: 15px; 
                background: #f8f9fa; 
                border-radius: 12px;
                border: 1px solid #dee2e6;
                page-break-inside: avoid;
            }
            
            .info-item { 
                margin: 6px 0;
                font-size: 12px;
            }
            
            .info-label { 
                font-weight: bold; 
                color: #555;
                display: inline-block;
                min-width: 100px;
            }
            
            .empty-state {
                color: #666;
                font-style: italic;
                text-align: center;
                padding: 20px;
                font-size: 11px;
            }
        </style>
    </head>
    <body>
        <!-- PAGE 1: Header, Stats, and Main Chart -->
        <div class="header no-break">
            <div class="title">Course Performance Report</div>
            <div class="subtitle">${courseData.course_name || 'N/A'} | ${courseData.course_code || 'N/A'}</div>
            <div class="meta">Generated on ${generatedDate} at ${generatedTime}</div>
        </div>
        
        <div class="course-info no-break">
            <div class="info-item"><span class="info-label">Intakes:</span> ${courseData.course_intake || 'N/A'}</div>
            <div class="info-item"><span class="info-label">Taught by:</span> ${courseData.lecturer_name || 'N/A'}</div>
            <div class="info-item"><span class="info-label">Course Period:</span> ${courseData.running_course_start_date || 'N/A'} - ${courseData.running_course_end_date || 'N/A'}</div>
            ${courseData.running_course_description && courseData.running_course_description !== 'No description provided.' ? 
                `<div class="info-item"><span class="info-label">Description:</span> ${courseData.running_course_description}</div>` : ''}
        </div>

        <div class="stats-container no-break">
            <div class="stat-card at-risk-card">
                <div class="stat-icon">⚠</div>
                <div class="stat-label">At-Risk Students</div>
                <div class="stat-number">${atRiskCount || 0}</div>
            </div>
            <div class="stat-card special-case-card">
                <div class="stat-icon">♥</div>
                <div class="stat-label">Special Case Students</div>
                <div class="stat-number">${specialCaseCount || 0}</div>
            </div>
        </div>

        <div class="chart-container no-break">
            <div class="chart-title">Performance Trends across Assessments (%)</div>
            <div class="chart-placeholder" id="performance-trends-chart">
                Performance trends chart will be inserted here
            </div>
        </div>

        <!-- PAGE 2: Student Lists -->
        <div class="page-break">
            <div class="students-section">
                <div class="students-grid">
                    <div class="student-list">
                        <div class="list-title">Top Students</div>
                        ${topStudents && topStudents.length > 0 ? 
                            topStudents.slice(0, 12).map((student, index) => 
                                `<div class="student-item">
                                    <div class="student-name-container">
                                        <span class="student-rank">${index + 1}</span>
                                        <span class="student-name">${student.student_name || 'N/A'}</span>
                                    </div>
                                    <span class="student-score">${student.final_mark || 'N/A'}%</span>
                                </div>`
                            ).join('') : 
                            '<div class="empty-state">No top students data available</div>'}
                    </div>
                    
                    <div class="student-list">
                        <div class="list-title at-risk-title">At-Risk Students</div>
                        ${atRiskStudents && atRiskStudents.length > 0 ? 
                            atRiskStudents.slice(0, 12).map((student, index) => 
                                `<div class="student-item">
                                    <div class="student-name-container">
                                        <span class="student-rank">${index + 1}</span>
                                        <span class="student-name">${student.student_name || 'N/A'}</span>
                                    </div>
                                    <span class="student-score">${student.final_mark || 'N/A'}%</span>
                                </div>`
                            ).join('') : 
                            '<div class="empty-state">No at-risk students</div>'}
                    </div>
                    
                    <div class="student-list">
                        <div class="list-title special-case-title">Special Case Students</div>
                        ${specialCaseStudents && specialCaseStudents.length > 0 ? 
                            specialCaseStudents.slice(0, 12).map((student, index) => 
                                `<div class="student-item">
                                    <div class="student-name-container">
                                        <span class="student-rank">${index + 1}</span>
                                        <span class="student-name">${student.student_name || 'N/A'}</span>
                                    </div>
                                    <span class="student-score">${student.final_mark || 'N/A'}%</span>
                                </div>`
                            ).join('') : 
                            '<div class="empty-state">No special case students</div>'}
                    </div>
                </div>
            </div>

            <div class="charts-grid">
                <div class="chart-container">
                    <div class="chart-title">Grade Distribution</div>
                    <div class="chart-placeholder" id="grade-distribution-chart">
                        Grade distribution chart will be inserted here
                    </div>
                </div>
                
                <div class="chart-container">
                    <div class="chart-title">Overall Performance Ratio</div>
                    <div class="chart-placeholder" id="performance-ratio-chart">
                        Performance ratio chart will be inserted here
                    </div>
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
}

module.exports = { fetchRunningCoursesByCourse, updateMultipleRows, getCourseIntakes, generateReportHTML };
// module.exports = { fetchRunningCourseByCodeAndIntake };
