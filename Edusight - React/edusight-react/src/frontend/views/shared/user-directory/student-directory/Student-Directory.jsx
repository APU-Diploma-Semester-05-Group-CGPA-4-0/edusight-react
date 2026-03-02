import "../../../../assets/css/shared/user-directory/student-directory/student-directory.css";

import { SearchCoordinatorStudent } from '../../../../../backend/services/academic-coordinators/academic-coordinator-student-directory-data.jsx';
import { SearchLecturerStudent } from "../../../../../backend/services/lecturers/lecturer-student-directory-data.jsx";

export default function StudentDirectory( {role} ) {
    return (
    <>
        { role === "lecturer" && (
            <SearchLecturerStudent />
        )}
        
        { role === "academic-coordinator" && (
            <SearchCoordinatorStudent />
        )}
        
    </>
    );
}
