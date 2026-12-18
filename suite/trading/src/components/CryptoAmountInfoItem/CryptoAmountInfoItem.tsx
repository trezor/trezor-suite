import { type ComponentProps } from 'react';

import { AccountLabel } from '@suite/account';
import { Address } from '@suite/address';
import { BaseCurrencyValue } from '@suite/amount';
import { AssetIcon, AssetName } from '@suite/assets';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { type Account } from '@suite-common/wallet-types';
import { Card, Column, Row, Skeleton, Text } from '@trezor/components';

import { CryptoAmount } from '../CryptoAmount/CryptoAmount';

type AssetIdentity = Pick<ComponentProps<typeof AssetIcon>, 'networkSymbol' | 'contractAddress'>;

type CryptoAmountInfoItemProps = {
    account?: Account;
    label: TranslationKey;
    asset: AssetIdentity & { showNetworkIcon: boolean };
    currencyInfo: Partial<AssetIdentity>;
    isLoading: boolean;
    amount: string;
    direction: 'send' | 'receive';
    address?: string;
    extraField?: string;
};

export const CryptoAmountInfoItem = ({
    account,
    direction,
    label,
    asset,
    currencyInfo,
    isLoading,
    amount,
    address,
    extraField,
}: CryptoAmountInfoItemProps) => {
    const { translationString } = useTranslation();
    const { NetworkNameFormatter } = useFormatters();
    const accountLabelPrefix = translationString(direction === 'receive' ? 'TR_TO' : 'TR_FROM');
    const testIdPrefix = `@trading/detail/${direction}`;

    return (
        <Column width="100%" gap={8} data-testid={`${testIdPrefix}-info`}>
            <Row justifyContent="space-between">
                <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                    <Translation id={label} />
                </Text>
                {(!!account || !!address) && (
                    <Text
                        intent="neutral"
                        priority="secondary"
                        typographyStyle="body-sm"
                        as="div"
                        data-testid={`${testIdPrefix}-account`}
                    >
                        <Row>
                            {accountLabelPrefix.toLowerCase()}&nbsp;
                            {account ? (
                                <Text maxWidth={200} as="div">
                                    <AccountLabel
                                        account={account}
                                        showAccountTypeBadge
                                        accountTypeBadgeSize="small"
                                    />
                                </Text>
                            ) : (
                                !!address && <Address isCopyAllowed isTruncated value={address} />
                            )}
                        </Row>
                    </Text>
                )}
            </Row>
            {!account && !!address && !!extraField && (
                <Row justifyContent="flex-end" gap={4}>
                    <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                        <Translation id="DESTINATION_TAG" />
                    </Text>
                    <Text typographyStyle="body-sm" data-testid={`${testIdPrefix}-extra-field`}>
                        {extraField}
                    </Text>
                </Row>
            )}
            {isLoading ? (
                <Skeleton width="100%" height={75} />
            ) : (
                <Card type="contrast" paddingType="none">
                    <Row padding={16} gap={8} justifyContent="space-between">
                        <Row gap={8} alignItems="center">
                            <AssetIcon size={40} {...asset} />
                            <Column alignItems="start">
                                <Text data-testid={`${testIdPrefix}-asset-name`}>
                                    <AssetName
                                        networkSymbol={asset.networkSymbol}
                                        contractAddress={asset.contractAddress}
                                    />
                                </Text>
                                {asset.showNetworkIcon && (
                                    <Text
                                        intent="neutral"
                                        priority="secondary"
                                        typographyStyle="body-sm"
                                        data-testid={`${testIdPrefix}-network-name`}
                                    >
                                        <NetworkNameFormatter value={asset.networkSymbol} />
                                    </Text>
                                )}
                            </Column>
                        </Row>
                        <Column alignItems="flex-end">
                            <CryptoAmount
                                amount={amount}
                                networkSymbol={currencyInfo.networkSymbol}
                                contractAddress={currencyInfo.contractAddress}
                            />
                            {!!currencyInfo.networkSymbol && (
                                <Text
                                    intent="neutral"
                                    priority="secondary"
                                    typographyStyle="body-sm"
                                >
                                    <BaseCurrencyValue
                                        amount={amount}
                                        symbol={currencyInfo.networkSymbol}
                                        rateType="current"
                                        tokenAddress={currencyInfo.contractAddress}
                                        showApproximationIndicator
                                    />
                                </Text>
                            )}
                        </Column>
                    </Row>
                </Card>
            )}
        </Column>
    );
};
