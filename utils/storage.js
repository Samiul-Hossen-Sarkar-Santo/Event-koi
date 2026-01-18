/**
 * Storage Utility
 * Abstraction layer for file uploads supporting local and Cloudinary storage
 */

const fs = require('fs').promises;
const path = require('path');
const { cloudinary } = require('../config/cloudinary');

const STORAGE_PROVIDER = process.env.STORAGE_PROVIDER || 'local';
const UPLOAD_PATH = process.env.UPLOAD_PATH || './uploads';

/**
 * Upload a file
 * @param {Buffer|string} file - File buffer or base64 string
 * @param {string} folder - Folder/category for the file (e.g., 'profiles', 'events')
 * @param {string} filename - Optional custom filename
 * @returns {Promise<{url: string, publicId: string}>}
 */
const uploadFile = async (file, folder = 'general', filename = null) => {
  if (STORAGE_PROVIDER === 'cloudinary') {
    return uploadToCloudinary(file, folder, filename);
  }
  return uploadToLocal(file, folder, filename);
};

/**
 * Delete a file
 * @param {string} publicId - Public ID or path of the file
 * @returns {Promise<boolean>}
 */
const deleteFile = async (publicId) => {
  if (STORAGE_PROVIDER === 'cloudinary') {
    return deleteFromCloudinary(publicId);
  }
  return deleteFromLocal(publicId);
};

/**
 * Get file URL
 * @param {string} publicId - Public ID or filename
 * @param {string} folder - Folder the file is in
 * @returns {string}
 */
const getFileUrl = (publicId, folder = 'general') => {
  if (STORAGE_PROVIDER === 'cloudinary') {
    return cloudinary.url(publicId, { secure: true });
  }
  return `/uploads/${folder}/${publicId}`;
};

// ===========================================
// Local Storage Implementation
// ===========================================

const uploadToLocal = async (file, folder, filename) => {
  const folderPath = path.join(UPLOAD_PATH, folder);
  
  // Ensure folder exists
  await fs.mkdir(folderPath, { recursive: true });
  
  // Generate filename with extension if not provided
  let finalFilename = filename;
  if (!finalFilename) {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(7);
    // Try to get extension from multer file object
    let ext = '';
    if (file.originalname) {
      ext = path.extname(file.originalname);
    } else if (file.mimetype) {
      // Map common mimetypes to extensions
      const mimeToExt = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/gif': '.gif',
        'image/webp': '.webp'
      };
      ext = mimeToExt[file.mimetype] || '';
    }
    finalFilename = `${folder}-${timestamp}-${randomStr}${ext}`;
  }
  
  const filePath = path.join(folderPath, finalFilename);
  
  // Write file
  if (Buffer.isBuffer(file)) {
    await fs.writeFile(filePath, file);
  } else if (typeof file === 'string') {
    // Assume base64
    const buffer = Buffer.from(file, 'base64');
    await fs.writeFile(filePath, buffer);
  } else if (file.buffer) {
    // Multer file object
    await fs.writeFile(filePath, file.buffer);
  }
  
  return {
    url: `/uploads/${folder}/${finalFilename}`,
    publicId: finalFilename,
    filename: finalFilename
  };
};

const deleteFromLocal = async (publicId) => {
  try {
    // publicId might be a full path or just filename
    const filePath = publicId.startsWith('/uploads') 
      ? path.join('.', publicId)
      : publicId;
    
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    console.error('Error deleting local file:', error.message);
    return false;
  }
};

// ===========================================
// Cloudinary Implementation
// ===========================================

const uploadToCloudinary = async (file, folder, filename) => {
  try {
    const options = {
      folder: `event-koi/${folder}`,
      resource_type: 'auto'
    };
    
    if (filename) {
      options.public_id = filename;
    }
    
    let uploadResult;
    
    if (Buffer.isBuffer(file) || (file && file.buffer)) {
      // Upload from buffer
      const buffer = file.buffer || file;
      uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          options,
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        uploadStream.end(buffer);
      });
    } else if (typeof file === 'string') {
      // Upload from base64 or URL
      const dataUri = file.startsWith('data:') ? file : `data:image/jpeg;base64,${file}`;
      uploadResult = await cloudinary.uploader.upload(dataUri, options);
    }
    
    return {
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      filename: uploadResult.public_id.split('/').pop()
    };
  } catch (error) {
    console.error('Cloudinary upload error:', error.message);
    throw new Error('Failed to upload file to cloud storage');
  }
};

const deleteFromCloudinary = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result.result === 'ok';
  } catch (error) {
    console.error('Cloudinary delete error:', error.message);
    return false;
  }
};

// ===========================================
// Helper Functions
// ===========================================

/**
 * Check if storage is configured correctly
 * @returns {boolean}
 */
const isStorageConfigured = () => {
  if (STORAGE_PROVIDER === 'cloudinary') {
    return !!(
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
    );
  }
  return true; // Local storage is always available
};

/**
 * Get current storage provider
 * @returns {string}
 */
const getStorageProvider = () => STORAGE_PROVIDER;

module.exports = {
  uploadFile,
  deleteFile,
  getFileUrl,
  isStorageConfigured,
  getStorageProvider
};
