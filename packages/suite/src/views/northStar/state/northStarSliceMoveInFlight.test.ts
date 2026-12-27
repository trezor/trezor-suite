import { routerLocationChange } from '@suite/router';
import { notificationsActions } from '@suite-common/toast-notifications';
import { sendFormActions } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type NorthStarState,
    northStarActions,
    northStarInitialState,
    northStarReducer,
} from './northStarSlice';
import { type MoveInFlightStart } from '../move/moveInFlightUtils';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type LocationChange = Parameters<typeof routerLocationChange>[0];
type StoredTransaction = Parameters<typeof sendFormActions.storePrecomposedTransaction>[0];

// Public test vector: the all-"abandon" mnemonic's first Ethereum address.
const DESTINATION = '0x9858EfFD232B4033E47d90003D41EC34EcaEda94';
const ETH = asNetworkSymbol('eth');
const SOURCE_DESCRIPTOR = '0x0000000000000000000000000000000000000001';

const start: MoveInFlightStart = {
    toAccountId: 'state/1' as MultichainAccountId,
    sourceAccountKey: `${SOURCE_DESCRIPTOR}-eth-state` as AccountKey,
    destinationAddress: DESTINATION,
    networkSymbol: ETH,
    contractAddress: undefined,
};

const goTo = (routeName: string) =>
    routerLocationChange({
        pathname: '/',
        hash: `#/${routeName}`,
        route: { name: routeName },
    } as unknown as LocationChange);

const review = (address: string) =>
    sendFormActions.storePrecomposedTransaction({
        formState: { outputs: [{ type: 'payment', address, token: null }] },
    } as StoredTransaction);

const sent = (descriptor = SOURCE_DESCRIPTOR) =>
    notificationsActions.addToast({
        type: 'tx-sent',
        amount: '0.5',
        descriptor,
        symbol: ETH,
        txid: 'txid',
    });

const run = (...actions: Parameters<typeof northStarReducer>[1][]): NorthStarState =>
    actions.reduce(northStarReducer, northStarInitialState);

describe('a move in flight', () => {
    it('is ready to land once the reviewed move was sent', () => {
        const state = run(
            northStarActions.setMoveInFlight(start),
            goTo('wallet-send'),
            review(DESTINATION),
            sent(),
            goTo('wallet-index'),
        );

        expect(state.moveInFlight?.sent).toEqual({ amount: '0.5', symbol: 'ETH' });
    });

    it('is given up when the send form is left without sending', () => {
        const state = run(
            northStarActions.setMoveInFlight(start),
            goTo('wallet-send'),
            review(DESTINATION),
            goTo('suite-index'),
        );

        expect(state.moveInFlight).toBeNull();
    });

    it('survives the way to the send form', () => {
        const state = run(northStarActions.setMoveInFlight(start), goTo('suite-index'));

        expect(state.moveInFlight).not.toBeNull();
    });

    it('is dropped when the address was changed before sending', () => {
        const state = run(
            northStarActions.setMoveInFlight(start),
            goTo('wallet-send'),
            review(SOURCE_DESCRIPTOR),
            sent(),
        );

        expect(state.moveInFlight).toBeNull();
    });

    it('ignores a transaction sent from another account', () => {
        const state = run(
            northStarActions.setMoveInFlight(start),
            goTo('wallet-send'),
            review(DESTINATION),
            sent('0x0000000000000000000000000000000000000002'),
        );

        expect(state.moveInFlight?.sent).toBeNull();
    });
});
