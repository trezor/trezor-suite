import {
    type KeyExposureRootState,
    selectExposedAddressAmountsByAccountKey,
    selectSpentFromUtxosByAccountKey,
} from './keyExposureSelectors';
import {
    mockAccountAddress,
    mockAccountUtxo,
    mockKeyExposureAccount,
} from '../mocks/mockKeyExposureAccount';

const SPENT_FROM_ADDRESS = 'bc1qspentfrom';
const PROTECTED_ADDRESS = 'bc1qprotected';

const spentFromUtxos = [
    mockAccountUtxo({ address: SPENT_FROM_ADDRESS, path: "m/84'/0'/0'/0/0", amount: '1000' }),
    mockAccountUtxo({
        address: SPENT_FROM_ADDRESS,
        path: "m/84'/0'/0'/0/0",
        amount: '2000',
        vout: 1,
    }),
];
const protectedUtxo = mockAccountUtxo({
    address: PROTECTED_ADDRESS,
    path: "m/84'/0'/0'/0/1",
    amount: '3000',
    txid: 'b'.repeat(64),
});

const createState = (path: "m/84'/0'/0'" | "m/86'/0'/0'"): KeyExposureRootState => {
    const account = mockKeyExposureAccount({
        path,
        addresses: {
            used: [
                mockAccountAddress({ address: SPENT_FROM_ADDRESS, path: `${path}/0/0`, sent: '1' }),
                mockAccountAddress({ address: PROTECTED_ADDRESS, path: `${path}/0/1` }),
            ],
            unused: [],
            change: [],
        },
        utxo: [...spentFromUtxos, protectedUtxo],
    });

    return {
        wallet: { accounts: [account], transactions: { transactions: {} } },
    } as unknown as KeyExposureRootState;
};

describe(selectSpentFromUtxosByAccountKey.name, () => {
    it('returns every coin on a spent-from address and nothing else', () => {
        const state = createState("m/84'/0'/0'");
        const [account] = state.wallet.accounts;

        expect(selectSpentFromUtxosByAccountKey(state, account!.key)).toEqual(spentFromUtxos);
    });

    it('returns nothing on taproot, where spending within the account does not help', () => {
        const state = createState("m/86'/0'/0'");
        const [account] = state.wallet.accounts;

        expect(selectSpentFromUtxosByAccountKey(state, account!.key)).toEqual([]);
    });
});

describe(selectExposedAddressAmountsByAccountKey.name, () => {
    it('gives coin selection the total left on each spent-from address', () => {
        const state = createState("m/84'/0'/0'");
        const [account] = state.wallet.accounts;

        expect(selectExposedAddressAmountsByAccountKey(state, account!.key)).toEqual({
            [SPENT_FROM_ADDRESS]: '3000',
        });
    });

    it('gives nothing on taproot, where consolidating would only cost fees', () => {
        const state = createState("m/86'/0'/0'");
        const [account] = state.wallet.accounts;

        expect(selectExposedAddressAmountsByAccountKey(state, account!.key)).toEqual({});
    });
});
