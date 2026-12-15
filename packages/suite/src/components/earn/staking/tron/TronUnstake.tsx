import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { type Account } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { TronStakeContext } from './TronStakeContext';
import { TronStakeComplete } from './complete/TronStakeComplete';
import { TronUnstakeSummaryCard } from './complete/TronUnstakeSummaryCard';
import { useTronStakeFlow } from './hooks/useTronStakeFlow';
import { TronUnstakeForm } from './unstake/TronUnstakeForm';

interface TronUnstakeProps {
    account: Account;
    deviceKey: DeviceKey | undefined;
}

export const TronUnstake = ({ account, deviceKey }: TronUnstakeProps) => {
    const context = useTronStakeFlow({ account, deviceKey, flow: 'unstake' });
    const { step } = context.actions;

    return (
        <TronStakeContext.Provider value={context}>
            <Column alignItems="center">
                <Column gap={24} width="100%" maxWidth={500}>
                    {step === 'complete' ? (
                        <TronStakeComplete
                            account={account}
                            deviceKey={deviceKey}
                            flow="unstake"
                            productId={context.actions.productId}
                            heading={<Translation id="TR_EARN_TRON_UNSTAKE_COMPLETE" />}
                            description={
                                <Translation
                                    id="TR_EARN_TRON_UNSTAKE_DESCRIPTION"
                                    values={{
                                        displaySymbol: (
                                            <AssetSymbol networkSymbol={account.symbol} />
                                        ),
                                    }}
                                />
                            }
                        >
                            <TronUnstakeSummaryCard />
                        </TronStakeComplete>
                    ) : (
                        <TronUnstakeForm />
                    )}
                </Column>
            </Column>
        </TronStakeContext.Provider>
    );
};
