import { injectDesktopAnalytics } from '@suite/analytics';
import { selectIsDebugModeActive } from '@suite/debug';
import { FirmwareUpgradeNeededModal } from '@suite/firmware-upgrade';
import { useTranslation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type EventInstance, events } from '@suite-common/analytics';
import { selectSelectedDevice } from '@suite-common/device';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { isWrappedNativeFlowSupported } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import {
    isNativeTokenWrappable,
    isWrappedNativeToken,
} from '@trezor/network-ethereum-suite-common';
import { injectDispatch } from '@trezor/redux-utils';

import { useFirmwareUpgradeModal } from '#src/hooks/suite/useFirmwareUpgradeModal';
import { useMessageSystemWrappedNative } from '#src/hooks/suite/useMessageSystemWrappedNative';
import { useSelector } from '#src/hooks/suite/useSelector';

type UseStandaloneWrappedNativeParams = {
    networkSymbol: NetworkSymbol | undefined;
    contractAddress?: string;
    from: EventInstance<typeof events.yieldNavigateEvent>['payload']['from'];
};

export const useStandaloneWrappedNative = ({
    networkSymbol,
    contractAddress,
    from,
}: UseStandaloneWrappedNativeParams) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const device = useSelector(selectSelectedDevice);
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const isWrap = contractAddress === undefined;
    const flow = isWrap ? 'wrap' : 'unwrap';
    const { isDisabled, content: disabledContent } = useMessageSystemWrappedNative(flow);
    const { translationString } = useTranslation();
    const { isFirmwareModalOpen, openFirmwareModal, closeFirmwareModal, updateFirmware } =
        useFirmwareUpgradeModal();

    const isAvailable =
        networkSymbol !== undefined &&
        isNativeTokenWrappable(networkSymbol) &&
        (isWrap ? isDebugModeActive : isWrappedNativeToken(networkSymbol, contractAddress));

    const start = (account: Account) => {
        if (!isAvailable || isDisabled) {
            return;
        }

        if (!isWrappedNativeFlowSupported(device)) {
            openFirmwareModal();

            return;
        }

        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from,
                to: `${flow}-form`,
                networkSymbol: account.symbol,
            },
        });
        dispatch(
            gotoThunk({
                routeName: `earn-yield-${flow}`,
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                    ...(from === 'asset-detail-menu' && {
                        sourceAsset: contractAddress ?? account.symbol,
                    }),
                },
            }),
        );
    };

    const firmwareModal = isFirmwareModalOpen ? (
        <FirmwareUpgradeNeededModal
            onClose={closeFirmwareModal}
            onUpdate={updateFirmware}
            featureName={translationString('TR_EARN_DEFI_YIELD')}
        />
    ) : null;

    return { flow, isAvailable, isDisabled, disabledContent, start, firmwareModal };
};
