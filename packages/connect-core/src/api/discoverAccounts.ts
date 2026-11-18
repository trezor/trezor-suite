// origin: https://github.com/trezor/connect/blob/develop/src/js/core/methods/GetAccountInfo.js

import {
    ACCOUNT_TYPES,
    type AccountTypeItem,
    type AccountTypeKey,
    CARDANO_DERIVATIONS,
    type CoinInfo,
    type DiscoverAccountsProgress,
    ERRORS,
    type EntropyCheckResult,
    type FirmwareRange,
    UI_EVENTS,
    UI_REQUESTS,
    UI_RESPONSE,
    createUiEventMessage,
    createUiRequestMessage,
} from '@trezor/connect-common';
import { HD_HARDENED_PATH_PART } from '@trezor/crypto-utils';
import { arrayPartition, getSynchronize, versionUtils } from '@trezor/utils';
import { deriveEthereumAddressFromXpub } from '@trezor/utxo-lib';

import type { MethodContext, MethodMessage } from '../core/AbstractMethod';
import { AbstractMethod } from '../core/AbstractMethod';
import { getCoinInfoOrThrow } from '../data/coinInfo';
import { ENTROPY_CHECK_ETHEREUM_XPUB_PATH } from '../data/config';
import type { AccountDescriptor } from '../device/DeviceCommands';
import { validatePath } from '../utils/pathUtils';
import { getFirmwareRange, validateParams } from './common/paramsValidator';
import { calculateXPubHash, checkXPubWithHashes } from './firmware/calculateXPubHash';

const ACCOUNT_LIMIT = 10;

const ETHEREUM_XPUB_ADDRESS_N = validatePath(ENTROPY_CHECK_ETHEREUM_XPUB_PATH);

type CardanoDerivation = (typeof CARDANO_DERIVATIONS)[keyof typeof CARDANO_DERIVATIONS];

type Request = {
    account: AccountTypeItem;
    derivation?: CardanoDerivation;
    firmwareRange: FirmwareRange;
    coinInfo: CoinInfo;
    offset: number;
    skip: number;
};
// Internal representation of parameters after transformation, see types/api file for the external type interface.
type DiscoverAccountsLocalParams = { coins: Request[]; entropyCheckResult?: EntropyCheckResult };

type CardanoTypeItem = Extract<AccountTypeItem, { symbol: 'ada' }>;

type CardanoRequest = Request & { account: CardanoTypeItem };

type GetDescriptorParams = {
    coinInfo: CoinInfo;
    bip43PathTemplate: string;
    derivationType: CardanoDerivation | undefined;
    index: number;
    sendCoreMessage: MethodContext['sendCoreMessage'];
};

const isCardano = (account: AccountTypeItem): account is CardanoTypeItem =>
    account.symbol === 'ada';

const isCardanoRequest = (request: Request): request is CardanoRequest =>
    isCardano(request.account);

const shouldSkipFirstAccountIndex = (account: AccountTypeItem, coinInfo: CoinInfo) =>
    (coinInfo.type === 'ethereum' || coinInfo.shortcut === 'TRX') && account.type === 'ledger';

const getAccountTypeKey = ({ symbol, type }: AccountTypeKey) => `${symbol}-${type}` as const;

// Account types with an index-less path (root path) have exactly one account.
const isSingleAccountType = (account: AccountTypeItem) => !account.path.includes('i');

// TODO use substituteBip43Path from wallet-utils somehow
const substituteBip43Path = (path: string, index: number) => path.replace('i', String(index));

/** Path relative to `m/44'/60'/0'`, or undefined if the path is not its non-hardened descendant. */
const getEthereumRelativePath = (addressN: number[]) => {
    const isUnderEthereumXPub = ETHEREUM_XPUB_ADDRESS_N.every((part, i) => addressN[i] === part);
    const relativePath = addressN.slice(ETHEREUM_XPUB_ADDRESS_N.length);
    const isNonHardened = relativePath.every(part => part < HD_HARDENED_PATH_PART);

    return isUnderEthereumXPub && isNonHardened ? relativePath : undefined;
};

// Failure response from the device, as opposed to errors raised by Connect or transport.
const isDeviceFailure = (error: unknown) =>
    error instanceof ERRORS.TrezorError && error.code.startsWith('Failure_');

type CheckEthereumEntropyParams = {
    address: string;
    addressN: number[];
    path: string;
    sendCoreMessage: MethodContext['sendCoreMessage'];
};

type EmitEntropyCheckParams = {
    success: boolean;
    path: string;
    sendCoreMessage: MethodContext['sendCoreMessage'];
};

export default class DiscoverAccounts extends AbstractMethod<
    'discoverAccounts',
    DiscoverAccountsLocalParams
> {
    disposed = false;

    constructor(message: MethodMessage<'discoverAccounts'>) {
        const { payload } = message;
        const { entropyCheckResult } = payload;

        // validate bundle type
        validateParams(payload, [
            { name: 'coins', type: 'array', required: true, allowEmpty: true },
            { name: 'entropyCheckResult', type: 'object' },
        ]);

        const coins: Request[] = payload.coins.flatMap(coin => {
            // validate incoming parameters
            validateParams(coin, [
                { name: 'symbol', type: 'string', required: true },
                { name: 'known', type: 'array', allowEmpty: true },
                { name: 'knownOnly', type: 'boolean' },
            ]);

            const { symbol, known: knownAccs, knownOnly } = coin;

            // validate coin info
            const coinInfo = getCoinInfoOrThrow(symbol);

            const firmwareRange = getFirmwareRange([payload.method], [coinInfo]);

            // Take all the defined account types based on requested coin symbol
            const symbolAccounts = ACCOUNT_TYPES.filter(a => a.symbol === symbol);

            knownAccs?.forEach(account => {
                validateParams(account, [
                    { name: 'type', type: 'string', required: true },
                    { name: 'skip', type: 'number' },
                ]);
                // Do not try to explicitly request account type which doesn't exist for requested coin
                if (!symbolAccounts.some(a => a.type === account.type)) {
                    throw new Error(`Unknown account type: ${symbol}/${account.type}`);
                }
            });

            return symbolAccounts
                .map(account => [account, knownAccs?.find(t => t.type === account.type)] as const) // Pair all coin accounts with possibly known account types
                .filter(([_, known]) => (known ? typeof known.skip === 'number' : !knownOnly)) // Include passed known accounts with skip param (the other ones are known completely) and unpassed accounts if knownOnly wasn't requested
                .map(([account, known]) => ({
                    coinInfo,
                    firmwareRange,
                    skip: known?.skip ?? 0, // Use the possibly passed skip param or fall back to zero
                    account,
                    offset: shouldSkipFirstAccountIndex(account, coinInfo) ? 1 : 0,
                    derivation: isCardano(account) ? CARDANO_DERIVATIONS[account.type] : undefined,
                }));
        });

        const params = { coins, entropyCheckResult };

        super(message, params);
    }
    private progress: Partial<{ [key in ReturnType<typeof getAccountTypeKey>]: number }> = {};
    private updateProgress(account: AccountTypeKey, done: number, last = false) {
        const progress = last ? 1 : done / Math.max(ACCOUNT_LIMIT, done + 1);
        const key = getAccountTypeKey(account);
        this.progress[key] = progress;
    }

    private sendProgress(
        response: DiscoverAccountsProgress,
        sendCoreMessage: MethodContext['sendCoreMessage'],
    ) {
        const progress =
            Object.values(this.progress).reduce((sum, typeProgress) => sum + typeProgress, 0) /
            // if no items in progress, divide by 1 instead of 0 as the numerator will be 0 anyway
            (Object.keys(this.progress).length || 1);

        sendCoreMessage(
            createUiEventMessage(UI_EVENTS.BUNDLE_PROGRESS, {
                total: 100,
                progress: 100 * progress,
                response,
            }),
        );
    }

    async run(context: MethodContext) {
        const { sendCoreMessage } = context;
        const [unsupported, supported] = this.filterUnsupportedAccounts(this.params.coins);

        unsupported.forEach(({ account: { path: bip43, ...rest }, error, skip, offset }) => {
            const path = substituteBip43Path(bip43, skip + offset);
            this.sendProgress({ ...rest, index: skip, failed: true, error, path }, sendCoreMessage);
        });

        const [cardanoAccounts, otherAccounts] = arrayPartition(supported, isCardanoRequest);
        const [_, filteredCardanoAccounts] = await this.filterCardanoDerivations(
            cardanoAccounts,
            sendCoreMessage,
        );
        const accounts = [...otherAccounts, ...filteredCardanoAccounts];

        accounts.forEach(({ account, skip }) => this.updateProgress(account, skip));

        const counts = await Promise.all(
            accounts.map(account => this.discoverAccount(account, context)),
        );
        const empty = counts.reduce((sum, acc) => sum + acc.empty, 0);
        const nonempty = counts.reduce((sum, acc) => sum + acc.nonempty, 0);
        const failed = counts.filter(acc => acc.error).length;

        return { empty, nonempty, failed };
    }

    private filterUnsupportedAccounts(accounts: Request[]) {
        const version = this.getDevice().getVersion();
        const model = this.getDevice().features?.internal_model;

        if (!version || !model) return [[], accounts] as const;

        return arrayPartition(
            accounts.map(item => {
                const { min, max } = item.firmwareRange[model];

                let error;
                if (min === '0') {
                    error = UI_EVENTS.FIRMWARE_NOT_SUPPORTED;
                } else if (!versionUtils.isNewerOrEqual(version, min)) {
                    error = UI_EVENTS.FIRMWARE_OLD;
                } else if (max !== '0' && versionUtils.isNewer(version, max)) {
                    error = UI_EVENTS.FIRMWARE_NOT_COMPATIBLE;
                }

                return error ? { ...item, error } : item;
            }),
            item => 'error' in item,
        );
    }

    /** This should have zero overhead thanks to descriptor caching */
    private async filterCardanoDerivations(
        accounts: CardanoRequest[],
        sendCoreMessage: MethodContext['sendCoreMessage'],
    ) {
        const legacyRequest = accounts.find(a => a.account.type === 'legacy');
        const ledgerRequest = accounts.find(a => a.account.type === 'ledger');
        const filterableRequest = legacyRequest ?? ledgerRequest;

        const getDescriptor = (derivation: keyof typeof CARDANO_DERIVATIONS) =>
            filterableRequest &&
            this.getDescriptor({
                coinInfo: filterableRequest.coinInfo,
                bip43PathTemplate: filterableRequest.account.path,
                derivationType: CARDANO_DERIVATIONS[derivation],
                index: 0,
                sendCoreMessage,
            }).then(({ descriptor }) => descriptor);

        // normal descriptor or undefined when no legacy/ledger was requested as in that case it's useless
        const normalDescriptor = await getDescriptor('normal');

        // legacy omitted if it's requested and has the same descriptor as normal
        const omitLegacy = legacyRequest && (await getDescriptor('legacy')) === normalDescriptor;

        // ledger omitted if it's requested and has the same descriptor as normal,
        // but if legacy was already checked and not omitted, ledger won't be as well
        const omitLedger =
            ledgerRequest &&
            (!legacyRequest || omitLegacy) &&
            (await getDescriptor('ledger')) === normalDescriptor;

        return arrayPartition(
            accounts.map(item =>
                (item.account.type === 'legacy' && omitLegacy) ||
                (item.account.type === 'ledger' && omitLedger)
                    ? { ...item, error: 'ignored cardano derivation' as const }
                    : item,
            ),
            item => 'error' in item,
        );
    }

    private readonly descriptorLock = getSynchronize();
    private readonly descriptorCache: Record<string, AccountDescriptor | undefined> = {};
    private async getDescriptor({
        coinInfo,
        bip43PathTemplate,
        derivationType,
        index,
        sendCoreMessage,
    }: GetDescriptorParams) {
        const path = substituteBip43Path(bip43PathTemplate, index);

        const { address_n: _, ...descriptorRest } = await this.descriptorLock(async () => {
            const key = `${path}-${derivationType}`;
            if (!this.descriptorCache[key]) {
                // This works because descriptors returned from getAccountDescriptor depend only
                // on derivation path (plus type in case of Cardano). When there's a case where
                // we expect two different descriptors from the same path, this must be reworked.
                // Length 2 to allow root paths of single-account types.
                const address_n = validatePath(path, 2);
                const descriptor = await this.getDevice()
                    .getCommands()
                    .getAccountDescriptor(coinInfo, address_n, derivationType);
                this.descriptorCache[key] = descriptor;

                this.checkBitcoinEntropy({ xpub: descriptor.legacyXpub, path, sendCoreMessage });
                if (coinInfo.type === 'ethereum') {
                    console.log('STARTING checkEthereumEntropy');
                    await this.checkEthereumEntropy({
                        address: descriptor.descriptor,
                        addressN: address_n,
                        path,
                        sendCoreMessage,
                    });
                }
            }

            return this.descriptorCache[key];
        });

        return { path, ...descriptorRest };
    }

    // Wallet creation only checks standard wallet, so the discovery check only makes sense for it.
    private isStandardWallet() {
        const isPassphraseEnabled = this.getDevice().features?.passphrase_protection;
        // If this feature is on, then useEmptyPassphrase is not a reliable indicator of empty wallet.
        const alwaysPassphrase = this.getDevice().features?.passphrase_always_on_device;

        return !isPassphraseEnabled || (this.useEmptyPassphrase && !alwaysPassphrase);
    }

    private emitEntropyCheck({ success, path, sendCoreMessage }: EmitEntropyCheckParams) {
        sendCoreMessage(
            createUiEventMessage(UI_EVENTS.DISCOVERY_ENTROPY_CHECK, {
                device: this.getDevice().toMessageObject(),
                success,
                path,
            }),
        );
    }

    /**
     * Bitcoin discovery entropy check: compares the xpub with hashes known from the wallet creation entropy check.
     * The result is only reported via event and never interrupts the discovery; Suite handles failures.
     * Wallet creation only checks standard wallet, so this check also runs only if we're sure that it's standard.
     */
    private checkBitcoinEntropy({
        xpub,
        path,
        sendCoreMessage,
    }: {
        xpub: string | undefined;
        path: string;
        sendCoreMessage: MethodContext['sendCoreMessage'];
    }) {
        const knownXPubHashes = this.params.entropyCheckResult?.xpubHashes;
        if (!xpub || knownXPubHashes?.[path] === undefined || !this.isStandardWallet()) return;

        const success = checkXPubWithHashes({ xpub, path, knownXPubHashes });
        if (!success) {
            console.warn('Discovery Entropy check failed!');
            console.warn(`expected xpub hash:${calculateXPubHash(xpub)}`);
            console.warn(`received xpub hash:${calculateXPubHash(knownXPubHashes[path])}`);
        }
        this.emitEntropyCheck({ success, path, sendCoreMessage });
    }

    private ethXPubPromise: Promise<string> | undefined;
    // Fetched at most once per discovery; a failure is cached too, so all accounts get the same result.
    private getOrFetchEthXPub() {
        this.ethXPubPromise ??= this.getDevice()
            .getCommands()
            .getPublicKey({ address_n: ETHEREUM_XPUB_ADDRESS_N })
            .then(({ xpub }) => xpub);

        return this.ethXPubPromise;
    }

    /**
     * Ethereum discovery entropy check: the xpub at `m/44'/60'/0'` must match the hash known from the
     * wallet creation entropy check, and the account address must match the one derived from that xpub.
     * Only accounts under that node with a non-hardened path can be checked, e.g. not Ledger accounts.
     * Like with bitcoin, the result is only reported via event and doesn't interrupt the discovery.
     */
    private async checkEthereumEntropy({
        address,
        addressN,
        path,
        sendCoreMessage,
    }: CheckEthereumEntropyParams) {
        const knownXPubHashes = this.params.entropyCheckResult?.xpubHashes;
        const relativePath = getEthereumRelativePath(addressN);
        const isXpubUnavailable = knownXPubHashes?.[ENTROPY_CHECK_ETHEREUM_XPUB_PATH] === undefined;
        if (!relativePath || isXpubUnavailable || !this.isStandardWallet()) return;

        let success: boolean;
        try {
            const xpub = await this.getOrFetchEthXPub();
            const derivedEthAddress = deriveEthereumAddressFromXpub(xpub, relativePath);
            // Because the xpub is independently obtained by device call, we need to check both:
            // 1. the xpub matches the one generated during wallet creation (it uses the very same device call)
            // 2. the Eth address matches the xpub
            // → That proves the Eth address matches the xpub generated during wallet creation.
            success =
                checkXPubWithHashes({
                    xpub,
                    path: ENTROPY_CHECK_ETHEREUM_XPUB_PATH,
                    knownXPubHashes,
                }) && derivedEthAddress.toLowerCase() === address.toLowerCase();
            if (!success) {
                console.warn('Discovery Entropy check failed!');
                console.warn(`expected xpub hash:${calculateXPubHash(xpub)}`);
                console.warn(
                    `received xpub hash:${calculateXPubHash(knownXPubHashes[ENTROPY_CHECK_ETHEREUM_XPUB_PATH]!)}`,
                );
                console.warn(`expected ETH ADR:${derivedEthAddress.toLowerCase()}`);
                console.warn(`received ETH ADR:${address.toLowerCase()}`);
            }
        } catch (error) {
            // The call has no prompt, so a genuine device has no reason to refuse it.
            if (!isDeviceFailure(error)) return;
            success = false;
        }

        this.emitEntropyCheck({ success, path, sendCoreMessage });
    }

    private async discoverAccount(
        request: Request,
        { sendCoreMessage, createUiPromise }: MethodContext,
    ): Promise<{ empty: number; nonempty: number; error?: string }> {
        const { coinInfo, derivation, offset, skip } = request;
        const { path: bip43, ...accountKey } = request.account;
        const singleAccount = isSingleAccountType(request.account);

        // The only account of a single-account type is already known; there is nothing to discover.
        if (singleAccount && skip > 0) {
            this.updateProgress(accountKey, skip, true);

            return { empty: 0, nonempty: 0 };
        }

        let index = skip;

        const sendProgress = (response: DiscoverAccountsProgress) =>
            this.sendProgress(response, sendCoreMessage);

        // The caller reads the account from the backend and answers with the getAccountInfo response.
        const getAccountInfo = async (descriptor: string, details?: 'basic') => {
            const uiPromise = createUiPromise(
                UI_RESPONSE.RECEIVE_DISCOVERY_ACCOUNT_INFO,
                this.getDevice(),
            );
            sendCoreMessage(
                createUiRequestMessage(
                    UI_REQUESTS.REQUEST_DISCOVERY_ACCOUNT_INFO,
                    { coin: request.account.symbol, descriptor, details },
                    { requestId: uiPromise.requestId },
                ),
            );
            const { payload: response } = await uiPromise.promise;
            if (!response.success) {
                throw new ERRORS.TrezorError(response.error.code, response.error.message);
            }

            return response.payload;
        };

        let empty = 0;

        let descPromise = this.getDescriptor({
            coinInfo,
            bip43PathTemplate: bip43,
            derivationType: derivation,
            index: offset + index,
            sendCoreMessage,
        });
        descPromise.catch(() => {});
        while (true) {
            try {
                const { descriptor, ...descRest } = await descPromise;
                descPromise = this.getDescriptor({
                    coinInfo,
                    bip43PathTemplate: bip43,
                    derivationType: derivation,
                    index: offset + index + 1,
                    sendCoreMessage,
                });
                descPromise.catch(() => {});

                const info = await getAccountInfo(descriptor);

                const last =
                    singleAccount ||
                    (info.empty &&
                        // Suite 25.9.x let users add and use an account right after an empty one.
                        (await descPromise
                            .then(nextDesc => getAccountInfo(nextDesc.descriptor, 'basic'))
                            .then(nextAccount => nextAccount.empty)
                            .catch(() => true)));

                this.updateProgress(accountKey, index + 1, last);
                sendProgress({
                    ...info,
                    descriptor,
                    ...descRest,
                    ...accountKey,
                    index,
                    failed: false,
                    last,
                });

                if (info.empty) empty++;

                if (last) {
                    await descPromise.catch(() => {});

                    return { empty, nonempty: index - skip - empty + 1 };
                }
            } catch (err) {
                const path = substituteBip43Path(bip43, offset + index);
                const { message: error, code } = err;
                const failed = true;
                this.updateProgress(accountKey, index + 1, true);
                sendProgress({ ...accountKey, index, failed, error, code, path });

                return { empty, nonempty: index - skip - empty, error };
            }

            index++;
        }
    }

    dispose() {
        this.disposed = true;
    }
}
