import type { NetworkSymbol } from '@trezor/network-module-types';
import type { Result } from '@trezor/type-utils';

import type { SignVerifyError } from './SignVerifyResult';

export type SignReportParams = {
    networkSymbol: NetworkSymbol;
    hex: boolean;
    // Only for analytics: the network's own signature format, sent as is.
    signatureFormat?: 'trezor' | 'electrum';
};

export type VerifyReportParams = {
    networkSymbol: NetworkSymbol;
    hex: boolean;
};

/** @serviceContract */
export type SignVerifyReporter = {
    reportSign: (params: SignReportParams, result: Result<unknown, SignVerifyError>) => void;
    reportVerify: (params: VerifyReportParams, result: Result<void, SignVerifyError>) => void;
};

export type SignVerifyReporterDep = {
    signVerifyReporter: SignVerifyReporter;
};
