import React from 'react';
import { useToast } from '../../../../views/shared/toast-notification/Toast-Notification';

export const FileDownload = ({ files = [], onDownload, bucket = 'attachments' }) => {
    const { showToast } = useToast();
    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    const handleDownload = async (e, files, index) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (onDownload) {
            // Use custom handler if provided
            onDownload(files, index);
        } else {
            // Handle both single file and multiple files
            const fileArray = Array.isArray(files) ? files : [files];
            
            try {
                console.log('Files to download:', fileArray);
                
                // Download each file
                for (const file of fileArray) {
                    console.log('Downloading file:', file);
                    
                    // Validate file object
                    if (!file || !file.publicUrl) {
                        console.error('Invalid file format - no publicUrl found:', file);
                        alert(`Invalid file format: ${file?.name || 'Unknown file'}`);
                        continue;
                    }
                    
                    // Fetch the file from the public URL
                    const response = await fetch(file.publicUrl);
                    
                    if (!response.ok) {
                        throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
                    }
                    
                    // Convert response to blob
                    const blob = await response.blob();
                    
                    // Create download link and trigger download
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = file.originalName || file.name || file.fileName || 'download';
                    
                    // Temporarily add to DOM and click
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    
                    // Clean up the blob URL
                    URL.revokeObjectURL(url);
                    
                    console.log(`Successfully downloaded: ${link.download}`);
                    
                    // Add small delay between downloads to avoid overwhelming the browser
                    if (fileArray.length > 1) {
                        await new Promise(resolve => setTimeout(resolve, 100));
                    }
                }
                
                // Show success message
                const fileCount = fileArray.length;
                const message = fileCount === 1
                    ? `Successfully downloaded ${fileArray[0].originalName || fileArray[0].name}`
                    : `Successfully downloaded ${fileCount} files`;
                
                showToast("Downloading file...", "info");
                console.log(message);
                
            } catch (error) {
                console.error('Download error:', error);
                alert(`An error occurred while downloading: ${error.message}`);
            }
        }
    };

    return (
        <div className="file-download-container">
            <div className="download-zone">
                <div className="flex-column">
                    {files.length === 0 ? (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26" fill="none">
                                <path fillRule="evenodd" clipRule="evenodd" d="M13 2C13.5523 2 14 2.44772 14 3V15.5858L17.2929 12.2929C17.6834 11.9024 18.3166 11.9024 18.7071 12.2929C19.0976 12.6834 19.0976 13.3166 18.7071 13.7071L13.7071 18.7071C13.3166 19.0976 12.6834 19.0976 12.2929 18.7071L7.29289 13.7071C6.90237 13.3166 6.90237 12.6834 7.29289 12.2929C7.68342 11.9024 8.31658 11.9024 8.70711 12.2929L12 15.5858V3C12 2.44772 12.4477 2 13 2Z" fill="currentColor"/>
                                <path fillRule="evenodd" clipRule="evenodd" d="M3 20C3 19.4477 3.44772 19 4 19H22C22.5523 19 23 19.4477 23 20V21C23 22.6569 21.6569 24 20 24H6C4.34315 24 3 22.6569 3 21V20ZM5 21H21V21C21 21.5523 20.5523 22 20 22H6C5.44772 22 5 21.5523 5 21V21Z" fill="currentColor"/>
                            </svg>
                            <div>
                                <p className="text-gray">No files available for download</p>
                            </div>
                        </>
                    ) : (
                        <div className="files-display">
                            <div className="files-list-inline">
                                {files.map((file, index) => (
                                    <div key={`${file.name || file.path}-${index}`} className="file-item-inline download-item">
                                        <div className="file-info-inline">
                                            <span className="file-name-inline">
                                                {file.name || file.path?.split('/').pop() || `File ${index + 1}`}
                                            </span>
                                            <span className="file-size-inline">
                                                {formatFileSize(file.size || 0)}
                                            </span>
                                        </div>
                                        <button
                                            onClick={(e) => handleDownload(e, file, index)}
                                            className="download-file-button-inline"
                                            title={`Download ${file.name || file.path}`}
                                            type="button"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                                                <path d="M8 1V11M8 11L5 8M8 11L11 8M2 13H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                            </svg>
                                        </button>
                                    </div>
                                ))}
                            </div>
                            
                            <p className="text-gray text-small download-info-text">Click the download icon to save files</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};