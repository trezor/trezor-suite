import { ensureRouterPath, getAppWithParams, routerReducer } from '@suite/router';
import { deviceInitialState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';

import { selectStakingRouteAccount } from './useStakingRouteAccount';

const trx = asNetworkSymbol('trx');
const otherNetwork = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const hidden = mockWalletAccount({ symbol: trx, index: 0, visible: false });
const first = mockWalletAccount({ symbol: trx, index: 1 });
const second = mockWalletAccount({ symbol: trx, index: 2 });
const selectedDevice = mockSuiteDevice({ state: { staticSessionId: first.deviceState } });

const resolve = (pathname: string, hash = '') => {
    const location = ensureRouterPath({ pathname, hash });

    return selectStakingRouteAccount({
        router: {
            ...routerReducer(undefined, { type: '@@init' }),
            ...getAppWithParams(location),
            ...location,
        },
        device: { ...deviceInitialState, selectedDevice },
        wallet: { accounts: [otherNetwork, hidden, first, second] },
    });
};

describe('staking route account', () => {
    it('defaults only the dashboard to the first visible account of the product network', () => {
        expect(resolve('/earn/staking/trx')).toBe(first);
        expect(resolve('/earn/staking/trx/stake')).toBeUndefined();
    });

    it('honors an explicit account without falling back when it is missing or incompatible', () => {
        expect(resolve('/earn/staking/trx/stake', '#/trx/2/normal')).toBe(second);
        expect(resolve('/earn/staking/trx', '#/trx/3/normal')).toBeUndefined();
        expect(resolve('/earn/staking/trx', '#/eth/0/normal')).toBeUndefined();
        expect(resolve('/earn/staking/trx', '#/trx/bad/normal')).toBeUndefined();
    });
});
