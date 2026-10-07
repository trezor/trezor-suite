import decodeQR from 'qr/decode.js';

// The qr decoder rejects images wider or taller than 4096 px.
const MAX_IMAGE_SIDE = 4096;

const getImageData = async (file: File) => {
    const bitmap = await createImageBitmap(file);
    try {
        const maxSide = Math.max(bitmap.width, bitmap.height);
        const scale = maxSide > MAX_IMAGE_SIDE ? MAX_IMAGE_SIDE / maxSide : 1;
        const width = Math.min(MAX_IMAGE_SIDE, Math.max(1, Math.round(bitmap.width * scale)));
        const height = Math.min(MAX_IMAGE_SIDE, Math.max(1, Math.round(bitmap.height * scale)));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');

        if (!context) {
            throw new Error('Canvas 2D context is not available');
        }

        context.drawImage(bitmap, 0, 0, width, height);

        return context.getImageData(0, 0, width, height);
    } finally {
        bitmap.close();
    }
};

export const decodeQRFromImage = async (file: File): Promise<string> => {
    try {
        return decodeQR(await getImageData(file));
    } catch {
        throw new Error('QR code not found in image');
    }
};
