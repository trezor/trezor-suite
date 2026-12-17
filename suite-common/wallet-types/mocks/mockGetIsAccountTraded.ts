import { asGetter } from '@trezor/dependency-injection';

import { type GetIsAccountTradedDep } from '../src';

export const mockGetIsAccountTraded = (): GetIsAccountTradedDep['getIsAccountTraded'] =>
    asGetter(() => false);
