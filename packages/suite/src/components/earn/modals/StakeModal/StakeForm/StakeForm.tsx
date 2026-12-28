import { Fees } from '@suite/fees';
import { Form } from '@suite/form';
import { type StakeModalFlow } from '@suite-common/suite-types/src/staking';
import { Card, Column } from '@trezor/components';

import { StakePreparationError } from '#src/components/earn/forms/StakePreparationError';
import { useStakeFormContext } from '#src/hooks/earn/useStakeForm';
import { isStakingFeeAdjustable } from '#src/utils/earn/stakingFormUtils';

import { CardanoStakeWarningBanner } from './CardanoStakeWarningBanner';
import { ConfirmStakeModal } from './ConfirmStakeModal';
import { EarnAvailableBalance } from './EarnAvailableBalance';
import { StakeInputs } from './StakeInputs';
import { StakeRegistrationDepositCard } from './StakeRegistrationDepositCard';
import { CardanoVotingPreference } from '../../shared/VotingDelegations/CardanoVotingPreference';

type StakeFormProps = {
    flow: StakeModalFlow;
};

export const StakeForm = ({ flow }: StakeFormProps) => {
    const {
        account,
        isConfirmModalOpen,
        closeConfirmModal,
        submit,
        isSubmitting,
        isComposing,
        canSubmit,
        changeFeeLevel,
        feeInfo,
        composedLevels,
        hasComposeError,
        retryPreparation,
        selectedFee,
        methods,
        votingOption,
        setVotingOption,
    } = useStakeFormContext();

    const { formattedBalance, symbol, networkType } = account;
    const isCardanoNetwork = networkType === 'cardano';

    const selectedPlan = composedLevels?.[selectedFee];
    const hasInsufficientBalance =
        account.availableBalance === '0' ||
        (selectedPlan?.type === 'error' && selectedPlan.error === 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE');
    const { formState } = methods;

    return (
        <Form form={methods} formState={formState}>
            {isConfirmModalOpen && (
                <ConfirmStakeModal
                    account={account}
                    canSubmit={canSubmit}
                    isComposing={isComposing}
                    isSubmitting={isSubmitting}
                    onConfirm={submit}
                    onCancel={closeConfirmModal}
                    flow={flow}
                />
            )}

            <Column gap={20} margin={{ bottom: 20 }}>
                {isCardanoNetwork ? (
                    <>
                        <StakeRegistrationDepositCard account={account} />

                        <CardanoVotingPreference
                            account={account}
                            value={votingOption}
                            onChange={setVotingOption}
                        />
                    </>
                ) : (
                    <>
                        <EarnAvailableBalance formattedBalance={formattedBalance} symbol={symbol} />
                        <StakeInputs />
                    </>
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

                {hasComposeError && !(isCardanoNetwork && hasInsufficientBalance) && (
                    <StakePreparationError onRetry={retryPreparation} />
                )}

                {isCardanoNetwork && hasInsufficientBalance && (
                    <CardanoStakeWarningBanner account={account} />
                )}
            </Column>
        </Form>
    );
};
