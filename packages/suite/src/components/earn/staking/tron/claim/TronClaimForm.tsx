import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import { Banner, Column, Text } from '@trezor/components';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';

import { useTronStakeContext } from '../TronStakeContext';
import { TronStakeFees } from '../TronStakeFees';
import { TronStakePendingTransaction } from '../TronStakePendingTransaction';
import { TronClaimAmount } from './TronClaimAmount';
import { TronClaimSubmitButton } from './TronClaimSubmitButton';

export const TronClaimForm = () => {
    const { form, actions } = useTronStakeContext();
    const { error } = actions;

    const { isDisabled: isClaimingDisabled, message: claimingMessageContent } =
        useStakingOperationSwitch(actions.productId, 'claim');

    const { formState } = form.methods;

    return (
        <Form form={form.methods} formState={formState}>
            <Column gap={16}>
                <Text typographyStyle="headline-md" data-testid="@staking/tron-claim/title">
                    <Translation id="TR_EARN_TRON_CLAIM_TITLE" />
                </Text>

                {isClaimingDisabled && (
                    <Banner intent="warning" description={claimingMessageContent} />
                )}

                <TronClaimAmount />

                <TronStakeFees />

                {error && (
                    <Banner
                        intent="warning"
                        description={<Translation id="TR_EARN_TRON_SUBMIT_ERROR" />}
                        data-testid="@staking/tron-claim/submit-error"
                    />
                )}

                <TronClaimSubmitButton />

                <TronStakePendingTransaction />
            </Column>
        </Form>
    );
};
