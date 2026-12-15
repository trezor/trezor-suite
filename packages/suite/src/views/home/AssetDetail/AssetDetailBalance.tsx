import { useState } from 'react';

import { FormattedCryptoAmount } from '@suite/amount';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { selectShouldAnimateLoadingSkeleton } from '@suite/ui-animations';
import {
    selectListedWalletAssetAmount,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetFiatValue,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAccountsCountByAssetKey,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { Card, Column, Row, Skeleton, Text, TextButton } from '@trezor/components';
import { ArrowRightIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AssetDetailAccountsModal } from './AssetDetailModals/AssetDetailAccountsModal';

const HEADER_GAP = 24;
const AMOUNT_GAP = 4;

type AssetDetailBalanceProps = {
    assetKey: WalletAssetKey;
};

export const AssetDetailBalanceSkeleton = () => {
    const shouldAnimate = useSelector(selectShouldAnimateLoadingSkeleton);

    return (
        <Card height="100%" data-testid="@asset-detail/balance-skeleton">
            <Column
                gap={HEADER_GAP}
                height="100%"
                justifyContent="space-between"
                alignItems="stretch"
            >
                <Row justifyContent="space-between" alignItems="center">
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_ASSET_DETAIL_MY_BALANCE" />
                    </Text>
                    <Skeleton width={80} height={16} animate={shouldAnimate} />
                </Row>
                <Column gap={AMOUNT_GAP} alignItems="flex-start">
                    <Skeleton width={180} height={32} animate={shouldAnimate} />
                    <Skeleton width={120} height={20} animate={shouldAnimate} />
                </Column>
            </Column>
        </Card>
    );
};

export const AssetDetailBalance = ({ assetKey }: AssetDetailBalanceProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const amount = useSelector(state =>
        selectListedWalletAssetAmount(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const fiatValue = useSelector(state =>
        selectListedWalletAssetFiatValue(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const accountCount = useSelector(state =>
        selectWalletAccountsCountByAssetKey(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const [isAccountsModalOpen, setIsAccountsModalOpen] = useState(false);

    if (networkSymbol === undefined || amount === undefined) {
        return null;
    }

    return (
        <Card height="100%" data-testid="@asset-detail/balance">
            <Column
                gap={HEADER_GAP}
                height="100%"
                justifyContent="space-between"
                alignItems="stretch"
            >
                <Row justifyContent="space-between" alignItems="center">
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_ASSET_DETAIL_MY_BALANCE" />
                    </Text>
                    {accountCount > 0 && (
                        <TextButton
                            size="small"
                            iconRight={ArrowRightIcon}
                            onClick={() => setIsAccountsModalOpen(true)}
                            data-testid="@asset-detail/balance/accounts"
                        >
                            <Translation id="TR_ACCOUNT_COUNT" values={{ count: accountCount }} />
                        </TextButton>
                    )}
                </Row>
                <Column gap={AMOUNT_GAP} alignItems="flex-start">
                    {fiatValue !== undefined && (
                        <HiddenPlaceholder>
                            <Text
                                typographyStyle="headline-md"
                                data-testid="@asset-detail/balance/fiat-amount"
                            >
                                <BaseCurrencyAmountFormatter value={fiatValue} />
                            </Text>
                        </HiddenPlaceholder>
                    )}
                    <Text typographyStyle="body-md">
                        <FormattedCryptoAmount
                            data-testid="@asset-detail/balance/crypto-amount"
                            value={amount}
                            networkSymbol={networkSymbol}
                            contractAddress={contractAddress}
                            isSymbolSecondary
                        />
                    </Text>
                </Column>
            </Column>
            {isAccountsModalOpen && (
                <AssetDetailAccountsModal
                    assetKey={assetKey}
                    onClose={() => setIsAccountsModalOpen(false)}
                />
            )}
        </Card>
    );
};
