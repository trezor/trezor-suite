import {
    type GetTransactionsParams,
    type StakingOperation,
    type StakingProductTransactions,
    type StakingTransaction,
} from '@suite-common/earn-staking-common';
import { getOwnValue } from '@trezor/utils';

import { ETHEREUM_LIDO_OPERATIONS_BY_METHOD_ID } from './constants';
import { getStakingPositionTransactions } from '../../../utils/getStakingPositionTransactions';

// The method of the Lido contract tells the operation; a transfer or a call elsewhere stakes
// nothing. A pending transaction the app records itself has only the raw calldata to read it from.
const getLidoOperation = ({
    ethereumSpecific,
}: StakingTransaction): StakingOperation | undefined => {
    const methodId =
        ethereumSpecific?.parsedData?.methodId ?? ethereumSpecific?.data?.slice(0, 10) ?? '';

    return getOwnValue(ETHEREUM_LIDO_OPERATIONS_BY_METHOD_ID, methodId.toLowerCase());
};

export const getEthereumLidoLiquidProductTransactions = ({
    transactions,
}: GetTransactionsParams): StakingProductTransactions =>
    getStakingPositionTransactions({ transactions, getOperation: getLidoOperation });
