import '../../../../assets/css/shared/user-directory/lecturer-directory/lecturer-directory.css';
import { NavLink } from 'react-router-dom';
import { CourseDropdown } from '../../../../../backend/services/academic-coordinators/academic-coordinator-dashboard-data.jsx';
import { SearchLecturer } from '../../../../../backend/services/academic-coordinators/academic-coordinator-lecturer-directory-data.jsx'

export default function LecturerDirectory() {
    return (
        <SearchLecturer />
    );
}
