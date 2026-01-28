import React from 'react';
import { Download, FileCheck } from 'lucide-react';

interface DownloadSectionProps {
    oddPagesUrl: string | null;
    evenPagesUrl: string | null;
    croppedPagesUrl: string | null;
}

export const DownloadSection: React.FC<DownloadSectionProps> = ({
    oddPagesUrl,
    evenPagesUrl,
    croppedPagesUrl,
}) => {
    if (!oddPagesUrl && !evenPagesUrl && !croppedPagesUrl) return null;

    return (
        <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-700">Download Generated PDFs</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <DownloadButton
                    url={oddPagesUrl}
                    label="Odd Pages (Renumbered)"
                    filename="odd_pages.pdf"
                />
                <DownloadButton
                    url={evenPagesUrl}
                    label="Even Pages (Full)"
                    filename="even_pages_full.pdf"
                />
                <DownloadButton
                    url={croppedPagesUrl}
                    label="Even Pages (Cropped)"
                    filename="even_pages_cropped.pdf"
                />
            </div>
        </div>
    );
};

const DownloadButton: React.FC<{ url: string | null; label: string; filename: string }> = ({
    url,
    label,
    filename,
}) => {
    return (
        <a
            href={url || '#'}
            download={filename}
            className={`flex flex-col items-center justify-center p-6 border rounded-xl transition-all ${url
                    ? 'border-green-200 bg-green-50 hover:bg-green-100 cursor-pointer'
                    : 'border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed'
                }`}
            onClick={(e) => !url && e.preventDefault()}
        >
            <div className={`p-3 rounded-full mb-3 ${url ? 'bg-green-200' : 'bg-gray-200'}`}>
                {url ? (
                    <Download className="w-6 h-6 text-green-700" />
                ) : (
                    <FileCheck className="w-6 h-6 text-gray-400" />
                )}
            </div>
            <span className={`font-medium ${url ? 'text-green-800' : 'text-gray-500'}`}>
                {label}
            </span>
        </a>
    );
};
