import { CustomError, MESSAGES, type MessageTypes, RESPONSES } from '@trezor/blockchain-link-types';
import { SOLANA_PUSH_ERROR_CODES } from '@trezor/network-solana/constants';
import type { SolanaAPI } from '@trezor/network-solana/types';

import { pushTransaction } from './pushTransaction';
import { WorkerState } from '../../state';
import type { Request } from '../types';

const api = { clusterUrl: 'https://sol.example.com' } as unknown as SolanaAPI;
const relayApi = { clusterUrl: 'https://sol.example.com/relay' } as unknown as SolanaAPI;

const mockSendAndConfirmTransaction = jest.fn();
const mockGetMevRelayApi = jest.fn();

// The runtime's own push error, as the handler tells it apart from any other failure.
class MockSolanaPushError extends Error {
    constructor(
        readonly code: string,
        message: string,
    ) {
        super(message);
    }
}

jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: () =>
        Promise.resolve({
            sendAndConfirmTransaction: mockSendAndConfirmTransaction,
            getMevRelayApi: mockGetMevRelayApi,
            SolanaPushError: MockSolanaPushError,
        }),
}));

const createRequest = (
    payload: MessageTypes.PushTransaction['payload'],
): Request<MessageTypes.PushTransaction> => ({
    type: MESSAGES.PUSH_TRANSACTION,
    payload,
    connect: () => Promise.resolve(api),
    post: () => {},
    state: new WorkerState(),
    getTokenMetadata: () => Promise.resolve({}),
    onSubscriptionsClosed: () => {},
});

describe('solana pushTransaction', () => {
    beforeEach(() => {
        mockSendAndConfirmTransaction.mockReset().mockResolvedValue('signature');
        mockGetMevRelayApi.mockReset().mockReturnValue(relayApi);
    });

    it('broadcasts through the MEV relay when alternative RPC is allowed on mainnet', async () => {
        const response = await pushTransaction(
            createRequest({ hex: '0xabcd', disableAlternativeRPC: false }),
            false,
        );

        expect(mockGetMevRelayApi).toHaveBeenCalledWith(api, expect.any(String));
        expect(mockSendAndConfirmTransaction).toHaveBeenCalledWith('abcd', api, relayApi);
        expect(response).toEqual({ type: RESPONSES.PUSH_TRANSACTION, payload: 'signature' });
    });

    it.each([
        ['disabled', true, false],
        ['not requested', undefined, false],
        ['requested on testnet', false, true],
    ])(
        'broadcasts through the regular RPC when the relay is %s',
        async (_, disableAlternativeRPC, isTestnet) => {
            await pushTransaction(createRequest({ hex: 'abcd', disableAlternativeRPC }), isTestnet);

            expect(mockGetMevRelayApi).not.toHaveBeenCalled();
            expect(mockSendAndConfirmTransaction).toHaveBeenCalledWith('abcd', api, api);
        },
    );

    it('propagates a relay failure instead of falling back to the regular RPC', async () => {
        mockSendAndConfirmTransaction.mockRejectedValueOnce(new Error('relay timeout'));

        await expect(
            pushTransaction(createRequest({ hex: 'abcd', disableAlternativeRPC: false }), false),
        ).rejects.toThrow('relay timeout');
        expect(mockSendAndConfirmTransaction).toHaveBeenCalledTimes(1);
    });

    it('forwards the code of a typed push failure', async () => {
        mockSendAndConfirmTransaction.mockRejectedValueOnce(
            new MockSolanaPushError(
                SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
                'confirmation unknown',
            ),
        );

        const pushed = pushTransaction(createRequest({ hex: 'abcd' }), false);

        await expect(pushed).rejects.toBeInstanceOf(CustomError);
        await expect(pushed).rejects.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
            message: 'confirmation unknown',
        });
    });

    it('leaves any other failure as it is, a coded one included', async () => {
        const failure = Object.assign(new Error('refused'), {
            code: SOLANA_PUSH_ERROR_CODES.connectionLost,
        });
        mockSendAndConfirmTransaction.mockRejectedValueOnce(failure);

        await expect(pushTransaction(createRequest({ hex: 'abcd' }), false)).rejects.toBe(failure);
    });
});
