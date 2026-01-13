import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Upload,
    X,
    File,
    FileText,
    Archive,
    Code,
    Image,
    Database,
    Loader2,
    AlertCircle
} from "lucide-react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Icon mapping
const ICONS = {
    Archive,
    Code,
    Image,
    FileText,
    Database,
    File
};

// Get icon component
const getIconComponent = (iconName) => ICONS[iconName] || File;

export default function FileUploader({
    onFilesUploaded,
    maxFiles = 5,
    acceptedTypes = ".zip,.rar,.7z,.lua,.js,.json,.cfg,.txt,.md,.pdf,.png,.jpg,.gif",
    className = ""
}) {
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);

        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) {
            uploadFiles(files);
        }
    };

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            uploadFiles(files);
        }
        e.target.value = ''; // Reset input
    };

    const uploadFiles = async (files) => {
        if (uploadedFiles.length + files.length > maxFiles) {
            setError(`Maximum ${maxFiles} files allowed`);
            return;
        }

        setError(null);
        setIsUploading(true);

        try {
            const formData = new FormData();
            files.forEach(file => {
                formData.append('files', file);
            });

            const token = localStorage.getItem('token');
            const response = await axios.post(`${API_URL}/api/uploads/upload`, formData, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });

            const newFiles = response.data.files;
            const allFiles = [...uploadedFiles, ...newFiles];
            setUploadedFiles(allFiles);

            if (onFilesUploaded) {
                onFilesUploaded(allFiles);
            }
        } catch (err) {
            console.error('Upload error:', err);
            setError(err.response?.data?.error || 'Failed to upload files');
        } finally {
            setIsUploading(false);
        }
    };

    const removeFile = (filename) => {
        const newFiles = uploadedFiles.filter(f => f.filename !== filename);
        setUploadedFiles(newFiles);
        if (onFilesUploaded) {
            onFilesUploaded(newFiles);
        }
    };

    return (
        <div className={className}>
            {/* Drop Zone */}
            <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`
          relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer
          transition-all duration-200
          ${isDragging
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-white/20 hover:border-purple-500/50 hover:bg-white/5'
                    }
        `}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={acceptedTypes}
                    onChange={handleFileSelect}
                    className="hidden"
                />

                {isUploading ? (
                    <div className="flex flex-col items-center gap-2">
                        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                        <p className="text-sm text-gray-400">Uploading...</p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-2">
                        <div className={`p-3 rounded-full ${isDragging ? 'bg-purple-500/20' : 'bg-white/5'}`}>
                            <Upload className={`w-6 h-6 ${isDragging ? 'text-purple-400' : 'text-gray-400'}`} />
                        </div>
                        <p className="text-sm text-gray-400">
                            <span className="text-purple-400 font-medium">Click to upload</span> or drag and drop
                        </p>
                        <p className="text-xs text-gray-500">
                            ZIP, RAR, 7Z, LUA, JS, JSON, images, and more (Max 50MB)
                        </p>
                    </div>
                )}
            </div>

            {/* Error Message */}
            <AnimatePresence>
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="mt-2 p-2 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center gap-2"
                    >
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                        <p className="text-sm text-red-400">{error}</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Uploaded Files */}
            {uploadedFiles.length > 0 && (
                <div className="mt-4 space-y-2">
                    <p className="text-xs text-gray-500 mb-2">
                        {uploadedFiles.length} file{uploadedFiles.length > 1 ? 's' : ''} attached
                    </p>
                    {uploadedFiles.map((file, index) => {
                        const IconComponent = getIconComponent(file.icon);

                        return (
                            <motion.div
                                key={file.filename}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/10 group"
                            >
                                <div
                                    className="p-2 rounded-lg"
                                    style={{ backgroundColor: file.color + '20' }}
                                >
                                    <IconComponent
                                        className="w-4 h-4"
                                        style={{ color: file.color }}
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-white truncate">{file.originalName}</p>
                                    <p className="text-xs text-gray-500">{file.sizeFormatted}</p>
                                </div>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        removeFile(file.filename);
                                    }}
                                    className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </motion.div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// Display component for showing attachments in a post
export function FileAttachments({ attachments = [], className = "" }) {
    if (!attachments || attachments.length === 0) return null;

    const handleDownload = (filename, originalName) => {
        const url = `${API_URL}/api/uploads/download/${filename}`;
        window.open(url, '_blank');
    };

    return (
        <div className={`space-y-2 ${className}`}>
            <p className="text-xs text-gray-500 font-medium mb-3 flex items-center gap-2">
                <Archive className="w-4 h-4" />
                {attachments.length} Attachment{attachments.length > 1 ? 's' : ''}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {attachments.map((file, index) => {
                    const IconComponent = getIconComponent(file.icon);

                    return (
                        <motion.button
                            key={file.filename || index}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            onClick={() => handleDownload(file.filename, file.originalName)}
                            className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/10 hover:border-purple-500/30 hover:bg-purple-500/5 transition-all text-left group"
                        >
                            <div
                                className="p-2.5 rounded-lg shrink-0"
                                style={{ backgroundColor: file.color + '20' }}
                            >
                                <IconComponent
                                    className="w-5 h-5"
                                    style={{ color: file.color }}
                                />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm text-white truncate group-hover:text-purple-400 transition-colors">
                                    {file.originalName}
                                </p>
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <span>{file.sizeFormatted}</span>
                                    <span>•</span>
                                    <span className="text-purple-400 uppercase">{file.extension?.replace('.', '')}</span>
                                </div>
                            </div>
                            <div className="text-xs text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity">
                                Download
                            </div>
                        </motion.button>
                    );
                })}
            </div>
        </div>
    );
}
