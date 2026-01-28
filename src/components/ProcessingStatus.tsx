import React from 'react';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

interface ProcessingStatusProps {
    status: 'idle' | 'processing' | 'complete' | 'error';
    message?: string;
}

export const ProcessingStatus: React.FC<ProcessingStatusProps> = ({ status, message }) => {
    if (status === 'idle') return null;

    return (
        <div className={clsx(
            'flex items-center justify-center p-4 rounded-lg',
            status === 'processing' && 'bg-blue-50 text-blue-700',
            status === 'complete' && 'bg-green-50 text-green-700',
            status === 'error' && 'bg-red-50 text-red-700'
        )}>
            {status === 'processing' && (
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            )}
            <span className="font-medium">
                {message || (
                    status === 'processing' ? 'Processing PDF...' :
                        status === 'complete' ? 'Processing Complete!' :
                            'An error occurred'
                )}
            </span>
        </div>
    );
};
