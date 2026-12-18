import { type Account, type DiscoveryStatus } from '@suite-common/wallet-types';

import { type EarnRouteAccountFailure } from '#src/types/earn/earnLayout';

export type ResolvedRouteAccount = {
    /** The account the route names, once discovery loaded it and the account list shows it. */
    account?: Account;
    failure: EarnRouteAccountFailure | null;
};

type ResolveRouteAccountParams = {
    /** The device account the route params name, whatever its state. */
    matchedAccount: Account | null;
    discoveryStatus: DiscoveryStatus['status'] | undefined;
};

// The rules of the wallet route's account state: a failed account is a placeholder with a zero
// balance until a retry loads it, a hidden one is not shown, and a discovery that failed before it
// created the account says so rather than leave the account missing.
export const resolveRouteAccount = ({
    matchedAccount,
    discoveryStatus,
}: ResolveRouteAccountParams): ResolvedRouteAccount => {
    if (matchedAccount?.failed) {
        return { failure: { kind: 'account-not-loaded', account: matchedAccount } };
    }

    if (matchedAccount?.visible) {
        return { account: matchedAccount, failure: null };
    }

    if (discoveryStatus === 'failed') {
        return { failure: { kind: 'discovery-error' } };
    }

    return { failure: null };
};
