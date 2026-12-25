import { type TrezorDevice } from '@suite-common/suite-types';
import { type DiscoveryOutcome, type DiscoveryStatus } from '@suite-common/wallet-types';
import { isDirectRpcBackendType } from '@suite-common/wallet-utils';
import { isBlockchainLinkErrorCode } from '@trezor/blockchain-link-types';
import { type DeviceState, PROTO } from '@trezor/connect';
import { ERRORS } from '@trezor/connect-common';
import { hasSameWalletDescriptor, isStaticSessionId } from '@trezor/device-utils';
import { exhaustive } from '@trezor/type-utils';

import { type CreateAccountActionProps } from '../accounts/accountsActions';

export const UNKNOWN_ERROR_CODE = 'Failure_UnknownCode';

export const getDiscoveryOutcome = (
    discovery: DiscoveryStatus | undefined,
): DiscoveryOutcome | undefined => {
    if (!discovery) return undefined;

    switch (discovery.status) {
        case 'complete':
        case 'failed':
        case 'cancelled':
        case 'passphrase-mismatch':
        case 'passphrase-duplicate':
            return discovery.status;
        case 'starting':
        case 'enter-passphrase':
        case 'progress':
        case 'confirm-empty-passphrase':
            return undefined;
        default:
            return exhaustive(discovery);
    }
};

export const hasDiscoveryEnded = (discovery: DiscoveryStatus | undefined) =>
    getDiscoveryOutcome(discovery) !== undefined;

type FirmwareFailureType = keyof typeof PROTO.Enum_FailureType;

// Connect declares the THP error codes only as a type. The mapped type makes adding a code there a
// compile error here until it is listed.
const THP_ERROR_CODES: Record<
    Exclude<ERRORS.ErrorCode, keyof typeof ERRORS.ERROR_CODES | FirmwareFailureType>,
    true
> = {
    ThpTransportBusy: true,
    ThpUnallocatedChannel: true,
    ThpDecryptionFailed: true,
    ThpDeviceLocked: true,
    ThpUnknownError: true,
};

const REPORTABLE_ERROR_CODES: ReadonlySet<string> = new Set([
    ...Object.keys(ERRORS.ERROR_CODES),
    ...Object.keys(PROTO.Enum_FailureType).filter(key => Number.isNaN(Number(key))),
    ...Object.keys(THP_ERROR_CODES),
]);

/**
 * Analytics may only receive codes from the finite sets of Trezor Connect and firmware failure codes.
 * Anything else, such as the code of an arbitrary thrown error, could carry account or device data.
 */
export const getReportableErrorCode = (code: string | undefined): string => {
    if (code === undefined) return UNKNOWN_ERROR_CODE;
    if (isBlockchainLinkErrorCode(code)) return 'Backend_Error';

    return REPORTABLE_ERROR_CODES.has(code) ? code : UNKNOWN_ERROR_CODE;
};

export const getErrorCode = (error: unknown): string =>
    typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
        ? error.code
        : UNKNOWN_ERROR_CODE;

/**
 * Discovery on a direct-RPC backend asks only whether an address is used, so an account it turns
 * up still has to be asked what it holds. Blockbook-backed accounts arrive with their tokens.
 */
export const shouldFetchAssetsAfterDiscovery = (account: CreateAccountActionProps) =>
    !account.failed && !account.accountInfo.empty && isDirectRpcBackendType(account.backendType);

// Two states belong to the same wallet when their `walletDescriptor` matches. Neither the
// `deviceId` nor the `instance` part of the static session id is compared: connect reports a fresh
// `deviceId` after the device was wiped and recovered with the same seed, and the instance is a
// host-side number a newly added hidden wallet always gets anew.
export const describesSameWallet = (first: DeviceState) => (second?: DeviceState) => {
    // Bound to locals so that the `isStaticSessionId` predicate narrows them: `StaticSessionId` is
    // a template-literal type, not a runtime brand, so a persisted value of the wrong shape would
    // otherwise reach `hasSameWalletDescriptor` and make its `parseStaticSessionId` throw.
    const firstSessionId = first.staticSessionId;
    const secondSessionId = second?.staticSessionId;

    return (
        isStaticSessionId(firstSessionId) &&
        isStaticSessionId(secondSessionId) &&
        hasSameWalletDescriptor(firstSessionId, secondSessionId)
    );
};

/**
 * Finds a wallet Suite already holds for `deviceState`, so that authorizing it again is reported as
 * a duplicate instead of adding a second entry for the same wallet.
 */
export const findDuplicateWallet = (
    devices: TrezorDevice[],
    device: TrezorDevice,
    deviceState: DeviceState,
) =>
    devices
        // Only the wallets of the device being authorized can be duplicates. Two distinct devices
        // recovered from the same seed describe the same wallet, yet each of them keeps its own
        // entry. Matching by `id` rather than by `path` keeps remembered instances of this device
        // in scope while it is not attached. An instance that was already detached when the
        // `device_id` changed keeps the pre-reset `id` forever, because `merge` in `deviceReducer`
        // re-keys only connected or path-matched entries, so for that one the duplicate is still
        // missed, just as it was before this filter.
        .filter(d => d.id === device.id)
        .map(d => d.state)
        .find(describesSameWallet(deviceState));
