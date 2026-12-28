import { type Account } from '@suite-common/wallet-types';
import { type UnavailableCapability } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { getUnavailableCapabilityMessage } from './verifyAvailability';

export type AccountIndexTarget =
    // The account was found by discovery but is not shown yet.
    | { kind: 'show'; account: Account }
    // The account is already shown: there is nothing to add.
    | { kind: 'present'; account: Account }
    // The account is created. On EVM the numbers before it that do not exist yet are created
    // first, lowest first, so that no number is skipped.
    | { kind: 'create'; earlierIndexes: number[] }
    | {
          kind: 'unavailable';
          message:
              | NonNullable<ReturnType<typeof getUnavailableCapabilityMessage>>
              | 'MODAL_ADD_ACCOUNT_NO_ACCOUNT'
              | 'MODAL_ADD_ACCOUNT_PREVIOUS_EMPTY';
      };

type ResolveAccountIndexTargetParams = {
    accounts: readonly Account[];
    deviceState: string | undefined;
    networkSymbol: NetworkSymbol;
    accountType: Account['accountType'];
    /** The account number asked for, counted from zero. */
    accountIndex: number;
    unavailableCapability?: UnavailableCapability;
};

/**
 * What adding a network account of one given index comes to. It never falls back to another
 * index: when the network's rules do not allow this one, the answer says why.
 */
export const resolveAccountIndexTarget = ({
    accounts,
    deviceState,
    networkSymbol,
    accountType,
    accountIndex,
    unavailableCapability,
}: ResolveAccountIndexTargetParams): AccountIndexTarget => {
    const capabilityMessage = getUnavailableCapabilityMessage(unavailableCapability);

    if (capabilityMessage !== undefined) {
        return { kind: 'unavailable', message: capabilityMessage };
    }

    const scopedAccounts = accounts.filter(
        account =>
            account.deviceState === deviceState &&
            account.symbol === networkSymbol &&
            account.accountType === accountType,
    );
    const account = scopedAccounts.find(({ index }) => index === accountIndex);

    if (account !== undefined) {
        return { kind: account.visible ? 'present' : 'show', account };
    }

    const [anyAccount] = scopedAccounts;

    if (anyAccount === undefined) {
        // Discovery has not found the network's accounts, so there is nothing to derive from.
        return { kind: 'unavailable', message: 'MODAL_ADD_ACCOUNT_NO_ACCOUNT' };
    }

    // Outside EVM discovery stops at the first empty account, so a missing index means an earlier
    // account is still unused.
    if (anyAccount.networkType !== 'ethereum') {
        return { kind: 'unavailable', message: 'MODAL_ADD_ACCOUNT_PREVIOUS_EMPTY' };
    }

    // EVM accounts may follow an empty one, but a number is never skipped: an account behind a
    // gap is one that adding accounts one by one would not reach again after a recovery. The
    // missing earlier numbers are therefore created along with it. They stay empty.
    const knownIndexes = new Set(scopedAccounts.map(({ index }) => index));
    const earlierIndexes = Array.from({ length: accountIndex }, (_, index) => index).filter(
        index => !knownIndexes.has(index),
    );

    return { kind: 'create', earlierIndexes };
};
