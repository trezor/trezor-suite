import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { selectIsRegionRestricted } from '@suite/regions';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { Context } from '@suite-common/message-system';
import { getYieldVaultContractAddress } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Banner, Column } from '@trezor/components';

import { useMessageSystemYield } from '#src/hooks/suite/useMessageSystemYield';
import { useSelector } from '#src/hooks/suite/useSelector';

import { YieldDepositForm } from './YieldDepositForm';
import { useYieldDeposit } from './useYieldDeposit';
import { YieldDepositContext } from './useYieldDepositContext';
import { EarnRegionNotice } from '../../common/EarnRegionNotice';
import { YieldDisabledBanner } from '../common/YieldDisabledBanner';

type YieldDepositProps = {
    account: Account;
    vault: YieldDtoV2;
};

export const YieldDeposit = ({ account, vault }: YieldDepositProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const yieldDepositContextValues = useYieldDeposit({ account, vault });
    const vaultContractAddress = yieldDepositContextValues
        ? getYieldVaultContractAddress(yieldDepositContextValues.vault)
        : undefined;
    const { isDisabled, content, variant } = useMessageSystemYield('deposit', {
        vaultContractAddress,
    });

    // A broadcast wrap or approval may still be pending. Hide the next deposit step once it settles.
    if (
        isRegionRestricted &&
        !yieldDepositContextValues?.pendingTransaction &&
        yieldDepositContextValues?.flow.currentStep !== 'complete'
    ) {
        const errorMessage = yieldDepositContextValues?.errorMessage;

        return (
            <Column gap={16}>
                {errorMessage && (
                    <Banner intent="warning" description={<Translation id={errorMessage} />} />
                )}
                <EarnRegionNotice />
            </Column>
        );
    }

    if (!yieldDepositContextValues) {
        return null;
    }

    // Every step — the allowance read, the approval, the deposit calldata — needs this address,
    // so without it the flow can only fail, and even the allowance retry never succeeds.
    const hasVaultTokenContract = !!yieldDepositContextValues.token.contractAddress;
    // A flow that is already signing or has broadcast keeps its form, so the pending transaction
    // and the completion stay visible after the feature is disabled remotely.
    const isFormHidden =
        !hasVaultTokenContract || (isDisabled && !yieldDepositContextValues.hasTransactionActivity);

    const { formState } = yieldDepositContextValues.methods;

    return (
        <Column gap={24}>
            {!isRegionRestricted && <ContextMessage context={Context.getEarnYield('deposit')} />}
            {isFormHidden ? (
                <YieldDisabledBanner
                    type="deposit"
                    content={isDisabled ? content : undefined}
                    variant={isDisabled ? variant : undefined}
                />
            ) : (
                <YieldDepositContext.Provider value={yieldDepositContextValues}>
                    <Form form={yieldDepositContextValues.methods} formState={formState}>
                        <YieldDepositForm />
                    </Form>
                </YieldDepositContext.Provider>
            )}
        </Column>
    );
};
