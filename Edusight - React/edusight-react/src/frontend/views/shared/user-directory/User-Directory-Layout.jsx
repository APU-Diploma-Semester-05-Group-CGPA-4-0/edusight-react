import UserDirectoryNavBar from '../../components/User-Directory-Side-Bar';
import { Outlet } from 'react-router-dom';
import '../../../assets/css/shared/user-directory/user-directory.css';

export default function UserDirectoryLayout( {role} ) {
    return (
        <>
            { role === "lecturer" && (
                <>
                    <div className="user-directory-container">
                        <main className='user-directory-main-content'>
                            <Outlet />
                        </main>
                    </div>
                </>
            )}
            { role === "academic-coordinator" && (
                <>
                    <div className="user-directory-container">
                        <UserDirectoryNavBar role="academic-coordinator" />
                        <main className='user-directory-main-content'>
                            <Outlet />
                        </main>
                    </div>
                </>
            )}
        </>
    )
}