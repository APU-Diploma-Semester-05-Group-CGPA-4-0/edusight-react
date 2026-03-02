import '../../../assets/css/shared/help-centre/help-centre.css';
import HelpCentreImage1 from '../../../assets/png/help-centre/help-centre-image-1.png';
import HelpCentreImage2 from '../../../assets/png/help-centre/help-centre-image-2.png';
import { useEffect, useState } from 'react';


export default function HelpCentre({ role }) {
    const [HelpCentreImage1, setImage1] = useState('');
    const [HelpCentreImage2, setImage2] = useState('');
            
        useEffect(() => {
            const loadImage = async () => {
                try {
                    const result1 = await window.electronAPI.getFileUrl("help-centre-image-1.png", "global");
                    const result2 = await window.electronAPI.getFileUrl("help-centre-image-2.png", "global");
                    setImage1(result1);
                    setImage2(result2);
                } catch (error) {
                    console.error('Failed to load image:', error);
                }
            };
            loadImage();
        }, []);
    return (
    <>
        {role === 'student' && (
            <>
            <div className='help-centre-page'>
                <div className='help-centre-main-content'>
                    <div className='help-centre-welcome-part'>
                        <p className='welcome-text-title'>Welcome to the Help Centre</p>
                        <div className='help-centre-welcome-part-content'>
                            <img className="help-centre-pic-1" src={HelpCentreImage1} alt="help-centre-picture-1"/>
                            <p className='welcome-text-content'>Need assistance? The Help Center provides guides, FAQs, and support to help you understand and use the system effectively.</p>
                            <img className="help-centre-pic-2" src={HelpCentreImage2} alt="help-centre-picture-2"/>
                        </div>
                    </div>
                    <div className='help-centre-faq-part'>
                        <div className='faq-part-title'>
                            <svg className='faq-icon' xmlns="http://www.w3.org/2000/svg" width="31" height="32" viewBox="0 0 31 32">
                            <path d="M23.2497 19.8757H7.74967L2.58301 25.0423V4.37565C2.58301 4.03308 2.71909 3.70454 2.96133 3.4623C3.20356 3.22007 3.5321 3.08398 3.87467 3.08398H23.2497C23.5922 3.08398 23.9208 3.22007 24.163 3.4623C24.4053 3.70454 24.5413 4.03308 24.5413 4.37565V18.584C24.5413 18.9266 24.4053 19.2551 24.163 19.4973C23.9208 19.7396 23.5922 19.8757 23.2497 19.8757ZM29.708 12.1257V30.209L24.5413 25.0423H10.333C9.99044 25.0423 9.6619 24.9062 9.41966 24.664C9.17743 24.4218 9.04134 24.0932 9.04134 23.7507V22.459H27.1247V10.834H28.4163C28.7589 10.834 29.0875 10.9701 29.3297 11.2123C29.5719 11.4545 29.708 11.7831 29.708 12.1257ZM10.5784 5.66732C9.45467 5.66732 8.55051 5.92565 7.85301 6.4294C7.18134 6.95898 6.84551 7.69523 6.85842 8.71565L6.87134 8.7544H9.36426C9.37717 8.3669 9.49342 8.06982 9.72592 7.86315C9.96511 7.66481 10.2678 7.55933 10.5784 7.56607C10.9788 7.56607 11.3147 7.69523 11.5472 7.92773C11.7797 8.17315 11.883 8.50898 11.883 8.89648C11.883 9.30982 11.7926 9.65857 11.5859 9.95565C11.4051 10.2527 11.1338 10.5111 10.798 10.7177C10.1393 11.1569 9.68717 11.5444 9.44176 11.8932C9.18342 12.229 9.04134 12.7715 9.04134 13.4173H11.6247C11.6247 13.0169 11.6763 12.694 11.7926 12.4615C11.9088 12.229 12.1284 11.9965 12.4513 11.7898C13.0326 11.4798 13.5105 11.1052 13.8851 10.5886C14.2597 10.0719 14.4534 9.54232 14.4534 8.89648C14.4534 7.91482 14.1047 7.1269 13.4072 6.54565C12.7226 5.9644 11.7797 5.66732 10.5784 5.66732ZM9.04134 14.709V17.2923H11.6247V14.709H9.04134ZM16.7913 17.2923H19.3747V14.709H16.7913V17.2923ZM16.7913 5.66732V13.4173H19.3747V5.66732H16.7913Z"/>
                            </svg>
                            <p className='faqs-word'>FAQs</p>
                        </div>
                        <div className='faq-part-content'>
                            <div className='faq-part-content-part'>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>Can lecturers edit performance data directly?</p>
                                    <p className='faq-part-content-answer'>No. Lecturers can input and update grades or attendance, but final performance data is processed by the system based on official records and cannot be edited manually.</p>
                                </div>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>How does the system recommend career paths for students?</p>
                                    <p className='faq-part-content-answer'>The system analyses each student’s academic performance, strengths and weaknesses, then matches the data with common industry roles and career paths related to their program, suggests potential careers.</p>                                
                                </div>
                            </div>
                            <div className='faq-part-content-part'>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>What deos ‘At-Risk’ label mean on a student profile?</p>
                                    <p className='faq-part-content-answer'>"At-Risk" indicates that the student may need attention due to factors like low attendance, failing grades, or declining performance trends. It helps lecturers and coordinators take early action.</p>
                                </div>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>How does the system deal with special case student?</p>
                                    <p className='faq-part-content-answer'>Academic coordinators are responsible to add special case students with descriptions and the system will suggest remedial solutions to increase student’s academic performance.</p>
                                </div>
                            </div>
                            <div className='faq-part-content-part'>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>Why is a course marked non-compliant?</p>
                                    <p className='faq-part-content-answer'>A course may be flagged as non-compliant due to lecturers failing to meet the assessment threshold set by the system. The flag serves as an alert for academic coordinators to take follow-up action.</p>
                                </div>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>What report can be generated by academic coordinators?</p>
                                    <p className='faq-part-content-answer'>Academic coordinators can generate department-level student performance report and course performance summary in CSV form for better visualization.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            </>
        )}

        {role === 'lecturer' && (
            <>
            <div className='help-centre-page'>
                <div className='help-centre-main-content'>
                    <div className='help-centre-welcome-part'>
                        <p className='welcome-text-title'>Welcome to the Help Centre</p>
                        <div className='help-centre-welcome-part-content'>
                            <img className="help-centre-pic-1" src={HelpCentreImage1} alt="help-centre-picture-1"/>
                            <p className='welcome-text-content'>Need assistance? The Help Center provides guides, FAQs, and support to help you understand and use the system effectively.</p>
                            <img className="help-centre-pic-2" src={HelpCentreImage2} alt="help-centre-picture-2"/>
                        </div>
                    </div>
                    <div className='help-centre-faq-part'>
                        <div className='faq-part-title'>
                            <svg className='faq-icon' xmlns="http://www.w3.org/2000/svg" width="31" height="32" viewBox="0 0 31 32">
                            <path d="M23.2497 19.8757H7.74967L2.58301 25.0423V4.37565C2.58301 4.03308 2.71909 3.70454 2.96133 3.4623C3.20356 3.22007 3.5321 3.08398 3.87467 3.08398H23.2497C23.5922 3.08398 23.9208 3.22007 24.163 3.4623C24.4053 3.70454 24.5413 4.03308 24.5413 4.37565V18.584C24.5413 18.9266 24.4053 19.2551 24.163 19.4973C23.9208 19.7396 23.5922 19.8757 23.2497 19.8757ZM29.708 12.1257V30.209L24.5413 25.0423H10.333C9.99044 25.0423 9.6619 24.9062 9.41966 24.664C9.17743 24.4218 9.04134 24.0932 9.04134 23.7507V22.459H27.1247V10.834H28.4163C28.7589 10.834 29.0875 10.9701 29.3297 11.2123C29.5719 11.4545 29.708 11.7831 29.708 12.1257ZM10.5784 5.66732C9.45467 5.66732 8.55051 5.92565 7.85301 6.4294C7.18134 6.95898 6.84551 7.69523 6.85842 8.71565L6.87134 8.7544H9.36426C9.37717 8.3669 9.49342 8.06982 9.72592 7.86315C9.96511 7.66481 10.2678 7.55933 10.5784 7.56607C10.9788 7.56607 11.3147 7.69523 11.5472 7.92773C11.7797 8.17315 11.883 8.50898 11.883 8.89648C11.883 9.30982 11.7926 9.65857 11.5859 9.95565C11.4051 10.2527 11.1338 10.5111 10.798 10.7177C10.1393 11.1569 9.68717 11.5444 9.44176 11.8932C9.18342 12.229 9.04134 12.7715 9.04134 13.4173H11.6247C11.6247 13.0169 11.6763 12.694 11.7926 12.4615C11.9088 12.229 12.1284 11.9965 12.4513 11.7898C13.0326 11.4798 13.5105 11.1052 13.8851 10.5886C14.2597 10.0719 14.4534 9.54232 14.4534 8.89648C14.4534 7.91482 14.1047 7.1269 13.4072 6.54565C12.7226 5.9644 11.7797 5.66732 10.5784 5.66732ZM9.04134 14.709V17.2923H11.6247V14.709H9.04134ZM16.7913 17.2923H19.3747V14.709H16.7913V17.2923ZM16.7913 5.66732V13.4173H19.3747V5.66732H16.7913Z"/>
                            </svg>
                            <p className='faqs-word'>FAQs</p>
                        </div>
                        <div className='faq-part-content'>
                            <div className='faq-part-content-part'>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>Can lecturers edit performance data directly?</p>
                                    <p className='faq-part-content-answer'>No. Lecturers can input and update grades or attendance, but final performance data is processed by the system based on official records and cannot be edited manually.</p>
                                </div>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>How does the system recommend career paths for students?</p>
                                    <p className='faq-part-content-answer'>The system analyses each student’s academic performance, strengths and weaknesses, then matches the data with common industry roles and career paths related to their program, suggests potential careers.</p>                                
                                </div>
                            </div>
                            <div className='faq-part-content-part'>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>What deos ‘At-Risk’ label mean on a student profile?</p>
                                    <p className='faq-part-content-answer'>"At-Risk" indicates that the student may need attention due to factors like low attendance, failing grades, or declining performance trends. It helps lecturers and coordinators take early action.</p>
                                </div>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>How does the system deal with special case student?</p>
                                    <p className='faq-part-content-answer'>Academic coordinators are responsible to add special case students with descriptions and the system will suggest remedial solutions to increase student’s academic performance.</p>
                                </div>
                            </div>
                            <div className='faq-part-content-part'>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>Why is a course marked non-compliant?</p>
                                    <p className='faq-part-content-answer'>A course may be flagged as non-compliant due to lecturers failing to meet the assessment threshold set by the system. The flag serves as an alert for academic coordinators to take follow-up action.</p>
                                </div>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>What report can be generated by academic coordinators?</p>
                                    <p className='faq-part-content-answer'>Academic coordinators can generate department-level student performance report and course performance summary in CSV form for better visualization.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            </>
        )}

        {role === 'academic-coordinator' && (
            <>
            <div className='help-centre-page'>
                <div className='help-centre-main-content'>
                    <div className='help-centre-welcome-part'>
                        <p className='welcome-text-title'>Welcome to the Help Centre</p>
                        <div className='help-centre-welcome-part-content'>
                            <img className="help-centre-pic-1" src={HelpCentreImage1} alt="help-centre-picture-1"/>
                            <p className='welcome-text-content'>Need assistance? The Help Center provides guides, FAQs, and support to help you understand and use the system effectively.</p>
                            <img className="help-centre-pic-2" src={HelpCentreImage2} alt="help-centre-picture-2"/>
                        </div>
                    </div>
                    <div className='help-centre-faq-part'>
                        <div className='faq-part-title'>
                            <svg className='faq-icon' xmlns="http://www.w3.org/2000/svg" width="31" height="32" viewBox="0 0 31 32">
                            <path d="M23.2497 19.8757H7.74967L2.58301 25.0423V4.37565C2.58301 4.03308 2.71909 3.70454 2.96133 3.4623C3.20356 3.22007 3.5321 3.08398 3.87467 3.08398H23.2497C23.5922 3.08398 23.9208 3.22007 24.163 3.4623C24.4053 3.70454 24.5413 4.03308 24.5413 4.37565V18.584C24.5413 18.9266 24.4053 19.2551 24.163 19.4973C23.9208 19.7396 23.5922 19.8757 23.2497 19.8757ZM29.708 12.1257V30.209L24.5413 25.0423H10.333C9.99044 25.0423 9.6619 24.9062 9.41966 24.664C9.17743 24.4218 9.04134 24.0932 9.04134 23.7507V22.459H27.1247V10.834H28.4163C28.7589 10.834 29.0875 10.9701 29.3297 11.2123C29.5719 11.4545 29.708 11.7831 29.708 12.1257ZM10.5784 5.66732C9.45467 5.66732 8.55051 5.92565 7.85301 6.4294C7.18134 6.95898 6.84551 7.69523 6.85842 8.71565L6.87134 8.7544H9.36426C9.37717 8.3669 9.49342 8.06982 9.72592 7.86315C9.96511 7.66481 10.2678 7.55933 10.5784 7.56607C10.9788 7.56607 11.3147 7.69523 11.5472 7.92773C11.7797 8.17315 11.883 8.50898 11.883 8.89648C11.883 9.30982 11.7926 9.65857 11.5859 9.95565C11.4051 10.2527 11.1338 10.5111 10.798 10.7177C10.1393 11.1569 9.68717 11.5444 9.44176 11.8932C9.18342 12.229 9.04134 12.7715 9.04134 13.4173H11.6247C11.6247 13.0169 11.6763 12.694 11.7926 12.4615C11.9088 12.229 12.1284 11.9965 12.4513 11.7898C13.0326 11.4798 13.5105 11.1052 13.8851 10.5886C14.2597 10.0719 14.4534 9.54232 14.4534 8.89648C14.4534 7.91482 14.1047 7.1269 13.4072 6.54565C12.7226 5.9644 11.7797 5.66732 10.5784 5.66732ZM9.04134 14.709V17.2923H11.6247V14.709H9.04134ZM16.7913 17.2923H19.3747V14.709H16.7913V17.2923ZM16.7913 5.66732V13.4173H19.3747V5.66732H16.7913Z"/>
                            </svg>
                            <p className='faqs-word'>FAQs</p>
                        </div>
                        <div className='faq-part-content'>
                            <div className='faq-part-content-part'>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>Can lecturers edit performance data directly?</p>
                                    <p className='faq-part-content-answer'>No. Lecturers can input and update grades or attendance, but final performance data is processed by the system based on official records and cannot be edited manually.</p>
                                </div>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>How does the system recommend career paths for students?</p>
                                    <p className='faq-part-content-answer'>The system analyses each student’s academic performance, strengths and weaknesses, then matches the data with common industry roles and career paths related to their program, suggests potential careers.</p>                                
                                </div>
                            </div>
                            <div className='faq-part-content-part'>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>What deos ‘At-Risk’ label mean on a student profile?</p>
                                    <p className='faq-part-content-answer'>"At-Risk" indicates that the student may need attention due to factors like low attendance, failing grades, or declining performance trends. It helps lecturers and coordinators take early action.</p>
                                </div>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>How does the system deal with special case student?</p>
                                    <p className='faq-part-content-answer'>Academic coordinators are responsible to add special case students with descriptions and the system will suggest remedial solutions to increase student’s academic performance.</p>
                                </div>
                            </div>
                            <div className='faq-part-content-part'>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>Why is a course marked non-compliant?</p>
                                    <p className='faq-part-content-answer'>A course may be flagged as non-compliant due to lecturers failing to meet the assessment threshold set by the system. The flag serves as an alert for academic coordinators to take follow-up action.</p>
                                </div>
                                <div className='faq-part-content-box'>
                                    <p className='faq-part-content-question'>What report can be generated by academic coordinators?</p>
                                    <p className='faq-part-content-answer'>Academic coordinators can generate department-level student performance report and course performance summary in CSV form for better visualization.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            </>
        )}
    </>
    );
}
