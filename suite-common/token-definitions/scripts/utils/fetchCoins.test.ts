import { blockfrostUtils } from '@trezor/blockchain-link-utils';
import { err, ok } from '@trezor/type-utils';

import { resolveSorobanContracts } from './sorobanContracts';
import { TokenStructureType } from '../../src/tokenDefinitionsTypes';
import type { CoinData } from '../schemas';

jest.mock('@trezor/blockchain-link-utils', () => ({
    ...jest.requireActual('@trezor/blockchain-link-utils'),
    blockfrostUtils: {
        ...jest.requireActual('@trezor/blockchain-link-utils').blockfrostUtils,
        parseAsset: jest.fn(
            jest.requireActual('@trezor/blockchain-link-utils').blockfrostUtils.parseAsset,
        ),
    },
}));

jest.mock('./sorobanContracts', () => ({ resolveSorobanContracts: jest.fn() }));

const resolveSorobanContractsMock = jest.mocked(resolveSorobanContracts);

const fetchMock = jest.fn();
global.fetch = fetchMock as unknown as typeof fetch;

// The API clients capture `globalThis.fetch` when the module under test is first evaluated, so the
// mock above has to be installed before that happens — hence the require instead of a top-level
// import, which would be hoisted above the assignment.
const { buildCoinDataForPlatform, createContractAddressResolver, fetchAllCoins } =
    require('./fetchCoins') as typeof import('./fetchCoins');

// Keys one coin's address the way a run does, with no other coins to resolve alongside it.
const getContractAddress = async (assetPlatformId: string, platforms: CoinData['platforms']) =>
    (await createContractAddressResolver([], assetPlatformId))(platforms);

// up-fetch hands `fetch` a Request instance rather than a URL string.
const requestedUrls = () =>
    fetchMock.mock.calls.map(([request]) => String((request as Request).url));

describe(createContractAddressResolver.name, () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('Cardano platform', () => {
        it('should return policy ID for valid Cardano asset', async () => {
            const platforms = {
                cardano: 'valid_cardano_asset_string',
            };

            const mockParseAsset = blockfrostUtils.parseAsset as jest.Mock;
            mockParseAsset.mockReturnValue({ policyId: 'mock_policy_id' } as any);

            const result = await getContractAddress('cardano', platforms);

            expect(result).toEqual(ok('mock_policy_id'));
            expect(mockParseAsset).toHaveBeenCalledWith('valid_cardano_asset_string');
        });
    });

    describe('Stellar platform', () => {
        beforeEach(() => {
            resolveSorobanContractsMock.mockReset().mockResolvedValue(new Map());
        });

        // Reading the identifiers is covered in `@trezor/network-stellar`; this checks the keying.
        it.each([
            [
                'the colon form',
                'USDC:GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
                'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
            ],
            [
                'an asset type suffix',
                'BLND-GDJEHTBE6ZHUXSWFI642DCGLUOECLHPF3KSXHPXTSTJ7E3JF6MQ5EZYY-1',
                'BLND-GDJEHTBE6ZHUXSWFI642DCGLUOECLHPF3KSXHPXTSTJ7E3JF6MQ5EZYY',
            ],
        ])('should key a classic asset listed in %s as CODE-ISSUER', async (_, listed, key) => {
            expect(await getContractAddress('stellar', { stellar: listed })).toEqual(ok(key));
        });

        it('should reject an address that is neither a classic asset nor a contract', async () => {
            const platforms = { stellar: 'INVALID_FORMAT' };

            expect(await getContractAddress('stellar', platforms)).toEqual(
                err({ type: 'UNSUPPORTED_ADDRESS_FORMAT', address: platforms.stellar }),
            );
        });

        describe('Soroban contract', () => {
            const sorobanAddress = 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75';
            const usdc = 'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';

            it('should key a contract by what it was resolved to', async () => {
                resolveSorobanContractsMock.mockResolvedValue(
                    new Map([[sorobanAddress, ok(usdc)]]),
                );

                expect(await getContractAddress('stellar', { stellar: sorobanAddress })).toEqual(
                    ok(usdc),
                );
            });

            // A contract nobody looked up must fail the build, never be dropped as nonexistent.
            it('should report a contract that was not resolved as a failed lookup', async () => {
                expect(
                    await getContractAddress('stellar', { stellar: sorobanAddress }),
                ).toMatchObject(err({ type: 'LOOKUP_FAILED' }));
            });

            it('should reject a contract address with a broken checksum', async () => {
                const malformed = `${sorobanAddress.slice(0, -1)}A`;

                expect(await getContractAddress('stellar', { stellar: malformed })).toEqual(
                    err({ type: 'UNSUPPORTED_ADDRESS_FORMAT', address: malformed }),
                );
            });
        });
    });

    describe('Other platforms', () => {
        it('should return address as-is for other platforms', async () => {
            const platforms = {
                ethereum: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
            };
            expect(await getContractAddress('ethereum', platforms)).toEqual(
                ok('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48'),
            );
        });

        it('should return address as-is for binance-smart-chain', async () => {
            const platforms = {
                'binance-smart-chain': '0x55d398326f99059ff775485246999027b3197955',
            };
            expect(await getContractAddress('binance-smart-chain', platforms)).toEqual(
                ok('0x55d398326f99059ff775485246999027b3197955'),
            );
        });
    });

    describe('Edge cases', () => {
        it('should report a coin that is not on the platform', async () => {
            const platforms = {
                ethereum: '0x1234567890abcdef',
            };
            expect(await getContractAddress('polygon', platforms)).toEqual(
                err({ type: 'NOT_ON_PLATFORM' }),
            );
        });

        it('should report a coin with no platforms at all', async () => {
            const platforms = {};
            expect(await getContractAddress('ethereum', platforms)).toEqual(
                err({ type: 'NOT_ON_PLATFORM' }),
            );
        });

        it('should report an empty address as not on the platform', async () => {
            const platforms = {
                ethereum: '',
            };
            expect(await getContractAddress('ethereum', platforms)).toEqual(
                err({ type: 'NOT_ON_PLATFORM' }),
            );
        });
    });
});

describe('fetchAllCoins', () => {
    const originalApiKey = process.env.COINGECKO_API_KEY;

    beforeEach(() => {
        fetchMock.mockReset();
        jest.spyOn(console, 'log').mockImplementation(() => undefined);
        process.env.COINGECKO_API_KEY = 'test-api-key';
    });

    afterEach(() => {
        jest.restoreAllMocks();
        if (originalApiKey === undefined) {
            delete process.env.COINGECKO_API_KEY;
        } else {
            process.env.COINGECKO_API_KEY = originalApiKey;
        }
    });

    it('should ask CoinGecko for the platforms and keep only the contracts it filled in', async () => {
        fetchMock.mockResolvedValue(
            new Response(
                JSON.stringify([
                    {
                        id: 'usd-coin',
                        symbol: 'usdc',
                        name: 'USDC',
                        platforms: {
                            stellar:
                                'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
                            ethereum: '',
                            solana: null,
                        },
                    },
                ]),
                { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
        );

        expect(await fetchAllCoins()).toEqual([
            {
                id: 'usd-coin',
                symbol: 'usdc',
                name: 'USDC',
                platforms: {
                    stellar: 'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
                },
            },
        ]);
        expect(requestedUrls()).toEqual([
            'https://pro-api.coingecko.com/api/v3/coins/list?include_platform=true',
        ]);
        expect((fetchMock.mock.calls[0][0] as Request).headers.get('x-cg-pro-api-key')).toBe(
            'test-api-key',
        );
    });

    it('should fail without sending a request when COINGECKO_API_KEY is not set', async () => {
        delete process.env.COINGECKO_API_KEY;

        await expect(fetchAllCoins()).rejects.toThrow('COINGECKO_API_KEY is not set');
        expect(fetchMock).not.toHaveBeenCalled();
    });
});

describe(buildCoinDataForPlatform.name, () => {
    const usdc = 'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
    const issuer = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
    const homeDomain = 'centre.io';
    const coin = { id: 'usd-coin', symbol: 'usdc', name: 'USDC', platforms: { stellar: usdc } };

    const mockStellarServices = (stellarToml: string) => {
        fetchMock.mockImplementation((request: Request) => {
            if (request.url === `https://horizon.stellar.org/accounts/${issuer}`) {
                return Promise.resolve(
                    new Response(JSON.stringify({ home_domain: homeDomain }), {
                        status: 200,
                        headers: { 'Content-Type': 'application/json' },
                    }),
                );
            }
            if (request.url === `https://${homeDomain}/.well-known/stellar.toml`) {
                return Promise.resolve(new Response(stellarToml, { status: 200 }));
            }

            return Promise.resolve(new Response('Not Found', { status: 404 }));
        });
    };

    beforeEach(() => {
        fetchMock.mockReset();
        resolveSorobanContractsMock.mockReset().mockResolvedValue(new Map());
    });

    // TOML allows 64-bit integers, so an issuer may publish a supply that a JavaScript number
    // cannot hold exactly; that must not make the whole file unreadable.
    it('should verify the home domain when stellar.toml has an integer beyond the safe range', async () => {
        mockStellarServices(
            [
                '[[CURRENCIES]]',
                'code = "USDC"',
                `issuer = "${issuer}"`,
                'max_number = 100000000000000000',
            ].join('\n'),
        );

        const result = await buildCoinDataForPlatform(
            [coin],
            'stellar',
            TokenStructureType.ADVANCED,
        );

        expect(result).toEqual({
            data: { [usdc]: { symbol: 'usdc', name: 'USDC', home_domain: homeDomain } },
            failedLookups: [],
            uncheckedEnrichments: [],
        });
    });

    describe('Soroban contracts', () => {
        const sorobanAddress = 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75';
        const contractCoin = {
            id: 'usdc-soroban',
            symbol: 'usdc',
            name: 'USDC',
            platforms: { stellar: sorobanAddress },
        };

        it('should resolve every listed contract in one batch, before walking the coins', async () => {
            resolveSorobanContractsMock.mockResolvedValue(new Map([[sorobanAddress, ok(usdc)]]));

            const result = await buildCoinDataForPlatform(
                [coin, contractCoin, { ...contractCoin, id: 'usdc-soroban-duplicate' }],
                'stellar',
                TokenStructureType.SIMPLE,
            );

            expect(resolveSorobanContractsMock).toHaveBeenCalledTimes(1);
            expect(resolveSorobanContractsMock).toHaveBeenCalledWith([
                sorobanAddress,
                sorobanAddress,
            ]);
            expect(result.data).toEqual(new Set([usdc]));
        });

        it('should report a contract the node could not resolve as a failed lookup', async () => {
            resolveSorobanContractsMock.mockResolvedValue(
                new Map([[sorobanAddress, err({ type: 'LOOKUP_FAILED', reason: 'timeout' })]]),
            );

            const result = await buildCoinDataForPlatform(
                [contractCoin],
                'stellar',
                TokenStructureType.SIMPLE,
            );

            expect(result.failedLookups).toEqual([{ coinId: contractCoin.id, reason: 'timeout' }]);
        });
    });
});
