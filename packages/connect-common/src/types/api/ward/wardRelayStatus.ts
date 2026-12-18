import type { WardRelayParams } from './wardRelay';
import type { Params, Response } from '../../params';

export declare function wardRelayStatus(
    params: Params<WardRelayParams>,
): Response<Record<string, unknown>>;
