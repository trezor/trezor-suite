import type { EthereumComposeResult, EthereumComposeTransaction } from './common';
import type { Params, Response } from '../../params';

export declare function ethereumComposeTransaction(
    params: Params<EthereumComposeTransaction>,
): Response<EthereumComposeResult[]>;
