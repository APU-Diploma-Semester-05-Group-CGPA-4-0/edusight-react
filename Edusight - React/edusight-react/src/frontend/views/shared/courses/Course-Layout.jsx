import CourseSideBar from '../../components/Course-Side-Bar';
import { Outlet } from 'react-router-dom';

export default function CoursesLayout({ role }) {
    return (
    <>
        {role === 'lecturer' && (
            <>
            <div className="course-container">
                <CourseSideBar role="lecturer" />
                <main className='course-main-content'>
                    <Outlet />
                </main>
            </div>
            </>
        )}

        {role === 'academic-coordinator' && (
            <>
            <div className="course-container">
                <CourseSideBar role="academic-coordinator" />
                <main className='course-main-content'>
                    <Outlet />
                </main>
            </div>
            </>
        )}
    </>
    );
}
