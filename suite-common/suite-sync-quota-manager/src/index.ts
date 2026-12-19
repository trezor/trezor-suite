export { createSuiteSyncQuotaManagerCompositionRoot } from './createSuiteSyncQuotaManagerCompositionRoot';
export type { EnsureQuotaDep } from './createEnsureQuota';
export type {
    EnsureDeviceHasQuota,
    EnsureDeviceHasQuotaDep,
} from './device/createEnsureDeviceHasQuota';
export type {
    AllocateOwnerQuota,
    AllocateOwnerQuotaDep,
    AllocateOwnerQuotaErr,
    AllocateOwnerQuotaOutcome,
    GetLeftDeviceQuota,
    GetLeftDeviceQuotaDep,
} from './owner/createAllocateOwnerQuota';
export type { GetOwnerHasAllowanceDep } from './owner/getOwnerHasAllowance';
export type { GetQuotaManagerUrl, GetQuotaManagerUrlDep } from './quotaManagerUrl';

export {
    enforceQuotaManagerUpdated,
    eraseFetchedData,
    noQuotaLeftWarningDismissed,
    suiteSyncQuotaManagerActions,
    updateQuotaManagerBaseUrl,
} from './quotaManagerActions';

export {
    selectEnforceQuotaManager,
    selectOwnersAllowance,
    selectQuotaManagerBaseUrl,
    selectRegisteredDevices,
    selectShouldDisplayOutOfQuotaAlert,
    selectSuiteSyncQuotaManager,
    type WithSuiteSyncQuotaManagerState,
} from './quotaManagerSelectors';
export {
    getQuotaManagerDefaultUrl,
    getQuotaManagerUrl,
    selectQuotaManagerCustomUrl,
    selectQuotaManagerUrl,
} from './quotaManagerUrl';

export {
    quotaManagerInitialState,
    suiteSyncQuotaManagerReducer,
    type SuiteSyncQuotaManagerState,
} from './quotaManagerReducer';
export {
    DEFAULT_ACCOUNT_INCREMENT_SIZE_QUOTA,
    DEFAULT_ACCOUNT_SIZE_QUOTA,
    DEFAULT_DEVICE_SIZE_QUOTA,
} from './quotaManagerQuotaSize';
