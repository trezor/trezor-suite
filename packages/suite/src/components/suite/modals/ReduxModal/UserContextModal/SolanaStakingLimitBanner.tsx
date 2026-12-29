import { useEffect, useState } from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    type SolanaStakingLimit,
    estimateSolanaStakingLimit,
    getOutputTxAmount,
    getSolanaDeactivatedAccountCount,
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
}

const NO_LIMIT: SolanaStakingLimit = { isLimitExceeded: false, estimatedAmount: '0' };

export const SolanaStakingLimitBanner = ({
    account,
    composedLevels,
    type,
}: SolanaStakingLimitBannerProps) => {
    const blockchainUrl = useSelector(state => selectBlockchainUrlBySymbol(state, account.symbol));

    const [limit, setLimit] = useState<SolanaStakingLimit>(NO_LIMIT);

    useEffect(() => {
        if (account.networkType !== 'solana') {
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
                    setLimit(resolved);
                }
            })
            .catch(() => {
                if (isActive) {
                    setLimit(NO_LIMIT);
                }
            });

        return () => {
            isActive = false;
        };
    }, [account, composedLevels, blockchainUrl, type]);

    if (!limit.isLimitExceeded) return null;

    return (
        <Banner
            intent="info"
            description={
                <Translation
                    id={
                        type === 'claim'
                            ? 'TR_EARN_STAKING_SOL_CAN_CLAIM_FROM_ACCOUNTS'
                            : 'TR_EARN_STAKING_SOL_CAN_UNSTAKE_FROM_ACCOUNTS'
                    }
                    values={{
                        limit: MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT,
                        amount: formatNetworkAmount(limit.estimatedAmount, account.symbol),
                        displaySymbol: <AssetSymbol networkSymbol={account.symbol} />,
                    }}
                />
            }
        />
    );
};
