import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import { Banner, Card, Column, Divider } from '@trezor/components';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';

import { useTronStakeContext } from '../TronStakeContext';
import { TronStakeFees } from '../TronStakeFees';
import { TronStakePendingTransaction } from '../TronStakePendingTransaction';
import { TronFreezeAmount } from './TronFreezeAmount';
import { TronFreezeResourceSelect } from './TronFreezeResourceSelect';
import { TronFreezeSubmitButton } from './TronFreezeSubmitButton';

export const TronFreezeStep = () => {
    const { form, actions } = useTronStakeContext();
    const { error } = actions;

    const { isDisabled: isStakingDisabled, message: stakingMessageContent } =
        useStakingOperationSwitch(actions.productId, 'stake');

    const { formState } = form.methods;

    return (
        <Form form={form.methods} formState={formState}>
            <Column gap={16}>
                {isStakingDisabled && (
                    <Banner intent="warning" description={stakingMessageContent} />
                )}

                <Card paddingType="none">
                    <Column gap={16} padding={{ vertical: 16, horizontal: 20 }}>
                        <TronFreezeAmount />
                        <Divider margin={{ top: 0, bottom: 0 }} />
                        <TronFreezeResourceSelect />
                    </Column>
                </Card>

                <TronStakeFees />

                {error && (
                    <Banner
                        intent="warning"
                        description={<Translation id="TR_EARN_TRON_SUBMIT_ERROR" />}
                        data-testid="@staking/tron-freeze/submit-error"
                    />
                )}

                <TronFreezeSubmitButton />

                <TronStakePendingTransaction />
            </Column>
        </Form>
    );
};
