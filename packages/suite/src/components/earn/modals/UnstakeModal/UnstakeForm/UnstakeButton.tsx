import { events, injectDesktopAnalytics } from '@suite/analytics';
import { setConnectionModal, setConnectionMode, useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { useStakingAccountPosition } from '@suite-common/earn-staking';
import { selectAreFeesLoading, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Modal, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';
import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useWithdrawalFormContext } from '#src/hooks/earn/useWithdrawalForm';
import { useSelector } from '#src/hooks/suite/useSelector';

export const UnstakeButton = () => {
    const deviceStatus = useEarnDeviceStatus();
    const { device, isLocked } = useDevice();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const {
        account,
        network,
        isComposing,
        formState: { isSubmitting },
        handleSubmit,
        signTx,
        currency,
        canSubmit,
    } = useWithdrawalFormContext();

    const { descriptor } = useStakingAccountPosition(account.key);
    const { isDisabled: isUnstakingDisabled, message: unstakingMessageContent } =
        useStakingOperationSwitch(descriptor?.id ?? null, 'unstake');

    const isDeviceConnected = device?.connected && device?.available;

    // The form can submit only what the engine composed for its current, valid inputs.
    const isDisabled = !canSubmit || isSubmitting || (isDeviceConnected && isLocked());
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const areFeesLoading = useSelector(state => selectAreFeesLoading(state, network.symbol));

    const onWithdrawalClick = () => {
        analytics.report({
            type: events.stakingUnstakeEvent.name,
            payload: {
                action: 'continue',
                deviceStatus,
                step: 'unstake-form-modal',
                currency,
                networkSymbol: account.symbol,
            },
        });

        if (!isDeviceConnected) {
            if (device?.descriptor?.apiType === 'bluetooth') {
                dispatch(setConnectionMode('bluetooth'));
            }
            dispatch(setConnectionModal(true));

            return;
        }

        handleSubmit(signTx)();
    };

    const isLoading = isComposing || isSubmitting || isDiscoveryRunning || areFeesLoading;

    return (
        <Tooltip content={unstakingMessageContent}>
            <Modal.Button
                isDisabled={isDisabled || isUnstakingDisabled}
                isLoading={isLoading}
                onClick={onWithdrawalClick}
                iconLeft={isUnstakingDisabled ? InfoIcon : undefined}
                data-testid="@modal/staking/unstake-button"
            >
                <Translation id="TR_CONTINUE" />
            </Modal.Button>
        </Tooltip>
    );
};
