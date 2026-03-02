import { displayFilterOptions, fetchBarChartData } from '../../../../../../backend/services/academic-coordinators/academic-coordinator-course-comparison';
import '../../../../../assets/css/shared/courses/specific-courses/course-comparison/course-comparison.css';
import { useState, useEffect, useRef } from 'react';
import { useToast } from '../../../toast-notification/Toast-Notification';
import {
    Chart,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';

Chart.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);


export default function CoursesComparison({ role }) {
    const [NoDataImg, setNoDataImg] = useState('');
                
            useEffect(() => {
                const loadNoDataImage = async () => {
                    try {
                        const result = await window.electronAPI.getFileUrl("no-data img.png", "global");
                        console.log("my no data image", result);
                        setNoDataImg(result);
                    } catch (error) {
                        console.error('Failed to load image:', error);
                    }
                };
                loadNoDataImage();
            }, []);

    const running_course_id = localStorage.getItem('running_course_id'); // Get the running course ID from localStorage
    const { showToast } = useToast();
    const chartRef = useRef(null);
    const chartInstance = useRef(null);
    const [chartData, setChartData] = useState(null);
    const [showOptions, setShowOptions] = useState(false);
    const [intakeID, setIntakeID] = useState([]);
    const [selectedIntake1, setSelectedIntake1] = useState("none");
    const [selectedIntake2, setSelectedIntake2] = useState("none");
    const [selectedAspects, setSelectedAspects] = useState([]);
    const [loading, setLoading] = useState(false);

    const toggleDropdown = () => {
        setShowOptions(!showOptions);
    };

    // fetch available intake
    useEffect(() => {
        async function fetchIntake() {
            const result = await displayFilterOptions(running_course_id);
            if (result.success) {
                setIntakeID(result.intakeID || []);
                console.log('intake id: ', result.intakeID)
            } else {
                setIntakeID([]);
                console.error(result.error);
            }
        }
        fetchIntake();
    }, []);

    // when aspects is checked and unchecked
    const handleAspectChange = (e) => {
        const { value, checked } = e.target;
        if (checked) {
            setSelectedAspects((prev) => [...prev, value]);
        } else {
            setSelectedAspects((prev) => prev.filter((v) => v !== value));
        }
    };

    // pass selected intakes and aspects to backend
    const handleApply = async () => {
        if (selectedIntake1 === "none" || selectedIntake2 === "none") {
            showToast("Please select an intake for both filters", "error");
            return;
        }

        if (selectedIntake1 === selectedIntake2) {
            showToast("Please select different intakes", "error");
            return;
        }

        if (selectedAspects.length === 0) {
            showToast("Please select at least one aspect before proceeding", "error");
            return;
        }
        console.log("Selected aspects:", selectedAspects);

        setLoading(true);
        const response = await fetchBarChartData(selectedIntake1, selectedIntake2, selectedAspects);
        if (response.success) {
            setChartData(response.data)
            console.log('data: ', response)
        } else {
            console.error(response.error);
            showToast(response.error, 'error');
        }
        setLoading(false);
    };

    // clear all aspects
    const handleClearAll = () => {
        setSelectedAspects([]);
        setChartData(null);
    };

    // detect theme changes
    const [theme, setTheme] = useState(document.body.getAttribute('data-theme') || 'light');
    useEffect(() => {
        const observer = new MutationObserver(() => {
            const newTheme = document.body.getAttribute('data-theme') || 'light';
            setTheme(newTheme);
        });

        observer.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-theme']
        });

        return () => observer.disconnect();
    }, []);

    // render chart 
    useEffect(() => {
        if (!chartData) return;

        if (chartInstance.current) {
            chartInstance.current.destroy();
        }

        const ctx = chartRef.current.getContext('2d');
        const isDarkTheme = theme === 'dark';
        const labelMap = {
            specialCaseStudent: "Special Case Students",
            studentAttendanceRate: "Student Attendance Rate",
            classCancellationRate: "Class Cancellation Rate",
            passRate: "Pass Rate",
            remedialClassConducted: "Remedial Classes Conducted",
            studentAtRisk: "Students At Risk",
            totalLecturer: "Total Lecturers",
            totalStudent: "Total Students"
        };
        const labelDisplayed = Object.keys(chartData).map(key => labelMap[key] || key);
        const labels = Object.keys(chartData);
        const intake1Values = labels.map(label => chartData[label].intake1);
        const intake2Values = labels.map(label => chartData[label].intake2);
        const intake1Label = intakeID.find(i => i.running_course_id === selectedIntake1)?.intake_id || selectedIntake1;
        const intake2Label = intakeID.find(i => i.running_course_id === selectedIntake2)?.intake_id || selectedIntake2;

        chartInstance.current = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labelDisplayed,
                datasets: [
                    {
                        label: intake1Label,
                        data: intake1Values,
                        backgroundColor: isDarkTheme ? '#9ed3ffff' : '#d8f3ff', // light sky blue
                        borderRadius: 5
                    },
                    {
                        label: intake2Label,
                        data: intake2Values,
                        backgroundColor: isDarkTheme ? '#cdafffff' : '#f0e9ff', // thistle
                        borderRadius: 5
                    }
                ],
            },
            options: {
                responsive: true,
                layout: {
                    padding: {
                        top: 40 // increase space above the chart for legend + labels
                    }
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            font: {
                                size: 15,
                                family: 'Century Gothic'
                            },
                            color: isDarkTheme ? '#CCCCCC' : '#000',
                        }
                    },
                    title: { display: false },
                    datalabels: {
                        color: isDarkTheme ? '#CCCCCC' : '#000',
                        anchor: 'end',
                        align: 'top',
                        font: {
                            family: 'Century Gothic',
                            weight: 'bold'
                        },
                        formatter: (value) => Number.isInteger(value) ? value : value.toFixed(2)
                    },
                },
                scales: {
                    x: {
                        ticks: {
                            autoSkip: false,
                            maxRotation: 45,
                            minRotation: 45,
                            font: {
                                size: 13,
                                family: 'Century Gothic'
                            },
                            color: isDarkTheme ? '#CCCCCC' : '#000',
                        }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function (value) {
                                return Number.isInteger(value) ? value : null;
                            },
                            font: {
                                size: 13,
                                family: 'Century Gothic'
                            },
                            color: isDarkTheme ? '#CCCCCC' : '#000',
                        }
                    },
                },
            },
            plugins: [ChartDataLabels],
        });

        return () => {
            if (chartInstance.current) {
                chartInstance.current.destroy();
            }
        };
    }, [chartData, selectedIntake1, selectedIntake2, theme]);

    return (
        <>
            {role === 'lecturer' && (
                <>
                    <p>Lecturer Course Overview</p>
                </>
            )}

            {role === 'academic-coordinator' && (
                <>
                    <div className="course-comparison-main-content">
                        <p className="course-comparison-title">Course Performance Comparison</p>
                        <div className="course-comparison-filter">
                            <div className="course-comparison-intake-box">
                                <div className="course-comparison-intake-1-box">
                                    <p className="course-comparison-intake">Intake</p>
                                    <select className="course-comparison-intake-1"
                                        value={selectedIntake1}
                                        onChange={(e) => setSelectedIntake1(e.target.value)}
                                    >
                                        <option value="none">Select intake...</option>
                                        {intakeID.map((i) => (
                                            <option key={i.running_course_id} value={i.running_course_id}>{i.intake_id}</option>
                                        ))}
                                    </select>
                                </div>
                                <p className="course-comparison-vs">VS</p>
                                <div className="course-comparison-intake-2-box">
                                    <p className="course-comparison-intake">Intake</p>
                                    <select className="course-comparison-intake-2"
                                        value={selectedIntake2}
                                        onChange={(e) => setSelectedIntake2(e.target.value)}
                                    >
                                        <option value="none">Select intake...</option>
                                        {intakeID.map((i) => (
                                            <option key={i.running_course_id} value={i.running_course_id}>{i.intake_id}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="course-comparison-aspects">
                                <div className={`course-comparison-aspects-box ${showOptions ? 'expanded' : ''}`}>
                                    <div className={`course-comparison-aspects-dropdown ${showOptions ? 'expanded' : ''}`}>
                                        <p className="course-comparison-aspects-title">Aspects</p>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="17" height="11" viewBox="0 0 17 11" fill="none" onClick={toggleDropdown} style={{ cursor: 'pointer' }}>
                                            <path d="M1.01544 1.75L8.50771 9.25L16 1.75" stroke="#2F2F2F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                                        </svg>
                                    </div>

                                    {/* Aspects Dropdown */}
                                    {showOptions && (
                                        <div className="course-comparison-options-box">
                                            <div className="course-comparison-aspects-options">
                                                <div className="course-comparison-aspects-1">
                                                    <div className="course-comparison-aspects-options-box">
                                                        <input type="checkbox"
                                                            id='student-at-risk'
                                                            value="studentAtRisk"
                                                            checked={selectedAspects.includes("studentAtRisk")}
                                                            onChange={handleAspectChange}
                                                        />
                                                        <label htmlFor="student-at-risk">Student At Risk</label>
                                                    </div>
                                                    <div className="course-comparison-aspects-options-box">
                                                        <input type="checkbox"
                                                            id='special-case-student'
                                                            value="specialCaseStudent"
                                                            checked={selectedAspects.includes("specialCaseStudent")}
                                                            onChange={handleAspectChange}
                                                        />
                                                        <label htmlFor="special-case-student">Special Case Student</label>
                                                    </div>
                                                    <div className="course-comparison-aspects-options-box">
                                                        <input type="checkbox"
                                                            id='remedial-class-conducted'
                                                            value="remedialClassConducted"
                                                            checked={selectedAspects.includes("remedialClassConducted")}
                                                            onChange={handleAspectChange}
                                                        />
                                                        <label htmlFor="remedial-class-conducted">Remedial Class Conducted</label>
                                                    </div>
                                                </div>
                                                <div className="course-comparison-aspects-2">
                                                    <div className="course-comparison-aspects-options-box">
                                                        <input type="checkbox"
                                                            id='pass-rate'
                                                            value="passRate"
                                                            checked={selectedAspects.includes("passRate")}
                                                            onChange={handleAspectChange}
                                                        />
                                                        <label htmlFor="pass-rate">Pass Rate</label>
                                                    </div>
                                                    <div className="course-comparison-aspects-options-box">
                                                        <input type="checkbox"
                                                            id='total-student'
                                                            value="totalStudent"
                                                            checked={selectedAspects.includes("totalStudent")}
                                                            onChange={handleAspectChange}
                                                        />
                                                        <label htmlFor="total-student">Total Student</label>
                                                    </div>
                                                    <div className="course-comparison-aspects-options-box">
                                                        <input type="checkbox"
                                                            id='total-lecturer'
                                                            value="totalLecturer"
                                                            checked={selectedAspects.includes("totalLecturer")}
                                                            onChange={handleAspectChange}
                                                        />
                                                        <label htmlFor="total-lecturer">Total Lecturer</label>
                                                    </div>
                                                </div>
                                                <div className="course-comparison-aspects-3">
                                                    <div className="course-comparison-aspects-options-box">
                                                        <input type="checkbox"
                                                            id='student-attendance-rate'
                                                            value="studentAttendanceRate"
                                                            checked={selectedAspects.includes("studentAttendanceRate")}
                                                            onChange={handleAspectChange}
                                                        />
                                                        <label htmlFor="student-attendance-rate">Student Attendance Rate</label>
                                                    </div>
                                                    <div className="course-comparison-aspects-options-box">
                                                        <input type="checkbox"
                                                            id='class-cancellation-rate'
                                                            value="classCancellationRate"
                                                            checked={selectedAspects.includes("classCancellationRate")}
                                                            onChange={handleAspectChange}
                                                        />
                                                        <label htmlFor="class-cancellation-rate">Class Cancellation Rate</label>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="course-comparison-aspects-button">
                                                <button className="course-comparison-aspects-clear-all" onClick={handleClearAll}>Clear All</button>
                                                <button className="course-comparison-aspects-apply" onClick={handleApply}>Apply</button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="course-comparison-chart">
                            {loading ? (
                                <p className="course-comparison-loading">Loading...</p>
                            ) : chartData && Object.keys(chartData).length > 0 ? (
                                <canvas ref={chartRef}></canvas>
                            ) : (
                                <>
                                    <img src={NoDataImg} alt="no data" />
                                    <p className="course-comparison-fallback-message">
                                        Comparison data is currently unavailable...
                                    </p>
                                </>
                            )}
                        </div>

                    </div>
                </>
            )}
        </>
    );
}
