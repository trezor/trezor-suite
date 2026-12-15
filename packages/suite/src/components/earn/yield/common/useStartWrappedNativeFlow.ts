import { injectDesktopAnalytics } from '@suite/analytics';
import { type TranslationKey } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { events } from '@suite-common/analytics';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type WrappedNativeFlowType,
    selectIsWrappedNativeFlowSupported,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useFirmwareUpgradeModal } from '#src/hooks/suite/useFirmwareUpgradeModal';
import { useSelector } from '#src/hooks/suite/useSelector';

type WrappedNativeFlowOrigin =
    'account-tokens' | 'account-defi-tokens' | 'account-tradebox' | 'asset-detail-menu';

type WrappedNativeFlow = {
    to: 'wrap-form' | 'unwrap-form';
    routeName: 'earn-yield-wrap' | 'earn-yield-unwrap';
    labelId: TranslationKey;
};

export const WRAPPED_NATIVE_FLOWS = {
    wrap: { to: 'wrap-form', routeName: 'earn-yield-wrap', labelId: 'TR_WRAP_NATIVE_TOKEN' },
    unwrap: {
        to: 'unwrap-form',
        routeName: 'earn-yield-unwrap',
        labelId: 'TR_UNWRAP_NATIVE_TOKEN',
    },
} as const satisfies Record<WrappedNativeFlowType, WrappedNativeFlow>;

export type WrappedNativeFirmwareModal = {
    isOpen: boolean;
    onClose: () => void;
    onUpdate: () => void;
};

/** Opens the Wrap or Unwrap form of an account, or asks for newer firmware where it cannot sign it. */
export const useStartWrappedNativeFlow = (
    from: WrappedNativeFlowOrigin,
    deviceKey: DeviceKey | undefined,
) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const isFlowSupported = useSelector(state =>
        selectIsWrappedNativeFlowSupported(state, deviceKey),
    );
    const { isFirmwareModalOpen, openFirmwareModal, closeFirmwareModal, updateFirmware } =
        useFirmwareUpgradeModal();

    const checkFirmware = () => {
        if (!isFlowSupported) {
            openFirmwareModal();
        }

        return isFlowSupported;
    };

    const startWrappedNativeFlow = (flow: WrappedNativeFlowType, account: Account) => {
        if (!checkFirmware()) {
            return;
        }

        const { to, routeName } = WRAPPED_NATIVE_FLOWS[flow];

        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: { action: 'continue', from, to, networkSymbol: account.symbol },
        });
        dispatch(
            gotoThunk({
                routeName,
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );
    };

    const firmwareModal: WrappedNativeFirmwareModal = {
        isOpen: isFirmwareModalOpen,
        onClose: closeFirmwareModal,
        onUpdate: updateFirmware,
    };

    return { checkFirmware, startWrappedNativeFlow, firmwareModal };
};
