import {
    Address,
    Asset,
    Networks,
    StrKey,
    nativeToScVal,
    type rpc,
    xdr,
} from '@stellar/stellar-sdk';

import { contractInstanceEntry } from './__fixtures__/contractData.fixture';
import { readContractAssets } from './contractAssets';
import { STELLAR_RPC_MAX_LEDGER_KEYS } from '../../constants';
import type { StellarRpcServer } from '../../types/rpc';

const USDC_ISSUER = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
const USDC_CONTRACT = new Asset('USDC', USDC_ISSUER).contractId(Networks.PUBLIC);
const CONTRACT_TOKEN = 'CBI7UCH5KGSVQRO5H4SUCZUTZABCITZLRHQQZTWL2TK4RZ72TAR6IHRV';

const contractId = (seed: number) => StrKey.encodeContract(Buffer.alloc(32, seed));

// The host names a Stellar Asset Contract `CODE:ISSUER`, or `native` for XLM.
const assetContractEntry = (contract: string, name?: string) =>
    contractInstanceEntry(
        contract,
        xdr.ContractExecutable.contractExecutableStellarAsset(),
        name === undefined
            ? undefined
            : nativeToScVal({ decimal: 7, name, symbol: name.split(':')[0] }),
    );

const contractTokenEntry = (contract: string) =>
    contractInstanceEntry(
        contract,
        xdr.ContractExecutable.contractExecutableWasm(Buffer.alloc(32, 1)),
        nativeToScVal({ decimal: 18, name: 'deJTRSY', symbol: 'deJTRSY' }),
    );

describe(readContractAssets.name, () => {
    let getLedgerEntries: jest.Mock;
    let server: StellarRpcServer;

    const respondWith = (...entries: rpc.Api.LedgerEntryResult[]) =>
        getLedgerEntries.mockResolvedValue({ entries, latestLedger: 1 });

    // The keys of one request, as the contract ids they are the instance keys of.
    const requestedContracts = (call: number) =>
        (getLedgerEntries.mock.calls[call] as xdr.LedgerKey[]).map(key =>
            key.type === 'contractData' ? Address.fromScAddress(key.value.contract).toString() : '',
        );

    beforeEach(() => {
        getLedgerEntries = jest.fn();
        server = { getLedgerEntries } as unknown as StellarRpcServer;
    });

    // The node answers in no particular order and leaves out the contracts it has no entry for.
    it('reads every contract in a single request, matching the answers by contract', async () => {
        const undeployed = contractId(9);
        respondWith(
            contractTokenEntry(CONTRACT_TOKEN),
            assetContractEntry(USDC_CONTRACT, `USDC:${USDC_ISSUER}`),
        );

        const assets = await readContractAssets(server, [
            USDC_CONTRACT,
            undeployed,
            CONTRACT_TOKEN,
        ]);

        expect(getLedgerEntries).toHaveBeenCalledTimes(1);
        expect(assets).toEqual(
            new Map([
                [
                    USDC_CONTRACT,
                    {
                        status: 'classicAsset',
                        asset: { assetCode: 'USDC', assetIssuer: USDC_ISSUER },
                    },
                ],
                [undeployed, { status: 'notFound' }],
                [CONTRACT_TOKEN, { status: 'contractToken' }],
            ]),
        );
    });

    it('reads a Stellar Asset Contract as the classic asset it wraps', async () => {
        respondWith(assetContractEntry(USDC_CONTRACT, `USDC:${USDC_ISSUER}`));

        const assets = await readContractAssets(server, [USDC_CONTRACT]);

        expect(assets.get(USDC_CONTRACT)).toEqual({
            status: 'classicAsset',
            asset: { assetCode: 'USDC', assetIssuer: USDC_ISSUER },
        });
    });

    it('reads any other contract as a native contract token', async () => {
        respondWith(contractTokenEntry(CONTRACT_TOKEN));

        const assets = await readContractAssets(server, [CONTRACT_TOKEN]);

        expect(assets.get(CONTRACT_TOKEN)).toEqual({ status: 'contractToken' });
    });

    it('reports the XLM contract as wrapping no issued asset', async () => {
        const xlmContract = Asset.native().contractId(Networks.PUBLIC);
        respondWith(assetContractEntry(xlmContract, 'native'));

        const assets = await readContractAssets(server, [xlmContract]);

        expect(assets.get(xlmContract)).toEqual({ status: 'unsupportedAsset', name: 'native' });
    });

    // The id of an asset contract is derived from the asset, so a mismatch means the name was
    // misread, and reading the contract as that asset would be wrong.
    it('reports an asset contract whose name is not the asset its id is derived from as unreadable', async () => {
        const otherContract = contractId(7);
        respondWith(assetContractEntry(otherContract, `USDC:${USDC_ISSUER}`));

        const assets = await readContractAssets(server, [otherContract]);

        expect(assets.get(otherContract)).toMatchObject({ status: 'unreadable' });
    });

    it('reports an asset contract without a name as unreadable', async () => {
        respondWith(assetContractEntry(USDC_CONTRACT));

        const assets = await readContractAssets(server, [USDC_CONTRACT]);

        expect(assets.get(USDC_CONTRACT)).toMatchObject({ status: 'unreadable' });
    });

    it('reports a malformed contract id without asking the node about it', async () => {
        // Has the `C…` shape, but not the checksum.
        const malformed = `${CONTRACT_TOKEN.slice(0, -1)}A`;

        const assets = await readContractAssets(server, [malformed]);

        expect(assets.get(malformed)).toEqual({ status: 'invalidContractId' });
        expect(getLedgerEntries).not.toHaveBeenCalled();
    });

    it('asks about a contract listed twice only once', async () => {
        respondWith(contractTokenEntry(CONTRACT_TOKEN));

        await readContractAssets(server, [CONTRACT_TOKEN, CONTRACT_TOKEN]);

        expect(requestedContracts(0)).toEqual([CONTRACT_TOKEN]);
    });

    it('splits the contracts into requests the node accepts', async () => {
        respondWith();
        const contracts = Array.from({ length: STELLAR_RPC_MAX_LEDGER_KEYS + 1 }, (_, index) =>
            contractId(index),
        );

        await readContractAssets(server, contracts);

        expect(getLedgerEntries).toHaveBeenCalledTimes(2);
        expect(requestedContracts(0)).toHaveLength(STELLAR_RPC_MAX_LEDGER_KEYS);
        expect(requestedContracts(1)).toEqual([contracts.at(-1)]);
    });

    it('does not ask the node anything when there is no contract to read', async () => {
        expect((await readContractAssets(server, [])).size).toBe(0);
        expect(getLedgerEntries).not.toHaveBeenCalled();
    });

    // Retrying is up to the caller, which needs to know which contracts went unanswered.
    it('reports every contract of a failed request as such, and keeps the requests that answered', async () => {
        const contracts = Array.from({ length: STELLAR_RPC_MAX_LEDGER_KEYS + 1 }, (_, index) =>
            contractId(index),
        );
        getLedgerEntries
            .mockRejectedValueOnce(new Error('socket hang up'))
            .mockResolvedValueOnce({ entries: [contractTokenEntry(contracts.at(-1)!)] });

        const assets = await readContractAssets(server, contracts);

        expect(assets.get(contractId(0))).toEqual({
            status: 'requestFailed',
            reason: 'socket hang up',
        });
        expect(assets.get(contracts.at(-1)!)).toEqual({ status: 'contractToken' });
    });

    // The Stellar SDK throws the node's JSON-RPC error as it came, not as an `Error`.
    it('reports the message of a JSON-RPC error the node answers with', async () => {
        getLedgerEntries.mockRejectedValue({
            code: -32001,
            message: 'request exceeded processing limit threshold',
        });

        const assets = await readContractAssets(server, [CONTRACT_TOKEN]);

        expect(assets.get(CONTRACT_TOKEN)).toEqual({
            status: 'requestFailed',
            reason: 'request exceeded processing limit threshold',
        });
    });
});
