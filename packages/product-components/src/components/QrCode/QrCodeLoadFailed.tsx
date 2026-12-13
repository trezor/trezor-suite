import { useEffect } from 'react';

import { type QrCodeInnerProps } from './QrCodeInner';

export type QrCodeLoadFailedProps = QrCodeInnerProps & {
    onLoadFailure: () => void;
};

/**
 * Stand-in rendered when the `QrCodeInner` chunk fails to load. Re-arms the loader in an effect
 * (after commit, not inside the loader's rejection handler) so this mount stays empty across
 * re-renders while the next mount retries.
 */
export const QrCodeLoadFailed = ({ onLoadFailure }: QrCodeLoadFailedProps) => {
    useEffect(() => {
        onLoadFailure();
    }, [onLoadFailure]);

    return null;
};
