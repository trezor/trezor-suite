import type { StellarContractAsset, StellarRpcServer } from '@trezor/network-stellar/types';
import { err, ok } from '@trezor/type-utils';

import { REQUEST_RETRIES, REQUEST_TIMEOUT_MS, STELLAR_RPC_URL } from '../constants';
import { type SorobanContractResolution, resolveSorobanContracts } from './sorobanContracts';

const mockGetStellarRpcServer = jest.fn();
const mockReadContractAssets = jest.fn();

jest.mock('@trezor/network-stellar/runtime', () => {
    const loadRuntime = jest.requireActual('@trezor/network-stellar/runtime').default;

    return {
        __esModule: true,
        default: async () => ({
            ...(await loadRuntime()),
            getStellarRpcServer: mockGetStellarRpcServer,
            readContractAssets: mockReadContractAssets,
        }),
    };
});

const server = {} as StellarRpcServer;

const CONTRACT = 'CBI7UCH5KGSVQRO5H4SUCZUTZABCITZLRHQQZTWL2TK4RZ72TAR6IHRV';
const OTHER_CONTRACT = 'CAS3FL6TLZKDGGSISDBWGGPXT3NRR4DYTZD7YOD3HMYO6LTJUVGRVEAM';
const USDC_ISSUER = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';

const answer = (assets: Record<string, StellarContractAsset>) => new Map(Object.entries(assets));

describe(resolveSorobanContracts.name, () => {
    beforeEach(() => {
        mockReadContractAssets.mockReset();
        mockGetStellarRpcServer.mockReset().mockReturnValue(server);
        jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it("should read the contracts from Trezor's own RPC node, with a request timeout", async () => {
        mockReadContractAssets.mockResolvedValue(
            answer({ [CONTRACT]: { status: 'contractToken' } }),
        );

        await resolveSorobanContracts([CONTRACT]);

        expect(mockGetStellarRpcServer).toHaveBeenCalledWith(
            STELLAR_RPC_URL,
            undefined,
            REQUEST_TIMEOUT_MS,
        );
        expect(mockReadContractAssets).toHaveBeenCalledWith(server, [CONTRACT]);
    });

    it.each<[string, StellarContractAsset, SorobanContractResolution]>([
        [
            'an asset contract by the classic asset it wraps',
            {
                status: 'classicAsset',
                asset: { assetCode: 'USDC', assetIssuer: USDC_ISSUER },
            },
            ok(`USDC-${USDC_ISSUER}`),
        ],
        ['a contract token by its own address', { status: 'contractToken' }, ok(CONTRACT)],
        [
            'a contract without a ledger entry as wrapping no asset',
            { status: 'notFound' },
            err({ type: 'CONTRACT_HAS_NO_ASSET', contractAddress: CONTRACT }),
        ],
        [
            'the XLM contract as an unsupported format',
            { status: 'unsupportedAsset', name: 'native' },
            err({ type: 'UNSUPPORTED_ADDRESS_FORMAT', address: 'native' }),
        ],
        [
            'a malformed contract id as an unsupported format',
            { status: 'invalidContractId' },
            err({ type: 'UNSUPPORTED_ADDRESS_FORMAT', address: CONTRACT }),
        ],
        [
            'a contract that could not be read as a failed lookup',
            { status: 'unreadable', reason: 'no name' },
            err({ type: 'LOOKUP_FAILED', reason: `Soroban contract ${CONTRACT}: no name` }),
        ],
    ])('should key %s', async (_description, asset, expected) => {
        mockReadContractAssets.mockResolvedValue(answer({ [CONTRACT]: asset }));

        expect((await resolveSorobanContracts([CONTRACT])).get(CONTRACT)).toEqual(expected);
    });

    it('should ask again only about the contracts the node did not answer for', async () => {
        jest.useFakeTimers();
        mockReadContractAssets
            .mockResolvedValueOnce(
                answer({
                    [CONTRACT]: { status: 'contractToken' },
                    [OTHER_CONTRACT]: { status: 'requestFailed', reason: 'socket hang up' },
                }),
            )
            .mockResolvedValueOnce(answer({ [OTHER_CONTRACT]: { status: 'contractToken' } }));

        const resolving = resolveSorobanContracts([CONTRACT, OTHER_CONTRACT]);
        await jest.runAllTimersAsync();
        const resolved = await resolving;

        expect(mockReadContractAssets).toHaveBeenLastCalledWith(server, [OTHER_CONTRACT]);
        expect(resolved.get(CONTRACT)).toEqual(ok(CONTRACT));
        expect(resolved.get(OTHER_CONTRACT)).toEqual(ok(OTHER_CONTRACT));
    });

    // A contract nobody could look up must fail the build, never be dropped as if it did not exist.
    it('should report a contract the node never answered for as a failed lookup', async () => {
        jest.useFakeTimers();
        mockReadContractAssets.mockResolvedValue(
            answer({ [CONTRACT]: { status: 'requestFailed', reason: 'socket hang up' } }),
        );

        const resolving = resolveSorobanContracts([CONTRACT]);
        await jest.runAllTimersAsync();

        expect((await resolving).get(CONTRACT)).toEqual(
            err({
                type: 'LOOKUP_FAILED',
                reason: `Soroban RPC ${STELLAR_RPC_URL}: socket hang up`,
            }),
        );
        expect(mockReadContractAssets).toHaveBeenCalledTimes(REQUEST_RETRIES + 1);
    });

    // An archived contract has no entry either, so a person has to be able to see which ones.
    it('should list the contracts left out for having no ledger entry', async () => {
        mockReadContractAssets.mockResolvedValue(answer({ [CONTRACT]: { status: 'notFound' } }));

        await resolveSorobanContracts([CONTRACT]);

        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(CONTRACT));
    });
});
