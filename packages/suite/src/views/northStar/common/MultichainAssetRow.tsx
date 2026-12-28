import { useSelector } from 'react-redux';

import {
    AssetFiatValue,
    AssetItemBalanceLayout,
    AssetItemIdentity,
    AssetItemLayout,
    AssetValue,
} from '@suite/assets';
import { toTokenSymbol } from '@suite-common/tokens';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { asAmountUnit } from '@suite-common/wallet-utils';
import { Row } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

import { AssetApyBadge } from '#src/components/wallet/assets/AssetApyBadge';

import {
    type MultichainAccountsRootState,
    selectMultichainAssetByKey,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAssetKey } from '../multichainAccounts/multichainAccountTypes';
import { useNorthStarNavigation } from '../navigation/useNorthStarNavigation';
import { StaleAssetMark } from '../status/StaleAssetMark';

type MultichainAssetRowProps = {
    assetKey: MultichainAssetKey;
};

/**
 * One asset on one network in one account: logo with a network badge, name and network, then the
 * fiat value with the crypto amount under it. The same row on Home and on the account page.
 */
export const MultichainAssetRow = ({ assetKey }: MultichainAssetRowProps) => {
    const asset = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAssetByKey(state, assetKey),
    );
    const { openAccountAsset } = useNorthStarNavigation();

    if (asset === undefined) {
        return null;
    }

    const { networkSymbol, contractAddress, amount, fiatValue } = asset;
    const cryptoValue = (
        <AssetValue
            amount={asAmountUnit(new BigNumber(amount))}
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            isCompact
        />
    );

    return (
        <AssetItemLayout
            onClick={() => openAccountAsset(asset)}
            data-testid={`@north-star/asset-row/${networkSymbol}/${contractAddress ?? 'coin'}`}
        >
            <AssetItemIdentity
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                badge={
                    <AssetApyBadge
                        symbol={networkSymbol}
                        contractAddress={contractAddress}
                        tokenSymbol={
                            asset.tokenSymbol === undefined
                                ? null
                                : toTokenSymbol(asset.tokenSymbol)
                        }
                        tokenDecimals={asset.tokenDecimals}
                    />
                }
            />
            {/* Without a rate there is no fiat value to show, so the crypto amount stands alone. */}
            <AssetItemBalanceLayout
                maxWidth="50%"
                primaryContent={
                    <Row gap={4} alignItems="center" justifyContent="flex-end">
                        <StaleAssetMark networkSymbol={networkSymbol} />
                        {fiatValue === undefined ? (
                            cryptoValue
                        ) : (
                            <AssetFiatValue amount={asBaseCurrencyAmount(fiatValue)} />
                        )}
                    </Row>
                }
                secondaryContent={fiatValue === undefined ? null : cryptoValue}
            />
        </AssetItemLayout>
    );
};
