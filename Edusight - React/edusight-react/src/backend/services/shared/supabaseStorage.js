// src/backend/config/supabaseService.js
// const supabase = require('../../config/supabaseClient.js');
import supabase from '../../config/supabaseClient.js';
/**
 * Upload a single file to Supabase Storage
 * @param {File} file - The file to upload
 * @param {string} bucket - The storage bucket name
 * @param {string} folder - Optional folder path (e.g., 'attachments', 'profiles')
 * @returns {Promise<Object>} - Upload result with file metadata
 */
export const uploadFile = async (file, bucket, folder = '') => {
    console.log("uploadFile received:", file);
    console.log("typeof file:", typeof file);
    console.log("file.name:", file.name);
    console.log("file instanceof File:", file instanceof File);
    console.log("isSerialized?", file?.isSerialized);

    try {
        const bucketExists = await supabase.storage.getBucket(bucket);

        if (!bucketExists.data) {
            throw new Error(`Bucket "${bucket}" does not exist.`);
        }

        let actualFile = file;

        // Check if it's serialized data and reconstruct if needed
        if (file.data && file.name) {
            // Reconstruct File from serialized data
            const uint8Array = new Uint8Array(file.data);
            const blob = new Blob([uint8Array], { type: file.type });
            actualFile = new File([blob], file.name, {
                type: file.type,
                lastModified: file.lastModified
            });
        }
        
        // Validate file object
        if (!actualFile) {
            throw new Error('File is undefined or null');
        }

        if (!actualFile.name || typeof actualFile.name !== 'string') {
            console.log("actualFile at name check:", actualFile);
            throw new Error('File name is missing or invalid');
        }

        if (!actualFile.size && actualFile.size !== 0) {
            throw new Error('File size is missing');
        }
        
        // Generate unique filename to avoid conflicts
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(2, 8);
        
        // Safely get file extension
        const fileExtension = actualFile.name.includes('.')
            ? actualFile.name.split('.').pop()
            : 'unknown';
        
        const fileName = `${timestamp}-${randomString}.${fileExtension}`;
        
        // Create full path
        const filePath = folder ? `${folder}/${fileName}` : fileName;
        
        // Upload file to Supabase Storage - use actualFile here
        const { data, error } = await supabase.storage
            .from(bucket)
            .upload(filePath, actualFile, {
                cacheControl: '3600',
                upsert: false
            });

        if (error) {
            throw new Error(`Upload failed: ${error.message}`);
        }

        // Get public URL
        const { data: urlData } = supabase.storage
            .from(bucket)
            .getPublicUrl(filePath);

        // Return file metadata - use actualFile here too
        return {
            success: true,
            data: {
                id: data.id,
                name: actualFile.name,
                originalName: actualFile.name,
                fileName: fileName,
                size: actualFile.size,
                type: actualFile.type || 'unknown',
                path: filePath,
                fullPath: data.fullPath,
                publicUrl: urlData.publicUrl,
                uploadedAt: new Date().toISOString(),
                bucket: bucket
            }
        };

    } catch (error) {
        console.log("please find me");
        console.error('File upload error:', error);
        return {
            success: false,
            error: error.message
        };
    }
};

/**
 * Upload multiple files to Supabase Storage
 * @param {FileList|Array} files - Files to upload
 * @param {string} bucket - The storage bucket name
 * @param {string} folder - Optional folder path
 * @returns {Promise<Object>} - Upload results
 */
export const uploadMultipleFiles = async (files, bucket, folder = '') => {
    try {
        const filesArray = Array.from(files);
        const uploadPromises = filesArray.map(file => uploadFile(file, bucket, folder));

        const results = await Promise.allSettled(uploadPromises);
        
        const successful = results
        .filter(result => result.status === 'fulfilled' && result.value.success)
        .map(result => result.value.data);
        
        const failed = results
        .filter(result => result.status === 'rejected' || !result.value.success)
        .map((result, index) => ({
            fileName: filesArray[index].name,
            error: result.status === 'rejected' ? result.reason : result.value.error
        }));

        return {
        success: failed.length === 0,
        uploaded: successful,
        failed: failed,
        total: filesArray.length,
        successCount: successful.length,
        failedCount: failed.length
        };

    } catch (error) {
        console.error('Multiple file upload error:', error);
        return {
        success: false,
        error: error.message,
        uploaded: [],
        failed: [],
        total: 0,
        successCount: 0,
        failedCount: 0
        };
    }
};

/**
 * Delete a file from Supabase Storage
 * @param {string} filePath - The path of the file to delete
 * @param {string} bucket - The storage bucket name
 * @returns {Promise<Object>} - Deletion result
 */
export const deleteFile = async (filePath, bucket) => {
    try {
    const { data, error } = await supabase.storage
        .from(bucket)
        .remove([filePath]);

    if (error) {
        throw new Error(`Delete failed: ${error.message}`);
    }

    return {
        success: true,
        data: data
    };

    } catch (error) {
    console.error('File deletion error:', error);
    return {
        success: false,
        error: error.message
        };
    }
};

/**
 * Get file URL from Supabase Storage
 * @param {string} filePath - The path of the file
 * @param {string} bucket - The storage bucket name
 * @returns {string} - Public URL of the file
 */
export const getFileUrl = (filePath, bucket) => {
    const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);
    
    return data.publicUrl;
};

/**
 * Download a file from Supabase Storage
 * @param {string} filePath - The path of the file to download
 * @param {string} bucket - The storage bucket name
 * @returns {Promise<Object>} - Download result
 */
export const downloadFile = async (filePath, bucket) => {
    try {
        const { data, error } = await supabase.storage
        .from(bucket)
        .download(filePath);

        if (error) {
        throw new Error(`Download failed: ${error.message}`);
        }

        return {
        success: true,
        data: data,
        blob: data
        };

    } catch (error) {
        console.error('File download error:', error);
        return {
        success: false,
        error: error.message
        };
    }
};
