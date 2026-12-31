import { useState } from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { type TokenAddress } from '@suite-common/tokens';
import { type WalletAssetKey, getYieldVaultContractAddress } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getApyPercent } from '@suite-common/wallet-utils';
import { Box, Card, Column, Row, Text, TextButton } from '@trezor/components';
import { ArrowRightIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnRateBadge } from '#src/components/earn/positions/EarnRateBadge';
import { useOpenYieldVault } from '#src/components/earn/yield/hooks/useOpenYieldVault';

import { AssetDetailAccountPickerModal } from './AssetDetailModals/AssetDetailAccountPickerModal';

type AssetDetailYieldPositionCardProps = {
    assetKey: WalletAssetKey;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress;
    accounts: readonly Account[];
    vault: YieldDtoV2;
};

export const AssetDetailYieldPositionCard = ({
    assetKey,
    networkSymbol,
    contractAddress,
    accounts,
    vault,
}: AssetDetailYieldPositionCardProps) => {
    const [isAccountPickerOpen, setIsAccountPickerOpen] = useState(false);
    const openYieldVault = useOpenYieldVault({
        from: 'asset-detail',
        vaultId: vault.id,
        vaultAddress: getYieldVaultContractAddress(vault),
    });

    const managePosition = () => {
        const [onlyAccount] = accounts;

        if (accounts.length === 1 && onlyAccount !== undefined) {
            openYieldVault(onlyAccount);

            return;
        }

        setIsAccountPickerOpen(true);
    };

    return (
        <Box flex="1" minWidth={280}>
            <Card height="100%" data-testid="@asset-detail/yield-position">
                <Column gap={24} height="100%" justifyContent="space-between" alignItems="stretch">
                    <Row justifyContent="space-between" alignItems="center">
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <Translation id="TR_EARN" />
                        </Text>
                        <TextButton
                            size="small"
                            iconRight={ArrowRightIcon}
                            onClick={managePosition}
                            data-testid="@asset-detail/yield-position/manage"
                        >
                            <Translation id="TR_ASSET_DETAIL_MANAGE_POSITION" />
                        </TextButton>
                    </Row>
                    <Column gap={8} alignItems="flex-start">
                        <EarnRateBadge rate={getApyPercent(vault.rewardRate.total)} />
                        <Text typographyStyle="body-md">
                            <Translation
                                id="TR_DEFI_YIELD_TOKEN_BANNER_TITLE"
                                values={{
                                    token: (
                                        <AssetSymbol
                                            networkSymbol={networkSymbol}
                                            contractAddress={contractAddress}
                                        />
                                    ),
                                }}
                            />
                        </Text>
                    </Column>
                </Column>
            </Card>
            {isAccountPickerOpen && (
                <AssetDetailAccountPickerModal
                    assetKey={assetKey}
                    heading={<Translation id="TR_ASSET_DETAIL_MANAGE_POSITION" />}
                    accounts={accounts}
                    onAccountClick={openYieldVault}
                    onClose={() => setIsAccountPickerOpen(false)}
                    data-testid="@asset-detail/yield-position/account"
                />
            )}
        </Box>
    );
};
