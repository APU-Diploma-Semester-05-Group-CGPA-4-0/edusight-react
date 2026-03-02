import { Outlet } from 'react-router-dom';

export default function SpecialCaseStudentLayout() {
    return (
        <>
            <div className="special-case-student-main-content">
                <Outlet />
            </div>
        </>
    )
}