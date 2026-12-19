import { AccountLabel } from '@suite/account';
import { Address } from '@suite/address';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Card, Column, Row, Skeleton, Text } from '@trezor/components';

import { AssetAmountRow, type AssetAmountRowProps } from '../AssetAmountRow/AssetAmountRow';

type CryptoAmountInfoItemProps = Pick<AssetAmountRowProps, 'asset' | 'currencyInfo' | 'amount'> & {
    account?: Account;
    label: TranslationKey;
    isLoading: boolean;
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
                    <AssetAmountRow
                        padding={16}
                        testIdPrefix={testIdPrefix}
                        asset={asset}
                        currencyInfo={currencyInfo}
                        amount={amount}
                    />
                </Card>
            )}
        </Column>
    );
};
