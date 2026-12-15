import { useCallback, useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { type ViewShotRef, captureRef, releaseCapture } from 'react-native-view-shot';

import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';

import { useAlert } from '@suite-native/alerts';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { useTranslate } from '@suite-native/intl';
import { useToast } from '@suite-native/toasts';
import { useServices } from '@trezor/dependency-injection';
import { exhaustive } from '@trezor/type-utils';

import { saveQRCodeImageToPhotos } from '../utils/saveQRCodeImageToPhotos';

// The capture resolves to a bare path on iOS and to a `file://` URI on Android.
const getShareableFileURI = (uri: string): string =>
    uri.startsWith('file://') ? uri : `file://${uri}`;

const captureQRCodeImageBase64 = (qrCodeView: ViewShotRef): Promise<string> =>
    captureRef(qrCodeView, {
        format: 'png',
        result: 'base64',
    });

export const useReceiveQRCodeActions = () => {
    const qrCodeViewRef = useRef<ViewShotRef>(null);
    // The receive address is confidential, so captured image files are deleted instead of being left
    // in the cache: after a save and when the screen unmounts. Not right after a share, because the
    // target app may read the file after the share sheet closes.
    const qrCodeImagePathsRef = useRef<string[]>([]);
    const { analytics } = useServices(injectNativeAnalytics);
    const { translate } = useTranslate();
    const { showToast } = useToast();
    const { showAlert } = useAlert();

    const captureQRCodeImageURI = useCallback(async (qrCodeView: ViewShotRef) => {
        // No custom `fileName`: view-shot's own cleanup only removes files with its default prefix.
        const qrCodeImagePath = await captureRef(qrCodeView, { format: 'png', result: 'tmpfile' });
        qrCodeImagePathsRef.current.push(qrCodeImagePath);

        return getShareableFileURI(qrCodeImagePath);
    }, []);

    const releaseQRCodeImages = useCallback(() => {
        qrCodeImagePathsRef.current.forEach(qrCodeImagePath => releaseCapture(qrCodeImagePath));
        qrCodeImagePathsRef.current = [];
    }, []);

    useEffect(() => releaseQRCodeImages, [releaseQRCodeImages]);

    const showGenericErrorAlert = useCallback(() => {
        showAlert({
            title: translate('generic.unknownError'),
            pictogramVariant: 'critical',
            primaryButtonTitle: translate('generic.buttons.close'),
        });
    }, [showAlert, translate]);

    const handleShareQRCode = useCallback(async () => {
        if (qrCodeViewRef.current === null) {
            showGenericErrorAlert();

            return;
        }

        try {
            const qrCodeImageURI = await captureQRCodeImageURI(qrCodeViewRef.current);
            await Sharing.shareAsync(qrCodeImageURI, {
                dialogTitle: translate('moduleReceive.addressActions.shareQRCodeImage'),
                mimeType: 'image/png',
                UTI: 'public.png',
            });
            // The share sheet does not report whether the user shared or dismissed it.
            analytics.report({
                type: events.receiveQRCodeActionEvent.name,
                payload: { action: 'share' },
            });
        } catch {
            showGenericErrorAlert();
        }
    }, [analytics, captureQRCodeImageURI, showGenericErrorAlert, translate]);

    const handleCopyQRCode = useCallback(async () => {
        if (qrCodeViewRef.current === null) {
            showGenericErrorAlert();

            return;
        }

        try {
            const qrCodeImageBase64 = await captureQRCodeImageBase64(qrCodeViewRef.current);
            await Clipboard.setImageAsync(qrCodeImageBase64);
            analytics.report({
                type: events.receiveQRCodeActionEvent.name,
                payload: { action: 'copy' },
            });
            showToast({
                icon: 'check',
                intent: 'neutral',
                message: translate('moduleReceive.addressActions.qrCodeCopiedToClipboard'),
            });
        } catch {
            showGenericErrorAlert();
        }
    }, [analytics, showGenericErrorAlert, showToast, translate]);

    const handleSaveQRCode = useCallback(async () => {
        const qrCodeView = qrCodeViewRef.current;

        if (qrCodeView === null) {
            showGenericErrorAlert();

            return;
        }

        try {
            const result = await saveQRCodeImageToPhotos(() => captureQRCodeImageURI(qrCodeView));

            switch (result) {
                case 'saved':
                    analytics.report({
                        type: events.receiveQRCodeActionEvent.name,
                        payload: { action: 'save' },
                    });
                    showToast({
                        icon: 'check',
                        intent: 'neutral',
                        message: translate('moduleReceive.addressActions.qrCodeSavedToPhotos'),
                    });

                    return;
                case 'permissionDenied':
                    showAlert({
                        title: translate(
                            'moduleReceive.addressActions.photoPermissionDenied.title',
                        ),
                        description: translate(
                            'moduleReceive.addressActions.photoPermissionDenied.description',
                        ),
                        pictogramVariant: 'warning',
                        primaryButtonTitle: translate(
                            'moduleReceive.addressActions.photoPermissionDenied.openSettings',
                        ),
                        onPressPrimaryButton: () => void Linking.openSettings(),
                        secondaryButtonTitle: translate('generic.buttons.cancel'),
                    });

                    return;
                default:
                    return exhaustive(result);
            }
        } catch {
            showGenericErrorAlert();
        } finally {
            releaseQRCodeImages();
        }
    }, [
        analytics,
        captureQRCodeImageURI,
        releaseQRCodeImages,
        showAlert,
        showGenericErrorAlert,
        showToast,
        translate,
    ]);

    return {
        qrCodeViewRef,
        handleCopyQRCode,
        handleSaveQRCode,
        handleShareQRCode,
    };
};
