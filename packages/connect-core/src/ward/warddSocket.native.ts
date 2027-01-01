import type { WarddStream } from './warddSocket';

export type { WarddStream } from './warddSocket';

export const defaultWarddSocket = () => '';

export const openWarddSocket = (_socketPath: string): Promise<WarddStream> =>
    Promise.reject(new Error('wardd is not available on mobile'));
