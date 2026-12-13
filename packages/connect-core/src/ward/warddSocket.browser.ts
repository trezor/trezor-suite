// wardd listens on a unix domain socket, which no web page can open. That is by design: a page
// must not reach the local WARD service.
import type { WarddStream } from './warddSocket';

export type { WarddStream } from './warddSocket';

export const defaultWarddSocket = () => '';

export const openWarddSocket = (_socketPath: string): Promise<WarddStream> =>
    Promise.reject(new Error('wardd is reachable only from a native app, not from a web page'));
