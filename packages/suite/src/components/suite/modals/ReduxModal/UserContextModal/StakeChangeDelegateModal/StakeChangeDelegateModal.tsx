import { events, injectDesktopAnalytics } from '@suite/analytics';
import { AssetSymbol } from '@suite/assets';
import { Fees } from '@suite/fees';
import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import {
    getCardanoAccountDrepId,
    getCardanoCurrentVotingOption,
    selectAccountByKey,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Banner, Card, Column, Modal, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { StakePreparationError } from '#src/components/earn/forms/StakePreparationError';
import {
    BASE_VOTING_PREFERENCE_OPTIONS,
    VotingPreferenceCard,
} from '#src/components/earn/modals/shared/VotingDelegations/VotingPreferenceCard';
import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';
import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useChangeDelegateForm } from '#src/hooks/wallet/useChangeDelegateForm';
import { isStakingFeeAdjustable } from '#src/utils/earn/stakingFormUtils';

import { CurrentVotingPreference } from './CurrentVotingPreference';

type StakeChangeDelegateModalProps = {
    onCancel?: () => void;
    account: Account;
    drep?: string;
};

// The modal also opens from the earn pages, where the router keeps no selected account. The
// account it opened with is only a key to the live one: the transaction composes from the UTXOs
// the account holds now, not from a copy taken when the modal opened.
export const StakeChangeDelegateModal = ({
    onCancel,
    account: initialAccount,
    drep,
}: StakeChangeDelegateModalProps) => {
    const account =
        useSelector(state => selectAccountByKey(state, initialAccount.key)) ?? initialAccount;
    const deviceStatus = useEarnDeviceStatus();

    const { analytics } = useServices(injectDesktopAnalytics);

    const {
        changeFeeLevel,
        feeInfo,
        composedLevels,
        isComposing,
        hasComposeError,
        retryPreparation,
        methods,
        formState,
        handleSubmit,
        submit,
        productId,
        canSubmit,
        isSubmitting,
        discard,
        votingOption,
        setVotingOption,
        isCurrentDelegate,
    } = useChangeDelegateForm({ account, drep });

    const { isDisabled: isVotingDisabled, message: votingMessageContent } =
        useStakingOperationSwitch(productId, 'vote');

    const currentDrepId = getCardanoAccountDrepId(account);
    const currentVotingType = getCardanoCurrentVotingOption(account)?.type;

    const handleCancel = () => {
        discard();
        onCancel?.();

        analytics.report({
            type: events.stakingChangeDelegateEvent.name,
            payload: {
                action: 'cancel',
                step: 'change-delegate-form-modal',
                networkSymbol: account.symbol,
            },
        });
    };

    const handleContinue = () => {
        handleSubmit(() => {
            analytics.report({
                type: events.stakingChangeDelegateEvent.name,
                payload: {
                    action: 'continue',
                    deviceStatus,
                    step: 'change-delegate-form-modal',
                    networkSymbol: account.symbol,
                },
            });

            submit();
        })();
    };

    const composeErrorMessage = formState.errors.cryptoInput?.message;

    // The form can submit only what the engine composed for a vote that changes the delegate.
    const isDisabled = !canSubmit || isSubmitting || isVotingDisabled;

    const getTooltipContent = () => {
        if (isVotingDisabled) return votingMessageContent;

        if (isCurrentDelegate) {
            return <Translation id="TR_STAKE_CHANGE_DELEGATE_DISABLED_TOOLTIP" />;
        }

        return composeErrorMessage;
    };

    const options = BASE_VOTING_PREFERENCE_OPTIONS.filter(
        option => option.type === 'another_drep' || option.type !== currentVotingType,
    );

    return (
        <Form form={methods} formState={formState}>
            <Modal
                heading={<Translation id="TR_STAKING_CHANGE_VOTING_PREFERENCE" />}
                onCancel={handleCancel}
                bottomContent={
                    <Tooltip content={getTooltipContent()}>
                        <Modal.Button
                            isDisabled={isDisabled}
                            isLoading={isComposing || isSubmitting}
                            onClick={handleContinue}
                            data-testid="@modal/staking/continue-button"
                        >
                            <Translation id="TR_CONTINUE" />
                        </Modal.Button>
                    </Tooltip>
                }
            >
                <Column gap={16}>
                    {hasComposeError && <StakePreparationError onRetry={retryPreparation} />}
                    <CurrentVotingPreference account={account} />
                    <VotingPreferenceCard
                        account={account}
                        heading={<Translation id="TR_STAKING_NEW_PREFERENCE" />}
                        description={
                            <Translation
                                id="TR_STAKING_NEW_PREFERENCE_DESCRIPTION"
                                values={{
                                    displaySymbol: <AssetSymbol networkSymbol={account.symbol} />,
                                }}
                            />
                        }
                        options={options}
                        value={votingOption}
                        onChange={setVotingOption}
                        currentDrepId={currentDrepId}
                    />
                    {composeErrorMessage && (
                        <Banner intent="critical" description={composeErrorMessage} />
                    )}
                    <Card type="raised" paddingType="small">
                        <Fees
                            feeInfo={feeInfo}
                            account={account}
                            composedLevels={composedLevels}
                            changeFeeLevel={changeFeeLevel}
                            isAdjustable={isStakingFeeAdjustable(account.networkType)}
                            headerTypographyStyle="body-sm"
                        />
                    </Card>
                </Column>
            </Modal>
        </Form>
    );
};
