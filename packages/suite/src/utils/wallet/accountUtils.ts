import { type WalletParams } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';

export const getSelectedAccount = (
    deviceState: StaticSessionId | undefined,
    accounts: Account[],
    routerParams: WalletParams | undefined,
) => {
    if (!deviceState || !routerParams) return null;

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
