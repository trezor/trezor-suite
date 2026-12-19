import { Column, Skeleton } from '@trezor/components';

import { AssetAmountRow, type AssetAmountRowProps } from '../AssetAmountRow/AssetAmountRow';
import {
    AssetAmountRowHeader,
    type AssetAmountRowHeaderProps,
} from '../AssetAmountRow/AssetAmountRowHeader';

type DetailAssetRowProps = Pick<AssetAmountRowProps, 'asset' | 'currencyInfo' | 'amount'> &
    Pick<AssetAmountRowHeaderProps, 'label' | 'direction' | 'account'> & {
        isLoading: boolean;
    };

export const DetailAssetRow = ({
    label,
    direction,
    account,
    asset,
    currencyInfo,
    amount,
    isLoading,
}: DetailAssetRowProps) => {
    const testIdPrefix = `@trading/detail/${direction}`;

    return (
        <Column width="100%" gap={8} data-testid={`${testIdPrefix}-info`}>
            <AssetAmountRowHeader
                label={label}
                direction={direction}
                testIdPrefix={testIdPrefix}
                account={account}
            />
            {isLoading ? (
                <Skeleton width="100%" height={40} />
            ) : (
                <AssetAmountRow
                    testIdPrefix={testIdPrefix}
                    asset={asset}
                    currencyInfo={currencyInfo}
                    amount={amount}
                    isAmountStrong
                />
            )}
        </Column>
    );
};
