import React, { useState } from 'react';
import { CreateNewAssessment, CreateNewAssignment, CreateNewExam } from './course-assessments.jsx';

export const ExpandableFAB = ({ onTutorialClick, onAssignmentClick, onExaminationClick, running_course_id, reloadTable }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    const [createAssessment, setCreateAssessment] = useState(false);
    const [createAssignment, setCreateAssignment] = useState(false);
    const [createExam, setCreateExam] = useState(false);

    const toggleExpanded = () => {
        setIsExpanded(!isExpanded);
    };

    const handleMenuItemClick = (callback) => {
        setIsExpanded(false);
        if (callback) callback();
    };

    const handleTutorialClick = () => {
        setCreateAssessment(true);
        handleMenuItemClick(onTutorialClick);
    };

    const handleAssignmentClick = () => {
        setCreateAssignment(true);
        handleMenuItemClick(onAssignmentClick);
    };

    const handleExamClick = () => {
        setCreateExam(true);
        handleMenuItemClick(onExaminationClick);
    };

    // Cancel/close functions for each assessment type
    const cancelCreateAssessment = () => {
        setCreateAssessment(false);
    };

    const cancelCreateAssignment = () => {
        setCreateAssignment(false);
    };

    const cancelCreateExam = () => {
        setCreateExam(false);
    };

    const menuItems = [
        {
            id: 'tutorial',
            label: 'Tutorial Assessment',
            icon: (
                <svg className="icon-assessment" xmlns="http://www.w3.org/2000/svg" width="23" height="25" viewBox="0 0 23 25" fill="none">
                    <path d="M2.5 25C1.8125 25 1.22417 24.7554 0.735 24.2663C0.245833 23.7771 0.000833333 23.1883 0 22.5V5C0 4.3125 0.245 3.72417 0.735 3.235C1.225 2.74583 1.81333 2.50083 2.5 2.5H7.75C8.02083 1.75 8.47417 1.14583 9.11 0.6875C9.74583 0.229167 10.4592 0 11.25 0C12.0408 0 12.7546 0.229167 13.3913 0.6875C14.0279 1.14583 14.4808 1.75 14.75 2.5H20C20.6875 2.5 21.2763 2.745 21.7663 3.235C22.2563 3.725 22.5008 4.31333 22.5 5V22.5C22.5 23.1875 22.2554 23.7763 21.7663 24.2663C21.2771 24.7563 20.6883 25.0008 20 25H2.5ZM5 20H13.75V17.5H5V20ZM5 15H17.5V12.5H5V15ZM5 10H17.5V7.5H5V10ZM11.25 4.0625C11.5208 4.0625 11.745 3.97375 11.9225 3.79625C12.1 3.61875 12.1883 3.395 12.1875 3.125C12.1867 2.855 12.0979 2.63125 11.9213 2.45375C11.7446 2.27625 11.5208 2.1875 11.25 2.1875C10.9792 2.1875 10.7554 2.27625 10.5788 2.45375C10.4021 2.63125 10.3133 2.855 10.3125 3.125C10.3117 3.395 10.4004 3.61917 10.5788 3.7975C10.7571 3.97583 10.9808 4.06417 11.25 4.0625Z" fill="currentColor"/>
                </svg>
            ),
            onClick: handleTutorialClick
        },
        {
            id: 'assignment',
            label: 'Assignment',
            icon: (
                <svg className="icon-assignment" xmlns="http://www.w3.org/2000/svg" width="23" height="23" viewBox="0 0 23 23" fill="none">
                    <path fillRule="evenodd" clipRule="evenodd" d="M3.825 0H18.675C19.6895 0 20.6624 0.40299 21.3797 1.12032C22.097 1.83764 22.5 2.81055 22.5 3.825V18.675C22.5 19.6895 22.097 20.6624 21.3797 21.3797C20.6624 22.097 19.6895 22.5 18.675 22.5H3.825C2.81055 22.5 1.83764 22.097 1.12032 21.3797C0.40299 20.6624 0 19.6895 0 18.675V3.825C0 2.81055 0.40299 1.83764 1.12032 1.12032C1.83764 0.40299 2.81055 0 3.825 0ZM5.625 3.375C5.92337 3.375 6.20952 3.49353 6.4205 3.7045C6.63147 3.91548 6.75 4.20163 6.75 4.5V13.5C6.75 13.7984 6.63147 14.0845 6.4205 14.2955C6.20952 14.5065 5.92337 14.625 5.625 14.625C5.32663 14.625 5.04048 14.5065 4.8295 14.2955C4.61853 14.0845 4.5 13.7984 4.5 13.5V4.5C4.5 4.20163 4.61853 3.91548 4.8295 3.7045C5.04048 3.49353 5.32663 3.375 5.625 3.375ZM11.25 3.375C11.5484 3.375 11.8345 3.49353 12.0455 3.7045C12.2565 3.91548 12.375 4.20163 12.375 4.5V11.25C12.375 11.5484 12.2565 11.8345 12.0455 12.0455C11.8345 12.2565 11.5484 12.375 11.25 12.375C10.9516 12.375 10.6655 12.2565 10.4545 12.0455C10.2435 11.8345 10.125 11.5484 10.125 11.25V4.5C10.125 4.20163 10.2435 3.91548 10.4545 3.7045C10.6655 3.49353 10.9516 3.375 11.25 3.375ZM18 4.5C18 4.20163 17.8815 3.91548 17.6705 3.7045C17.4595 3.49353 17.1734 3.375 16.875 3.375C16.5766 3.375 16.2905 3.49353 16.0795 3.7045C15.8685 3.91548 15.75 4.20163 15.75 4.5V15.75C15.75 16.0484 15.8685 16.3345 16.0795 16.5455C16.2905 16.7565 16.5766 16.875 16.875 16.875C17.1734 16.875 17.4595 16.7565 17.6705 16.5455C17.8815 16.3345 18 16.0484 18 15.75V4.5Z" fill="currentColor"/>
                </svg>
            ),
            onClick: handleAssignmentClick
        },
        {
            id: 'examination',
            label: 'Examination',
            icon: (
                <svg className="icon-examination" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path fillRule="evenodd" clipRule="evenodd" d="M22 4.66667C21.4696 4.66667 20.9609 4.87738 20.5858 5.25245C20.2107 5.62753 20 6.13623 20 6.66667V8H24V6.66667C24 6.13623 23.7893 5.62753 23.4142 5.25245C23.0391 4.87738 22.5304 4.66667 22 4.66667ZM24 9.33333H20V20.3333L22 23.3333L24 20.3333V9.33333ZM0 2V22C0 22.5304 0.210714 23.0391 0.585787 23.4142C0.960859 23.7893 1.46957 24 2 24H16.6667C17.1971 24 17.7058 23.7893 18.0809 23.4142C18.456 23.0391 18.6667 22.5304 18.6667 22V2C18.6667 1.46957 18.456 0.960859 18.0809 0.585787C17.7058 0.210714 17.1971 0 16.6667 0H2C1.46957 0 0.960859 0.210714 0.585787 0.585787C0.210714 0.960859 0 1.46957 0 2ZM9.33333 6C9.33333 5.82319 9.40357 5.65362 9.52859 5.5286C9.65362 5.40357 9.82319 5.33333 10 5.33333H15.3333C15.5101 5.33333 15.6797 5.40357 15.8047 5.5286C15.9298 5.65362 16 5.82319 16 6C16 6.17681 15.9298 6.34638 15.8047 6.4714C15.6797 6.59643 15.5101 6.66667 15.3333 6.66667H10C9.82319 6.66667 9.65362 6.59643 9.52859 6.4714C9.40357 6.34638 9.33333 6.17681 9.33333 6ZM10 8C9.82319 8 9.65362 8.07024 9.52859 8.19526C9.40357 8.32029 9.33333 8.48986 9.33333 8.66667C9.33333 8.84348 9.40357 9.01305 9.52859 9.13807C9.65362 9.2631 9.82319 9.33333 10 9.33333H15.3333C15.5101 9.33333 15.6797 9.2631 15.8047 9.13807C15.9298 9.01305 16 8.84348 16 8.66667C16 8.48986 15.9298 8.32029 15.8047 8.19526C15.6797 8.07024 15.5101 8 15.3333 8H10ZM9.33333 14.6667C9.33333 14.4899 9.40357 14.3203 9.52859 14.1953C9.65362 14.0702 9.82319 14 10 14H15.3333C15.5101 14 15.6797 14.0702 15.8047 14.1953C15.9298 14.3203 16 14.4899 16 14.6667C16 14.8435 15.9298 15.013 15.8047 15.1381C15.6797 15.2631 15.5101 15.3333 15.3333 15.3333H10C9.82319 15.3333 9.65362 15.2631 9.52859 15.1381C9.40357 15.013 9.33333 14.8435 9.33333 14.6667ZM10 16.6667C9.82319 16.6667 9.65362 16.7369 9.52859 16.8619C9.40357 16.987 9.33333 17.1565 9.33333 17.3333C9.33333 17.5101 9.40357 17.6797 9.52859 17.8047C9.65362 17.9298 9.82319 18 10 18H15.3333C15.5101 18 15.6797 17.9298 15.8047 17.8047C15.9298 17.6797 16 17.5101 16 17.3333C16 17.1565 15.9298 16.987 15.8047 16.8619C15.6797 16.7369 15.5101 16.6667 15.3333 16.6667H10ZM4 14.6667V16.6667H6V14.6667H4ZM3.33333 13.3333H6.66667C6.84348 13.3333 7.01305 13.4036 7.13807 13.5286C7.2631 13.6536 7.33333 13.8232 7.33333 14V17.3333C7.33333 17.5101 7.2631 17.6797 7.13807 17.8047C7.01305 17.9298 6.84348 18 6.66667 18H3.33333C3.15652 18 2.98695 17.9298 2.86193 17.8047C2.7369 17.6797 2.66667 17.5101 2.66667 17.3333V14C2.66667 13.8232 2.7369 13.6536 2.86193 13.5286C2.98695 13.4036 3.15652 13.3333 3.33333 13.3333ZM7.80467 6.47133C7.92611 6.3456 7.9933 6.1772 7.99178 6.0024C7.99026 5.8276 7.92015 5.66039 7.79655 5.53679C7.67294 5.41318 7.50573 5.34307 7.33093 5.34155C7.15614 5.34003 6.98773 5.40723 6.862 5.52867L4.66667 7.724L3.80467 6.862C3.67893 6.74056 3.51053 6.67336 3.33573 6.67488C3.16093 6.6764 2.99373 6.74652 2.87012 6.87012C2.74652 6.99373 2.6764 7.16093 2.67488 7.33573C2.67337 7.51053 2.74056 7.67893 2.862 7.80467L4.66667 9.60933L7.80467 6.47133Z" fill="currentColor"/>
                </svg>
            ),
            onClick: handleExamClick
        }
    ];

    return (
        <>
            {/* Conditional rendering of assessment modals */}
            {createAssessment && (
                <CreateNewAssessment
                    isOpen={createAssessment}
                    onClose={cancelCreateAssessment}
                    running_course_id={running_course_id}
                    reloadTable={reloadTable}
                />
            )}
            
            {createAssignment && (
                <CreateNewAssignment
                    isOpen={createAssignment}
                    onClose={cancelCreateAssignment}
                    running_course_id={running_course_id}
                    reloadTable={reloadTable}
                />
            )}
            
            {createExam && (
                <CreateNewExam
                    isOpen={createExam}
                    onClose={cancelCreateExam}
                    running_course_id={running_course_id}
                    reloadTable={reloadTable}
                />
            )}

            <div className="fab-container">
                {/* Background overlay when expanded */}
                {isExpanded && (
                    <div
                        className="fab-overlay"
                        onClick={() => setIsExpanded(false)}
                    />
                )}

                {/* Menu Items */}
                <div className="fab-menu">
                    {menuItems.map((item) => (
                        <div
                            key={item.id}
                            className={`fab-menu-item ${isExpanded ? 'expanded' : ''}`}
                        >
                            {/* Label */}
                            <div className="fab-label">
                                {item.label}
                            </div>
                            
                            {/* Action Button */}
                            <button
                                onClick={item.onClick}
                                className="fab-button"
                            >
                                {item.icon}
                            </button>
                        </div>
                    ))}
                </div>

                {/* Main FAB Button */}
                <button
                    onClick={toggleExpanded}
                    className={`fab-main ${isExpanded ? 'expanded' : ''}`}
                >
                    <span className={`fab-icon ${isExpanded ? 'icon-close' : 'icon-plus'}`}></span>
                </button>
            </div>
        </>
    );
};

export default ExpandableFAB;