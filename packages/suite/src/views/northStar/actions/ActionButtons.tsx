import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { gotoThunk } from '@suite/router';
import { type TokenAddress } from '@suite-common/tokens';
import { getTradingPrefilledFromAccountData, tradingActions } from '@suite-common/trading';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Button, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    ArrowsLeftRightIcon,
    MinusIcon,
    PlusIcon,
} from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type MultichainAccountsRootState,
    selectMultichainAccountIds,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { type FlowKind, northStarActions } from '../state/northStarSlice';

type ActionButtonsProps = {
    /** Already chosen on an account page and on an asset page. */
    multichainAccountId?: MultichainAccountId;
    /** Already chosen on an asset page. */
    networkSymbol?: NetworkSymbol;
    contractAddress?: TokenAddress;
    /** The Bitcoin address type the asset page is filtered to. */
    accountType?: string;
    /** The network account Buy and Sell start from, when the page knows one. */
    tradeAccountKey?: AccountKey;
    isTradeHidden?: boolean;
};

/**
 * Receive, Send, Buy and Sell. They only pick what the page does not know yet, then hand over to
 * Suite's existing flows, so address checks on the device stay exactly as they are.
 */
export const ActionButtons = ({
    multichainAccountId,
    networkSymbol,
    contractAddress,
    accountType,
    tradeAccountKey,
    isTradeHidden = false,
}: ActionButtonsProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const tradeAccount = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, tradeAccountKey),
    );
    // A move needs somewhere to go, so it is offered from the second account on.
    const hasSeveralAccounts = useSelector(
        (state: MultichainAccountsRootState) => selectMultichainAccountIds(state).length > 1,
    );
    const { dispatch } = useServices(injectDispatch);

    const startFlow = (kind: FlowKind) =>
        dispatch(
            northStarActions.requestFlow({
                kind,
                multichainAccountId,
                networkSymbol,
                contractAddress,
                accountType,
            }),
        );

    const startTrade = (routeName: 'wallet-trading-buy' | 'wallet-trading-sell') => {
        // Suite's trade forms take a coin's account as their starting point.
        if (tradeAccount !== null && tradeAccount !== undefined && contractAddress === undefined) {
            dispatch(
                tradingActions.setTradingFromPrefilledAccount(
                    getTradingPrefilledFromAccountData(tradeAccount),
                ),
            );
        }

        dispatch(gotoThunk({ routeName, preserveParams: false }));
    };

    return (
        <Row gap={12} flexWrap="wrap" data-testid="@north-star/actions">
            <Button
                size="large"
                intent="brand"
                priority="primary"
                iconLeft={ArrowDownIcon}
                onClick={() => startFlow('receive')}
                data-testid="@north-star/actions/receive"
            >
                <Translation id="TR_NS_RECEIVE" />
            </Button>
            <Button
                size="large"
                intent="neutral"
                priority="secondary"
                iconLeft={ArrowUpIcon}
                onClick={() => startFlow('send')}
                data-testid="@north-star/actions/send"
            >
                <Translation id="TR_NS_SEND" />
            </Button>
            {hasSeveralAccounts && (
                <Button
                    size="large"
                    intent="neutral"
                    priority="secondary"
                    iconLeft={ArrowsLeftRightIcon}
                    onClick={() =>
                        dispatch(
                            northStarActions.requestMove({
                                fromAccountId: multichainAccountId,
                                networkSymbol,
                                contractAddress,
                            }),
                        )
                    }
                    data-testid="@north-star/actions/move"
                >
                    <Translation id="TR_NS_MOVE" />
                </Button>
            )}
            {!isTradeHidden && !isRegionRestricted && (
                <>
                    <Button
                        size="large"
                        intent="neutral"
                        priority="secondary"
                        iconLeft={PlusIcon}
                        onClick={() => startTrade('wallet-trading-buy')}
                        data-testid="@north-star/actions/buy"
                    >
                        <Translation id="TR_NS_BUY" />
                    </Button>
                    <Button
                        size="large"
                        intent="neutral"
                        priority="secondary"
                        iconLeft={MinusIcon}
                        onClick={() => startTrade('wallet-trading-sell')}
                        data-testid="@north-star/actions/sell"
                    >
                        <Translation id="TR_NS_SELL" />
                    </Button>
                </>
            )}
        </Row>
    );
};
