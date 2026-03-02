import { Outlet } from 'react-router-dom';

export default function AtRiskStudentLayout() {
    return (
        <>
            <div className="at-risk-student-main-content">
                <Outlet />
            </div>
        </>
    )
}