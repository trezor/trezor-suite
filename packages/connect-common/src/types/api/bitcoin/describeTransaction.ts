import type { SignTransaction } from './common';
import type { PrecomposeResultFinal } from './composeTransaction';
import type { Params, Response } from '../../params';

// Describes a transaction given as to signTransaction.
export declare function describeTransaction(
    params: Params<SignTransaction>,
): Response<PrecomposeResultFinal>;
