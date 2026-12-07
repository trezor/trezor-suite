import { autocorrectAddress } from './ethereumAddressValidator';

describe('autocorrectAddress', () => {
    it('lowercases the 0X prefix of an ETH address', () => {
        expect(autocorrectAddress('eth', '0X0662CDB446FB08D2891D15351AC436181AF2D730')).toEqual({
            address: '0x0662CDB446FB08D2891D15351AC436181AF2D730',
            type: 'hexPrefix',
        });
    });

    it('returns a valid ETH address with the 0x prefix unchanged', () => {
        const address = '0x0662CDB446FB08D2891D15351AC436181AF2D730';

        expect(autocorrectAddress('eth', address)).toEqual({ address, type: 'unchanged' });
    });

    it('returns an invalid hex address with the 0X prefix unchanged', () => {
        const address = '0X0662CDB446FB08D2891D15351AC436181AF2D7';

        expect(autocorrectAddress('eth', address)).toEqual({ address, type: 'unchanged' });
    });
});
