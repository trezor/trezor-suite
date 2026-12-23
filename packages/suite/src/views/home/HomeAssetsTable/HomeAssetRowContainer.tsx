import { useState } from 'react';

import { useTranslation } from '@suite/intl';
import {
    selectWalletAssetAmount,
    selectWalletAssetContractAddress,
    selectWalletAssetFiatValue,
    selectWalletAssetNetworkSymbol,
    selectWalletAssetTokenDecimals,
    selectWalletAssetTokenSymbol,
} from '@suite-common/assets';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { IconButton } from '@trezor/components';
import { CaretDownIcon, CaretUpIcon } from '@trezor/icons';

import { AssetApyBadge } from '#src/components/wallet/assets/AssetApyBadge';
import { AssetTableRowView } from '#src/components/wallet/assets/AssetTableRowView';
import { useOpenAsset } from '#src/components/wallet/assets/useOpenAsset';
import { useSelector } from '#src/hooks/suite/useSelector';

import { PortfolioAccountRow } from '../portfolio/PortfolioAccountRow';
import { selectPortfolioAsset } from '../portfolio/portfolioSelectors';

type HomeAssetRowContainerProps = {
    assetKey: WalletAssetKey;
    hasBorderTop?: boolean;
    assetNameTestId?: string;
};

export const HomeAssetRowContainer = ({
    assetKey,
    hasBorderTop,
    assetNameTestId,
}: HomeAssetRowContainerProps) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const { translationString } = useTranslation();
    const holdings = useSelector(state => selectPortfolioAsset(state, assetKey)?.holders);
    const hasBreakdown = holdings && holdings.length > 1;
    const openAsset = useOpenAsset({ from: 'home-asset-table' });
    const networkSymbol = useSelector(state => selectWalletAssetNetworkSymbol(state, assetKey));
    const contractAddress = useSelector(state => selectWalletAssetContractAddress(state, assetKey));
    const tokenSymbol = useSelector(state => selectWalletAssetTokenSymbol(state, assetKey));
    const tokenDecimals = useSelector(state => selectWalletAssetTokenDecimals(state, assetKey));
    const amount = useSelector(state => selectWalletAssetAmount(state, assetKey));

    const fiatAmount = useSelector(state => selectWalletAssetFiatValue(state, assetKey));

    if (networkSymbol === undefined) {
        return null;
    }

    return (
        <>
            <AssetTableRowView
                balanceAction={
                    hasBreakdown && (
                        <IconButton
                            size="small"
                            icon={isExpanded ? CaretUpIcon : CaretDownIcon}
                            priority="secondary"
                            intent="neutral"
                            aria-expanded={isExpanded}
                            aria-label={translationString('TR_ACCOUNT_COUNT', {
                                count: holdings.length,
                            })}
                            tooltip={{
                                content: translationString('TR_ACCOUNT_COUNT', {
                                    count: holdings.length,
                                }),
                            }}
                            data-testid="@dashboard/home-asset/breakdown"
                            onClick={event => {
                                event.stopPropagation();
                                setIsExpanded(expanded => !expanded);
                            }}
                        />
                    )
                }
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                badge={
                    <AssetApyBadge
                        symbol={networkSymbol}
                        contractAddress={contractAddress}
                        tokenSymbol={tokenSymbol}
                        tokenDecimals={tokenDecimals}
                    />
                }
                balance={
                    amount === undefined
                        ? null
                        : { cryptoAmount: amount, fiatAmount: fiatAmount ?? null }
                }
                onOpen={() => openAsset({ networkSymbol, contractAddress })}
                hasBorderTop={hasBorderTop}
                assetNameTestId={assetNameTestId}
                data-testid={`@dashboard/home-asset-item/${networkSymbol}/${contractAddress ?? 'coin'}`}
            />
            {hasBreakdown &&
                isExpanded &&
                holdings.map(holding => (
                    <PortfolioAccountRow
                        key={holding.assetAccountKey}
                        accountKey={holding.accountKey}
                        isNested
                        holding={holding}
                    />
                ))}
        </>
    );
};
