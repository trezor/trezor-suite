import { useCallback } from 'react';
import { Platform } from 'react-native';

import * as Clipboard from 'expo-clipboard';

import { useTranslate } from '@suite-native/intl';
import { useToast } from '@suite-native/toasts';

type CopyToClipboardOptions = {
    shouldShowToast?: boolean;
};

const isNativeToastShown = Platform.OS === 'android' && Platform.Version >= 33;

export function useCopyToClipboard() {
    const { translate } = useTranslate();
    const { showToast } = useToast();

    const copyToClipboard = useCallback(
        async (
            value: string,
            toastMessage?: string,
            { shouldShowToast = !isNativeToastShown }: CopyToClipboardOptions = {},
        ) => {
            await Clipboard.setStringAsync(value);

            if (shouldShowToast) {
                showToast({
                    intent: 'neutral',
                    message: toastMessage ?? translate('moduleClipboard.copiedToClipboard'),
                    icon: 'copy',
                });
            }
        },
        [showToast, translate],
    );

    return copyToClipboard;
}
