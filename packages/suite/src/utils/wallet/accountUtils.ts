import { type WalletParams } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';

export const getSelectedAccount = (
    deviceState: StaticSessionId | undefined,
    accounts: Account[],
    routerParams: WalletParams | undefined,
) => {
    if (!deviceState || !routerParams) return null;

    // TODO: imported accounts
    // imported account index has 'i' prefix
    // const isImported = /^i\d+$/i.test(routerParams.accountIndex);
    // const index: number = isImported
    //     ? parseInt(routerParams.accountIndex.substring(1), 10)
    //     : parseInt(routerParams.accountIndex, 10);

    return (
        accounts.find(
            a =>
                a.index === routerParams.accountIndex &&
                a.symbol === routerParams.symbol &&
                a.accountType === routerParams.accountType &&
                a.deviceState === deviceState,
        ) || null
    );
};

type IsAccountBalanceOnlyCoinParams = {
    shownTokenCount: number;
    hasStaking: boolean;
};

export const isAccountBalanceOnlyCoin = ({
    shownTokenCount,
    hasStaking,
}: IsAccountBalanceOnlyCoinParams): boolean => shownTokenCount === 0 && !hasStaking;

export const getAccountRouteParams = (account: Account) => ({
    symbol: account.symbol,
    accountIndex: account.index,
    accountType: account.accountType,
});
