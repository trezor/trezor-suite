import type { SolanaSignTransaction } from './common';
import type { Params, Response } from '../../params';
import type { PrecomposeResultFinal } from '../bitcoin/composeTransaction';

// Describes a transaction given as to solanaSignTransaction, dated if its blockhash expires.
export declare function solanaDescribeTransaction(
    params: Params<SolanaSignTransaction>,
): Response<PrecomposeResultFinal & { createdTimestamp?: number }>;
