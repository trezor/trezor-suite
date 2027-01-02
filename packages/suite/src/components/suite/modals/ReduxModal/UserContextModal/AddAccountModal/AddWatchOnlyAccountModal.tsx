import { useState } from 'react';

import { isFulfilled } from '@reduxjs/toolkit';

import { Translation, type TranslationKey } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { injectAddressValidator } from '@suite-common/networks';
import { notificationsActions } from '@suite-common/toast-notifications';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type WatchOnlyAccountError,
    addWatchOnlyAccountThunk,
    fetchWatchOnlyAccountInfoThunk,
    looksLikeExtendedPrivateKey,
    selectEnabledNetworks,
    selectWatchOnlyWalletThunk,
} from '@suite-common/wallet-core';
import { isAddressBasedNetwork } from '@suite-common/wallet-utils';
import { Column, Input, Modal, Paragraph, Select } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useAccountSearch } from '#src/hooks/suite/useAccountSearch';
import { useSelector } from '#src/hooks/suite/useSelector';

type NetworkOption = { label: string; value: NetworkSymbol };

const addErrorMessages = {
    'fetch-failed': 'TR_WATCH_ONLY_ACCOUNT_NOT_FOUND',
    'private-key': 'TR_WATCH_ONLY_ACCOUNT_PRIVATE_KEY',
    'already-in-wallet': 'TR_WATCH_ONLY_ACCOUNT_ALREADY_IN_WALLET',
} as const satisfies Record<WatchOnlyAccountError, TranslationKey>;

type AddWatchOnlyAccountModalProps = {
    onCancel: () => void;
    onBackClick?: () => void;
};

export const AddWatchOnlyAccountModal = ({
    onCancel,
    onBackClick,
}: AddWatchOnlyAccountModalProps) => {
    const { addressValidator, dispatch } = useServices(injectAddressValidator, injectDispatch);
    const networkSymbols = useSelector(selectEnabledNetworks);
    const { setCoinFilter, setSearchString } = useAccountSearch();
    const [selectedSymbol, setSelectedSymbol] = useState<NetworkSymbol>();
    const [descriptor, setDescriptor] = useState('');
    const [addError, setAddError] = useState<WatchOnlyAccountError>();
    const [isAdding, setIsAdding] = useState(false);

    const symbol = selectedSymbol ?? networkSymbols[0];

    const networkOptions: NetworkOption[] = networkSymbols.map(networkSymbol => ({
        label: getNetwork(networkSymbol).name,
        value: networkSymbol,
    }));

    const isAddressBased = !symbol || isAddressBasedNetwork(getNetwork(symbol).networkType);
    const trimmedDescriptor = descriptor.trim();
    const isPrivateKey = looksLikeExtendedPrivateKey(trimmedDescriptor);
    const isAddressInvalid =
        !!symbol &&
        isAddressBased &&
        trimmedDescriptor !== '' &&
        !addressValidator.isAddressValid(symbol, trimmedDescriptor);

    const getErrorMessageId = (): TranslationKey | undefined => {
        if (isPrivateKey) return addErrorMessages['private-key'];
        if (isAddressInvalid) return 'TR_ADD_TOKEN_ADDRESS_NOT_VALID';

        return addError && addErrorMessages[addError];
    };

    const handleAddAccount = async () => {
        if (!symbol) return;

        setIsAdding(true);

        const fetchResult = await dispatch(
            fetchWatchOnlyAccountInfoThunk({ symbol, descriptor: trimmedDescriptor }),
        );

        if (!isFulfilled(fetchResult)) {
            setIsAdding(false);
            setAddError(fetchResult.payload?.error ?? 'fetch-failed');

            return;
        }

        const addResult = await dispatch(
            addWatchOnlyAccountThunk({ symbol, accountInfo: fetchResult.payload }),
        );

        setIsAdding(false);

        if (!isFulfilled(addResult)) {
            setAddError(addResult.payload?.error ?? 'fetch-failed');

            return;
        }

        const { accountType, index } = addResult.payload;

        dispatch(
            notificationsActions.addToast({
                type: 'account-added',
                networkName: getNetwork(symbol).name,
            }),
        );
        setSearchString(undefined);
        setCoinFilter([]);
        await dispatch(selectWatchOnlyWalletThunk());
        onCancel();
        dispatch(
            gotoThunk({
                routeName: 'wallet-index',
                params: { symbol, accountIndex: index, accountType },
            }),
        );
    };

    const errorMessageId = getErrorMessageId();

    return (
        <Modal
            onCancel={isAdding ? undefined : onCancel}
            onBackClick={isAdding ? undefined : onBackClick}
            width={600}
            heading={<Translation id="TR_ADD_WATCH_ONLY_ACCOUNT" />}
            bottomContent={
                <Modal.Button
                    onClick={handleAddAccount}
                    isDisabled={
                        !symbol || trimmedDescriptor === '' || isAddressInvalid || isPrivateKey
                    }
                    isLoading={isAdding}
                    data-testid="@modal/watch-only-account/add-button"
                >
                    <Translation id="TR_ADD_ACCOUNT" />
                </Modal.Button>
            }
        >
            <Column gap={16}>
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_ACCOUNT_IMPORTED_ANNOUNCEMENT" />
                </Paragraph>
                <Select<NetworkOption>
                    label={<Translation id="TR_NETWORK_TITLE" />}
                    options={networkOptions}
                    value={networkOptions.find(option => option.value === symbol)}
                    onChange={option => {
                        setSelectedSymbol(option.value);
                        setAddError(undefined);
                    }}
                    isDisabled={isAdding}
                    menuPortalTarget={document.body}
                    menuPortalZIndex={10_000}
                    data-testid="@modal/watch-only-account/network-select"
                />
                <Input
                    label={
                        <Translation
                            id={isAddressBased ? 'TR_ADDRESS' : 'TR_ACCOUNT_DETAILS_XPUB_HEADER'}
                        />
                    }
                    value={descriptor}
                    bottomText={errorMessageId ? <Translation id={errorMessageId} /> : null}
                    hasError={!!errorMessageId}
                    isDisabled={isAdding}
                    onChange={event => {
                        setDescriptor(event.target.value);
                        setAddError(undefined);
                    }}
                    data-testid="@modal/watch-only-account/descriptor-input"
                />
            </Column>
        </Modal>
    );
};
