import { AssetSymbol } from '@suite/assets';
import { Fees } from '@suite/fees';
import { Translation } from '@suite/intl';
import { Banner, Card, Column } from '@trezor/components';

import { useTronStakeContext } from './TronStakeContext';

export const TronStakeFees = () => {
    const { account, fees, actions } = useTronStakeContext();
    const { feeInfo, composedLevels } = fees;
    const transaction = composedLevels?.normal;
    const feeEstimate =
        transaction?.type === 'error' ? transaction.estimatedTransaction : undefined;
    const displayLevels = feeEstimate ? { normal: feeEstimate } : composedLevels;
    const canRetryPreparation =
        actions.step !== 'freeze' && fees.hasError && actions.pendingTxid === null;
    const hasInsufficientFunds =
        transaction?.type === 'error' && transaction.error === 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE';

    // A page opened on a step that is already sent never held its fee, and has none to calculate.
    if (actions.pendingTxid !== null && composedLevels === undefined) {
        return null;
    }

    return (
        <>
            <Card paddingType="none">
                <Column gap={16} padding={{ vertical: 16, horizontal: 20 }}>
                    <Fees
                        account={account}
                        feeInfo={feeInfo}
                        composedLevels={displayLevels}
                        changeFeeLevel={() => {}}
                    />
                    {canRetryPreparation && (
                        <Banner
                            intent="warning"
                            data-testid="@staking/tron/preparation-error"
                            description={
                                <Translation
                                    id={
                                        fees.hasFeeEstimateError
                                            ? 'TR_EARN_YIELD_ERROR_FEE_ESTIMATION'
                                            : 'TR_STAKE_TX_PREPARATION_FAILED'
                                    }
                                />
                            }
                            rightContent={
                                <Banner.Button onClick={fees.retry}>
                                    <Translation id="TR_TRY_AGAIN" />
                                </Banner.Button>
                            }
                        />
                    )}
                </Column>
            </Card>

            {hasInsufficientFunds && actions.pendingTxid === null && (
                <Banner
                    intent="warning"
                    data-testid="@staking/tron/insufficient-funds-banner"
                    description={
                        <Translation
                            id="AMOUNT_NOT_ENOUGH_CURRENCY_FEE"
                            values={{
                                networkDisplaySymbol: (
                                    <AssetSymbol networkSymbol={account.symbol} />
                                ),
                            }}
                        />
                    }
                />
            )}
        </>
    );
};
