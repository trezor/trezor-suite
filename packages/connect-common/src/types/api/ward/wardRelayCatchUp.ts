import type { WardRelayParams } from './wardRelay';
import type { Params, Response } from '../../params';

export declare function wardRelayCatchUp(
    params: Params<WardRelayParams>,
): Response<Record<string, unknown>>;
