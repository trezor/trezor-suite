import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { Context } from '@suite-common/message-system';
import { getYieldVaultContractAddress } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { useMessageSystemYield } from '#src/hooks/suite/useMessageSystemYield';

import { YieldDepositForm } from './YieldDepositForm';
import { useYieldDeposit } from './useYieldDeposit';
import { YieldDepositContext } from './useYieldDepositContext';
import { YieldDisabledBanner } from '../common/YieldDisabledBanner';

type YieldDepositProps = {
    account: Account;
    vault: YieldDtoV2;
};

export const YieldDeposit = ({ account, vault }: YieldDepositProps) => {
    const yieldDepositContextValues = useYieldDeposit({ account, vault });
    const vaultContractAddress = yieldDepositContextValues
        ? getYieldVaultContractAddress(yieldDepositContextValues.vault)
        : undefined;
    const { isDisabled, content, variant } = useMessageSystemYield('deposit', {
        vaultContractAddress,
    });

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

    if (
        yieldDepositContextValues.isDepositPaused &&
        !yieldDepositContextValues.hasTransactionActivity &&
        !isDisabled
    ) {
        return (
            <YieldDisabledBanner
                type="deposit"
                content={<Translation id="TR_EARN_YIELD_DEPOSITS_PAUSED" />}
                variant="info"
            />
        );
    }

    const { formState } = yieldDepositContextValues.methods;

    return (
        <Column gap={24}>
            <ContextMessage context={Context.getEarnYield('deposit')} />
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
