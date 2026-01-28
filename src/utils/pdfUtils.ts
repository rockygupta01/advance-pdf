import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export interface CropRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export const processPdf = async (
    file: File,
    cropRect: CropRect | null
): Promise<{ oddUrl: string; evenUrl: string; croppedUrl: string | null }> => {
    const fileArrayBuffer = await file.arrayBuffer();
    const srcDoc = await PDFDocument.load(fileArrayBuffer);
    const pageCount = srcDoc.getPageCount();

    // 1. Odd Pages (Renumbered)
    const oddDoc = await PDFDocument.create();
    const oddIndices = Array.from({ length: pageCount }, (_, i) => i).filter(i => (i + 1) % 2 !== 0);
    if (oddIndices.length > 0) {
        const copiedPages = await oddDoc.copyPages(srcDoc, oddIndices);
        copiedPages.forEach((page, idx) => {
            oddDoc.addPage(page);
            addPageNumber(page, idx + 1, oddDoc);
        });
    }
    const oddBytes = await oddDoc.save();
    const oddUrl = URL.createObjectURL(new Blob([oddBytes as BlobPart], { type: 'application/pdf' }));

    // 2. Even Pages (Full, Renumbered)
    const evenDoc = await PDFDocument.create();
    const evenIndices = Array.from({ length: pageCount }, (_, i) => i).filter(i => (i + 1) % 2 === 0);
    if (evenIndices.length > 0) {
        const copiedPages = await evenDoc.copyPages(srcDoc, evenIndices);
        copiedPages.forEach((page, idx) => {
            evenDoc.addPage(page);
            addPageNumber(page, idx + 1, evenDoc);
        });
    }
    const evenBytes = await evenDoc.save();
    const evenUrl = URL.createObjectURL(new Blob([evenBytes as BlobPart], { type: 'application/pdf' }));

    // 3. Even Pages (Cropped, Renumbered)
    let croppedUrl: string | null = null;
    if (cropRect && evenIndices.length > 0) {
        const croppedDoc = await PDFDocument.create();
        const copiedPagesForCrop = await croppedDoc.copyPages(srcDoc, evenIndices);

        copiedPagesForCrop.forEach((page, idx) => {
            const { width, height } = page.getSize();

            // Convert normalized crop rect to PDF coordinates
            // PDF coordinates start from bottom-left
            // cropRect is normalized (0-1) and likely from top-left logic in UI
            // But let's assume standard PDF coordinate system for cropBox

            // Calculate crop box in PDF points
            const cropX = cropRect.x * width;
            const cropW = cropRect.width * width;
            const cropH = cropRect.height * height;
            // In PDF, y is from bottom. So if UI gives y from top:
            // y_pdf = height - (y_ui * height) - (height_ui * height)
            // y_pdf = height - (cropRect.y * height) - cropH
            const cropY = height - (cropRect.y * height) - cropH;

            page.setCropBox(cropX, cropY, cropW, cropH);
            page.setMediaBox(cropX, cropY, cropW, cropH);

            croppedDoc.addPage(page);
            // Add page number to the right side of cropped area
            addPageNumber(page, idx + 1, croppedDoc, {
                x: cropX + cropW - 20, // 20 points from right edge of crop
                y: cropY + 20, // 20 points from bottom of crop
                width: cropW
            });
        });
        const croppedBytes = await croppedDoc.save();
        croppedUrl = URL.createObjectURL(new Blob([croppedBytes as BlobPart], { type: 'application/pdf' }));
    }

    return { oddUrl, evenUrl, croppedUrl };
};

const addPageNumber = async (
    page: any, 
    number: number, 
    doc: PDFDocument, 
    position?: { x: number, y: number, width?: number }
) => {
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const { width } = page.getSize();
    const fontSize = 26;
    const text = `${number}`;
    const textWidth = font.widthOfTextAtSize(text, fontSize);

    // Position on the right side
    const x = position 
        ? position.x - textWidth  // Right aligned for cropped pages
        : width - textWidth - 35; // 20px padding from right edge for normal pages
    const y = position ? position.y : 30; // 20px from bottom

    page.drawText(text, {
        x,
        y,
        size: fontSize,
        font,
        color: rgb(0, 0, 0),
    });
};