import { Linking } from 'react-native';
import { type ViewShotRef } from 'react-native-view-shot';

import { type NativeAnalyticsDep, events } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import { act, renderHookWithBasicProvider, waitFor } from '@suite-native/test-utils';

import { useReceiveQRCodeActions } from './useReceiveQRCodeActions';

const mockOpenSettings = jest.spyOn(Linking, 'openSettings');
const mockCaptureRef = jest.fn();
const mockReleaseCapture = jest.fn();
const mockSetImageAsync = jest.fn();
const mockShareAsync = jest.fn();
const mockRequestPermissionsAsync = jest.fn();
const mockSaveToLibraryAsync = jest.fn();
const mockAnalyticsReport = jest.fn();
const mockShowToast = jest.fn();
const mockShowAlert = jest.fn();
const services: NativeAnalyticsDep = {
    analytics: mockNativeAnalytics(mockAnalyticsReport),
};

jest.mock('react-native-view-shot', () => ({
    captureRef: (...args: unknown[]) => mockCaptureRef(...args),
    releaseCapture: (...args: unknown[]) => mockReleaseCapture(...args),
}));

jest.mock('expo-clipboard', () => ({
    setImageAsync: (...args: unknown[]) => mockSetImageAsync(...args),
}));

jest.mock('expo-sharing', () => ({
    shareAsync: (...args: unknown[]) => mockShareAsync(...args),
}));

jest.mock('expo-media-library/legacy', () => ({
    requestPermissionsAsync: (...args: unknown[]) => mockRequestPermissionsAsync(...args),
    saveToLibraryAsync: (...args: unknown[]) => mockSaveToLibraryAsync(...args),
}));

jest.mock('@suite-native/toasts', () => ({
    useToast: () => ({ showToast: mockShowToast }),
}));

jest.mock('@suite-native/alerts', () => ({
    useAlert: () => ({ showAlert: mockShowAlert }),
}));

describe('useReceiveQRCodeActions', () => {
    const qrCodeView = {} as ViewShotRef;

    const renderUseReceiveQRCodeActions = () =>
        renderHookWithBasicProvider(() => useReceiveQRCodeActions(), { services });

    beforeEach(() => {
        jest.clearAllMocks();
        mockOpenSettings.mockResolvedValue();
        mockCaptureRef.mockResolvedValue('/cache/trezor-receive-address-qr.png');
        mockSetImageAsync.mockResolvedValue(undefined);
        mockShareAsync.mockResolvedValue(undefined);
        mockRequestPermissionsAsync.mockResolvedValue({ granted: true });
        mockSaveToLibraryAsync.mockResolvedValue(undefined);
    });

    it('shares the QR code image', async () => {
        const { result } = await renderUseReceiveQRCodeActions();
        result.current.qrCodeViewRef.current = qrCodeView;

        await act(() => result.current.handleShareQRCode());

        expect(mockCaptureRef).toHaveBeenCalledWith(qrCodeView, {
            format: 'png',
            result: 'tmpfile',
        });
        expect(mockShareAsync).toHaveBeenCalledWith('file:///cache/trezor-receive-address-qr.png', {
            dialogTitle: getTranslation('moduleReceive.addressActions.shareQRCodeImage'),
            mimeType: 'image/png',
            UTI: 'public.png',
        });
        expect(mockAnalyticsReport).toHaveBeenCalledWith({
            type: events.receiveQRCodeActionEvent.name,
            payload: { action: 'share' },
        });
    });

    it('deletes the shared QR code image file when the screen unmounts', async () => {
        const { result, unmount } = await renderUseReceiveQRCodeActions();
        result.current.qrCodeViewRef.current = qrCodeView;

        await act(() => result.current.handleShareQRCode());

        expect(mockReleaseCapture).not.toHaveBeenCalled();

        await unmount();

        expect(mockReleaseCapture).toHaveBeenCalledWith('/cache/trezor-receive-address-qr.png');
    });

    it('copies the QR code image', async () => {
        mockCaptureRef.mockResolvedValue('base64-image');
        const { result } = await renderUseReceiveQRCodeActions();
        result.current.qrCodeViewRef.current = qrCodeView;

        await act(() => result.current.handleCopyQRCode());

        expect(mockCaptureRef).toHaveBeenCalledWith(qrCodeView, {
            format: 'png',
            result: 'base64',
        });
        expect(mockSetImageAsync).toHaveBeenCalledWith('base64-image');
        expect(mockAnalyticsReport).toHaveBeenCalledWith({
            type: events.receiveQRCodeActionEvent.name,
            payload: { action: 'copy' },
        });
        expect(mockShowToast).toHaveBeenCalledWith({
            icon: 'check',
            intent: 'neutral',
            message: getTranslation('moduleReceive.addressActions.qrCodeCopiedToClipboard'),
        });
    });

    it('saves the QR code image', async () => {
        const { result } = await renderUseReceiveQRCodeActions();
        result.current.qrCodeViewRef.current = qrCodeView;

        await act(() => result.current.handleSaveQRCode());

        expect(mockRequestPermissionsAsync).toHaveBeenCalledWith(true);
        expect(mockCaptureRef).toHaveBeenCalledWith(qrCodeView, {
            format: 'png',
            result: 'tmpfile',
        });
        expect(mockSaveToLibraryAsync).toHaveBeenCalledWith(
            'file:///cache/trezor-receive-address-qr.png',
        );
        expect(mockReleaseCapture).toHaveBeenCalledWith('/cache/trezor-receive-address-qr.png');
        expect(mockAnalyticsReport).toHaveBeenCalledWith({
            type: events.receiveQRCodeActionEvent.name,
            payload: { action: 'save' },
        });
        expect(mockShowToast).toHaveBeenCalledWith({
            icon: 'check',
            intent: 'neutral',
            message: getTranslation('moduleReceive.addressActions.qrCodeSavedToPhotos'),
        });
    });

    it('does not save the QR code image when media library permission is denied', async () => {
        mockRequestPermissionsAsync.mockResolvedValue({ granted: false });
        const { result } = await renderUseReceiveQRCodeActions();
        result.current.qrCodeViewRef.current = qrCodeView;

        await act(() => result.current.handleSaveQRCode());

        expect(mockRequestPermissionsAsync).toHaveBeenCalledWith(true);
        expect(mockCaptureRef).not.toHaveBeenCalled();
        expect(mockSaveToLibraryAsync).not.toHaveBeenCalled();
        expect(mockAnalyticsReport).not.toHaveBeenCalled();
        expect(mockShowToast).not.toHaveBeenCalled();
        expect(mockShowAlert).toHaveBeenCalledWith({
            title: getTranslation('moduleReceive.addressActions.photoPermissionDenied.title'),
            description: getTranslation(
                'moduleReceive.addressActions.photoPermissionDenied.description',
            ),
            pictogramVariant: 'warning',
            primaryButtonTitle: getTranslation(
                'moduleReceive.addressActions.photoPermissionDenied.openSettings',
            ),
            onPressPrimaryButton: expect.any(Function),
            secondaryButtonTitle: getTranslation('generic.buttons.cancel'),
        });

        const openSettingsAction = mockShowAlert.mock.calls[0]?.[0]?.onPressPrimaryButton;
        openSettingsAction?.();

        expect(mockOpenSettings).toHaveBeenCalledTimes(1);
    });

    it('shows an error when the QR code is not available', async () => {
        const { result } = await renderUseReceiveQRCodeActions();

        await act(() => result.current.handleShareQRCode());

        await waitFor(() => {
            expect(mockShowAlert).toHaveBeenCalledWith({
                title: 'Something went wrong',
                pictogramVariant: 'critical',
                primaryButtonTitle: 'Close',
            });
        });
        expect(mockShareAsync).not.toHaveBeenCalled();
    });
});
