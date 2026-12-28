import { useState } from 'react';
import { useSelector } from 'react-redux';

import { AssetItem } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Column, Modal, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type FlowAssetOption, pickFlowAccount } from './flowUtils';
import { useStartFlowSend } from './useStartFlowSend';
import { AccountChoiceRow } from '../common/AccountChoiceRow';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import {
    type MultichainAccount,
    type MultichainAccountId,
} from '../multichainAccounts/multichainAccountTypes';
import { ReceivePicker } from '../receive/ReceivePicker';
import { type FlowRequest, northStarActions } from '../state/northStarSlice';
import { ListIncompleteNote } from '../status/ListIncompleteNote';

type FlowPickerProps = {
    request: FlowRequest;
};

// Only what the account holds can be sent.
const getSendableAssets = (account: MultichainAccount) =>
    account.assets.filter(asset => !new BigNumber(asset.amount).isZero());

/**
 * Asks only for what is still unknown: the account, then the asset. With one choice a step is
 * skipped, and once both are known Suite's own send flow takes over. Receiving has steps of its
 * own after the account, because it also has to say which network the address is on.
 */
export const FlowPicker = ({ request }: FlowPickerProps) => {
    const multichainAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state),
    );
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const [chosenAccountId, setChosenAccountId] = useState<MultichainAccountId | undefined>(
        request.multichainAccountId ??
            (multichainAccounts.length === 1 ? multichainAccounts[0]?.id : undefined),
    );
    const { dispatch } = useServices(injectDispatch);
    const startSend = useStartFlowSend();

    const close = () => dispatch(northStarActions.requestFlow(null));

    const chosenAccount = multichainAccounts.find(({ id }) => id === chosenAccountId);

    const start = (multichainAccount: MultichainAccount, asset: FlowAssetOption) => {
        const account = pickFlowAccount({
            kind: request.kind,
            accounts: networkAccounts.filter(({ key }) =>
                multichainAccount.accountKeys.includes(key),
            ),
            asset,
            accountType: request.accountType,
        });

        close();

        if (account === undefined) {
            return;
        }

        startSend({ request: { ...request, contractAddress: asset.contractAddress }, account });
    };

    if (chosenAccount === undefined) {
        return (
            <Modal
                heading={<Translation id="TR_NS_CHOOSE_ACCOUNT" />}
                onCancel={close}
                data-testid="@north-star/flow-picker/accounts"
            >
                <Column gap={12} alignItems="stretch">
                    <ListIncompleteNote />
                    {multichainAccounts.length === 0 ? (
                        <Paragraph typographyStyle="body-md" color="contentSecondary">
                            <Translation id="TR_NS_NO_ACCOUNTS" />
                        </Paragraph>
                    ) : (
                        <Column gap={4}>
                            {multichainAccounts.map(account => (
                                <AccountChoiceRow
                                    key={account.id}
                                    multichainAccountId={account.id}
                                    onClick={() => setChosenAccountId(account.id)}
                                />
                            ))}
                        </Column>
                    )}
                </Column>
            </Modal>
        );
    }

    const backToAccounts =
        request.multichainAccountId === undefined && multichainAccounts.length > 1
            ? () => setChosenAccountId(undefined)
            : undefined;

    if (request.kind === 'receive') {
        return (
            <ReceivePicker
                // Another account has other assets and networks, so its steps start afresh.
                key={chosenAccount.id}
                account={chosenAccount}
                request={request}
                onBack={backToAccounts}
                onClose={close}
            />
        );
    }

    const options = getSendableAssets(chosenAccount);

    return (
        <Modal
            heading={<Translation id="TR_NS_CHOOSE_ASSET" />}
            onCancel={close}
            onBackClick={backToAccounts}
            data-testid="@north-star/flow-picker/assets"
        >
            <Column gap={12} alignItems="stretch">
                <ListIncompleteNote />
                {options.length === 0 ? (
                    <Paragraph typographyStyle="body-md" color="contentSecondary">
                        <Translation id="TR_NS_NOTHING_TO_SEND" />
                    </Paragraph>
                ) : (
                    <Column gap={4}>
                        {options.map(asset => (
                            <AssetItem
                                key={asset.key}
                                networkSymbol={asset.networkSymbol}
                                contractAddress={asset.contractAddress}
                                balance={{
                                    cryptoAmount: asset.amount,
                                    fiatAmount:
                                        asset.fiatValue === undefined
                                            ? null
                                            : asBaseCurrencyAmount(asset.fiatValue),
                                }}
                                onClick={() => start(chosenAccount, asset)}
                            />
                        ))}
                    </Column>
                )}
            </Column>
        </Modal>
    );
};
