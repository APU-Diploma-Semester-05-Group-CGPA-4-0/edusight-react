import '../../../../assets/css/shared/user-directory/student-directory/student-profile.css';
import '../../../../assets/css/shared/user-directory/user-directory.css';
import { DisplayStudentProfile } from '../../../../../backend/services/academic-coordinators/academic-coordinator-student-profile-data';
import { DisplayLecturerStudentProfile } from '../../../../../backend/services/lecturers/lecturer-student-profile-data';

export default function StudentProfile( {role} ) {
    return (        
        <>
            { role === "lecturer" && (
                <DisplayLecturerStudentProfile />
            )}
            
            { role === "academic-coordinator" && (
                <DisplayStudentProfile />
            )}
            
        </>
    );
}
