import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { type Account } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { TronStakeContext } from './TronStakeContext';
import { TronStakeComplete } from './complete/TronStakeComplete';
import { TronWithdrawSummaryCard } from './complete/TronWithdrawSummaryCard';
import { useTronStakeFlow } from './hooks/useTronStakeFlow';
import { TronWithdrawForm } from './withdraw/TronWithdrawForm';

interface TronWithdrawProps {
    account: Account;
    deviceKey: DeviceKey | undefined;
}

export const TronWithdraw = ({ account, deviceKey }: TronWithdrawProps) => {
    const context = useTronStakeFlow({ account, deviceKey, flow: 'withdraw' });
    const { step } = context.actions;

    return (
        <TronStakeContext.Provider value={context}>
            <Column alignItems="center">
                <Column gap={24} width="100%" maxWidth={500}>
                    {step === 'complete' ? (
                        <TronStakeComplete
                            account={account}
                            deviceKey={deviceKey}
                            flow="withdraw"
                            productId={context.actions.productId}
                            heading={<Translation id="TR_EARN_TRON_WITHDRAW_COMPLETE" />}
                            description={<Translation id="TR_EARN_TRON_WITHDRAW_DESCRIPTION" />}
                        >
                            <TronWithdrawSummaryCard />
                        </TronStakeComplete>
                    ) : (
                        <TronWithdrawForm />
                    )}
                </Column>
            </Column>
        </TronStakeContext.Provider>
    );
};
