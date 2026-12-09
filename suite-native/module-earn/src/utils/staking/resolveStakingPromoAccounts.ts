import { type StakingProductAccess } from '@suite-common/earn-staking-common';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

type ResolveStakingPromoAccountsParams = {
    symbol: NetworkSymbol;
    /** Access to the product the network stakes on; null when it has none. */
    access: StakingProductAccess | null;
    accounts: Account[];
    isAccountStakingActive: (account: Account) => boolean;
    isAccountHidden: (account: Account) => boolean;
    isDeviceInViewOnlyMode: boolean;
};

export type NavigableStakingSupport = 'manage' | 'read-only';

export type StakingPromoAccountsResolution =
    | { type: 'desktop-only' }
    | { type: 'enable-network' }
    | { type: 'connect-device' }
    | { type: 'navigate'; support: NavigableStakingSupport; navigableAccounts: Account[] };

export const resolveStakingPromoAccounts = ({
    symbol,
    access,
    accounts,
    isAccountStakingActive,
    isAccountHidden,
    isDeviceInViewOnlyMode,
}: ResolveStakingPromoAccountsParams): StakingPromoAccountsResolution => {
    if (access === null || access === 'hidden') {
        return { type: 'desktop-only' };
    }

    const accountsForSymbol = accounts.filter(account => account.symbol === symbol);

    if (accountsForSymbol.length === 0) {
        return { type: 'enable-network' };
    }

    if (access === 'listed') {
        return { type: 'desktop-only' };
    }

    const support: NavigableStakingSupport = isDeviceInViewOnlyMode ? 'read-only' : access;

    if (support === 'manage') {
        // A hidden account is offered only to manage its position, or when all of them are hidden.
        const shownAccounts = accountsForSymbol.filter(
            account => !isAccountHidden(account) || isAccountStakingActive(account),
        );

        return {
            type: 'navigate',
            support,
            navigableAccounts: shownAccounts.length > 0 ? shownAccounts : accountsForSymbol,
        };
    }

    const stakedAccounts = accountsForSymbol.filter(isAccountStakingActive);

    if (stakedAccounts.length > 0) {
        return { type: 'navigate', support, navigableAccounts: stakedAccounts };
    }

    return access === 'manage' ? { type: 'connect-device' } : { type: 'desktop-only' };
};
