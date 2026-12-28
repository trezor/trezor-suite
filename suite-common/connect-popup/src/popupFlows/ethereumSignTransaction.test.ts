import { getNetwork } from '@suite-common/wallet-config';
import { sendFormActions } from '@suite-common/wallet-core';
import { mockAccountToken } from '@suite-common/wallet-types/mocks';
import TrezorConnect from '@trezor/connect';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { type PopupFlowPayload } from './CommonPopupFlow';
import { EthereumSignTransaction } from './ethereumSignTransaction';
import { connectPopupActions } from '../connectPopupActions';
import { getPermissionDeferred } from '../connectPopupPromiseManager';
import {
    CALL_SOURCE_DESKTOP_WS,
    type ConnectCallSource,
    UNKNOWN_PROCESS,
} from '../connectPopupTypes';

const TOKEN_CONTRACT = '0x128cC466B61f542da60c70e3aA11c10e19B84EDB';
const RECIPIENT = '0x000000000000000000000000000000000000abcd';
const TRANSFER_DATA = `0xa9059cbb${RECIPIENT.slice(2).padStart(64, '0')}${(1_500_000)
    .toString(16)
    .padStart(64, '0')}`;

const accountToken = mockAccountToken({ contract: TOKEN_CONTRACT.toLowerCase(), decimals: 6 });

jest.mock('@trezor/connect', () => ({
    ...jest.requireActual('@trezor/connect'),
    __esModule: true,
    default: { ethereumGetAddress: jest.fn(), ethereumDescribeTransaction: jest.fn() },
}));

jest.mock('@suite-common/device', () => ({
    ...jest.requireActual('@suite-common/device'),
    selectSelectedDevice: () => ({ path: '1', instance: 0, useEmptyPassphrase: true }),
}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectAccountForNetworkSymbolAndPath: () => ({ key: 'account-key', tokens: [accountToken] }),
}));

const mockedGetAddress = TrezorConnect.ethereumGetAddress as jest.Mock;
const mockedDescribe = TrezorConnect.ethereumDescribeTransaction as jest.Mock;

type RunPreCallParams = {
    payload: PopupFlowPayload<'ethereumSignTransaction'>;
    source: ConnectCallSource;
    dispatch: jest.Mock;
};

const runPreCall = ({ payload, source, dispatch }: RunPreCallParams) => {
    const flow = new EthereumSignTransaction(
        { method: 'ethereumSignTransaction', payload, source },
        {
            dispatch,
            getState: () => ({}),
            signal: new AbortController().signal,
        },
    );

    return flow['preCall']();
};

const runSimulationPreCall = (chainId: number) => {
    const dispatch = jest.fn(action => {
        // Stands in for the user confirming the simulation modal. Deferred to the next tick
        // because the flow creates the permission deferred right after this dispatch.
        if (connectPopupActions.txSimulation.match(action)) {
            setTimeout(() => getPermissionDeferred().resolve());
        }

        return action;
    });

    const run = runPreCall({
        payload: {
            path: "m/44'/60'/0'/0/0",
            transaction: {
                to: '0x0',
                value: '0x0',
                gasPrice: '0x1',
                gasLimit: '0x5208',
                nonce: '0x0',
                chainId,
            },
        },
        source: {
            type: 'walletconnect',
            origin: 'https://dapp.example',
            manifest: { appName: 'dapp' },
        },
        dispatch,
    });

    return { run, dispatch };
};

// The shape connect returns for a transfer of a token without a firmware definition.
const contractCallPrecomposedTx: PrecomposedTransactionFinal = {
    type: 'final',
    inputs: [],
    outputsPermutation: [0],
    outputs: [{ address: TOKEN_CONTRACT, amount: '0', script_type: 'PAYTOADDRESS' }],
    totalSpent: '42000',
    fee: '42000',
    feePerByte: '20',
    bytes: 0,
    max: undefined,
    isTokenKnown: false,
};

const runTokenTransferPreCall = async () => {
    const dispatch = jest.fn(action => action);
    mockedDescribe.mockResolvedValueOnce({ success: true, payload: contractCallPrecomposedTx });

    await runPreCall({
        payload: {
            path: "m/44'/60'/0'/0/0",
            transaction: {
                to: TOKEN_CONTRACT,
                value: '0x0',
                data: TRANSFER_DATA,
                gasPrice: '0x1',
                gasLimit: '0xa410',
                nonce: '0x5',
                chainId: getNetwork('arc').chainId,
            },
        },
        source: {
            type: CALL_SOURCE_DESKTOP_WS,
            origin: 'https://app.example',
            process: UNKNOWN_PROCESS,
            manifest: { appName: 'app' },
        },
        dispatch,
    });

    return dispatch.mock.calls
        .map(([action]) => action)
        .find(sendFormActions.storePrecomposedTransaction.match);
};

describe('EthereumSignTransaction.preCall', () => {
    beforeEach(() => {
        mockedGetAddress.mockResolvedValue({ success: true, payload: { address: '0xabc' } });
        mockedDescribe.mockResolvedValue({ success: false, payload: { error: 'Not decoded' } });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it.each([
        ['Ethereum', getNetwork('eth').chainId],
        ['Arc', getNetwork('arc').chainId],
    ])('opens the simulation modal on %s, which Blockaid can scan', async (_name, chainId) => {
        const { run, dispatch } = runSimulationPreCall(chainId);
        await run;

        expect(dispatch).toHaveBeenCalledWith(
            connectPopupActions.txSimulation({ fromAddress: '0xabc' }),
        );
    });

    it.each([
        ['Arc Testnet', getNetwork('tarc').chainId],
        ['Ethereum Classic', getNetwork('etc').chainId],
        // The flow falls back to mainnet for account selection, but the simulation reads chainId 0.
        ['chainId 0', 0],
    ])('skips the simulation modal on %s, which Blockaid cannot scan', async (_name, chainId) => {
        const { run, dispatch } = runSimulationPreCall(chainId);
        await run;

        expect(mockedGetAddress).not.toHaveBeenCalled();
        expect(dispatch).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: connectPopupActions.txSimulation.type }),
        );
    });

    it.each(['Method_Cancel', 'Failure_ActionCancelled', 'Failure_PinCancelled'])(
        'does not go on to signing after %s ended the address read',
        async code => {
            const error = { code, message: 'Cancelled' };
            mockedGetAddress.mockResolvedValue({ success: false, error });
            const { run } = runSimulationPreCall(getNetwork('eth').chainId);

            await expect(run).rejects.toEqual(error);
        },
    );

    it('goes on to signing without the simulation after another error of the address read', async () => {
        const error = { code: 'Failure_FirmwareError', message: 'Firmware error' };
        mockedGetAddress.mockResolvedValue({ success: false, error });
        const { run, dispatch } = runSimulationPreCall(getNetwork('eth').chainId);

        await expect(run).resolves.toMatchObject({ transaction: { chainId: 1 } });
        expect(dispatch).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: connectPopupActions.txSimulation.type }),
        );
    });

    it('stores a token transfer connect could not decode with the account token', async () => {
        const storeAction = await runTokenTransferPreCall();

        expect(storeAction?.payload.precomposedTransaction).toMatchObject({
            outputs: [{ address: RECIPIENT, amount: '1500000' }],
            token: accountToken,
            isTokenKnown: false,
        });
        expect(storeAction?.payload.formState).toMatchObject({
            transactionData: TRANSFER_DATA.slice(2),
            ethereumNonce: '5',
        });
    });
});
