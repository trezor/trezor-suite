import { injectDesktopAnalytics } from '@suite/analytics';
import { setConnectionModal, setConnectionMode, useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { EarnFlow, type StakeModalFlow } from '@suite-common/suite-types/src/staking';
import { selectAreFeesLoading, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Modal, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { earnFlowToEventTypeMap } from '#src/constants/suite/staking';
import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';
import { useStakeFormContext } from '#src/hooks/earn/useStakeForm';
import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useSelector } from '#src/hooks/suite/useSelector';

type StakeButtonProps = {
    flow: StakeModalFlow;
};

export const StakeButton = ({ flow }: StakeButtonProps) => {
    const deviceStatus = useEarnDeviceStatus();
    const { device, isLocked } = useDevice();
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const {
        account,
        network,
        productId,
        onSubmit,
        handleSubmit,
        isComposing,
        isSubmitting,
        canSubmit,
        currency,
        votingOption,
    } = useStakeFormContext();

    const { isDisabled: isStakingDisabled, message: stakingMessageContent } =
        useStakingOperationSwitch(productId, 'stake');

    const areFeesLoading = useSelector(state => selectAreFeesLoading(state, network.symbol));

    const isCardano = account.networkType === 'cardano';
    const isDeviceConnected = device?.connected && device?.available;

    // The form can submit only what the engine composed for its current, valid inputs.
    const isDisabled = !canSubmit || isSubmitting || (isDeviceConnected && isLocked());

    const onStakeClick = () => {
        analytics.report({
            type: earnFlowToEventTypeMap[flow],
            payload: {
                action: 'continue',
                deviceStatus,
                step: 'stake-form-modal',
                currency,
                networkSymbol: account.symbol,
                ...(flow === EarnFlow.UpdateProvider && isCardano
                    ? { votingDelegation: votingOption.type }
                    : {}),
            },
        });

        if (!isDeviceConnected) {
            if (device?.descriptor?.apiType === 'bluetooth') {
                dispatch(setConnectionMode('bluetooth'));
            }
            dispatch(setConnectionModal(true));

            return;
        }

        if (isCardano) {
            // direct call for cardano as there is no need to validate inputs
            onSubmit();
        } else {
            handleSubmit(onSubmit)();
        }
    };

    const isLoading = isComposing || isSubmitting || isDiscoveryRunning || areFeesLoading;

    return (
        <Tooltip content={stakingMessageContent}>
            <Modal.Button
                isDisabled={isDisabled || isStakingDisabled}
                isLoading={isLoading}
                onClick={onStakeClick}
                iconLeft={isStakingDisabled ? InfoIcon : undefined}
                data-testid="@modal/staking/continue-button"
            >
                <Translation id="TR_CONTINUE" />
            </Modal.Button>
        </Tooltip>
    );
};
