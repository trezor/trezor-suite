import type { CoreMethodKeys } from '@trezor/connect';

// List of methods that don't work with device, so they don't need to be patched
export const blacklist: CoreMethodKeys[] = [
    'getSettings',
    'cardanoComposeTransaction',
    'composePsbt',
    'composeTransaction',
    'describeTransaction',
    'ethereumDescribeTransaction',
    'selectAccount',
    'solanaComposeTransaction',
    'solanaDescribeTransaction',
    'tronComposeTransaction',
    'requestLogin',
    'getCoinInfo',
    'bleUnpair',
];
