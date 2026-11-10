import { BackendWebsocketServerMock } from '@trezor/e2e-utils';
import { BackendType } from '@trezor/e2e-utils/src/mocks/backendServer';

import { step } from '../common';
import {
    ADA_MOCKED_ACCOUNT,
    ADA_MOCKED_EMPTY_ACCOUNT,
    fixtures as adaFixtures,
} from './ada-endpoints';
import { fixtures as dogeFixtures } from './doge-endpoints';
import { ETH_MOCKED_ACCOUNT, fixtures as ethFixtures } from './eth-endpoints';
import { fixtures as ltcFixtures } from './ltc-mw-endpoints';
import { TRX_MOCKED_ACCOUNT, deriveTrxTxid, fixtures as trxFixtures } from './trx-endpoints';

type SupportedSymbols = 'ltc' | 'doge' | 'eth' | 'ada' | 'trx';

type SendNewBlockNotificationParams = { height: number; hash: string };

type AccountInfoRequest = { descriptor: string; details?: string };

type AccountInfoRequestMessage = { params: AccountInfoRequest };

export class BlockbookMock {
    private _mockServer: BackendWebsocketServerMock | undefined;
    private accountState: any = null;
    private mockType: SupportedSymbols | null = null;
    private readonly newBlockSubscriptionIds = new Set<string>();
    private _lastBroadcastTxid: string | undefined;
    lastBroadcastHex?: string;
    private accountInfoRequests: AccountInfoRequest[] = [];

    get mockServer() {
        if (!this._mockServer) {
            throw new Error('Blockbook mock not initialized');
        }

        return this._mockServer;
    }

    get url() {
        return `ws://localhost:${this.mockServer.options.port}`;
    }

    // Txid of the last transaction broadcast to the mock (source of truth for post-send assertions).
    get lastBroadcastTxid(): string {
        if (!this._lastBroadcastTxid) {
            throw new Error('No transaction has been broadcast to the mock yet');
        }

        return this._lastBroadcastTxid;
    }

    private selectFixture(type: SupportedSymbols) {
        switch (type) {
            case 'ltc':
                return ltcFixtures;
            case 'doge':
                return dogeFixtures;
            case 'eth':
                this.accountState = ETH_MOCKED_ACCOUNT;

                return ethFixtures;
            case 'ada':
                this.accountState = ADA_MOCKED_ACCOUNT;

                return adaFixtures;
            case 'trx':
                this.accountState = TRX_MOCKED_ACCOUNT;

                return trxFixtures;
            default:
                throw new Error('Unknown blockbook mock type');
        }
    }

    @step()
    async start(mockType: SupportedSymbols, serverType: BackendType = 'blockbook') {
        this._mockServer = await BackendWebsocketServerMock.create(serverType);
        // Remember block-subscription request ids: a pushed notification is only routed to the
        // client's `block` event when its id matches the id the subscription was created with.
        this.mockServer.on('blockbook_subscribeNewBlock', (request: { id: string }) => {
            this.newBlockSubscriptionIds.add(request.id);
        });
        // The trx fixtures answer a broadcast with the txid of the broadcast transaction, as a real
        // backend does; remember it for post-send assertions.
        this.mockServer.on('blockbook_sendTransaction', (request: { params: { hex: string } }) => {
            this.lastBroadcastHex = request.params.hex;
            if (mockType === 'trx') {
                this._lastBroadcastTxid = deriveTrxTxid(request.params.hex);
            }
        });
        this.mockServer.on(
            'blockbook_getAccountInfo',
            ({ params: { descriptor, details } }: AccountInfoRequestMessage) => {
                this.accountInfoRequests.push({ descriptor, details });
            },
        );
        this.mockType = mockType;
        const fixtures = this.selectFixture(mockType);
        this.mockServer.setFixtures(fixtures);
    }

    @step()
    stop() {
        if (this._mockServer) {
            this._mockServer.stop();
        }
    }

    // Closes the client connections and keeps the server listening, as a backend that drops its
    // clients and recovers. Suite reconnects each of its connections to it.
    @step()
    dropConnections() {
        this.stop();
    }

    @step()
    clearAccountInfoRequests() {
        this.accountInfoRequests = [];
    }

    // Suite syncs an account with one request that skips the transaction history, and asks for
    // the history ('txs') only when that request finds the account changed.
    @step()
    countAccountSyncRequests(): Record<string, number> {
        return this.countAccountInfoRequests(request => request.details !== 'txs');
    }

    @step()
    countTransactionHistoryRequests(): Record<string, number> {
        return this.countAccountInfoRequests(request => request.details === 'txs');
    }

    private countAccountInfoRequests(
        isCounted: (request: AccountInfoRequest) => boolean,
    ): Record<string, number> {
        return this.accountInfoRequests
            .filter(isCounted)
            .reduce<Record<string, number>>((counts, { descriptor }) => {
                counts[descriptor] = (counts[descriptor] ?? 0) + 1;

                return counts;
            }, {});
    }

    @step()
    updateAccountState(accountData: any) {
        if (this.mockType !== 'eth' && this.mockType !== 'ada' && this.mockType !== 'trx') {
            throw new Error(
                `Account state update not supported for this mock type: ${this.mockType}`,
            );
        }

        const accountParams = {
            eth: {
                accountMethod: 'getAccountInfo',
                accountId: 'address',
                fallbackResponse: undefined,
            },

            ada: {
                accountMethod: 'GET_ACCOUNT_INFO',
                accountId: 'descriptor',
                fallbackResponse: ADA_MOCKED_EMPTY_ACCOUNT,
            },
            trx: {
                accountMethod: 'getAccountInfo',
                accountId: 'address',
                fallbackResponse: undefined,
            },
        };
        const { accountMethod, accountId, fallbackResponse } = accountParams[this.mockType];

        this.accountState = { ...this.accountState, ...accountData };
        const currentFixture = this.mockServer.getFixtures();
        const updatedFixtures = currentFixture.map(fixture => {
            if (fixture.method !== accountMethod) {
                return fixture;
            }

            return {
                method: accountMethod,
                default: true,
                response: ({ params }: any) => {
                    if (params.descriptor === this.accountState[accountId]) {
                        return { data: this.accountState };
                    } else if (fallbackResponse) {
                        return { data: fallbackResponse };
                    }
                },
            };
        });

        this.mockServer.setFixtures(updatedFixtures);
    }

    @step()
    updateCurrentFiatRate(usdRate: number) {
        const currentFixtures = this.mockServer.getFixtures();
        const updatedFixtures = currentFixtures.map(fixture => {
            if (fixture.method !== 'getCurrentFiatRates') {
                return fixture;
            }

            return {
                method: 'getCurrentFiatRates',
                default: true,
                response: {
                    data: {
                        ts: 1752167345,
                        rates: {
                            usd: usdRate,
                        },
                    },
                },
            };
        });

        this.mockServer.setFixtures(updatedFixtures);
    }

    // Pushes a new-block notification to the subscribed clients — the same way a real blockbook
    // surfaces on-chain changes. Suite reacts with onBlockMinedThunk, which immediately re-fetches
    // all visible accounts on the network, so a preceding `updateAccountState` reaches Redux
    // without waiting for the periodic account sync (whose timer is not controlled by page.clock).
    @step()
    async sendNewBlockNotification({ height, hash }: SendNewBlockNotificationParams) {
        if (this.newBlockSubscriptionIds.size === 0) {
            throw new Error('No subscribeNewBlock subscription has been captured yet');
        }

        const notifications = [...this.newBlockSubscriptionIds].map(id => ({
            id,
            data: { height, hash, evmData: null },
        }));

        await this.mockServer.sendNotification(notifications);
    }

    // Updates the `rpcCall` fixture used by ERC-20 allowance checks. `rawAmount` is the
    // token allowance in subunits (e.g. '10000000' for 10 USDC with 6 decimals), returned
    // ABI-encoded as a uint256.
    @step()
    updateAllowance(rawAmount: string) {
        const hexValue = BigInt(rawAmount).toString(16).padStart(64, '0');
        const currentFixtures = this.mockServer.getFixtures();
        const updatedFixtures = currentFixtures.map(fixture => {
            if (fixture.method !== 'rpcCall') {
                return fixture;
            }

            return {
                method: 'rpcCall',
                default: true,
                response: { data: { data: `0x${hexValue}` } },
            };
        });

        this.mockServer.setFixtures(updatedFixtures);
    }

    @step()
    setBroadcastTxid(txid: string) {
        const updatedFixtures = this.mockServer.getFixtures().map(fixture => {
            if (fixture.method !== 'sendTransaction') {
                return fixture;
            }

            return {
                method: 'sendTransaction',
                default: true,
                response: { data: { result: txid } },
            };
        });

        this.mockServer.setFixtures(updatedFixtures);
    }

    @step()
    setRpcCallResponse(data: string) {
        this.mockServer.setFixtures([
            { method: 'rpcCall', default: true, response: { data: { data } } },
            ...this.mockServer.getFixtures().filter(fixture => fixture.method !== 'rpcCall'),
        ]);
    }
}
