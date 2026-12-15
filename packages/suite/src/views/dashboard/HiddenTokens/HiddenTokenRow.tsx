import { memo } from 'react';

import { AssetItemBalance, AssetItemIdentity } from '@suite/assets';
import { gotoThunk } from '@suite/router';
import {
    selectHiddenAssetAmount,
    selectWalletAssetContractAddress,
    selectWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { type WalletAssetKey, selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Box, type Padding, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { typographyStylesBase } from '@trezor/theme';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useIsAssetFirstHome } from '#src/views/home/useIsAssetFirstHome';

export const HIDDEN_TOKEN_ROW_PADDING = { vertical: 12, horizontal: 20 } satisfies Padding;

/** A row is two lines, the first in body-md and the second in body-sm. */
export const HIDDEN_TOKEN_ROW_HEIGHT =
    HIDDEN_TOKEN_ROW_PADDING.vertical * 2 +
    typographyStylesBase['body-md'].lineHeight +
    typographyStylesBase['body-sm'].lineHeight;

export const HIDDEN_TOKEN_BALANCE_WIDTH = 180;

type HiddenTokenRowProps = {
    assetKey: WalletAssetKey;
    accountKey?: AccountKey;
    onSelect: (assetKey: WalletAssetKey) => void;
};

export const HiddenTokenRow = memo(function HiddenTokenRow({
    assetKey,
    accountKey,
    onSelect,
}: HiddenTokenRowProps) {
    const { dispatch } = useServices(injectDispatch);
    const isAssetDetailEnabled = useIsAssetFirstHome();
    const networkSymbol = useSelector(state =>
        selectWalletAssetNetworkSymbol(state, assetKey, true, selectSelectedDeviceKey(state)),
    );
    const contractAddress = useSelector(state =>
        selectWalletAssetContractAddress(state, assetKey, true, selectSelectedDeviceKey(state)),
    );
    const amount = useSelector(state =>
        selectHiddenAssetAmount(state, assetKey, accountKey, selectSelectedDeviceKey(state)),
    );

    const fiatAmount = useSelector(state =>
        networkSymbol !== undefined && amount !== undefined
            ? selectFiatFromCryptoValue(state, amount, networkSymbol, contractAddress)
            : null,
    );

    if (networkSymbol === undefined) {
        return null;
    }

    const handleClick = () => {
        if (!isAssetDetailEnabled) {
            onSelect(assetKey);

            return;
        }

        dispatch(
            gotoThunk({
                routeName: 'suite-asset',
                params: { symbol: networkSymbol, contractAddress },
            }),
        );
    };

    return (
        <Box
            onClick={handleClick}
            cursor="pointer"
            backgroundColorOnHover="elementFillGhostHovered"
            data-testid={`@hidden-tokens/item/${networkSymbol}/${contractAddress ?? 'coin'}`}
        >
            <Row gap={16} padding={HIDDEN_TOKEN_ROW_PADDING} justifyContent="space-between">
                <AssetItemIdentity
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    showNetworkIcon
                    data-testid="@dashboard/home-asset/name"
                />
                {amount !== undefined && (
                    <AssetItemBalance
                        fiatAmountTestId="@asset-table/fiat-balance"
                        cryptoAmountTestId="@asset-table/crypto-balance"
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        balance={{ cryptoAmount: amount, fiatAmount }}
                        width={HIDDEN_TOKEN_BALANCE_WIDTH}
                    />
                )}
            </Row>
        </Box>
    );
});
