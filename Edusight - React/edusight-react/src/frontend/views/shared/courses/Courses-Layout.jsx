import { Outlet } from 'react-router-dom';

export default function CoursesLayout() {
    return (
        <>
            <main>
                <Outlet />
            </main>
        </>
    )
}