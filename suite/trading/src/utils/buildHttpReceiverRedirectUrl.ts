import { type HttpReceiverAddress } from '@suite/desktop-app-api';

/**
 * Build a redirect URL for an HTTP-receiver-backed coinmarket flow on desktop.
 * On platforms where the receiver is bypassed for a `trezorsuite://` deeplink
 * (`token === ''`), the token query parameter is omitted.
 */
export const buildHttpReceiverRedirectUrl = (
    address: HttpReceiverAddress | undefined,
    redirectPath: string,
): string => {
    const params = new URLSearchParams({ p: redirectPath });
    if (address?.token) params.set('token', address.token);

    return `${address?.url}?${params.toString()}`;
};
