import { useState, useEffect } from 'react';
import { capitalizeWords, formatDate } from '../../../../backend/utils/utils';
import '../../../assets/css/shared/profile/profile.css';
// import DefaultProfile from '../../../assets/png/default_profile.png';
import { Logout } from '../../../../backend/services/shared/Profile';

export default function Profile() {
    const [DefaultProfile, setDefaultProfile] = useState('');
        useEffect(() => {
            const loadProfileImage = async () => {
                try {
                    const result = await window.electronAPI.getFileUrl("default_profile.png", "global");
                    console.log("my profileeeeeeeeeeee", result);
                    setDefaultProfile(result);
                } catch (error) {
                    console.error('Failed to load profile image:', error);
                }
            };
            
            loadProfileImage();
        }, []);
    const logout = Logout();

    const [userInfo, setUserInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Forgot password modal states
    const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
    const [resetStep, setResetStep] = useState(1); // 1: email verification, 2: password reset
    const [resetEmail, setResetEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [resetLoading, setResetLoading] = useState(false);
    const [resetError, setResetError] = useState('');
    const [resetSuccess, setResetSuccess] = useState('');
    const [passwordStrength, setPasswordStrength] = useState({
        score: 0,
        feedback: [],
        isValid: false
    });

    const userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');

    // Fetch user data with joined information
    const fetchUserWithJoinedData = async (searchColumn, searchValue) => {
        try {
            // First get the user data
            const userData = await window.electronAPI.getRowById('USER_T', searchColumn, searchValue);
            
            if (!userData || !userData.result) {
                return {
                    success: false,
                    message: 'User not found',
                    result: null
                };
            }

            const user = userData.result;
            let intakeInfo = null;
            let programmeInfo = null;
            let departmentInfo = null;

            // Get intake information if student
            if (user.student_intake_id) {
                const intakeData = await window.electronAPI.getRowById('INTAKE_T', 'intake_id', user.student_intake_id);
                if (intakeData && intakeData.result) {
                    intakeInfo = intakeData.result;
                    
                    // Get programme information from intake
                    if (intakeInfo.programme_id) {
                        const programmeData = await window.electronAPI.getRowById('PROGRAMME_T', 'programme_id', intakeInfo.programme_id);
                        if (programmeData && programmeData.result) {
                            programmeInfo = programmeData.result;
                        }
                    }
                }
            }

            // Get department information
            if (user.user_department) {
                const departmentData = await window.electronAPI.getRowById('DEPARTMENT_T', 'department_id', user.user_department);
                if (departmentData && departmentData.result) {
                    departmentInfo = departmentData.result;
                }
            }

            return {
                success: true,
                result: {
                    ...user,
                    intake_info: intakeInfo,
                    programme_info: programmeInfo,
                    department_info: departmentInfo
                }
            };

        } catch (error) {
            console.error('Error fetching joined user data:', error);
            return {
                success: false,
                message: error.message,
                result: null
            };
        }
    };

    useEffect(() => {
        const loadUserInfo = async () => {
            try {
                setLoading(true);
                setError(null);
                
                // Use the new joined fetch function
                const userData = await fetchUserWithJoinedData('user_id', userId);
                
                if (!userData.success) {
                    throw new Error(userData.message || 'User not found');
                }
                
                console.log('User data with joins loaded:', userData);
                setUserInfo(userData);
                
            } catch (err) {
                setError(err.message);
                console.error('Error loading user info:', err);
            } finally {
                setLoading(false);
            }
        };

        if (userId) {
            loadUserInfo();
        }
    }, [userId]);

    const getIdInfo = () => {
        if (!userInfo) return { label: 'ID', value: 'N/A' };
        
        const role = userInfo.result.user_role?.toLowerCase();
        
        if (role === 'student') {
            return {
                label: 'Student Number',
                value: userInfo.result.user_id || 'N/A'
            };
        } else if (role === 'lecturer' || role === 'academic coordinator' || role === 'academic_coordinator') {
            return {
                label: 'Employee Number',
                value: userInfo.result.user_id || 'N/A'
            };
        } else {
            return {
                label: 'ID',
                value: userInfo.result.user_id || 'N/A'
            };
        }
    };

    // Get profile picture URL
    const getProfilePicture = () => {
        if (userInfo?.result.user_profile_picture_url) {
            return userInfo.result.user_profile_picture_url;
        }
        return DefaultProfile;
    };

    // Password Strength Validation
    const validatePasswordStrength = (password) => {
        const feedback = [];
        let score = 0;
        const requirements = {
            length: false,
            uppercase: false,
            lowercase: false,
            number: false,
            special: false
        };

        // Length check (MANDATORY - minimum 8 characters)
        if (password.length >= 8) {
            score += 1;
            requirements.length = true;
        } else {
            feedback.push('At least 8 characters long');
        }

        // Uppercase check (MANDATORY)
        if (/[A-Z]/.test(password)) {
            score += 1;
            requirements.uppercase = true;
        } else {
            feedback.push('At least one uppercase letter (A-Z)');
        }

        // Lowercase check (MANDATORY)
        if (/[a-z]/.test(password)) {
            score += 1;
            requirements.lowercase = true;
        } else {
            feedback.push('At least one lowercase letter (a-z)');
        }

        // Number check (MANDATORY)
        if (/\d/.test(password)) {
            score += 1;
            requirements.number = true;
        } else {
            feedback.push('At least one number (0-9)');
        }

        // Special character check (MANDATORY)
        if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
            score += 1;
            requirements.special = true;
        } else {
            feedback.push('At least one special character (!@#$%^&*...)');
        }

        // Check if all basic requirements are met
        const allBasicRequirementsMet = Object.values(requirements).every(req => req);

        // Additional security checks
        const commonPatterns = [
            /123456/,
            /password/i,
            /qwerty/i,
            /abc/i,
            /(.)\1{3,}/, // 4 or more repeated characters
            /012345/,
            /987654/
        ];

        const hasCommonPattern = commonPatterns.some(pattern => pattern.test(password));
        if (hasCommonPattern) {
            feedback.push('Avoid common patterns (123456, password, qwerty, repeated characters, etc.)');
        }

        // Check for sequential characters
        const hasSequentialChars = /(?:abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz)/i.test(password);
        if (hasSequentialChars) {
            feedback.push('Avoid sequential characters (abc, def, etc.)');
        }

        // Password is valid only if ALL basic requirements are met AND no problematic patterns
        const isValid = allBasicRequirementsMet && !hasCommonPattern && !hasSequentialChars;

        // Adjust score based on additional security factors
        let finalScore = score;
        if (allBasicRequirementsMet) {
            if (hasCommonPattern || hasSequentialChars) {
                // If basic requirements are met but has issues, it's still "weak" but valid for meeting requirements
                finalScore = Math.max(3, finalScore - 1);
            }
            // Bonus points for good practices
            if (password.length >= 12) finalScore += 1;
            if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]{2,}/.test(password)) finalScore += 1; // Multiple special chars
        }

        return {
            score: Math.min(finalScore, 5), // Cap at 5
            feedback,
            isValid,
            allBasicRequirementsMet
        };
    };

    const getPasswordStrengthColor = (score, isValid, allBasicRequirementsMet) => {
        if (!allBasicRequirementsMet) return '#dc3545'; // red - basic requirements not met
        if (!isValid) return '#ffc107'; // yellow - requirements met but has security issues
        if (score >= 5) return '#28a745'; // green - strong
        if (score >= 4) return '#20c997'; // teal - good
        return '#fd7e14'; // orange - acceptable
    };

    const getPasswordStrengthText = (score, isValid, allBasicRequirementsMet) => {
        if (!allBasicRequirementsMet) return 'Requirements Not Met';
        if (!isValid) return 'Acceptable (Has Security Concerns)';
        if (score >= 5) return 'Strong';
        if (score >= 4) return 'Good';
        return 'Acceptable';
    };

    // Forgot Password Functions
    const handleForgotPasswordClick = () => {
        setShowForgotPasswordModal(true);
        setResetStep(1);
        setResetEmail('');
        setNewPassword('');
        setConfirmPassword('');
        setResetError('');
        setResetSuccess('');
        setPasswordStrength({
            score: 0,
            feedback: [],
            isValid: false,
            allBasicRequirementsMet: false
        });
    };

    const handlePasswordChange = (e) => {
        const password = e.target.value;
        setNewPassword(password);
        
        if (password) {
            const strength = validatePasswordStrength(password);
            setPasswordStrength(strength);
        } else {
            setPasswordStrength({
                score: 0,
                feedback: [],
                isValid: false,
                allBasicRequirementsMet: false
            });
        }
    };

    const handleEmailVerification = async (e) => {
        e.preventDefault();
        setResetLoading(true);
        setResetError('');

        try {
            // Get the current user's email for verification
            const currentUserEmail = userInfo?.result?.user_email;
            
            if (!currentUserEmail) {
                setResetError('Unable to verify user information. Please try logging in again.');
                return;
            }

            // Check if entered email matches the logged-in user's email
            if (resetEmail.toLowerCase().trim() !== currentUserEmail.toLowerCase().trim()) {
                setResetError('The email address you entered does not match your account email.');
                return;
            }

            // Email matches, proceed to password reset step
            setResetStep(2);
            setResetSuccess('Email verified! Please enter your new password.');
            
        } catch (err) {
            setResetError('Error verifying email. Please try again.');
            console.error('Email verification error:', err);
        } finally {
            setResetLoading(false);
        }
    };

    const handlePasswordReset = async (e) => {
        e.preventDefault();
        setResetLoading(true);
        setResetError('');

        // Check if all basic requirements are met
        if (!passwordStrength.allBasicRequirementsMet) {
            setResetError('Password must meet ALL basic security requirements listed below.');
            setResetLoading(false);
            return;
        }

        // Validate password confirmation
        if (newPassword !== confirmPassword) {
            setResetError('Passwords do not match.');
            setResetLoading(false);
            return;
        }

        // Additional length double-check
        if (newPassword.length < 8) {
            setResetError('Password must be at least 8 characters long.');
            setResetLoading(false);
            return;
        }

        try {
            // Get user data to get the user_id
            const userData = await window.electronAPI.getRowById('USER_T', 'user_email', resetEmail);
            
            if (!userData || !userData.result) {
                setResetError('User not found.');
                return;
            }

            // Update password in database
            await window.electronAPI.updateRow(
                'USER_T',
                'user_password',
                newPassword,
                'user_id',
                userData.result.user_id
            );

            // Also update the timestamp
            await window.electronAPI.updateRow(
                'USER_T',
                'user_updated_at',
                new Date().toISOString(),
                'user_id',
                userData.result.user_id
            );

            setResetSuccess('Password reset successfully! You can now log in with your new password.');
            
            // Close modal after 2 seconds
            setTimeout(() => {
                setShowForgotPasswordModal(false);
            }, 2000);

        } catch (err) {
            setResetError('Error updating password. Please try again.');
            console.error('Password reset error:', err);
        } finally {
            setResetLoading(false);
        }
    };

    const closeForgotPasswordModal = () => {
        setShowForgotPasswordModal(false);
        setResetStep(1);
        setResetEmail('');
        setNewPassword('');
        setConfirmPassword('');
        setResetError('');
        setResetSuccess('');
        setPasswordStrength({
            score: 0,
            feedback: [],
            isValid: false,
            allBasicRequirementsMet: false
        });
    };

    if (loading) {
        return (
            <div className='user-profile-page'>
                <div className='user-profile-main-content'>
                    <div className='profile-content'>
                        <p>Loading profile...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className='user-profile-page'>
                <div className='user-profile-main-content'>
                    <div className='profile-content'>
                        <p>Error loading profile: {error}</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!userInfo) {
        return (
            <div className='user-profile-page'>
                <div className='user-profile-main-content'>
                    <div className='profile-content'>
                        <p>No user information found</p>
                    </div>
                </div>
            </div>
        );
    }

    const idInfo = getIdInfo();
    const role = userInfo.result.user_role?.toLowerCase();

    return (
        <>
            <div className='user-profile-page'>
                <div className='user-profile-main-content'>
                    <div className='profile-content'>
                        <div className='profile-pic-part'>
                            <img
                                className="profile-pic"
                                src={getProfilePicture()}
                                alt="profile-picture"
                                onError={(e) => {
                                    e.target.src = DefaultProfile;
                                }}
                            />
                            <p className='profile-pic-detail'>
                                Created at {formatDate(userInfo.result.user_created_at)}
                            </p>
                        </div>
                        <div className='profile-details'>
                            <div className='profile-belt'></div>
                            <div className='profile-tag'>
                                <div className='profile-tag-content'>
                                    <div className='profile-tag-content-details'>
                                        <div className='profile-person-details-part-name'>
                                            <p className='profile-tag-content-title'>Name</p>
                                            <p className='profile-person-details-content'>
                                                {userInfo.result.user_full_name || 'Anonymous User'}
                                            </p>
                                        </div>
                                        <div className='profile-person-details'>
                                            <div className='profile-details-table'>
                                                <table className='profile-person-details-table'>
                                                    <tbody>
                                                        <tr>
                                                            <td className='profile-person-details-header' id='profile-person-details-id'>
                                                                {idInfo.label}
                                                            </td>
                                                            <td className='profile-person-details-info' id='profile-person-details-id-info'>
                                                                {idInfo.value}
                                                            </td>
                                                        </tr>
                                                        
                                                        {/* Show Department for Lecturers/Academic Coordinators */}
                                                        {(role === 'lecturer' || role === 'academic coordinator' || role === 'academic_coordinator') && (
                                                            <tr>
                                                                <td className='profile-person-details-header' id='profile-person-details-department'>
                                                                    Department
                                                                </td>
                                                                <td className='profile-person-details-info' id='profile-person-details-department-info'>
                                                                    {userInfo.result.department_info?.department_name || 'N/A'}
                                                                </td>
                                                            </tr>
                                                        )}
                                                        
                                                        {/* Show Intake Code and Programme for Students */}
                                                        {role === 'student' && (
                                                            <>
                                                                <tr>
                                                                    <td className='profile-person-details-header' id='profile-person-details-intake'>
                                                                        Intake
                                                                    </td>
                                                                    <td className='profile-person-details-info' id='profile-person-details-intake-info'>
                                                                        {userInfo.result.student_intake_id || 'N/A'}
                                                                    </td>
                                                                </tr>
                                                                <tr>
                                                                    <td className='profile-person-details-header' id='profile-person-details-programme'>
                                                                        Programme
                                                                    </td>
                                                                    <td className='profile-person-details-info' id='profile-person-details-programme-info'>
                                                                        {userInfo.result.programme_info?.programme_name || 'N/A'}
                                                                    </td>
                                                                </tr>
                                                            </>
                                                        )}
                                                        
                                                        <tr>
                                                            <td className='profile-person-details-header' id='profile-person-details-gender'>
                                                                Gender
                                                            </td>
                                                            <td className='profile-person-details-info' id='profile-person-details-gender-info'>
                                                                {capitalizeWords(userInfo.result.user_gender) || 'N/A'}
                                                            </td>
                                                        </tr>
                                                        
                                                        <tr>
                                                            <td className='profile-person-details-header' id='profile-person-details-role'>
                                                                Role
                                                            </td>
                                                            <td className='profile-person-details-info' id='profile-person-details-role-info'>
                                                                {capitalizeWords(userInfo.result.user_role) || 'N/A'}
                                                            </td>
                                                        </tr>
                                                        
                                                        {userInfo.result.user_role?.toLowerCase() === 'student' && userInfo.result.student_status && (
                                                            <tr>
                                                                <td className='profile-person-details-header' id='profile-person-details-status'>
                                                                    Status
                                                                </td>
                                                                <td className='profile-person-details-info' id='profile-person-details-status-info'>
                                                                    {capitalizeWords(userInfo.result.student_status) || 'N/A'}
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                            <div className='profile-forget-password'>
                                                <p
                                                    className='forget-password-text'
                                                    onClick={handleForgotPasswordClick}
                                                    style={{ cursor: 'pointer' }}
                                                >
                                                    Forgot Password?
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className='logout-btn' onClick={logout}>
                        <p>Log Out</p>
                    </div>
                </div>
            </div>

            {/* Forgot Password Modal */}
            {showForgotPasswordModal && (
                <div className="modal-overlay" onClick={closeForgotPasswordModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Reset Password</h2>
                            <button
                                className="modal-close"
                                onClick={closeForgotPasswordModal}
                            >
                                ×
                            </button>
                        </div>
                        
                        <div className="modal-body">
                            {resetStep === 1 ? (
                                // Email verification step
                                <form onSubmit={handleEmailVerification}>
                                    <div className="form-group">
                                        <label htmlFor="resetEmail">Enter your email address:</label>
                                        <input
                                            type="email"
                                            id="resetEmail"
                                            value={resetEmail}
                                            onChange={(e) => setResetEmail(e.target.value)}
                                            required
                                            placeholder="your.email@example.com"
                                        />
                                    </div>
                                    
                                    {resetError && <p className="error-message">{resetError}</p>}
                                    
                                    <div className="form-actions">
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            onClick={closeForgotPasswordModal}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn-primary"
                                            disabled={resetLoading}
                                        >
                                            {resetLoading ? 'Verifying...' : 'Verify Email'}
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                // Password reset step
                                <form onSubmit={handlePasswordReset}>
                                    <div className="form-group">
                                        <label htmlFor="newPassword">New Password:</label>
                                        <input
                                            type="password"
                                            id="newPassword"
                                            value={newPassword}
                                            onChange={handlePasswordChange}
                                            required
                                            placeholder="Enter new password"
                                        />
                                        
                                        {/* Password Strength Indicator */}
                                        {newPassword && (
                                            <div className="password-strength-container">
                                                <div className="password-strength-bar">
                                                    <div
                                                        className="password-strength-fill"
                                                        style={{
                                                            width: `${(passwordStrength.score / 5) * 100}%`,
                                                            backgroundColor: getPasswordStrengthColor(passwordStrength.score, passwordStrength.isValid, passwordStrength.allBasicRequirementsMet)
                                                        }}
                                                    ></div>
                                                </div>
                                                <p
                                                    className="password-strength-text"
                                                    style={{ color: getPasswordStrengthColor(passwordStrength.score, passwordStrength.isValid, passwordStrength.allBasicRequirementsMet) }}
                                                >
                                                    Password Strength: {getPasswordStrengthText(passwordStrength.score, passwordStrength.isValid, passwordStrength.allBasicRequirementsMet)}
                                                </p>
                                                
                                                {/* Password Requirements */}
                                                {passwordStrength.feedback.length > 0 && (
                                                    <div className="password-requirements">
                                                        <p className="requirements-title">
                                                            {passwordStrength.allBasicRequirementsMet ? 'Security Recommendations:' : 'Password must have:'}
                                                        </p>
                                                        <ul className="requirements-list">
                                                            {passwordStrength.feedback.map((requirement, index) => (
                                                                <li key={index} className="requirement-item">
                                                                    {requirement}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="form-group">
                                        <label htmlFor="confirmPassword">Confirm Password:</label>
                                        <input
                                            type="password"
                                            id="confirmPassword"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            required
                                            placeholder="Confirm new password"
                                        />
                                        
                                        {/* Password Match Indicator */}
                                        {confirmPassword && (
                                            <div className="password-match-indicator">
                                                {newPassword === confirmPassword ? (
                                                    <p className="password-match-success">✓ Passwords match</p>
                                                ) : (
                                                    <p className="password-match-error">✗ Passwords do not match</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    
                                    {resetError && <p className="error-message">{resetError}</p>}
                                    {resetSuccess && <p className="success-message">{resetSuccess}</p>}
                                    
                                    <div className="form-actions">
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            onClick={() => setResetStep(1)}
                                        >
                                            Back
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn-primary"
                                            disabled={resetLoading || !passwordStrength.allBasicRequirementsMet || newPassword !== confirmPassword}
                                        >
                                            {resetLoading ? 'Updating...' : 'Reset Password'}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}