import { useState, useRef } from 'react';
import { FileUpload } from './components/FileUpload';
import { PdfPreview } from './components/PdfPreview';
import { ProcessingStatus } from './components/ProcessingStatus';
import { DownloadSection } from './components/DownloadSection';
import { processPdf, type CropRect } from './utils/pdfUtils';
import { FileText, RefreshCw } from 'lucide-react';

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [status, setStatus] = useState<'idle' | 'processing' | 'complete' | 'error'>('idle');
  const [downloadUrls, setDownloadUrls] = useState<{ oddUrl: string; evenUrl: string; croppedUrl: string | null }>({
    oddUrl: '',
    evenUrl: '',
    croppedUrl: null,
  });

  // Use ref to prevent double-click processing (React state updates are async)
  const isProcessingRef = useRef(false);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setStatus('idle');
    setDownloadUrls({ oddUrl: '', evenUrl: '', croppedUrl: null });
    setCropRect(null);
  };

  const handleProcess = async () => {
    // Guard against double-clicks using synchronous ref check
    if (!file || isProcessingRef.current) return;

    isProcessingRef.current = true;
    setStatus('processing');
    try {
      const urls = await processPdf(file, cropRect);
      setDownloadUrls(urls);
      setStatus('complete');
    } catch (error) {
      console.error('Error processing PDF:', error);
      setStatus('error');
    } finally {
      isProcessingRef.current = false;
    }
  };

  const handleReset = () => {
    setFile(null);
    setCropRect(null);
    setStatus('idle');
    setDownloadUrls({ oddUrl: '', evenUrl: '', croppedUrl: null });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
            Advanced PDF Processor
          </h1>
          <p className="mt-2 text-lg text-gray-600">
            Split, renumber, and crop your PDFs securely in the browser.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8">
          {!file ? (
            <FileUpload onFileSelect={handleFileSelect} />
          ) : (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-100">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{file.name}</p>
                    <p className="text-sm text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                </div>
                <button
                  onClick={handleReset}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                  title="Upload different file"
                >
                  <RefreshCw className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-gray-800">1. Configure Output</h2>
                  <p className="text-gray-600">
                    The application will automatically generate:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-gray-600 ml-2">
                    <li>Odd Pages (Renumbered)</li>
                    <li>Even Pages (Full, Renumbered)</li>
                    <li>Even Pages (Cropped, Renumbered) - <strong>Select area on preview</strong></li>
                  </ul>

                  <div className="pt-4">
                    <button
                      onClick={handleProcess}
                      disabled={status === 'processing'}
                      className={`w-full py-3 px-6 rounded-xl text-white font-semibold shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${status === 'processing'
                        ? 'bg-gray-400 cursor-not-allowed'
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
                        }`}
                    >
                      {status === 'processing' ? 'Processing...' : 'Generate PDFs'}
                    </button>
                  </div>

                  <ProcessingStatus status={status} />
                </div>

                <div className="bg-gray-100 rounded-xl p-4 flex items-center justify-center min-h-[400px]">
                  <PdfPreview file={file} onCropChange={setCropRect} />
                </div>
              </div>

              {status === 'complete' && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150 border-t pt-8">
                  <DownloadSection
                    oddPagesUrl={downloadUrls.oddUrl}
                    evenPagesUrl={downloadUrls.evenUrl}
                    croppedPagesUrl={downloadUrls.croppedUrl}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
