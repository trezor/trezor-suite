import { useLayoutEffect, useMemo } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { AssetSymbol } from '@suite/assets';
import { Fees } from '@suite/fees';
import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { getNetwork } from '@suite-common/wallet-config';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
    areCardanoDrepIdsEqual,
    getCardanoAccountDrepId,
    getCardanoCurrentVotingOption,
    isCardanoDrepIdCip129,
    selectAccountByKey,
    selectStakeVotingDelegation,
    selectVotingDelegationOption,
    stakeActions,
} from '@suite-common/wallet-core';
import { type Account, type SelectedAccountLoaded } from '@suite-common/wallet-types';
import { Banner, Card, Column, Modal, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { StakePreparationError } from '#src/components/earn/forms/StakePreparationError';
import {
    BASE_VOTING_PREFERENCE_OPTIONS,
    VotingPreferenceCard,
} from '#src/components/earn/modals/shared/VotingDelegations/VotingPreferenceCard';
import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';
import { useMessageSystemStaking } from '#src/hooks/suite/useMessageSystemStaking';
import { useSelector } from '#src/hooks/suite/useSelector';
import {
    ChangeDelegateFormContext,
    useChangeDelegateForm,
} from '#src/hooks/wallet/useChangeDelegateForm';
import { CRYPTO_INPUT } from '#src/types/earn/earnFormFields';

import { CurrentVotingPreference } from './CurrentVotingPreference';

interface StakeChangeDelegateModalLoadedProps {
    onCancel?: () => void;
    selectedAccount: SelectedAccountLoaded;
}

export const StakeChangeDelegateModalLoaded = ({
    onCancel,
    selectedAccount,
}: StakeChangeDelegateModalLoadedProps) => {
    const { account } = selectedAccount;
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceStatus = useEarnDeviceStatus(selectedDeviceKey);

    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const selectedVotingDelegation = useSelector(state =>
        selectVotingDelegationOption(state, account.key),
    );

    const { isVotingDisabled, votingMessageContent } = useMessageSystemStaking(account.symbol);

    const changeDelegateContextValues = useChangeDelegateForm({ selectedAccount });

    const {
        changeFeeLevel,
        feeInfo,
        composedLevels,
        selectedFee,
        isComposing,
        hasComposeError,
        retryCompose,
        methods,
        handleSubmit,
        signTx,
        formState: { errors, isSubmitting },
    } = changeDelegateContextValues;

    const currentDrepId = getCardanoAccountDrepId(account);
    const isEverstake = currentDrepId === CARDANO_EVERSTAKE_DREP.bech32;

    const currentVotingOption = useMemo(() => getCardanoCurrentVotingOption(account), [account]);

    const isSelectionConfirmedForAccount = useSelector(
        state => selectStakeVotingDelegation(state)?.accountKey === account.key,
    );

    useLayoutEffect(() => {
        if (isSelectionConfirmedForAccount) return;

        dispatch(
            stakeActions.setAccountVotingDelegation({
                accountKey: account.key,
                option: { type: 'current' },
            }),
        );
    }, [dispatch, isSelectionConfirmedForAccount, account.key]);

    const handleCancel = () => {
        dispatch(stakeActions.clearAccountVotingDelegation());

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

            return signTx();
        })();
    };

    const { isDisabled: isSelectionInvalid, errorType } = useMemo(() => {
        switch (selectedVotingDelegation.type) {
            case 'current':
                return { isDisabled: true };

            case 'abstain': {
                if (currentDrepId === CARDANO_ALWAYS_ABSTAIN_DREP_ID) {
                    return { isDisabled: true, errorType: 'current_delegate' as const };
                }

                break;
            }
            case 'everstake': {
                if (isEverstake) {
                    return { isDisabled: true, errorType: 'current_delegate' as const };
                }

                break;
            }
            case 'no_confidence': {
                if (currentDrepId === CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID) {
                    return { isDisabled: true, errorType: 'current_delegate' as const };
                }

                break;
            }
            case 'another_drep': {
                const { drepId } = selectedVotingDelegation;

                if (areCardanoDrepIdsEqual(drepId, currentDrepId)) {
                    return { isDisabled: true, errorType: 'current_delegate' as const };
                }

                if (!isCardanoDrepIdCip129(drepId)) {
                    return { isDisabled: true, errorType: 'invalid_drep' as const };
                }

                break;
            }
        }

        return { isDisabled: false };
    }, [selectedVotingDelegation, currentDrepId, isEverstake]);

    const composeErrorMessage = (errors[CRYPTO_INPUT] ?? errors.outputs?.[0]?.amount)?.message;

    const isDisabled =
        isSubmitting ||
        isSelectionInvalid ||
        isVotingDisabled ||
        composedLevels?.[selectedFee]?.type !== 'final';

    const tooltipContent = useMemo(() => {
        if (isVotingDisabled) {
            return votingMessageContent;
        }

        if (isSelectionInvalid && errorType === 'current_delegate') {
            return <Translation id="TR_STAKE_CHANGE_DELEGATE_DISABLED_TOOLTIP" />;
        }

        return composeErrorMessage;
    }, [
        isVotingDisabled,
        votingMessageContent,
        isSelectionInvalid,
        errorType,
        composeErrorMessage,
    ]);

    const options = useMemo(
        () =>
            BASE_VOTING_PREFERENCE_OPTIONS.filter(
                option =>
                    option.type === 'another_drep' || option.type !== currentVotingOption?.type,
            ),
        [currentVotingOption?.type],
    );

    const { formState } = methods;

    return (
        <ChangeDelegateFormContext.Provider value={changeDelegateContextValues}>
            <Form form={methods} formState={formState}>
                <Modal
                    heading={<Translation id="TR_STAKING_CHANGE_VOTING_PREFERENCE" />}
                    onCancel={handleCancel}
                    bottomContent={
                        <Tooltip content={tooltipContent}>
                            <Modal.Button
                                isDisabled={isDisabled}
                                isLoading={isComposing}
                                onClick={handleContinue}
                                data-testid="@modal/staking/continue-button"
                            >
                                <Translation id="TR_CONTINUE" />
                            </Modal.Button>
                        </Tooltip>
                    }
                >
                    <Column gap={16}>
                        {hasComposeError && <StakePreparationError onRetry={retryCompose} />}
                        <CurrentVotingPreference account={account} />
                        <VotingPreferenceCard
                            account={account}
                            heading={<Translation id="TR_STAKING_NEW_PREFERENCE" />}
                            description={
                                <Translation
                                    id="TR_STAKING_NEW_PREFERENCE_DESCRIPTION"
                                    values={{
                                        displaySymbol: (
                                            <AssetSymbol networkSymbol={account.symbol} />
                                        ),
                                    }}
                                />
                            }
                            options={options}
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
                                headerTypographyStyle="body-sm"
                            />
                        </Card>
                    </Column>
                </Modal>
            </Form>
        </ChangeDelegateFormContext.Provider>
    );
};

type StakeChangeDelegateModalProps = {
    onCancel?: () => void;
    account: Account;
};

// The modal also opens from the earn pages, where the router keeps no selected account. The
// account it opened with is only a key to the live one: the transaction composes from the UTXOs
// the account holds now, not from a copy taken when the modal opened.
export const StakeChangeDelegateModal = ({
    onCancel,
    account: initialAccount,
}: StakeChangeDelegateModalProps) => {
    const account =
        useSelector(state => selectAccountByKey(state, initialAccount.key)) ?? initialAccount;

    return (
        <StakeChangeDelegateModalLoaded
            onCancel={onCancel}
            selectedAccount={{
                status: 'loaded',
                account,
                network: getNetwork(account.symbol),
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }}
        />
    );
};
