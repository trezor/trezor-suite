import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation, useTranslation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { type NetworksRootState, selectNetworkConfig } from '@suite-common/networks';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { getAccountTypeName } from '@suite-common/wallet-utils';
import { Column, Input, Modal, Select } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { MoveCheckNotice } from './MoveCheckNotice';
import { type MoveCheck, checkMove } from './moveChecks';
import { findMoveDestination, findMoveSources, getMoveDestinationAddress } from './moveUtils';
import { useStartMove } from './useStartMove';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import {
    type MultichainAccountId,
    type MultichainAssetKey,
} from '../multichainAccounts/multichainAccountTypes';
import { type MoveRequest, northStarActions } from '../state/northStarSlice';

type MoveDialogProps = {
    request: MoveRequest;
};

type AccountOption = {
    value: MultichainAccountId;
    label: string;
};

type AssetOption = {
    value: MultichainAssetKey;
    label: string;
};

type AddressTypeOption = {
    value: string;
    label: string;
};

type MoveDialogState = DeviceRootState & NetworksRootState;

const NOTHING_TO_MOVE: MoveCheck = { status: 'blocked', reason: 'nothing-to-move' };

/**
 * Moves an asset from one of the user's accounts to another. It only gathers what the move is
 * and checks that it can work; the transaction itself is made in Suite's send form.
 */
export const MoveDialog = ({ request }: MoveDialogProps) => {
    const multichainAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state),
    );
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const device = useSelector((state: MoveDialogState) => selectSelectedDevice(state));
    const [fromAccountId, setFromAccountId] = useState(
        request.fromAccountId ?? multichainAccounts.find(({ assets }) => assets.length > 0)?.id,
    );
    const [toAccountId, setToAccountId] = useState(request.toAccountId);
    const [assetKey, setAssetKey] = useState<MultichainAssetKey | undefined>(undefined);
    const [sourceAccountType, setSourceAccountType] = useState<string | undefined>(undefined);
    const [amount, setAmount] = useState(request.amount ?? '');
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();
    const startMove = useStartMove();

    const fromAccount = multichainAccounts.find(({ id }) => id === fromAccountId);
    // The destination is never the source: a stale choice falls back to the first other account.
    const toAccount =
        multichainAccounts.find(({ id }) => id === toAccountId && id !== fromAccountId) ??
        multichainAccounts.find(({ id }) => id !== fromAccountId);

    // Only what the source can actually send is offered.
    const movableAssets =
        fromAccount === undefined
            ? []
            : fromAccount.assets.filter(
                  candidate =>
                      findMoveSources({
                          multichainAccount: fromAccount,
                          networkAccounts,
                          networkSymbol: candidate.networkSymbol,
                          contractAddress: candidate.contractAddress,
                      }).length > 0,
              );
    const asset =
        movableAssets.find(({ key }) => key === assetKey) ??
        movableAssets.find(
            candidate =>
                candidate.networkSymbol === request.networkSymbol &&
                candidate.contractAddress === request.contractAddress,
        ) ??
        movableAssets[0];

    const sources =
        fromAccount === undefined || asset === undefined
            ? []
            : findMoveSources({
                  multichainAccount: fromAccount,
                  networkAccounts,
                  networkSymbol: asset.networkSymbol,
                  contractAddress: asset.contractAddress,
              });
    // Bitcoin can sit under several address types; the one holding the most goes first.
    const source = sources.find(account => account.accountType === sourceAccountType) ?? sources[0];
    const destination =
        toAccount === undefined || asset === undefined
            ? undefined
            : findMoveDestination({
                  multichainAccount: toAccount,
                  networkAccounts,
                  networkSymbol: asset.networkSymbol,
              });
    const scheme = useSelector((state: MoveDialogState) =>
        asset === undefined
            ? undefined
            : selectNetworkConfig(state, asset.networkSymbol)?.protocols[0],
    );

    const check =
        source === undefined || asset === undefined
            ? NOTHING_TO_MOVE
            : checkMove({
                  source,
                  destination,
                  contractAddress: asset.contractAddress,
                  amount,
              });
    const destinationAddress =
        destination === undefined ? undefined : getMoveDestinationAddress(destination);
    // The notice names a network even when there is nothing to move.
    const noticeNetworkSymbol =
        asset?.networkSymbol ?? request.networkSymbol ?? networkAccounts[0]?.symbol;

    const close = () => dispatch(northStarActions.requestMove(null));

    const handleContinue = () => {
        if (
            source === undefined ||
            asset === undefined ||
            scheme === undefined ||
            destinationAddress === undefined
        ) {
            return;
        }

        close();
        startMove({
            source,
            scheme,
            address: destinationAddress,
            contractAddress: asset.contractAddress,
            amount: amount === '' ? undefined : amount,
        });
    };

    const handleAddNetwork = () => {
        if (device === undefined || asset === undefined) {
            return;
        }

        close();
        dispatch(openModal({ type: 'add-account', device, symbol: asset.networkSymbol }));
    };

    const accountOptions: AccountOption[] = multichainAccounts.map(({ id, name }) => ({
        value: id,
        label: name,
    }));
    const destinationOptions = accountOptions.filter(({ value }) => value !== fromAccountId);
    const assetOptions: AssetOption[] = movableAssets.map(candidate => ({
        value: candidate.key,
        label: `${candidate.tokenSymbol?.toUpperCase() ?? getNetworkDisplaySymbol(candidate.networkSymbol)} · ${getNetwork(candidate.networkSymbol).name}`,
    }));
    const addressTypeOptions: AddressTypeOption[] = sources.map(
        ({ accountType, path, networkType }) => {
            const name = getAccountTypeName({ path, accountType, networkType });

            return {
                value: accountType,
                label: name === null ? accountType : translationString(name),
            };
        },
    );

    const isNetworkMissing =
        check.status === 'blocked' && check.reason === 'destination-network-missing';
    const canContinue =
        check.status === 'ok' && scheme !== undefined && destinationAddress !== undefined;

    return (
        <Modal
            heading={<Translation id="TR_NS_MOVE_TITLE" />}
            onCancel={close}
            data-testid="@north-star/move"
            bottomContent={
                <>
                    {isNetworkMissing && toAccount !== undefined && asset !== undefined ? (
                        <Modal.Button
                            onClick={handleAddNetwork}
                            isDisabled={device === undefined}
                            data-testid="@north-star/move/add-network"
                        >
                            <Translation
                                id="TR_NS_MOVE_ADD_NETWORK"
                                values={{
                                    network: getNetwork(asset.networkSymbol).name,
                                    account: toAccount.name,
                                }}
                            />
                        </Modal.Button>
                    ) : (
                        <Modal.Button
                            onClick={handleContinue}
                            isDisabled={!canContinue}
                            data-testid="@north-star/move/continue"
                        >
                            <Translation id="TR_NS_MOVE_CONTINUE" />
                        </Modal.Button>
                    )}
                    <Modal.Button intent="neutral" priority="secondary" onClick={close}>
                        <Translation id="TR_NS_CANCEL" />
                    </Modal.Button>
                </>
            }
        >
            <Column gap={16} alignItems="stretch">
                <Select
                    label={<Translation id="TR_NS_MOVE_FROM" />}
                    size="small"
                    options={accountOptions}
                    value={accountOptions.find(({ value }) => value === fromAccount?.id)}
                    onChange={(option: AccountOption) => setFromAccountId(option.value)}
                    data-testid="@north-star/move/from"
                />
                <Select
                    label={<Translation id="TR_NS_MOVE_TO" />}
                    size="small"
                    options={destinationOptions}
                    value={destinationOptions.find(({ value }) => value === toAccount?.id)}
                    onChange={(option: AccountOption) => setToAccountId(option.value)}
                    data-testid="@north-star/move/to"
                />
                <Select
                    label={<Translation id="TR_NS_MOVE_ASSET" />}
                    size="small"
                    options={assetOptions}
                    value={assetOptions.find(({ value }) => value === asset?.key)}
                    onChange={(option: AssetOption) => setAssetKey(option.value)}
                    data-testid="@north-star/move/asset"
                />
                {sources.length > 1 && (
                    <Select
                        label={<Translation id="TR_NS_MOVE_ADDRESS_TYPE" />}
                        size="small"
                        options={addressTypeOptions}
                        value={addressTypeOptions.find(
                            ({ value }) => value === source?.accountType,
                        )}
                        onChange={(option: AddressTypeOption) => setSourceAccountType(option.value)}
                        data-testid="@north-star/move/address-type"
                    />
                )}
                <Input
                    label={<Translation id="TR_NS_MOVE_AMOUNT" />}
                    size="small"
                    inputMode="decimal"
                    value={amount}
                    onChange={event => setAmount(event.target.value.replace(',', '.'))}
                    data-testid="@north-star/move/amount"
                />
                {noticeNetworkSymbol !== undefined && (
                    <MoveCheckNotice
                        check={check}
                        networkSymbol={noticeNetworkSymbol}
                        sourceName={fromAccount?.name ?? ''}
                        destinationName={toAccount?.name ?? ''}
                    />
                )}
            </Column>
        </Modal>
    );
};
