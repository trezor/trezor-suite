import { TrezorBlockchain } from '@trezor/blockchain-core';

import { createCliCompositionRoot } from './createCliCompositionRoot';

const logger = console;
const { cliApp } = createCliCompositionRoot({
    getTrezorBlockchain: () => TrezorBlockchain,
    getTrezorConnect: () => {
        throw new Error('Connect is not available in CLI.');
    },
    getIsAddressChunkified: () => false,
    getBitcoinAmountUnit: () => {
        throw new Error('Bitcoin amount unit is not available in CLI.');
    },
    getConsensusBranchId: () => undefined,
    getAccountTransactions: () => [],
    getBlockchainUrl: () => undefined,
    storeResolvedEthereumNonce: () => {},
    getDefinitionsChannel: () => undefined,
    fetch,
    logger,
});

cliApp(process.argv.slice(2))
    .then(exitCode => {
        process.exitCode = exitCode;
    })
    .catch(error => {
        logger.error(error);
        process.exitCode = 1;
    });
