import type { AnalyticsDep } from '@suite-common/analytics';
import { type Bip329Dep } from '@suite-common/bip329-types';
import { type EnsureDelegatedIdentityKeyDep } from '@suite-common/delegated-identity-key-types';
import type { StakingDep } from '@suite-common/earn-staking';
import { type GetLanguageDep } from '@suite-common/locale';
import type { NetworksDep } from '@suite-common/networks';
import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import type { QueryClientDep } from '@suite-common/react-query';
import { type SignVerifyDep } from '@suite-common/sign-verify';
import { type MigrateSuiteSyncLabelsForRbfTransactionDep } from '@suite-common/suite-rbf-labels-migrations-types';
import { type SuiteSyncDep } from '@suite-common/suite-sync-types';
import {
    type ConnectInitDeviceEventHooksDep,
    type ConnectInitSettingsDep,
    type ConnectInitUIEventHooksDep,
    type GetAllowPrereleaseDep,
    type GetBinFilesBaseUrlDep,
    type GetIsWindowVisibleDep,
    type GetMessageSystemConfigJwsDep,
    type LockDeviceDep,
    type MessageSystemFetchIntervalsDep,
    type ReloadAppDep,
    type ReportSecurityCheckDep,
    type RerunFwAuthenticityChecksCallDep,
    type ShouldRetryFirmwareRevisionCheckErrorDep,
    type ThpHostNameDep,
    type TransportsDep,
} from '@suite-common/suite-types';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import {
    type GetTradedAccountKeysDep,
    type SelectedAccountStatus,
} from '@suite-common/wallet-types';
import type { ThpSettings } from '@trezor/connect';
import { type Getter } from '@trezor/dependency-injection';
import type { CreateLoggerDep } from '@trezor/logger';

export type CommonServices = SuiteSyncDep &
    NetworksDep &
    SignVerifyDep &
    StakingDep &
    QueryClientDep &
    Bip329Dep &
    EnsureDelegatedIdentityKeyDep &
    PlatformEncryptionDep &
    AnalyticsDep &
    ConnectInitSettingsDep &
    ConnectInitDeviceEventHooksDep &
    ConnectInitUIEventHooksDep &
    GetAllowPrereleaseDep &
    GetBinFilesBaseUrlDep &
    ShouldRetryFirmwareRevisionCheckErrorDep &
    RerunFwAuthenticityChecksCallDep &
    GetIsWindowVisibleDep &
    GetLanguageDep &
    LockDeviceDep &
    GetMessageSystemConfigJwsDep &
    MessageSystemFetchIntervalsDep &
    GetTradedAccountKeysDep & {
        saveAs: (data: Blob, fileName: string) => void;
        // Getters, so a component cannot read them during render and miss later state changes.
        // See `toGetter`/`useGetter` in @trezor/dependency-injection.
        getTokenDefinitionsEnabledNetworks: Getter<[], NetworkSymbol[]>;
        getDebugSettings: Getter<[], any>;
        getSelectedAccount: Getter<[], SelectedAccountStatus>;
        getTradingEnvironment: Getter<
            [],
            'production' | 'staging' | 'dev' | 'localhost' | undefined
        >;
        getThpSettings: Getter<[], ThpSettings>;
    } & ReportSecurityCheckDep &
    ReloadAppDep &
    MigrateSuiteSyncLabelsForRbfTransactionDep &
    CreateLoggerDep &
    ThpHostNameDep &
    TransportsDep;
