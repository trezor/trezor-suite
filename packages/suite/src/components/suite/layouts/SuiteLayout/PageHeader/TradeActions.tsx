import { useState } from 'react';

import { type TradeNavigateEventFrom, events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { gotoThunk, selectIsAccountTabPage, selectRouteName } from '@suite/router';
import {
    type TradingPrefilledFromAccount,
    getTradingPrefilledFromAccountData,
    tradingActions,
} from '@suite-common/trading';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { ButtonGroup, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { MinusIcon, PlusIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { AppNavigationTooltip } from '#src/components/suite/AppNavigation/AppNavigationTooltip';
import { HeaderActionButton } from '#src/components/suite/layouts/SuiteLayout/PageHeader/HeaderActionButton';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EvmNetworkModal } from './EvmNetworkModal';

type TradeActionsSource = {
    from: TradeNavigateEventFrom;
    networkSymbol?: NetworkSymbol;
    contractAddress?: string;
};

type TradeActionsPrefill = {
    buy?: TradingPrefilledFromAccount;
    sell?: TradingPrefilledFromAccount;
};

type TradeActionsProps = {
    evmAccountKey?: AccountKey;
    source: TradeActionsSource;
    prefill?: TradeActionsPrefill;
    isDisabled?: boolean;
    canBuy?: boolean;
    canSell?: boolean;
};

export const TradeActions = ({
    evmAccountKey,
    source,
    prefill,
    isDisabled,
    canBuy = true,
    canSell = true,
}: TradeActionsProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const isAccountTabPage = useSelector(selectIsAccountTabPage);
    const currentRouteName = useSelector(selectRouteName);
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const [pendingTrade, setPendingTrade] = useState<'buy' | 'sell'>();

    if (isRegionRestricted || (!canBuy && !canSell)) {
        return null;
    }

    const goToWithAnalytics = (
        payload: Parameters<typeof gotoThunk>[0],
        symbol?: NetworkSymbol,
    ) => {
        if (currentRouteName === 'suite-index') {
            analytics.report({
                type: events.dashboardActionsEvent.name,
                payload: { type: payload.routeName },
            });
        }

        if (isAccountTabPage && symbol) {
            analytics.report({
                type: events.accountsActionsEvent.name,
                payload: { symbol, action: payload.routeName },
            });
        }

        dispatch(gotoThunk(payload));
    };

    const navigateToTrading = (type: 'buy' | 'sell', account?: Account) => {
        if (evmAccountKey && !account) {
            setPendingTrade(type);

            return;
        }

        const routeName = `wallet-trading-${type}` as const;
        const typePrefill = account ? getTradingPrefilledFromAccountData(account) : prefill?.[type];
        const networkSymbol = account?.symbol ?? source.networkSymbol;

        if (typePrefill) {
            dispatch(tradingActions.setTradingFromPrefilledAccount(typePrefill));
        }

        goToWithAnalytics({ routeName, preserveParams: false }, networkSymbol);

        analytics.report({
            type: events.tradeNavigateEvent.name,
            payload: {
                action: 'navigate',
                type,
                from: source.from,
                networkSymbol,
                ...(source.contractAddress ? { contractAddress: source.contractAddress } : {}),
            },
        });
    };

    return (
        <Row gap={12}>
            <AppNavigationTooltip>
                <ButtonGroup intent="neutral" priority="secondary" isDisabled={isDisabled}>
                    {canBuy ? (
                        <HeaderActionButton
                            icon={PlusIcon}
                            onClick={() => navigateToTrading('buy')}
                            data-testid="@wallet/menu/wallet-trading-buy"
                        >
                            <Translation id="TR_NAV_BUY" />
                        </HeaderActionButton>
                    ) : null}
                    {canSell ? (
                        <HeaderActionButton
                            icon={MinusIcon}
                            onClick={() => navigateToTrading('sell')}
                            data-testid="@wallet/menu/wallet-trading-sell"
                        >
                            <Translation id="TR_NAV_SELL" />
                        </HeaderActionButton>
                    ) : null}
                </ButtonGroup>
            </AppNavigationTooltip>
            {evmAccountKey && pendingTrade && (
                <EvmNetworkModal
                    accountKey={evmAccountKey}
                    onSelect={account => {
                        setPendingTrade(undefined);
                        navigateToTrading(pendingTrade, account);
                    }}
                    onCancel={() => setPendingTrade(undefined)}
                />
            )}
        </Row>
    );
};
