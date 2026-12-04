import { String, type TypeError, brand, err, ok } from '@evolu/common';

import { isHttps } from '@trezor/utils';

export type HttpsUrlError = TypeError<'HttpsUrl'>;

export const HttpsUrl = brand(
    'HttpsUrl',
    String,
    value => (isHttps(value) ? ok() : err<HttpsUrlError>({ type: 'HttpsUrl' })),
    () => 'The value is not an https URL.',
);
