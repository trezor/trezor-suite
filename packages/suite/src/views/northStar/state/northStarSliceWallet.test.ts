import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type NorthStarState,
    northStarActions,
    northStarInitialState,
    northStarReducer,
} from './northStarSlice';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

const WALLET = 'state@device:1';
const OTHER_WALLET = 'state@other:1';
const ACCOUNT_ID = `${WALLET}/0` as MultichainAccountId;

const withOpenDialogs = (): NorthStarState => ({
    ...northStarInitialState,
    walletId: WALLET,
    sidePanel: { kind: 'account-details', multichainAccountId: ACCOUNT_ID },
    flowRequest: { kind: 'receive', multichainAccountId: ACCOUNT_ID },
    moveRequest: { fromAccountId: ACCOUNT_ID, networkSymbol: asNetworkSymbol('btc') },
    isNewAccountDialogOpen: true,
    historyAccountPreset: ACCOUNT_ID,
    openAccountIds: [ACCOUNT_ID],
});

describe('northStarSlice enterWallet', () => {
    it('closes what was open for the previous wallet when another one is selected', () => {
        const state = northStarReducer(
            withOpenDialogs(),
            northStarActions.enterWallet(OTHER_WALLET),
        );

        expect(state).toMatchObject({
            walletId: OTHER_WALLET,
            sidePanel: null,
            flowRequest: null,
            moveRequest: null,
            moveInFlight: null,
            isNewAccountDialogOpen: false,
            historyAccountPreset: null,
        });
    });

    it('closes them when the wallet is forgotten', () => {
        const state = northStarReducer(withOpenDialogs(), northStarActions.enterWallet(null));

        expect(state.sidePanel).toBeNull();
        expect(state.flowRequest).toBeNull();
    });

    it('leaves everything as it is while the same wallet stays on screen', () => {
        const before = withOpenDialogs();

        expect(northStarReducer(before, northStarActions.enterWallet(WALLET))).toBe(before);
    });
});
