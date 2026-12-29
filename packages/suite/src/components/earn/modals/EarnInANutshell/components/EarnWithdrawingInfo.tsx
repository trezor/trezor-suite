import React from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { useNetworkStakingPeriods } from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { StepList } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnInfoRow, getEarnInfoRowDaysContent } from './EarnInfoRow';
import { EarnTransactionRow } from './EarnTransactionRow';

interface EarnWithdrawingInfoProps {
    account: Account;
}

interface EarnWithdrawingRowsProps {
    networkSymbol: NetworkSymbol;
    exitPeriodDays: number | null;
}

const EthereumWithdrawingRows = ({ networkSymbol, exitPeriodDays }: EarnWithdrawingRowsProps) => (
    <>
        <EarnTransactionRow />
        <EarnInfoRow
            heading={<Translation id="TR_EARN_STAKING_DEACTIVATION" />}
            subheading={
                <Translation
                    id="TR_EARN_STAKING_WAIT_FOR_DEACTIVATION"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            content={getEarnInfoRowDaysContent(exitPeriodDays, 'TR_EARN_APPROXIMATE_DAYS')}
        />
        <EarnTransactionRow
            heading={
                <Translation
                    id="TR_EARN_STAKING_CLAIM_UNSTAKED"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            subheading={
                <Translation
                    id="TR_EARN_STAKING_YOUR_UNSTAKED_FUNDS"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
        />
        <EarnInfoRow
            heading={
                <Translation
                    id="TR_EARN_TIMELINE_RECEIVE_IN_ACCOUNT"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
        />
    </>
);

const SolanaWithdrawingRows = ({ networkSymbol, exitPeriodDays }: EarnWithdrawingRowsProps) => (
    <>
        <EarnTransactionRow />
        <EarnInfoRow
            heading={<Translation id="TR_EARN_STAKING_DEACTIVATION" />}
            subheading={
                <Translation
                    id="TR_EARN_STAKING_WAIT_FOR_DEACTIVATION"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            content={getEarnInfoRowDaysContent(exitPeriodDays, 'TR_EARN_APPROXIMATE_DAYS')}
        />
        <EarnTransactionRow
            heading={
                <Translation
                    id="TR_EARN_STAKING_CLAIM_UNSTAKED"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            subheading={
                <Translation
                    id="TR_EARN_STAKING_YOUR_UNSTAKED_FUNDS"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
        />
        <EarnInfoRow
            heading={
                <Translation
                    id="TR_EARN_TIMELINE_RECEIVE_IN_ACCOUNT"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
        />
    </>
);

const CardanoWithdrawingRows = ({ networkSymbol }: EarnWithdrawingRowsProps) => (
    <>
        <EarnTransactionRow />
        <EarnInfoRow
            heading={<Translation id="TR_EARN_STAKING_ADA_RECEIVE_DEPOSIT_IN_ACCOUNT" />}
            subheading={
                <Translation
                    id="TR_EARN_STAKING_ADA_YOUR_DEPOSIT_IS_RETURNED"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            content={{ text: <Translation id="TR_EARN_INSTANTLY" /> }}
        />
    </>
);

export const EarnWithdrawingInfo = ({ account }: EarnWithdrawingInfoProps) => {
    const { exitPeriodDays } = useNetworkStakingPeriods(account.symbol);

    const rowsProps: EarnWithdrawingRowsProps = {
        networkSymbol: account.symbol,
        exitPeriodDays,
    };

    const content = (() => {
        switch (account.networkType) {
            case 'ethereum':
                return <EthereumWithdrawingRows {...rowsProps} />;
            case 'solana':
                return <SolanaWithdrawingRows {...rowsProps} />;
            case 'cardano':
                return <CardanoWithdrawingRows {...rowsProps} />;
            default:
                return null;
        }
    })();

    if (!content) return null;

    return (
        <StepList bulletGap={12} gap={16} bulletSize="small" titleGap={4}>
            {content}
        </StepList>
    );
};
