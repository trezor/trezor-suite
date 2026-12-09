import type { JsonRpcScanParams } from '@blockaid/client/resources/evm';
import type { MessageScanParams } from '@blockaid/client/resources/solana/message';
import type { TransactionScanParams as StellarScanParams } from '@blockaid/client/resources/stellar/transaction';

import { createQueryKeys } from '@suite-common/react-query';

type TxSimulationScanParams = JsonRpcScanParams | MessageScanParams | StellarScanParams;

export const txSimulationQueryKeys = createQueryKeys('txSimulation', {
    networkScan: (params: TxSimulationScanParams | undefined) => [params],
    dappScan: (url: string | undefined) => [url],
});
