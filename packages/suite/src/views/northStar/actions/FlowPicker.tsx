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

import { useStartSendReceiveWithAnalytics } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/hooks/useStartSendReceiveWithAnalytics';

import { type FlowAssetOption, pickFlowAccount } from './flowUtils';
import { AccountChoiceRow } from '../common/AccountChoiceRow';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import {
    type MultichainAccount,
    type MultichainAccountId,
} from '../multichainAccounts/multichainAccountTypes';
import { type FlowRequest, northStarActions } from '../state/northStarSlice';

type FlowPickerProps = {
    request: FlowRequest;
};

// Anything can be received, but only what the account holds can be sent.
const getAssetOptions = (account: MultichainAccount, request: FlowRequest) =>
    account.assets.filter(
        asset => request.kind === 'receive' || !new BigNumber(asset.amount).isZero(),
    );

/**
 * Asks only for what is still unknown: the account, then the asset. With one choice a step is
 * skipped, and once both are known Suite's own receive or send flow takes over.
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
    const { startSend, startReceive } = useStartSendReceiveWithAnalytics();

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

        if (request.kind === 'receive') {
            startReceive(account);
        } else {
            startSend({ account, contractAddress: asset.contractAddress });
        }
    };

    if (chosenAccount === undefined) {
        return (
            <Modal
                heading={<Translation id="TR_NS_CHOOSE_ACCOUNT" />}
                onCancel={close}
                data-testid="@north-star/flow-picker/accounts"
            >
                <Column gap={4}>
                    {multichainAccounts.map(account => (
                        <AccountChoiceRow
                            key={account.id}
                            multichainAccountId={account.id}
                            onClick={() => setChosenAccountId(account.id)}
                        />
                    ))}
                </Column>
            </Modal>
        );
    }

    const options = getAssetOptions(chosenAccount, request);

    return (
        <Modal
            heading={<Translation id="TR_NS_CHOOSE_ASSET" />}
            onCancel={close}
            onBackClick={
                request.multichainAccountId === undefined && multichainAccounts.length > 1
                    ? () => setChosenAccountId(undefined)
                    : undefined
            }
            data-testid="@north-star/flow-picker/assets"
        >
            {options.length === 0 ? (
                <Paragraph typographyStyle="body-md" color="contentSecondary">
                    <Translation
                        id={
                            request.kind === 'receive'
                                ? 'TR_NS_NO_NETWORKS_YET'
                                : 'TR_NS_NOTHING_TO_SEND'
                        }
                    />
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
        </Modal>
    );
};
