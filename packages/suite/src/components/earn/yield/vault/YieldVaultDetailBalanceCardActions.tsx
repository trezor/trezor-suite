import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { gotoThunk } from '@suite/router';
import {
    getTradingPrefilledFromAccountData,
    toTokenCryptoId,
    tradingActions,
} from '@suite-common/trading';
import { getContractAddressForNetworkSymbol } from '@suite-common/wallet-utils';
import { Button, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { PlusIcon } from '@trezor/icons';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';
import { injectDispatch } from '@trezor/redux-utils';

import { useYieldVaultDetail } from './useYieldVaultDetail';
import { EarnPositionBalanceCardActions } from '../../common/position/EarnPositionBalanceCardActions';
import { WrappedNativeFirmwareUpgradeModal } from '../common/WrappedNativeFirmwareUpgradeModal';
import { useStartYieldFlow } from '../common/useStartYieldFlow';

// Wide enough for the longer deposit label with its icon; a narrower row wraps the actions instead.
const ACTION_MIN_WIDTH = 180;

export const YieldVaultDetailBalanceCardActions = () => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const { startDeposit, startWithdraw, firmwareModal } = useStartYieldFlow('vault-detail');

    const { account, vault, hasVaultPosition, hasDepositableBalance, messageSystem } =
        useYieldVaultDetail();

    const isDepositMoreDisabled =
        !vault.status.enter || !hasDepositableBalance || messageSystem.deposit.isDisabled;
    const isDepositNowDisabled = !vault.status.enter || messageSystem.deposit.isDisabled;
    const isWithdrawDisabled = !hasVaultPosition || messageSystem.withdraw.isDisabled;

    const onBuyClick = () => {
        const { symbol: networkSymbol, index: accountIndex, accountType } = account;

        // A wrapped-native (WETH) vault deposit spends the native asset (wrapped on the way in),
        // so prefill a native buy rather than the wrapped ERC-20, which on-ramps don't sell.
        const tokenAddress = isWrappedNativeToken(networkSymbol, vault.token.address)
            ? undefined
            : vault.token.address;

        const tokenCryptoId = tokenAddress
            ? toTokenCryptoId(
                  networkSymbol,
                  getContractAddressForNetworkSymbol(networkSymbol, tokenAddress),
              )
            : undefined;

        dispatch(
            tradingActions.setTradingFromPrefilledAccount(
                getTradingPrefilledFromAccountData(account, tokenCryptoId),
            ),
        );

        analytics.report({
            type: events.tradeNavigateEvent.name,
            payload: {
                action: 'navigate',
                type: 'buy',
                from: 'vault-detail',
                networkSymbol,
                contractAddress: tokenAddress ?? undefined,
            },
        });

        dispatch(
            gotoThunk({
                routeName: 'wallet-trading-buy',
                params: {
                    symbol: networkSymbol,
                    accountIndex,
                    accountType,
                },
            }),
        );
    };

    const onDepositClick = () => startDeposit({ account, vault });
    const onWithdrawClick = () => startWithdraw({ account, vault });

    if (!hasVaultPosition && !hasDepositableBalance) {
        if (isRegionRestricted) {
            return null;
        }

        return (
            <Button
                intent="neutral"
                priority="secondary"
                size="large"
                width="100%"
                onClick={onBuyClick}
            >
                <Translation id="TR_EARN_YIELD_VAULT_DETAIL_BUY" />
            </Button>
        );
    }

    return (
        <>
            <WrappedNativeFirmwareUpgradeModal firmwareModal={firmwareModal} />

            <EarnPositionBalanceCardActions>
                {hasVaultPosition ? (
                    <Tooltip
                        content={messageSystem.deposit.content}
                        width="100%"
                        minWidth={ACTION_MIN_WIDTH}
                    >
                        <Button
                            intent="brand"
                            size="large"
                            iconLeft={PlusIcon}
                            width="100%"
                            isDisabled={isDepositMoreDisabled}
                            onClick={onDepositClick}
                        >
                            <Translation id="TR_EARN_YIELD_VAULT_DETAIL_DEPOSIT_MORE" />
                        </Button>
                    </Tooltip>
                ) : (
                    <Tooltip
                        content={messageSystem.deposit.content}
                        width="100%"
                        minWidth={ACTION_MIN_WIDTH}
                    >
                        <Button
                            intent="brand"
                            size="large"
                            iconLeft={PlusIcon}
                            width="100%"
                            isDisabled={isDepositNowDisabled}
                            onClick={onDepositClick}
                        >
                            <Translation id="TR_EARN_YIELD_VAULT_DETAIL_DEPOSIT_NOW" />
                        </Button>
                    </Tooltip>
                )}

                <Tooltip
                    content={messageSystem.withdraw.content}
                    width="100%"
                    minWidth={ACTION_MIN_WIDTH}
                >
                    <Button
                        intent="brand"
                        priority="secondary"
                        size="large"
                        width="100%"
                        isDisabled={isWithdrawDisabled}
                        onClick={onWithdrawClick}
                    >
                        <Translation id="TR_EARN_YIELD_VAULT_DETAIL_WITHDRAW" />
                    </Button>
                </Tooltip>
            </EarnPositionBalanceCardActions>
        </>
    );
};
