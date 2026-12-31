import { CameraQRReader } from './CameraQRReader';
import { ImageQRReader } from './ImageQRReader';
import { type QRScannerTab } from './hooks/useActiveTab';

type QrScannerModalContentProps = {
    activeTab: QRScannerTab;
    onResult: (result: string) => void;
};

/**
 * Lazy-loaded to keep the QR code scanner out of the main bundle.
 */
export const QrScannerModalContent = ({ activeTab, onResult }: QrScannerModalContentProps) => (
    <>
        {activeTab === 'camera' && <CameraQRReader onResult={onResult} />}
        {activeTab === 'image' && <ImageQRReader onResult={onResult} />}
    </>
);
