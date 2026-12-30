import { useEffect, useState } from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    type SolanaStakingLimit,
    estimateSolanaStakingLimit,
    getOutputTxAmount,
    getSolanaDeactivatedAccountCount,
    getSolanaUnstakeLimit,
    selectBlockchainUrlBySymbol,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { getSuiteVersion } from '@trezor/env-utils';
import { type PrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT } from '@trezor/network-solana/constants';

import { useSelector } from '#src/hooks/suite/useSelector';

interface SolanaStakingLimitBannerProps {
    account: Account;
    composedLevels?: PrecomposedLevels;
    type: 'claim' | 'unstake';
    requestedAmount?: string | null;
}

const NO_LIMIT: SolanaStakingLimit = { isLimitExceeded: false, estimatedAmount: '0' };

export const SolanaStakingLimitBanner = ({
    account,
    composedLevels,
    type,
    requestedAmount = null,
}: SolanaStakingLimitBannerProps) => {
    const blockchainUrl = useSelector(state => selectBlockchainUrlBySymbol(state, account.symbol));

    const [claimLimit, setClaimLimit] = useState<SolanaStakingLimit>(NO_LIMIT);

    useEffect(() => {
        if (account.networkType !== 'solana' || type !== 'claim') {
            return;
        }

        const outputTxAmount = getOutputTxAmount(composedLevels);
        if (!outputTxAmount || !blockchainUrl) return;

        let isActive = true;

        estimateSolanaStakingLimit({
            descriptor: account.descriptor,
            deactivatedAccountCount: getSolanaDeactivatedAccountCount(account),
            blockchainUrl,
            userAgent: `Trezor Suite ${getSuiteVersion()}`,
            type,
            outputAmount: outputTxAmount.toString(),
        })
            .then(resolved => {
                if (isActive) {
                    setClaimLimit(resolved);
                }
            })
            .catch(() => {
                if (isActive) {
                    setClaimLimit(NO_LIMIT);
                }
            });

        return () => {
            isActive = false;
        };
    }, [account, composedLevels, blockchainUrl, type]);

    const limit =
        type === 'claim' ? claimLimit : getSolanaUnstakeLimit({ requestedAmount, composedLevels });

    if (account.networkType !== 'solana' || !limit?.isLimitExceeded) return null;

    return (
        <Banner
            intent="info"
            description={
                <Translation
                    id={
                        type === 'claim'
                            ? 'TR_STAKE_CAN_CLAIM_FROM_ACCOUNTS'
                            : 'TR_STAKE_CAN_UNSTAKE_FROM_ACCOUNTS'
                    }
                    values={{
                        limit: MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT,
                        amount: formatNetworkAmount(limit.estimatedAmount, account.symbol),
                        symbol: <AssetSymbol networkSymbol={account.symbol} />,
                    }}
                />
            }
        />
    );
};
