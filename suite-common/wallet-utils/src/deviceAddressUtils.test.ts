import TrezorConnect from '@trezor/connect';

import { getAddressForNetworkType } from './deviceAddressUtils';

jest.mock('@trezor/connect', () => ({
    __esModule: true,
    default: { cardanoGetAddress: jest.fn() },
}));

describe('getAddressForNetworkType', () => {
    it('forwards showOnTrezor to cardanoGetAddress', () => {
        getAddressForNetworkType({
            device: { path: '1' },
            networkType: 'cardano',
            path: "m/1852'/1815'/0'/0/0",
            showOnTrezor: false,
            cardano: {
                addressParameters: {
                    path: "m/1852'/1815'/0'/0/0",
                    addressType: 0,
                    stakingPath: "m/1852'/1815'/0'/2/0",
                },
                protocolMagic: 764824073,
                networkId: 1,
                derivationType: 1,
            },
        });

        expect(TrezorConnect.cardanoGetAddress).toHaveBeenCalledWith(
            expect.objectContaining({ showOnTrezor: false }),
        );
    });
});
