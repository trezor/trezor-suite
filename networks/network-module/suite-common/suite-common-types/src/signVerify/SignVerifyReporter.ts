import type { Result } from '@trezor/type-utils';

import type { SignError, VerifyError } from './SignVerifyResult';

export type SignReportParams = {
    symbol: string;
    hex: boolean;
    // Only for analytics: the network's own signature format, sent as is.
    signatureFormat?: string;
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
