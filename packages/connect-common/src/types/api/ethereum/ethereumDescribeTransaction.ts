import type { EthereumSignTransaction } from './common';
import type { Params, Response } from '../../params';
import type { PrecomposeResultFinal } from '../bitcoin/composeTransaction';

export declare function ethereumDescribeTransaction(
    params: Params<EthereumSignTransaction>,
): Response<PrecomposeResultFinal>;
