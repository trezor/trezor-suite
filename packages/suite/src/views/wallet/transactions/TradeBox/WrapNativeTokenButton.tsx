import { type MouseEvent } from 'react';

import { selectIsDebugModeActive } from '@suite/debug';
import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { getWrappedNativeTokenEntries } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Button, Tooltip } from '@trezor/components';

import { WrappedNativeFirmwareUpgradeModal } from '#src/components/earn/yield/common/WrappedNativeFirmwareUpgradeModal';
import { useStartWrappedNativeFlow } from '#src/components/earn/yield/common/useStartWrappedNativeFlow';
import { useMessageSystemWrappedNative } from '#src/hooks/suite/useMessageSystemWrappedNative';
import { useSelector } from '#src/hooks/suite/useSelector';

type WrapNativeTokenButtonProps = {
    account: Account;
    deviceKey: DeviceKey | undefined;
};

/**
 * Debug-only action to wrap the native coin into its wrapped-native token (e.g. ETH → WETH).
 * Rendered in the account TradeBox; hidden outside debug mode, on non-EVM networks, or on networks
 * without a wrapped-native contract configured.
 */
export const WrapNativeTokenButton = ({ account, deviceKey }: WrapNativeTokenButtonProps) => {
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const { isDisabled: isWrapDisabled, content: wrapDisabledContent } =
        useMessageSystemWrappedNative('wrap');
    const { startWrappedNativeFlow, firmwareModal } = useStartWrappedNativeFlow(
        'account-tradebox',
        deviceKey,
    );

    const { wrap } = getWrappedNativeTokenEntries({
        isDebugModeActive,
        isPortfolioTrackerDevice: false,
        isUnwrapDisabled: false,
        isWrapDisabled,
        networkType: account.networkType,
        symbol: account.symbol,
    });

    if (!wrap.isDisplayed) {
        return null;
    }

    const onClick = (e: MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        startWrappedNativeFlow('wrap', account);
    };

    return (
        <>
            <WrappedNativeFirmwareUpgradeModal firmwareModal={firmwareModal} />
            <Tooltip content={wrapDisabledContent} isActive={wrap.isDisabled}>
                <Button
                    intent="explore"
                    size="small"
                    isDisabled={wrap.isDisabled}
                    onClick={onClick}
                    data-testid="@trading/menu/wrap-native-token"
                >
                    <Translation id="TR_WRAP_NATIVE_TOKEN" />
                </Button>
            </Tooltip>
        </>
    );
};
