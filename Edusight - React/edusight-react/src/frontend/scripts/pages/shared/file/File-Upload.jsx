import React, { useState, useRef } from 'react';

export const FileUpload = ({ onFilesChange }) => {
    const [isDragOver, setIsDragOver] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const fileInputRef = useRef(null);

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragOver(false);
        
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) {
            const newFiles = [...selectedFiles, ...files]; // Create new array
            setSelectedFiles(newFiles);
            onFilesChange?.(newFiles); // Call callback with new files
            console.log('Files dropped:', files);
        }
    };

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            const newFiles = [...selectedFiles, ...files]; // Create new array first
            setSelectedFiles(newFiles);
            onFilesChange?.(newFiles); // Call callback with new files (not old selectedFiles)
            console.log('Files selected:', files);
        }
        e.target.value = ''; // Reset input to allow selecting same file again
    };

    const handleClick = () => {
        fileInputRef.current?.click();
    };

    const removeFile = (indexToRemove) => {
        const newFiles = selectedFiles.filter((_, index) => index !== indexToRemove);
        setSelectedFiles(newFiles);
        onFilesChange?.(newFiles); // Call callback when files are removed
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    return (
        <div className="file-upload-container">
            <div
                className={`drop-zone ${isDragOver ? 'drag-over' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={handleClick}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden-input"
                    onChange={handleFileSelect}
                    multiple
                    accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
                />
                
                <div className="flex-column">
                    {selectedFiles.length === 0 ? (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26" fill="none">
                                <path fillRule="evenodd" clipRule="evenodd" d="M13.742 25.0725L13.7282 25.075L13.6395 25.1187L13.6145 25.1237L13.597 25.1187L13.5082 25.075C13.4949 25.0708 13.4849 25.0729 13.4782 25.0812L13.4732 25.0937L13.452 25.6287L13.4582 25.6537L13.4707 25.67L13.6007 25.7625L13.6195 25.7675L13.6345 25.7625L13.7645 25.67L13.7795 25.65L13.7845 25.6287L13.7632 25.095C13.7599 25.0816 13.7528 25.0742 13.742 25.0725ZM14.0732 24.9312L14.057 24.9337L13.8257 25.05L13.8132 25.0625L13.8095 25.0762L13.832 25.6137L13.8382 25.6287L13.8482 25.6375L14.0995 25.7537C14.1153 25.7579 14.1274 25.7546 14.1357 25.7437L14.1407 25.7262L14.0982 24.9587C14.094 24.9437 14.0857 24.9346 14.0732 24.9312ZM13.1795 24.9337C13.1739 24.9304 13.1674 24.9293 13.1611 24.9307C13.1548 24.9321 13.1493 24.9359 13.1457 24.9412L13.1382 24.9587L13.0957 25.7262C13.0965 25.7412 13.1036 25.7512 13.117 25.7562L13.1357 25.7537L13.387 25.6375L13.3995 25.6275L13.4045 25.6137L13.4257 25.0762L13.422 25.0612L13.4095 25.0487L13.1795 24.9337Z"/>
                                <path fillRule="evenodd" clipRule="evenodd" d="M21.3877 17.9562C22.3838 16.96 22.9434 15.6088 22.9434 14.2C22.9434 12.7911 22.3838 11.44 21.3877 10.4437L13.2127 2.26872C12.9781 2.03434 12.8463 1.71638 12.8462 1.38479C12.8461 1.0532 12.9777 0.735148 13.2121 0.500598C13.4464 0.266047 13.7644 0.134212 14.096 0.134094C14.4276 0.133977 14.7456 0.265587 14.9802 0.499972L23.1552 8.67497C24.6205 10.14 25.4438 12.127 25.4441 14.1991C25.4443 16.2711 24.6214 18.2584 23.1564 19.7237C21.6914 21.189 19.7044 22.0124 17.6323 22.0126C15.5603 22.0129 13.573 21.19 12.1077 19.725L2.16519 9.78122C1.11012 8.72599 0.517461 7.29486 0.517578 5.80266C0.517695 4.31045 1.11058 2.87941 2.16581 1.82435C3.22104 0.769283 4.65218 0.17662 6.14438 0.176737C7.63658 0.176854 9.06762 0.769742 10.1227 1.82497L20.0639 11.7662C20.6934 12.4145 21.0425 13.2845 21.0358 14.1881C21.0291 15.0917 20.6671 15.9564 20.028 16.5953C19.389 17.2342 18.5242 17.596 17.6206 17.6025C16.717 17.6089 15.8471 17.2596 15.1989 16.63L6.14144 7.57122C5.90689 7.33684 5.77505 7.01888 5.77494 6.68729C5.77482 6.3557 5.90643 6.03765 6.14081 5.8031C6.3752 5.56855 6.69316 5.43671 7.02475 5.43659C7.35633 5.43648 7.67439 5.56809 7.90894 5.80247L16.9677 14.8612C17.1437 15.0374 17.3826 15.1365 17.6316 15.1366C17.8807 15.1367 18.1196 15.0379 18.2958 14.8618C18.472 14.6858 18.5711 14.447 18.5712 14.1979C18.5713 13.9488 18.4725 13.7099 18.2964 13.5337L8.35519 3.59247C8.06497 3.30209 7.72039 3.07171 7.34114 2.91449C6.96188 2.75727 6.55537 2.67629 6.14482 2.67618C5.73427 2.67606 5.32772 2.75681 4.94837 2.91381C4.56903 3.07082 4.22432 3.301 3.93394 3.59122C3.34748 4.17735 3.01788 4.97244 3.01764 5.80159C3.01741 6.63073 3.34656 7.42601 3.93269 8.01247L13.8752 17.955C14.8715 18.9511 16.2226 19.5107 17.6314 19.5107C19.0403 19.5107 20.3914 18.9511 21.3877 17.955V17.9562Z" fill="currentColor"/>
                            </svg>
                            <div>
                                <p className="text-gray">Drop files here to attach</p>
                                <p className="text-gray text-small">or click to browse</p>
                            </div>
                        </>
                    ) : (
                        <div className="files-display">
                            <div className="files-list-inline">
                                {selectedFiles.map((file, index) => (
                                    <div key={`${file.name}-${index}`} className="file-item-inline">
                                        <div className="file-info-inline">
                                            <span className="file-name-inline">{file.name}</span>
                                            <span className="file-size-inline">{formatFileSize(file.size)}</span>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeFile(index);
                                            }}
                                            className="remove-file-button-inline"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                            
                            <p className="text-gray text-small add-more-text">Click to add more files</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};