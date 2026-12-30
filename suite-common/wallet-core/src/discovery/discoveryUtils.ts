import { type TrezorDevice } from '@suite-common/suite-types';
import { type DiscoveryOutcome, type DiscoveryStatus } from '@suite-common/wallet-types';
import { isDirectRpcBackendType } from '@suite-common/wallet-utils';
import { type DeviceState } from '@trezor/connect';
import { exhaustive } from '@trezor/type-utils';

import { type CreateAccountActionProps } from '../accounts/accountsActions';
import { UNKNOWN_ERROR_CODE } from '../getReportableErrorCode';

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

// The instance is ignored: a newly added hidden wallet always gets a new one.
export const describesSameWallet = (first: DeviceState) => {
    const firstParsed = first.staticSessionId?.split(':')[0];

    return (second?: DeviceState) =>
        firstParsed ? firstParsed === second?.staticSessionId?.split(':')[0] : false;
};

/**
 * Finds a wallet Suite already holds for `deviceState`, so that authorizing it again is reported as
 * a duplicate instead of adding a second entry for the same wallet.
 */
export const findDuplicateWallet = (devices: TrezorDevice[], deviceState: DeviceState) =>
    devices.map(d => d.state).find(describesSameWallet(deviceState));
