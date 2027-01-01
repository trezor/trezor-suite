import { injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { getEarnYieldRowAnchor, useAnchor } from '@suite/router';
import { events } from '@suite-common/analytics';
import { selectYieldPotentialRewards } from '@suite-common/earn';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { useFormatters } from '@suite-common/formatters';
import { injectIsWrappedNativeToken } from '@suite-common/networks';
import { TokenMetadataProvider } from '@suite-common/token';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type YieldPromoListItem,
    getYieldVaultContractAddress,
    getYieldVaultDepositableBalance,
    selectVisibleDeviceAccountsByNetworkSymbol,
} from '@suite-common/wallet-core';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { OutlineHighlight } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnYieldApyTooltip } from './EarnYieldApyTooltip';
import { useOpenYieldVault } from '../../yield/hooks/useOpenYieldVault';
import { useReportYieldNavigation } from '../../yield/hooks/useReportYieldNavigation';
import { EarnOpportunityPotentialRewards } from '../common/EarnOpportunityPotentialRewards';
import { EarnOpportunityRow } from '../common/EarnOpportunityRow';
import { EarnSelectAccountModal } from '../common/EarnSelectAccountModal';
import { useEarnAccountChoice } from '../common/useEarnAccountChoice';

type EarnYieldOpportunityRowProps = {
    opportunity: YieldPromoListItem;
    vault: YieldDtoV2;
};

export const EarnYieldOpportunityRow = ({ opportunity, vault }: EarnYieldOpportunityRowProps) => {
    const { yieldId, vaultName, networkSymbol, tokenSymbol, underlyingTokenContract, apy, token } =
        opportunity;

    const { analytics, isWrappedNativeToken } = useServices(
        injectDesktopAnalytics,
        injectIsWrappedNativeToken,
    );
    const { PercentageFormatter } = useFormatters();
    const reportYieldNavigation = useReportYieldNavigation();
    const openYieldVault = useOpenYieldVault({
        vaultId: yieldId,
        vaultAddress: getYieldVaultContractAddress(vault),
    });
    const { anchorRef, shouldHighlight } = useAnchor(getEarnYieldRowAnchor(yieldId));

    const accounts = useSelector(state =>
        selectVisibleDeviceAccountsByNetworkSymbol(state, networkSymbol),
    );
    const potentialRewards = useSelector(state => selectYieldPotentialRewards(state, opportunity));

    // A vault of the wrapped native token takes the native one as well, so what an account can
    // put in and earn is counted in the native token.
    const amountContractAddress = isWrappedNativeToken(networkSymbol, underlyingTokenContract)
        ? undefined
        : underlyingTokenContract;

    const accountChoice = useEarnAccountChoice({
        accounts,
        onOpen: (account, origin) =>
            openYieldVault(
                account,
                origin === 'account-choice' ? 'choose-account-sheet' : 'earn-dashboard',
            ),
        onChoiceStart: () =>
            reportYieldNavigation({
                action: 'continue',
                from: 'earn-dashboard',
                to: 'choose-account-sheet',
                networkSymbol,
                vaultId: yieldId,
            }),
        onChoiceCancel: () =>
            reportYieldNavigation({
                action: 'cancel',
                from: 'choose-account-sheet',
                to: 'earn-dashboard',
                networkSymbol,
                vaultId: yieldId,
            }),
    });

    const handleClick = () => {
        analytics.report({
            type: events.earnTilePressedEvent.name,
            payload: { id: yieldId, asset: tokenSymbol.toLowerCase(), type: 'yield' },
        });
        accountChoice.enter();
    };

    return (
        <TokenMetadataProvider
            sources={[
                {
                    networkSymbol,
                    tokens: [
                        {
                            contract: underlyingTokenContract,
                            symbol: tokenSymbol,
                            decimals: token?.decimals,
                        },
                    ],
                },
            ]}
        >
            <div ref={anchorRef}>
                <OutlineHighlight shouldHighlight={shouldHighlight}>
                    <EarnOpportunityRow
                        networkSymbol={networkSymbol}
                        contractAddress={underlyingTokenContract}
                        name={vaultName}
                        description={getNetwork(networkSymbol).name}
                        rate={
                            <EarnYieldApyTooltip
                                vault={vault}
                                apyPercentage={apy}
                                networkSymbol={networkSymbol}
                                typographyStyle="body-md"
                            >
                                {apy !== null && isApyAvailable(apy) ? (
                                    <Translation
                                        id="TR_EARN_APY_APPROX"
                                        values={{ apyPercent: PercentageFormatter.format(apy) }}
                                    />
                                ) : undefined}
                            </EarnYieldApyTooltip>
                        }
                        potentialRewards={
                            <EarnOpportunityPotentialRewards
                                labelId="TR_EARN_DASHBOARD_TABLE_POTENTIAL_YIELD"
                                networkSymbol={networkSymbol}
                                contractAddress={amountContractAddress}
                                rewards={potentialRewards}
                            />
                        }
                        hasAccount={accounts.length > 0}
                        onClick={handleClick}
                        data-testid={`@earn/dashboard/yield-opportunity/${yieldId}`}
                    />
                </OutlineHighlight>
            </div>

            {accountChoice.isChoosing && (
                <EarnSelectAccountModal
                    accounts={accounts}
                    contractAddress={amountContractAddress}
                    getBalance={account =>
                        getYieldVaultDepositableBalance(account, underlyingTokenContract)
                    }
                    onSelect={accountChoice.choose}
                    onCancel={accountChoice.cancel}
                />
            )}
        </TokenMetadataProvider>
    );
};
