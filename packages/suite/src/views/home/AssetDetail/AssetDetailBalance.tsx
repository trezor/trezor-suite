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
import { useFormatters } from '@suite-common/formatters';
import {
    type WalletAssetKey,
    selectDeviceAccountsLoadFailureByNetworkSymbol,
} from '@suite-common/wallet-core';
import { Card, Column, Icon, Row, Skeleton, Text, TextButton, Tooltip } from '@trezor/components';
import { ArrowRightIcon, WarningIcon } from '@trezor/icons';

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
        selectListedWalletAssetNetworkSymbol(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );
    const amount = useSelector(state => selectListedWalletAssetAmount(state, assetKey));
    const fiatValue = useSelector(state => selectListedWalletAssetFiatValue(state, assetKey));
    const accountCount = useSelector(state => selectWalletAccountsCountByAssetKey(state, assetKey));
    const loadFailure = useSelector(state =>
        networkSymbol === undefined
            ? undefined
            : selectDeviceAccountsLoadFailureByNetworkSymbol(state, networkSymbol),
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
                    <Row gap={8} alignItems="center">
                        {loadFailure === 'all' && (
                            <Text
                                typographyStyle="headline-md"
                                data-testid="@asset-detail/balance/failed-to-load"
                            >
                                <Translation id="TR_ASSET_DETAIL_BALANCE_FAILED_TO_LOAD" />
                            </Text>
                        )}
                        {loadFailure !== 'all' && fiatValue !== undefined && (
                            <HiddenPlaceholder>
                                <Text
                                    typographyStyle="headline-md"
                                    data-testid="@asset-detail/balance/fiat-amount"
                                >
                                    <BaseCurrencyAmountFormatter value={fiatValue} />
                                </Text>
                            </HiddenPlaceholder>
                        )}
                        {loadFailure !== undefined && (
                            <Tooltip
                                content={
                                    <Translation
                                        id={
                                            loadFailure === 'some'
                                                ? 'TR_ASSET_DETAIL_BALANCE_PARTIALLY_FAILED_TOOLTIP'
                                                : 'TR_ASSET_DETAIL_BALANCE_FAILED_TOOLTIP'
                                        }
                                    />
                                }
                            >
                                <Icon
                                    size={20}
                                    as={WarningIcon}
                                    color="contentTertiary"
                                    data-testid="@asset-detail/balance/failed-account-warning"
                                />
                            </Tooltip>
                        )}
                    </Row>
                    {loadFailure !== 'all' && (
                        <Text typographyStyle="body-md">
                            <FormattedCryptoAmount
                                data-testid="@asset-detail/balance/crypto-amount"
                                value={amount}
                                networkSymbol={networkSymbol}
                                contractAddress={contractAddress}
                                isSymbolSecondary
                            />
                        </Text>
                    )}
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
