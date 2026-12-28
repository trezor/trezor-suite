import { gotoThunk } from '@suite/router';
import { type TokenAddress } from '@suite-common/tokens';
import { sendFormActions } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { type Protocol } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

import { fillSendForm, saveCoinProtocol } from '#src/actions/suite/protocolActions';

import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { northStarActions } from '../state/northStarSlice';

type StartMoveParams = {
    source: Account;
    /** A payment scheme of the source's network, which is how the send form takes a prefill. */
    scheme: Protocol;
    address: string;
    contractAddress: TokenAddress | undefined;
    amount: string | undefined;
    /**
     * The account a move goes to. With it the send is followed to its end, and the user lands on
     * that account once it is sent. Left out for a send to an address that was only prefilled.
     */
    moveToAccountId?: MultichainAccountId;
};

/**
 * Hands a move over to Suite's send form. The form is prefilled the way a payment link fills it,
 * and from there on the move is one ordinary send: the same review, the same check of the
 * address on the Trezor, the same signing.
 */
export const useStartMove = () => {
    const { dispatch } = useServices(injectDispatch);

    return ({
        source,
        scheme,
        address,
        contractAddress,
        amount,
        moveToAccountId,
    }: StartMoveParams) => {
        dispatch(
            northStarActions.setMoveInFlight(
                moveToAccountId === undefined
                    ? null
                    : {
                          toAccountId: moveToAccountId,
                          sourceAccountKey: source.key,
                          destinationAddress: address,
                          networkSymbol: source.symbol,
                          contractAddress,
                      },
            ),
        );
        // A draft left in the form would win over the prefill.
        dispatch(sendFormActions.removeDraft({ accountKey: source.key }));
        dispatch(saveCoinProtocol({ scheme, address, amount, token: contractAddress }));
        dispatch(fillSendForm(true));
        dispatch(
            gotoThunk({
                routeName: 'wallet-send',
                params: {
                    symbol: source.symbol,
                    accountIndex: source.index,
                    accountType: source.accountType,
                },
            }),
        );
    };
};
