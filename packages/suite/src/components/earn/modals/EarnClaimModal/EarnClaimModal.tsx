import { useEffect } from 'react';

import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { events, injectDesktopAnalytics } from '@suite/analytics';
import { AssetSymbol } from '@suite/assets';
import { setConnectionModal, setConnectionMode, useDevice } from '@suite/device';
import { Fees } from '@suite/fees';
import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { formatStakingAmount, useStakingAccountPosition } from '@suite-common/earn-staking';
import { hasStakingPositionWarning } from '@suite-common/earn-staking-common';
import {
    selectAccountByKey,
    selectAreFeesLoading,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Banner, Card, Column, InfoItem, Modal, Paragraph, Row, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon, WarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { StakePreparationError } from '#src/components/earn/forms/StakePreparationError';
import { SolanaStakingLimitBanner } from '#src/components/suite/modals/ReduxModal/UserContextModal/SolanaStakingLimitBanner';
import { useClaimForm } from '#src/hooks/earn/useClaimForm';
import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';
import { useMessageSystemStaking } from '#src/hooks/suite/useMessageSystemStaking';
import { useSelector } from '#src/hooks/suite/useSelector';
import { CRYPTO_INPUT } from '#src/types/earn/earnFormFields';

type EarnClaimModalProps = {
    onCancel?: () => void;
    account: Account;
};

export const EarnClaimModal = ({ onCancel, account: initialAccount }: EarnClaimModalProps) => {
    // React Compiler: `watch` keeps one identity for the form's whole life, so a compiled
    // render-time read of it freezes on the first render. Remove once these reads move to
    // `useWatch` or out of render.
    'use no memo';

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const account =
        useSelector(state => selectAccountByKey(state, initialAccount.key)) ?? initialAccount;
    const deviceStatus = useEarnDeviceStatus(selectedDeviceKey);
    const { device, isLocked } = useDevice(selectedDeviceKey);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { isClaimingDisabled, claimingMessageContent } = useMessageSystemStaking(account.symbol);

    const {
        formState: { errors, isSubmitting },
        changeFeeLevel,
        feeInfo,
        composedLevels,
        selectedFee,
        hasComposeError,
        retryCompose,
        watch,
        isComposing,
        handleSubmit,
        onClaimChange,
        signTx,
        methods,
    } = useClaimForm({ account });
    const areFeesLoading = useSelector(state => selectAreFeesLoading(state, account.symbol));

    const isCardanoNetworkType = account.networkType === 'cardano';

    const hasValues = Boolean(watch(CRYPTO_INPUT));
    // used instead of formState.isValid, which is sometimes returning false even if there are no errors
    const formIsValid = Object.keys(errors).length === 0;

    // Ethereum and Solana claim the unstaked principal, Cardano its rewards.
    const { position, totals } = useStakingAccountPosition(account.key);
    const claimableAmount = formatStakingAmount({
        amount: totals.withdrawable,
        networkSymbol: account.symbol,
    });
    const rewardsAmount = formatStakingAmount({
        amount: totals.rewards,
        networkSymbol: account.symbol,
    });
    const claimAmount = isCardanoNetworkType ? rewardsAmount : claimableAmount;

    const hasClaimableStake =
        account.networkType !== 'solana' || isPositiveBalance(claimableAmount);
    const selectedPlan = composedLevels?.[selectedFee];
    const isFormInputsValid =
        isCardanoNetworkType || (formIsValid && hasValues && hasClaimableStake);

    const isDeviceConnected = device?.connected && device?.available;

    const isDisabled =
        !isFormInputsValid ||
        selectedPlan?.type !== 'final' ||
        isSubmitting ||
        (isDeviceConnected && isLocked());
    const isDiscoveryRunning = useSelector(state =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );

    // The position withholds the reward withdrawal while rewards wait without a delegated DRep.
    const isCardanoDrepDelegationRequired =
        position !== null && hasStakingPositionWarning(position, 'missing-drep');
    const isCardanoWithdrawalBalanceInsufficient =
        selectedPlan?.type === 'error' && selectedPlan.error === 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE';
    const isCardanoFeeGreaterThanRewards =
        selectedPlan?.type === 'final' &&
        new BigNumber(selectedPlan.fee).isGreaterThan(totals.rewards);
    const shouldShowCardanoWarning =
        isCardanoNetworkType &&
        (isCardanoWithdrawalBalanceInsufficient || isCardanoFeeGreaterThanRewards);
    const shouldShowCardanoClaimRewardsCard =
        isCardanoNetworkType && isPositiveBalance(rewardsAmount);

    useEffect(() => {
        onClaimChange(claimAmount);
    }, [onClaimChange, claimAmount]);

    const onClaimClick = () => {
        analytics.report({
            type: events.stakingClaimEvent.name,
            payload: {
                action: 'continue',
                deviceStatus,
                step: 'claim-form-modal',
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

    const onCancelClick = () => {
        onCancel?.();

        analytics.report({
            type: events.stakingClaimEvent.name,
            payload: {
                action: 'cancel',
                step: 'claim-form-modal',
                networkSymbol: account.symbol,
            },
        });
    };

    const { formState } = methods;

    const isLoading = isComposing || isSubmitting || isDiscoveryRunning || areFeesLoading;

    return (
        <Modal
            data-testid="@staking/claim-modal"
            heading={
                <Translation
                    id={isCardanoNetworkType ? 'TR_EARN_CLAIM_REWARDS' : 'TR_STAKE_CLAIM_TOKEN'}
                    values={{ symbol: <AssetSymbol networkSymbol={account.symbol} /> }}
                />
            }
            description={
                <Translation
                    id={
                        isCardanoNetworkType
                            ? 'TR_STAKE_CLAIM_REWARDS_DESCRIPTION'
                            : 'TR_STAKE_CLAIMED_AMOUNT_TRANSFERRED'
                    }
                    values={{
                        networkDisplaySymbol: <AssetSymbol networkSymbol={account.symbol} />,
                    }}
                />
            }
            width={600}
            onCancel={onCancelClick}
            bottomContent={
                <>
                    <Tooltip content={claimingMessageContent}>
                        <Modal.Button
                            type="submit"
                            isDisabled={isDisabled || isClaimingDisabled || !formIsValid}
                            isLoading={isLoading}
                            onClick={onClaimClick}
                            iconLeft={isClaimingDisabled ? InfoIcon : undefined}
                            data-testid="@staking/claim-modal/continue-button"
                        >
                            {isCardanoNetworkType ? (
                                <Translation id="TR_EARN_CLAIM_REWARDS" />
                            ) : (
                                <Translation id="TR_CONTINUE" />
                            )}
                        </Modal.Button>
                    </Tooltip>
                    <Modal.Button intent="neutral" priority="secondary" onClick={onCancelClick}>
                        <Translation id="TR_CANCEL" />
                    </Modal.Button>
                </>
            }
            // Disable shadow bottom to make `Fees` component fully visible
            shadowBottom={false}
        >
            <Form form={methods} formState={formState} onSubmit={onClaimClick}>
                <Column gap={16}>
                    {isCardanoNetworkType ? (
                        <>
                            {isCardanoDrepDelegationRequired && (
                                <Banner
                                    data-testid="@modal/claim/drep-delegation-banner"
                                    intent="warning"
                                    icon={WarningIcon}
                                    description={
                                        <Translation id="TR_STAKE_DREP_DELEGATION_REQUIRED" />
                                    }
                                />
                            )}
                            {shouldShowCardanoWarning && shouldShowCardanoClaimRewardsCard && (
                                <Banner
                                    data-testid="@modal/claim/fee-warning-banner"
                                    intent="warning"
                                    icon={WarningIcon}
                                    description={
                                        <Translation id="TR_EARN_REWARDS_NETWORK_FEE_WARNING" />
                                    }
                                />
                            )}

                            <Card>
                                <Column gap={16} hasDivider>
                                    {shouldShowCardanoClaimRewardsCard && (
                                        <Row justifyContent="space-between">
                                            <Column>
                                                <Paragraph typographyStyle="body-md">
                                                    <Translation id="TR_STAKE_REWARDS" />
                                                </Paragraph>
                                            </Column>
                                            <Column>
                                                <Row gap={20} justifyContent="flex-end">
                                                    <Paragraph typographyStyle="body-md-strong">
                                                        <FormattedCryptoAmount
                                                            data-testid="@modal/claim/rewards-amount"
                                                            value={rewardsAmount}
                                                            networkSymbol={account.symbol}
                                                        />
                                                    </Paragraph>
                                                </Row>
                                                <Row gap={20} justifyContent="flex-end">
                                                    <Paragraph
                                                        intent="neutral"
                                                        priority="secondary"
                                                        typographyStyle="body-sm"
                                                    >
                                                        <BaseCurrencyValue
                                                            amount={rewardsAmount}
                                                            symbol={account.symbol}
                                                            showApproximationIndicator
                                                        />
                                                    </Paragraph>
                                                </Row>
                                            </Column>
                                        </Row>
                                    )}

                                    <Fees
                                        feeInfo={feeInfo}
                                        account={account}
                                        composedLevels={composedLevels}
                                        changeFeeLevel={changeFeeLevel}
                                        label="TR_NETWORK_FEE"
                                    />
                                </Column>
                            </Card>
                        </>
                    ) : (
                        <>
                            <SolanaStakingLimitBanner
                                account={account}
                                composedLevels={composedLevels}
                                type="claim"
                            />

                            <InfoItem direction="column" label={<Translation id="AMOUNT" />}>
                                <Paragraph typographyStyle="headline-sm">
                                    <FormattedCryptoAmount
                                        data-testid="@staking/claim-modal/amount"
                                        value={claimableAmount}
                                        networkSymbol={account.symbol}
                                    />
                                </Paragraph>
                                <Paragraph
                                    typographyStyle="body-xs"
                                    intent="neutral"
                                    priority="secondary"
                                >
                                    <BaseCurrencyValue
                                        showApproximationIndicator
                                        amount={claimableAmount}
                                        symbol={account.symbol}
                                    />
                                </Paragraph>
                            </InfoItem>

                            <Fees
                                feeInfo={feeInfo}
                                account={account}
                                composedLevels={composedLevels}
                                changeFeeLevel={changeFeeLevel}
                                headerTypographyStyle="body-sm"
                            />
                        </>
                    )}

                    {hasClaimableStake && hasComposeError && (
                        <StakePreparationError onRetry={retryCompose} />
                    )}
                    {!hasClaimableStake ? (
                        <Banner
                            intent="info"
                            description={<Translation id="TR_STAKE_SOL_NOTHING_TO_CLAIM" />}
                        />
                    ) : (
                        errors[CRYPTO_INPUT] && (
                            <Banner intent="critical" description={errors[CRYPTO_INPUT]?.message} />
                        )
                    )}
                </Column>
            </Form>
        </Modal>
    );
};
