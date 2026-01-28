import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
).toString();

interface PdfPreviewProps {
    file: File;
    onCropChange: (rect: { x: number; y: number; width: number; height: number } | null) => void;
}

export const PdfPreview: React.FC<PdfPreviewProps> = ({ file, onCropChange }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
    const [selection, setSelection] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
    const [interactionMode, setInteractionMode] = useState<'none' | 'select' | 'move' | 'resize'>('none');
    const [activeHandle, setActiveHandle] = useState<string | null>(null);
    const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
    const [initialSelection, setInitialSelection] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

    useEffect(() => {
        const loadPdf = async () => {
            const arrayBuffer = await file.arrayBuffer();
            const doc = await pdfjsLib.getDocument(arrayBuffer).promise;
            setPdfDoc(doc);
        };
        loadPdf();
    }, [file]);

    useEffect(() => {
        const renderPage = async () => {
            if (!pdfDoc || !canvasRef.current) return;

            const pageNumber = pdfDoc.numPages >= 2 ? 2 : 1;
            const page = await pdfDoc.getPage(pageNumber);
            const viewport = page.getViewport({ scale: 1.5 });

            const canvas = canvasRef.current;
            const context = canvas.getContext('2d');
            if (!context) return;

            canvas.height = viewport.height;
            canvas.width = viewport.width;

            const renderContext = {
                canvasContext: context,
                viewport: viewport,
                canvas: canvas,
            };
            await page.render(renderContext).promise;
        };

        renderPage();
    }, [pdfDoc]);

    const getPointerPos = (e: React.MouseEvent | React.TouchEvent) => {
        if (!containerRef.current) return { x: 0, y: 0 };
        const rect = containerRef.current.getBoundingClientRect();
        let clientX, clientY;

        if ('touches' in e && e.touches.length > 0) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else if ('changedTouches' in e && e.changedTouches.length > 0) {
            clientX = e.changedTouches[0].clientX;
            clientY = e.changedTouches[0].clientY;
        } else {
            clientX = (e as React.MouseEvent).clientX;
            clientY = (e as React.MouseEvent).clientY;
        }

        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    };

    const getHandleUnderMouse = (x: number, y: number, isTouch = false) => {
        if (!selection) return null;
        const handleSize = isTouch ? 20 : 8; // Larger hit area for touch
        const handles = {
            nw: { x: selection.x, y: selection.y },
            ne: { x: selection.x + selection.width, y: selection.y },
            sw: { x: selection.x, y: selection.y + selection.height },
            se: { x: selection.x + selection.width, y: selection.y + selection.height },
        };

        for (const [key, pos] of Object.entries(handles)) {
            if (Math.abs(x - pos.x) <= handleSize && Math.abs(y - pos.y) <= handleSize) {
                return key;
            }
        }
        return null;
    };

    const isInsideSelection = (x: number, y: number) => {
        if (!selection) return false;
        return x >= selection.x && x <= selection.x + selection.width &&
            y >= selection.y && y <= selection.y + selection.height;
    };

    const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
        // Prevent default browser behavior (scrolling) for touch events inside the canvas
        if ('touches' in e) {
            // e.preventDefault(); // Note: React synthetic events might need passive: false in native listener for this to work 100% reliably for scrolling, but we'll try this first.
            // Actually, for touch actions, CSS `touch-action: none` is better.
        }

        const { x, y } = getPointerPos(e);
        const isTouch = 'touches' in e;
        const handle = getHandleUnderMouse(x, y, isTouch);

        if (handle) {
            setInteractionMode('resize');
            setActiveHandle(handle);
            setDragStart({ x, y });
            setInitialSelection(selection);
        } else if (isInsideSelection(x, y)) {
            setInteractionMode('move');
            setDragStart({ x, y });
            setInitialSelection(selection);
        } else {
            setInteractionMode('select');
            setSelection({ x, y, width: 0, height: 0 });
            setDragStart({ x, y });
            onCropChange(null);
        }
    };

    const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
        const { x, y } = getPointerPos(e);

        // Update cursor (only for mouse)
        if (!('touches' in e) && interactionMode === 'none') {
            const handle = getHandleUnderMouse(x, y);
            if (handle) {
                containerRef.current!.style.cursor = `${handle}-resize`;
            } else if (isInsideSelection(x, y)) {
                containerRef.current!.style.cursor = 'move';
            } else {
                containerRef.current!.style.cursor = 'crosshair';
            }
        }

        if (interactionMode === 'none' || !dragStart) return;

        if (interactionMode === 'select') {
            const width = Math.abs(x - dragStart.x);
            const height = Math.abs(y - dragStart.y);
            const newX = Math.min(x, dragStart.x);
            const newY = Math.min(y, dragStart.y);
            setSelection({ x: newX, y: newY, width, height });
        } else if (interactionMode === 'move' && initialSelection) {
            const dx = x - dragStart.x;
            const dy = y - dragStart.y;

            // Constrain to container
            const containerWidth = containerRef.current!.clientWidth;
            const containerHeight = containerRef.current!.clientHeight;

            let newX = initialSelection.x + dx;
            let newY = initialSelection.y + dy;

            newX = Math.max(0, Math.min(newX, containerWidth - initialSelection.width));
            newY = Math.max(0, Math.min(newY, containerHeight - initialSelection.height));

            setSelection({ ...initialSelection, x: newX, y: newY });
        } else if (interactionMode === 'resize' && initialSelection && activeHandle) {
            let { x: ix, y: iy, width: iw, height: ih } = initialSelection;

            if (activeHandle.includes('e')) iw = Math.max(10, x - ix);
            if (activeHandle.includes('s')) ih = Math.max(10, y - iy);
            if (activeHandle.includes('w')) {
                const newWidth = Math.max(10, ix + iw - x);
                ix += iw - newWidth;
                iw = newWidth;
            }
            if (activeHandle.includes('n')) {
                const newHeight = Math.max(10, iy + ih - y);
                iy += ih - newHeight;
                ih = newHeight;
            }

            setSelection({ x: ix, y: iy, width: iw, height: ih });
        }
    };

    const handlePointerUp = () => {
        if (interactionMode !== 'none' && selection && containerRef.current) {
            if (selection.width > 10 && selection.height > 10) {
                const containerWidth = containerRef.current.clientWidth;
                const containerHeight = containerRef.current.clientHeight;

                onCropChange({
                    x: selection.x / containerWidth,
                    y: selection.y / containerHeight,
                    width: selection.width / containerWidth,
                    height: selection.height / containerHeight
                });
            } else {
                setSelection(null);
                onCropChange(null);
            }
        }
        setInteractionMode('none');
        setActiveHandle(null);
        setDragStart(null);
        setInitialSelection(null);
    };

    return (
        <div className="flex flex-col items-center space-y-4">
            <h3 className="text-lg font-semibold text-gray-700">
                Preview & Crop ({pdfDoc && pdfDoc.numPages >= 2 ? 'Page 2' : 'Page 1'})
            </h3>
            <p className="text-sm text-gray-500">
                Drag to select. Drag selection to move. Drag corners to resize.
            </p>

            <div
                ref={containerRef}
                className="relative border shadow-lg select-none touch-none"
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onMouseLeave={handlePointerUp}
                onTouchStart={handlePointerDown}
                onTouchMove={handlePointerMove}
                onTouchEnd={handlePointerUp}
                style={{ maxWidth: '100%', overflow: 'hidden', touchAction: 'none' }}
            >
                <canvas ref={canvasRef} className="block max-w-full" />

                {selection && (
                    <div
                        className="absolute border-2 border-blue-500 bg-blue-200 bg-opacity-30"
                        style={{
                            left: selection.x,
                            top: selection.y,
                            width: selection.width,
                            height: selection.height,
                        }}
                    >
                        {/* Resize Handles - Larger hit area for touch */}
                        <div className="absolute -top-2 -left-2 w-4 h-4 bg-white border border-blue-500 cursor-nw-resize rounded-full shadow-sm" />
                        <div className="absolute -top-2 -right-2 w-4 h-4 bg-white border border-blue-500 cursor-ne-resize rounded-full shadow-sm" />
                        <div className="absolute -bottom-2 -left-2 w-4 h-4 bg-white border border-blue-500 cursor-sw-resize rounded-full shadow-sm" />
                        <div className="absolute -bottom-2 -right-2 w-4 h-4 bg-white border border-blue-500 cursor-se-resize rounded-full shadow-sm" />
                    </div>
                )}
            </div>
        </div>
    );
};
