import { useState } from 'react';

import { DebugOnlyBadge } from '@suite/debug';
import { Translation } from '@suite/intl';
import { selectWalletAssetHoldings } from '@suite-common/assets';
import { selectIsPortfolioTrackerDevice } from '@suite-common/device';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { type WalletAssetKey, selectAccountByKey } from '@suite-common/wallet-core';
import { type DropdownMenuItemProps } from '@trezor/components';
import { ArrowUUpLeftIcon, ArrowUUpRightIcon } from '@trezor/icons';

import { useStandaloneWrappedNative } from '#src/components/earn/yield/common/useStandaloneWrappedNative';
import { useSelector } from '#src/hooks/suite/useSelector';

import { AssetDetailAccountsModal } from '../AssetDetailModals/AssetDetailAccountsModal';

type WrappedNativeMenuItemParams = {
    assetKey: WalletAssetKey;
    networkSymbol: NetworkSymbol | undefined;
    contractAddress?: string;
};

export const useWrappedNativeMenuItem = ({
    assetKey,
    networkSymbol,
    contractAddress,
}: WrappedNativeMenuItemParams) => {
    const { flow, isAvailable, isDisabled, start, firmwareModal } = useStandaloneWrappedNative({
        networkSymbol,
        contractAddress,
        from: 'asset-detail-menu',
    });
    const isPortfolioTracker = useSelector(selectIsPortfolioTrackerDevice);
    const isVisible = isAvailable && !isPortfolioTracker;
    const holdings = useSelector(state =>
        selectWalletAssetHoldings(state, isVisible ? assetKey : undefined, 'without-staking'),
    );
    const onlyAccount = useSelector(state =>
        selectAccountByKey(state, holdings.length === 1 ? holdings[0]?.accountKey : undefined),
    );
    const [pickerAssetKey, setPickerAssetKey] = useState<WalletAssetKey>();
    const canStart = isVisible && !isDisabled && (!!onlyAccount || holdings.length > 1);
    const isPickerOpen = pickerAssetKey === assetKey && canStart;
    if (pickerAssetKey !== undefined && !isPickerOpen) {
        setPickerAssetKey(undefined);
    }

    const isWrap = flow === 'wrap';
    const headingId = isWrap ? 'TR_WRAP_NATIVE_TOKEN' : 'TR_UNWRAP_NATIVE_TOKEN';
    const item: DropdownMenuItemProps = {
        label: <Translation id={headingId} />,
        icon: isWrap ? ArrowUUpRightIcon : ArrowUUpLeftIcon,
        rightContent: isWrap ? <DebugOnlyBadge intent="explore" /> : undefined,
        isHidden: !isVisible,
        isDisabled: !canStart,
        onClick: () => (onlyAccount ? start(onlyAccount) : setPickerAssetKey(assetKey)),
        'data-testid': `@asset-detail/menu/${flow}`,
    };
    const modal =
        firmwareModal ??
        (isPickerOpen && (
            <AssetDetailAccountsModal
                assetKey={assetKey}
                action={{ headingId, onSelect: start }}
                onClose={() => setPickerAssetKey(undefined)}
            />
        ));

    return { item, modal };
};
