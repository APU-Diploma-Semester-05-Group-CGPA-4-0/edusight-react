import { capitalizeWords } from '../../../../../../backend/utils/utils.js';
import { FileDownload } from '../../file/File-Download.jsx';

export const ExtraClassRequestView = ({ isOpen, onClose, request }) => {
    if (!isOpen) return null;

    return (
        <>
        <div id="overlay">
            <form className="form request-class-pop-up" style={{gap: '20px', transform: 'scale(0.75)'}}>
                <div id='pop-up-close-button' onClick={onClose}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <path d="M10 12.1293L2.54753 19.5817C2.26869 19.8606 1.91381 20 1.48289 20C1.05196 20 0.697084 19.8606 0.41825 19.5817C0.139416 19.3029 0 18.948 0 18.5171C0 18.0862 0.139416 17.7313 0.41825 17.4525L7.87072 10L0.41825 2.54753C0.139416 2.26869 0 1.91381 0 1.48289C0 1.05196 0.139416 0.697084 0.41825 0.41825C0.697084 0.139416 1.05196 0 1.48289 0C1.91381 0 2.26869 0.139416 2.54753 0.41825L10 7.87072L17.4525 0.41825C17.7313 0.139416 18.0862 0 18.5171 0C18.948 0 19.3029 0.139416 19.5817 0.41825C19.8606 0.697084 20 1.05196 20 1.48289C20 1.91381 19.8606 2.26869 19.5817 2.54753L12.1293 10L19.5817 17.4525C19.8606 17.7313 20 18.0862 20 18.5171C20 18.948 19.8606 19.3029 19.5817 19.5817C19.3029 19.8606 18.948 20 18.5171 20C18.0862 20 17.7313 19.8606 17.4525 19.5817L10 12.1293Z"/>
                    </svg>
                </div>
                <p className="form-heading">Extra Class Request Form</p>
                <div style={{marginTop: '20px'}}>
                    <div>
                        <label htmlFor="requested-date">Requested Date</label>
                        <input type="text" className="custom-time-picker" id="end-time" disabled value={request.selected_date} />
                    </div>
                    <div>
                        <label htmlFor="start-time">Start Time</label>
                        <input type="text" className="custom-time-picker" id="start-time" disabled value={request.extra_class_start_time} />
                    </div>
                    <div>
                        <label htmlFor="end-time">End Time</label>
                        <input type="text" className="custom-time-picker" id="end-time" disabled value={request.extra_class_end_time} />
                    </div>
                    <div>
                        <label htmlFor="class-type">Type</label>
                        <input
                            name="class-type"
                            id="class-type"
                            disabled
                            value={capitalizeWords(request.class_type)}
                        />
                    </div>
                    <div>
                        <label htmlFor="reason">Reason</label>
                        <textarea
                            name="reason"
                            id="reason"
                            style={{ resize: 'none', height: '100px' }}
                            placeholder='N/A'
                            value={request.extra_class_reason}
                            disabled
                        />
                    </div>
                    <div>
                        <label htmlFor="attachments-upload">Attachments</label>
                        <FileDownload
                            files={request.extra_class_attachment || []}
                            bucket="attachments" // Replace with your actual bucket name
                            // Remove the onDownload prop to use the default Supabase download
                        />
                    </div>
                    <div>
                        <label htmlFor="remark">Remark<span style={{ fontSize: '10px'}}> {'(Academic Coordinator)'}</span></label>
                        <textarea
                            name="remark"
                            id="remark"
                            style={{ resize: 'none', height: '100px' }}
                            placeholder='N/A'
                            value={request.extra_class_remark}
                            disabled
                        />
                    </div>
                </div>
            </form>
        </div>
        </>
    );
};

export const CancelClassRequestView = ({ isOpen, onClose, request }) => {
    if (!isOpen) return null;

    return (
        <>
        <div id="overlay">
            <form className="form request-class-pop-up" style={{gap: '20px', transform: 'scale(0.75)'}}>
                <div id='pop-up-close-button' onClick={onClose}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <path d="M10 12.1293L2.54753 19.5817C2.26869 19.8606 1.91381 20 1.48289 20C1.05196 20 0.697084 19.8606 0.41825 19.5817C0.139416 19.3029 0 18.948 0 18.5171C0 18.0862 0.139416 17.7313 0.41825 17.4525L7.87072 10L0.41825 2.54753C0.139416 2.26869 0 1.91381 0 1.48289C0 1.05196 0.139416 0.697084 0.41825 0.41825C0.697084 0.139416 1.05196 0 1.48289 0C1.91381 0 2.26869 0.139416 2.54753 0.41825L10 7.87072L17.4525 0.41825C17.7313 0.139416 18.0862 0 18.5171 0C18.948 0 19.3029 0.139416 19.5817 0.41825C19.8606 0.697084 20 1.05196 20 1.48289C20 1.91381 19.8606 2.26869 19.5817 2.54753L12.1293 10L19.5817 17.4525C19.8606 17.7313 20 18.0862 20 18.5171C20 18.948 19.8606 19.3029 19.5817 19.5817C19.3029 19.8606 18.948 20 18.5171 20C18.0862 20 17.7313 19.8606 17.4525 19.5817L10 12.1293Z"/>
                    </svg>
                </div>
                <p className="form-heading">Class Cancellation Request Form</p>
                <div style={{marginTop: '20px'}}>
                    <div>
                        <label htmlFor="requested-date">Selected Class</label>
                        <input type="text" className="custom-time-picker" id="end-time" disabled value={request.selected_class} />
                    </div>
                    <div>
                        <label htmlFor="start-time">Time</label>
                        <input type="text" className="custom-time-picker" id="start-time" disabled value={request.class_time} />
                    </div>
                    <div>
                        <label htmlFor="reason">Reason</label>
                        <textarea
                            name="reason"
                            id="reason"
                            style={{ resize: 'none', height: '100px' }}
                            placeholder='N/A'
                            value={request.cancellation_reason}
                            disabled
                        />
                    </div>
                    <div>
                        <label htmlFor="solution">Solution</label>
                        <textarea
                            name="solution"
                            id="solution"
                            style={{ resize: 'none', height: '100px' }}
                            placeholder='N/A'
                            value={request.cancellation_solution}
                            disabled
                        />
                    </div>
                    <div>
                        <label htmlFor="attachments-upload">Attachments</label>
                        <FileDownload
                            files={request.cancellation_attachment || []}
                            bucket="attachments" // Replace with your actual bucket name
                            // Remove the onDownload prop to use the default Supabase download
                        />
                    </div>
                    <div>
                        <label htmlFor="remark">Remark<span style={{ fontSize: '10px'}}> {'(Academic Coordinator)'}</span></label>
                        <textarea
                            name="remark"
                            id="remark"
                            style={{ resize: 'none', height: '100px' }}
                            placeholder='N/A'
                            value={request.cancellation_remark}
                            disabled
                        />
                    </div>
                </div>
            </form>
        </div>
        </>
    );
};