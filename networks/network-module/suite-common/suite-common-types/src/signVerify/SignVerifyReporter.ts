import type { Result } from '@trezor/type-utils';

import type { SignError } from './NetworkSignMessage';
import type { VerifyError } from './NetworkVerifyMessage';

export type SignReportParams = {
    symbol: string;
    hex: boolean;
    signatureFormat?: 'trezor' | 'electrum';
};

export type VerifyReportParams = {
    symbol: string;
    hex: boolean;
};

/** @serviceContract */
export type SignVerifyReporter = {
    reportSign: (params: SignReportParams, result: Result<unknown, SignError>) => void;
    reportVerify: (params: VerifyReportParams, result: Result<void, VerifyError>) => void;
};

export type SignVerifyReporterDep = {
    signVerifyReporter: SignVerifyReporter;
};
