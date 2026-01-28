import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText } from 'lucide-react';
import { clsx } from 'clsx';

interface FileUploadProps {
    onFileSelect: (file: File) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect }) => {
    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            onFileSelect(acceptedFiles[0]);
        }
    }, [onFileSelect]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf'],
        },
        multiple: false,
    });

    return (
        <div
            {...getRootProps()}
            className={clsx(
                'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors duration-200 ease-in-out',
                isDragActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
            )}
        >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center justify-center space-y-4">
                <div className="p-4 bg-blue-100 rounded-full">
                    {isDragActive ? (
                        <FileText className="w-8 h-8 text-blue-600" />
                    ) : (
                        <Upload className="w-8 h-8 text-blue-600" />
                    )}
                </div>
                <div>
                    <p className="text-lg font-medium text-gray-700">
                        {isDragActive ? 'Drop the PDF here' : 'Drag & drop your PDF here'}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                        or click to select a file
                    </p>
                </div>
                <p className="text-xs text-gray-400">
                    Only PDF files are supported
                </p>
            </div>
        </div>
    );
};
