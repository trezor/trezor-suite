import { type ReactNode } from 'react';

import { Flex } from '@trezor/components';
import { RetryableLazy, createRetryableLazy } from '@trezor/lazy-loading';
import { type Color } from '@trezor/theme';

/**
 * qrcode.react loads with the first rendered QR code, not with the app.
 * The box keeps its size meanwhile, and a failed download leaves it empty instead of crashing the app.
 */
const qrCodeInnerLoader = createRetryableLazy(() =>
    import('./QrCodeInner').then(module => ({ default: module.QrCodeInner })),
);

export type QrCodeProps = {
    value: string;
    color?: Color;
    centerIcon?: ReactNode;
    'data-testid'?: string;
};

export const QrCode = ({
    value,
    color = 'contentPrimary',
    centerIcon,
    'data-testid': dataTestId,
}: QrCodeProps) => (
    <Flex position={{ type: 'relative' }} width="100%" height="100%" data-testid={dataTestId}>
        <RetryableLazy loader={qrCodeInnerLoader} componentProps={{ value, color, centerIcon }} />
    </Flex>
);
