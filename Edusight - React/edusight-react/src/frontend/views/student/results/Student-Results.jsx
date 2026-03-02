import { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import '../../../assets/css/student/results/results.css';

export default function StudentResults() {
  const chartRef = useRef(null);
  const chartInstanceRef = useRef(null);
  const [chartMarksData, setChartMarksData] = useState([]);
  const [detailMarksData, setDetailMarksData] = useState([]);
  const [selectedResultType, setSelectedResultType] = useState('final');
  const [selectedDetailResultType, setSelectedDetailResultType] = useState('final');
  const [studentNumber, setStudentNumber] = useState(null);

  useEffect(() => {
    const userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
    if (userId) {
      setStudentNumber(userId);
    } else {
      setStudentNumber(null);
    }
  }, []);

  // Fetch chart data when result type changes
  useEffect(() => {
    if (!studentNumber) return;

    const fetchMarks = async () => {
      try {
        let data = [];

        if (selectedResultType === 'final') {
          data = await window.electronAPI.getStudentFinalMarks(studentNumber);
        } else if (selectedResultType === 'assignment') {
          data = await window.electronAPI.getStudentAssignmentMarksWithDetails(studentNumber);
        } else if (selectedResultType === 'exam') {
          data = await window.electronAPI.getStudentExamMarksWithDetails(studentNumber);
        } else if (selectedResultType === 'assessment') {
          data = await window.electronAPI.getStudentAssessmentMarksWithDetails(studentNumber);
        }

        console.log("Fetched chartMarksData:", data);
        if (Array.isArray(data)) {
          setChartMarksData(data);
        } else {
          setChartMarksData([]);
        }
      } catch (err) {
        console.error('Chart fetch error:', err);
        setChartMarksData([]);
      }
    };

    fetchMarks();
  }, [selectedResultType, studentNumber]);

  // Fetch detail data when detail type changes
  useEffect(() => {
    if (!studentNumber) return;

    const fetchMarks = async () => {
      try {
        let data = [];

        if (selectedDetailResultType === 'final') {
          data = await window.electronAPI.getStudentFinalMarks(studentNumber);
        } else if (selectedDetailResultType === 'assignment') {
          data = await window.electronAPI.getStudentAssignmentMarksWithDetails(studentNumber);
        } else if (selectedDetailResultType === 'exam') {
          data = await window.electronAPI.getStudentExamMarksWithDetails(studentNumber);
        } else if (selectedDetailResultType === 'assessment') {
          data = await window.electronAPI.getStudentAssessmentMarksWithDetails(studentNumber);
        }

        console.log("Fetched detailMarksData:", data);
        if (Array.isArray(data)) {
          setDetailMarksData(data);
        } else {
          setDetailMarksData([]);
        }
      } catch (err) {
        console.error('Detail fetch error:', err);
        setDetailMarksData([]);
      }
    };

    fetchMarks();
  }, [selectedDetailResultType, studentNumber]);

  useEffect(() => {
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, []);

  // Final marks chart 
  useEffect(() => {
    if (selectedResultType !== 'final') return;
    if (!chartRef.current || chartMarksData.length === 0) return;

    const ctx = chartRef.current.getContext('2d');
    if (chartInstanceRef.current) chartInstanceRef.current.destroy();

    const labels = chartMarksData.map(item => `Course ${item.running_course_id}`);
    const chartData = chartMarksData.map(item => Number(item.student_final_marks));

    chartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Final Marks',
          data: chartData,
          backgroundColor: 'rgba(54, 162, 235, 0.6)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, max: 100 }
        },
        plugins: {
          tooltip: { callbacks: { label: (context) => `Marks: ${context.raw}` } }
        }
      }
    });
  }, [chartMarksData, selectedResultType]);

  // Assignment marks chart
  useEffect(() => {
    if (selectedResultType !== 'assignment') return;
    if (!chartRef.current || chartMarksData.length === 0) return;

    const ctx = chartRef.current.getContext('2d');
    if (chartInstanceRef.current) chartInstanceRef.current.destroy();

    const filteredData = chartMarksData.filter(item => {
      const mark = item.student_assignment_marks;
      return mark !== null && mark !== undefined && String(mark).trim() !== '';
    });

    const labels = filteredData.map(item => item.assignment_title || `Assignment ${item.assignment_id || ''}`);
    const chartData = filteredData.map(item => {
      const n = Number(item.student_assignment_marks);
      return Number.isFinite(n) ? n : 0;
    });

    chartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Assignment Marks',
          data: chartData,
          backgroundColor: 'rgba(255, 159, 64, 0.6)',
          borderColor: 'rgba(255, 159, 64, 1)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, max: 100 } },
        plugins: {
          tooltip: { callbacks: { label: (context) => `Marks: ${context.raw}` } }
        }
      }
    });
  }, [chartMarksData, selectedResultType]);

  // Assessment marks chart 
  useEffect(() => {
    if (selectedResultType !== 'assessment') return;
    if (!chartRef.current || chartMarksData.length === 0) return;

    const ctx = chartRef.current.getContext('2d');
    if (chartInstanceRef.current) chartInstanceRef.current.destroy();

    const filteredData = chartMarksData.filter(item => {
      const mark = item.student_assessment_marks;
      return mark !== null && mark !== undefined && String(mark).trim() !== '';
    });

    const labels = filteredData.map(item => item.assessment_details || `Assessment ${item.assessment_id || ''}`);
    const chartData = filteredData.map(item => {
      const n = Number(item.student_assessment_marks);
      return Number.isFinite(n) ? n : 0;
    });

    chartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Assessment Marks',
          data: chartData,
          backgroundColor: 'rgba(75, 192, 192, 0.6)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, max: 100 } },
        plugins: {
          tooltip: { callbacks: { label: (context) => `Marks: ${context.raw}` } }
        }
      }
    });
  }, [chartMarksData, selectedResultType]);

  // Exam marks chart 
  useEffect(() => {
    if (selectedResultType !== 'exam') return;
    if (!chartRef.current || chartMarksData.length === 0) return;

    const ctx = chartRef.current.getContext('2d');
    if (chartInstanceRef.current) chartInstanceRef.current.destroy();
    const filteredData = chartMarksData.filter(item => {
      const mark = item.student_exam_marks;
      return mark !== null && mark !== undefined && String(mark).trim() !== '';
    });

    const labels = filteredData.map(item => item.exam_details || `Exam ${item.exam_id || ''}`);
    const chartData = filteredData.map(item => {
      const n = Number(item.student_exam_marks);
      return Number.isFinite(n) ? n : 0;
    });

    chartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Exam Marks',
          data: chartData,
          backgroundColor: 'rgba(153, 102, 255, 0.6)',
          borderColor: 'rgba(198, 173, 248, 1)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, max: 100 } },
        plugins: {
          tooltip: { callbacks: { label: (context) => `Marks: ${context.raw}` } }
        }
      }
    });
  }, [chartMarksData, selectedResultType]);

  return (
    <div className="student-results-main-content">
      <h2>Student Results</h2>

      {/* Select Chart Type */}
      <div className="result-type-selector">
        <select id="resultType" value={selectedResultType} onChange={(e) => setSelectedResultType(e.target.value)} className="result-select">
          <option value="final">Final Marks</option>
          <option value="assignment">Assignment Marks</option>
          <option value="exam">Exam Marks</option>
          <option value="assessment">Assessment Marks</option>
        </select>
      </div>

      <div className="chart-container" style={{ height: '400px' }}>
        <canvas ref={chartRef}></canvas>
      </div>

      {/* Select Details Type */}
      <div className="detail-type-selector">
        <h3>
          {selectedDetailResultType === 'final' && 'Final Marks'}
          {selectedDetailResultType === 'assignment' && 'Assignment Marks'}
          {selectedDetailResultType === 'exam' && 'Exam Marks'}
          {selectedDetailResultType === 'assessment' && 'Assessment Marks'}
        </h3>

        <select id="detailResultType" value={selectedDetailResultType} onChange={(e) => setSelectedDetailResultType(e.target.value)} className="result-select">
          <option value="final">Final Marks</option>
          <option value="assignment">Assignment Marks</option>
          <option value="exam">Exam Marks</option>
          <option value="assessment">Assessment Marks</option>
        </select>
      </div>

      <div style={{ height: '20px' }} />

      {/* Details sections */}
      {selectedDetailResultType === 'final' && (
        <div className="details-section">
          {detailMarksData.map((item, index) => (
            <details key={`final-${index}`} className="subject-detail">
              <summary>Course {item.running_course_id}</summary>
              <p><strong>Marks:</strong> {item.student_final_marks}</p>
              <p><strong>Grade:</strong> {item.student_final_grades || 'N/A'}</p>
            </details>
          ))}
        </div>
      )}

      {selectedDetailResultType === 'assignment' && (
        <div className="details-section">
          {detailMarksData.map((item, index) => (
            <details key={`assignment-${index}`} className="subject-detail">
              <summary>{item.assignment_title || `Assignment ${item.assignment_id}`}</summary>
              <p><strong>Marks:</strong> {item.student_assignment_marks}</p>
            </details>
          ))}
        </div>
      )}

      {selectedDetailResultType === 'exam' && (
        <div className="details-section">
          {detailMarksData.map((item, index) => (
            <details key={`exam-${index}`} className="subject-detail">
              <summary>{item.exam_details || `Exam ${item.exam_id}`}</summary>
              <p><strong>Marks:</strong> {item.student_exam_marks}</p>
            </details>
          ))}
        </div>
      )}

      {selectedDetailResultType === 'assessment' && (
        <div className="details-section">
          {detailMarksData.map((item, index) => (
            <details key={`assessment-${index}`} className="subject-detail">
              <summary>{item.assessment_details || `Assessment ${item.assessment_id}`}</summary>
              <p><strong>Marks:</strong> {item.student_assessment_marks}</p>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
