import React from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { useNetworkStakingPeriods } from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { StepList } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnInfoRow, getEarnInfoRowDaysContent } from './EarnInfoRow';

interface EarnWithdrawingInfoProps {
    account: Account;
}

interface EarnWithdrawingRowsProps {
    networkSymbol: NetworkSymbol;
    exitPeriodDays: number | null;
}

const WithdrawingSignRow = () => (
    <EarnInfoRow
        heading={<Translation id="TR_EARN_SIGN_TRANSACTION" />}
        content={{ text: <Translation id="TR_TRADING_NETWORK_FEE" />, isBadge: true }}
    />
);

const EthereumWithdrawingRows = ({ networkSymbol, exitPeriodDays }: EarnWithdrawingRowsProps) => (
    <>
        <WithdrawingSignRow />
        <EarnInfoRow
            heading={<Translation id="TR_EARN_STAKING_DEACTIVATION" />}
            subheading={
                <Translation
                    id="TR_EARN_STAKING_WAIT_FOR_DEACTIVATION"
                    values={{ networkDisplaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            content={getEarnInfoRowDaysContent(exitPeriodDays, 'TR_EARN_APPROXIMATE_DAYS')}
        />
        <EarnInfoRow
            heading={
                <Translation
                    id="TR_EARN_CLAIM_UNSTAKED"
                    values={{ networkDisplaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            subheading={
                <Translation
                    id="TR_EARN_YOUR_UNSTAKED_FUNDS"
                    values={{ networkDisplaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            content={{ text: <Translation id="TR_TRADING_NETWORK_FEE" />, isBadge: true }}
        />
        <EarnInfoRow
            heading={
                <Translation
                    id="TR_EARN_TIMELINE_RECEIVE_IN_ACCOUNT"
                    values={{ symbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
        />
    </>
);

const SolanaWithdrawingRows = ({ networkSymbol, exitPeriodDays }: EarnWithdrawingRowsProps) => (
    <>
        <WithdrawingSignRow />
        <EarnInfoRow
            heading={<Translation id="TR_EARN_STAKING_DEACTIVATION" />}
            subheading={
                <Translation
                    id="TR_EARN_STAKING_WAIT_FOR_DEACTIVATION"
                    values={{ networkDisplaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            content={getEarnInfoRowDaysContent(exitPeriodDays, 'TR_EARN_APPROXIMATE_DAYS')}
        />
        <EarnInfoRow
            heading={
                <Translation
                    id="TR_EARN_CLAIM_UNSTAKED"
                    values={{ networkDisplaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            subheading={
                <Translation
                    id="TR_EARN_YOUR_UNSTAKED_FUNDS"
                    values={{ networkDisplaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
            content={{ text: <Translation id="TR_TRADING_NETWORK_FEE" />, isBadge: true }}
        />
        <EarnInfoRow
            heading={
                <Translation
                    id="TR_EARN_TIMELINE_RECEIVE_IN_ACCOUNT"
                    values={{ symbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
                />
            }
        />
    </>
);

const CardanoWithdrawingRows = ({ networkSymbol }: EarnWithdrawingRowsProps) => (
    <>
        <WithdrawingSignRow />
        <EarnInfoRow
            heading={<Translation id="TR_EARN_RECEIVE_DEPOSIT_IN_ACCOUNT" />}
            subheading={
                <Translation
                    id="TR_EARN_YOUR_DEPOSIT_IS_RETURNED"
                    values={{ networkDisplaySymbol: <AssetSymbol networkSymbol={networkSymbol} /> }}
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
