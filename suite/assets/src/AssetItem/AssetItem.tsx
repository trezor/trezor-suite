import { type AssetBalance } from '@suite-common/wallet-types';

import { AssetItemBalance } from './AssetItemBalance';
import { AssetItemIdentity, type AssetItemIdentityProps } from './AssetItemIdentity';
import { AssetItemLayout, type AssetItemLayoutProps } from './AssetItemLayout';

export type AssetItemProps = Pick<
    AssetItemIdentityProps,
    'networkSymbol' | 'contractAddress' | 'badge'
> &
    Omit<AssetItemLayoutProps, 'children'> & {
        balance?: AssetBalance;
    };

export const AssetItem = ({
    networkSymbol,
    contractAddress,
    badge,
    balance,
    onClick,
    isDisabled,
    borderRadius,
    padding,
    'data-testid': dataTestId,
}: AssetItemProps) => (
    <AssetItemLayout
        borderRadius={borderRadius}
        padding={padding}
        isDisabled={isDisabled}
        data-testid={dataTestId}
        onClick={onClick}
    >
        <AssetItemIdentity
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            badge={badge}
            isDisabled={isDisabled}
        />
        {balance && (
            <AssetItemBalance
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                balance={balance}
                isDisabled={isDisabled}
                maxWidth="50%"
            />
        )}
    </AssetItemLayout>
);
