import { parseDashboardParams, parseEarnParams, parseStakingParams } from './routerParams';

describe('parseDashboardParams', () => {
    it('returns the modal and the network symbol for valid params', () => {
        expect(parseDashboardParams({ modal: 'send' })?.modal).toBe('send');
        expect(parseDashboardParams({ modal: 'send' })?.networkSymbol).toBeUndefined();
        expect(parseDashboardParams({ modal: 'receive', networkSymbol: 'btc' })).toEqual({
            modal: 'receive',
            networkSymbol: 'btc',
        });
    });

    it('returns undefined for malformed params without logging', () => {
        const consoleErrorSpy = jest.spyOn(console, 'error');

        expect(parseDashboardParams(undefined)).toBeUndefined();
        expect(parseDashboardParams(null)).toBeUndefined();
        expect(parseDashboardParams(true)).toBeUndefined();
        expect(parseDashboardParams('send')).toBeUndefined();
        expect(parseDashboardParams(['send'])).toBeUndefined();
        expect(parseDashboardParams({ networkSymbol: 'btc' })).toBeUndefined();

        expect(consoleErrorSpy).not.toHaveBeenCalled();

        consoleErrorSpy.mockRestore();
    });

    it('returns undefined for invalid modal values', () => {
        expect(parseDashboardParams({ modal: 'unknown' })).toBeUndefined();
        expect(parseDashboardParams({ modal: true })).toBeUndefined();
    });
});

describe('parseStakingParams', () => {
    const accountParams = { symbol: 'eth', accountIndex: 0, accountType: 'normal' };
    const productId = 'eth:eth:everstake:pooled';

    it('returns the account and the product id for valid params', () => {
        expect(parseStakingParams({ ...accountParams, productId })).toEqual({
            ...accountParams,
            productId,
        });
    });

    it('returns undefined without a product id', () => {
        expect(parseStakingParams(accountParams)).toBeUndefined();
        expect(parseStakingParams({ ...accountParams, productId: '' })).toBeUndefined();
        expect(parseStakingParams({ ...accountParams, productId: 1 })).toBeUndefined();
    });

    it('returns undefined for malformed params', () => {
        expect(parseStakingParams(undefined)).toBeUndefined();
        expect(parseStakingParams({ productId })).toBeUndefined();
        expect(
            parseStakingParams({ ...accountParams, accountType: 'unknown', productId }),
        ).toBeUndefined();
    });

    // A debug-only Solana root account stakes on Solana too.
    it('accepts every account type', () => {
        const solProductId = 'sol:sol:everstake:native';
        const params = { symbol: 'sol', accountIndex: 0, accountType: 'root' };

        expect(parseStakingParams({ ...params, productId: solProductId })).toEqual({
            ...params,
            productId: solProductId,
        });
    });

    it('returns undefined for an unknown network or an index that is no account index', () => {
        expect(
            parseStakingParams({ ...accountParams, symbol: 'unknown', productId }),
        ).toBeUndefined();
        expect(
            parseStakingParams({ ...accountParams, accountIndex: -1, productId }),
        ).toBeUndefined();
        expect(
            parseStakingParams({ ...accountParams, accountIndex: 0.5, productId }),
        ).toBeUndefined();
        expect(
            parseStakingParams({ ...accountParams, accountIndex: '0', productId }),
        ).toBeUndefined();
    });
});

describe('parseEarnParams', () => {
    const accountParams = { symbol: 'eth', accountIndex: 0, accountType: 'normal' };
    const vaultAddress = '0x1234';

    it('returns the account and the vault address for valid params', () => {
        expect(parseEarnParams({ ...accountParams, vaultAddress })).toEqual({
            ...accountParams,
            vaultAddress,
        });
        expect(parseEarnParams(accountParams)).toEqual(accountParams);
    });

    it('returns undefined for malformed params without logging', () => {
        const consoleErrorSpy = jest.spyOn(console, 'error');

        expect(parseEarnParams(undefined)).toBeUndefined();
        expect(parseEarnParams({ vaultAddress })).toBeUndefined();
        expect(parseEarnParams({ ...accountParams, accountType: 'unknown' })).toBeUndefined();
        expect(parseEarnParams({ ...accountParams, vaultAddress: 1 })).toBeUndefined();

        expect(consoleErrorSpy).not.toHaveBeenCalled();

        consoleErrorSpy.mockRestore();
    });
});
