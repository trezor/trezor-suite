import { Translation } from '@suite/intl';
import { Card, Column, Row, Skeleton, Text } from '@trezor/components';

import { AssetAmountRow, type AssetAmountRowProps } from '../AssetAmountRow/AssetAmountRow';
import {
    AssetAmountRowHeader,
    type AssetAmountRowHeaderProps,
} from '../AssetAmountRow/AssetAmountRowHeader';

type CryptoAmountInfoItemProps = Pick<AssetAmountRowProps, 'asset' | 'currencyInfo' | 'amount'> &
    Pick<AssetAmountRowHeaderProps, 'label' | 'direction' | 'account' | 'address'> & {
        isLoading: boolean;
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
    const testIdPrefix = `@trading/detail/${direction}`;

    return (
        <Column width="100%" gap={8} data-testid={`${testIdPrefix}-info`}>
            <AssetAmountRowHeader
                label={label}
                direction={direction}
                testIdPrefix={testIdPrefix}
                account={account}
                address={address}
            />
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
