import type { EthereumDescribeTransaction } from './common';
import type { Params, Response } from '../../params';
import type { PrecomposeResultFinal } from '../bitcoin/composeTransaction';

export declare function ethereumDescribeTransaction(
    params: Params<EthereumDescribeTransaction>,
): Response<PrecomposeResultFinal>;
