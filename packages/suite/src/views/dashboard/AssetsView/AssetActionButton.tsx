import { type MouseEvent, type ReactNode } from 'react';

import { type Route, gotoThunk } from '@suite/router';
import { getTradingPrefilledFromAccountData, tradingActions } from '@suite-common/trading';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { selectVisibleDeviceAccounts } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';
import { useAccountSearch } from '#src/hooks/suite/useAccountSearch';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetActionButtonRoute = Extract<
    Route['name'],
    'earn-staking-position' | 'wallet-trading-buy'
>;

type AssetActionButtonProps = {
    children: ReactNode;
    onClick?: () => void;
    symbol: NetworkSymbol;
    routeName: AssetActionButtonRoute;
    'data-testid'?: string;
};

export const AssetActionButton = ({
    children,
    onClick: onButtonClick,
    symbol,
    routeName,
    'data-testid': dataTest,
}: AssetActionButtonProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { toggleCoinFilter, setSearchString } = useAccountSearch();
    const accounts = useSelector(selectVisibleDeviceAccounts);

    const onClick = (e: MouseEvent<HTMLButtonElement>) => {
        onButtonClick?.();

        const account = accounts.find(
            a => a.symbol === symbol && a.accountType === 'normal' && a.index === 0,
        );

        switch (routeName) {
            case 'earn-staking-position': {
                // The first normal account stakes, as it buys; without one, any account of the coin.
                const stakingAccount = account ?? accounts.find(a => a.symbol === symbol);

                if (stakingAccount) {
                    dispatch(goToStakingPositionThunk({ accountKey: stakingAccount.key }));
                }
                break;
            }
            case 'wallet-trading-buy':
                if (account) {
                    dispatch(
                        tradingActions.setTradingFromPrefilledAccount(
                            getTradingPrefilledFromAccountData(account),
                        ),
                    );
                }
                dispatch(gotoThunk({ routeName }));
                break;
            default:
                exhaustive(routeName);
        }
        toggleCoinFilter(symbol);
        setSearchString(undefined);

        // Prevent parent handler from triggering onClick,
        // for example when the button is used in clickable Card
        e.stopPropagation();
    };

    return (
        <Button onClick={onClick} intent="neutral" priority="secondary" data-testid={dataTest}>
            {children}
        </Button>
    );
};
