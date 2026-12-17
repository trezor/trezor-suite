import type { GetTrezorConnectDep } from '@trezor/connect-common';
import type {
    NetworkSuiteCommonModuleApi,
    SignVerifyReporterDep,
} from '@trezor/network-module-suite-common-types';

export type NetworkSuiteNativeModuleApi = NetworkSuiteCommonModuleApi &
    GetTrezorConnectDep<
        | 'signMessage'
        | 'verifyMessage'
        | 'ethereumSignMessage'
        | 'ethereumVerifyMessage'
        | 'cardanoSignMessage'
    > &
    SignVerifyReporterDep;
