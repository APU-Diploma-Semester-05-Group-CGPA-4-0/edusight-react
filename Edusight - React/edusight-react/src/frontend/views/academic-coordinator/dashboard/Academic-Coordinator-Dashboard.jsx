import '../../../assets/css/academic-coordinator/dashboard/academic-coordinator-dashboard.css';
import { CoordinatorDashboard } from '../../../../backend/services/academic-coordinators/academic-coordinator-dashboard-data.jsx';

export default function AcademicCoordinatorDashboard() {
    console.log('Academic Coordinator Dashboard loaded');
    return (
        <div className="dashboard-main-content">
            <CoordinatorDashboard />
        </div>
    )
}