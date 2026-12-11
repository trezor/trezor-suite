import {
    type GetTransactionsParams,
    type StakingOperation,
    type StakingProductTransactions,
    type StakingTransaction,
} from '@suite-common/earn-staking-common';
import { getFunctionSelectorFromCalldata } from '@trezor/network-ethereum/constants';
import type { LidoDeployment } from '@trezor/network-ethereum-suite-common';
import { getOwnValue } from '@trezor/utils';

import { ETHEREUM_LIDO_OPERATIONS_BY_METHOD_ID } from './constants';
import { getStakingPositionTransactions } from '../../../utils/getStakingPositionTransactions';

type LidoTransactionsParams = GetTransactionsParams & { deployment: LidoDeployment };

const getLidoOperation = (
    { ethereumSpecific, details }: StakingTransaction,
    deployment: LidoDeployment,
): StakingOperation | undefined => {
    const target = details.vout[0]?.addresses?.[0]?.toLowerCase();
    if (target !== deployment.wstETHReferralStaker && target !== deployment.withdrawalQueue) {
        return undefined;
    }

    // The app records a pending transaction before its calldata is parsed.
    const methodId =
        ethereumSpecific?.parsedData?.methodId ??
        getFunctionSelectorFromCalldata(ethereumSpecific?.data) ??
        '';
    const operation = getOwnValue(ETHEREUM_LIDO_OPERATIONS_BY_METHOD_ID, methodId.toLowerCase());
    const contract =
        operation === 'stake' ? deployment.wstETHReferralStaker : deployment.withdrawalQueue;

    return target === contract ? operation : undefined;
};

export const getEthereumLidoLiquidProductTransactions = ({
    transactions,
    deployment,
}: LidoTransactionsParams): StakingProductTransactions =>
    getStakingPositionTransactions({
        transactions,
        getOperation: transaction => getLidoOperation(transaction, deployment),
    });
