import { useMemo } from 'react';

import { HttpsUrl } from '@suite-common/schemas/src/general/url';

/**
 * Accept any string, return the origin if the string is secure, valid URL, otherwise return undefined.
 */
export function useIframeOrigin(targetUrl: string) {
    return useMemo(
        () => (HttpsUrl.is(targetUrl) ? new URL(targetUrl).origin : undefined),
        [targetUrl],
    );
}
