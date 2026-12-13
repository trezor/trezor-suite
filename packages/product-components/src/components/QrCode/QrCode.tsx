import { type ComponentType, type ReactNode, Suspense, lazy, useState } from 'react';

import { Flex } from '@trezor/components';
import { type Color } from '@trezor/theme';

import { QrCodeLoadFailed, type QrCodeLoadFailedProps } from './QrCodeLoadFailed';

/**
 * qrcode.react loads with the first rendered QR code, not with the app.
 * The box keeps its size meanwhile, and a failed download leaves it empty instead of crashing the app.
 * Each QR code keeps the component it mounted with, so its re-renders never download again, and the
 * empty box re-arms the loader once it has committed, so the next mounted QR code tries once more.
 */
const loadQrCodeInner = (): Promise<{ default: ComponentType<QrCodeLoadFailedProps> }> =>
    import('./QrCodeInner').then(
        module => ({ default: module.QrCodeInner }),
        () => ({ default: QrCodeLoadFailed }),
    );

let QrCodeInner = lazy(loadQrCodeInner);

const rearmQrCodeInner = (failed: typeof QrCodeInner) => {
    if (QrCodeInner === failed) {
        QrCodeInner = lazy(loadQrCodeInner);
    }
};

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
}: QrCodeProps) => {
    const [MountedQrCodeInner] = useState(() => QrCodeInner);

    const handleLoadFailure = () => {
        rearmQrCodeInner(MountedQrCodeInner);
    };

    return (
        <Flex position={{ type: 'relative' }} width="100%" height="100%" data-testid={dataTestId}>
            <Suspense fallback={null}>
                <MountedQrCodeInner
                    value={value}
                    color={color}
                    centerIcon={centerIcon}
                    onLoadFailure={handleLoadFailure}
                />
            </Suspense>
        </Flex>
    );
};
