import { type ReactNode, useEffect, useRef, useState } from 'react';
import { shallowEqual, useSelector } from 'react-redux';

import { getDefaultAccountLabel } from '@suite/account';
import { Translation, useTranslation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type TradingAssetOption } from '@suite-common/trading';
import { selectIsEvmAccountEnabled } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Banner, Column, Modal, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { TokenIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { useReduxAccountSearchActions } from '#src/hooks/suite/useAccountSearch';
import { selectAccountSearch } from '#src/reducers/wallet/accountSearchReducer';
import { type AccountFolder } from '#src/types/wallet/accountFolders';

import { GlobalSendReceiveAssetDescription } from '../../components/GlobalSendReceiveAssetDescription';
import {
    type AddFolderReceiveAccountThunkState,
    addFolderReceiveAccountThunk,
    selectFolderReceiveDestination,
} from '../addFolderReceiveAccountThunk';

type GlobalReceiveFolderStepProps = {
    heading: ReactNode;
    asset: TradingAssetOption;
    folder: AccountFolder;
    onSubmit: (account: Account) => void;
    onBack?: () => void;
    onCancel: () => void;
};

export const GlobalReceiveFolderStep = ({
    heading,
    asset,
    folder,
    onSubmit,
    onBack,
    onCancel,
}: GlobalReceiveFolderStepProps) => {
    const symbol = asset.networkSymbol;
    const evmEnabled = useSelector(selectIsEvmAccountEnabled);
    const destination = useSelector(
        (state: AddFolderReceiveAccountThunkState) => selectFolderReceiveDestination(state, symbol),
        shallowEqual,
    );
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();
    const { setSearchString, setCoinFilter } = useReduxAccountSearchActions();
    const { coinFilter } = useSelector(selectAccountSearch);
    const [isAdding, setIsAdding] = useState(false);
    const [hasError, setHasError] = useState(false);
    const request = useRef<{ abort: () => void } | undefined>(undefined);
    const hasEmptyAccount =
        destination === 'MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT' ||
        destination === 'MODAL_ADD_ACCOUNT_PREVIOUS_EMPTY';

    useEffect(
        () => () => {
            request.current?.abort();
            request.current = undefined;
        },
        [],
    );

    const addAccount = async () => {
        if (typeof destination === 'string' || request.current) return;

        setHasError(false);
        setIsAdding(true);
        const pending = dispatch(
            addFolderReceiveAccountThunk({ symbol, folderId: folder.id, index: destination.index }),
        );
        request.current = pending;
        const result = await pending;
        if (request.current !== pending) return;
        request.current = undefined;
        setIsAdding(false);
        if (!addFolderReceiveAccountThunk.fulfilled.match(result) || !result.payload) {
            setHasError(true);

            return;
        }

        setSearchString(undefined);
        if (coinFilter.length && !coinFilter.includes(symbol)) setCoinFilter([]);
        onSubmit(result.payload);
    };

    return (
        <Modal
            width={480}
            heading={heading}
            description={<GlobalSendReceiveAssetDescription asset={asset} />}
            onBackClick={onBack}
            onCancel={onCancel}
            data-testid="@global-receive/modal"
            bottomContent={
                hasEmptyAccount ? (
                    <Modal.Button
                        onClick={() => {
                            onCancel();
                            dispatch(gotoThunk({ routeName: 'suite-manage-accounts' }));
                        }}
                    >
                        <Translation id="TR_MANAGE_ACCOUNTS" />
                    </Modal.Button>
                ) : (
                    <Modal.Button
                        isLoading={isAdding}
                        isDisabled={typeof destination === 'string'}
                        onClick={addAccount}
                        data-testid="@global-receive/add-to-folder"
                    >
                        <Translation id="TR_GLOBAL_RECEIVE_FOLDER_CONTINUE" />
                    </Modal.Button>
                )
            }
        >
            {typeof destination === 'string' ? (
                <Banner intent="warning" description={<Translation id={destination} />} />
            ) : (
                <Column gap={12}>
                    <Row gap={12}>
                        <TokenIcon networkSymbol={symbol} size={32} />
                        <Text typographyStyle="body-md-strong" overflowWrap="anywhere">
                            <Translation
                                id={
                                    destination.index === 0 ||
                                    (destination.lastAccount.visible &&
                                        destination.index === destination.lastAccount.index)
                                        ? 'TR_GLOBAL_RECEIVE_FOLDER_ADD'
                                        : 'TR_GLOBAL_RECEIVE_FOLDER_CREATE'
                                }
                                values={{
                                    account: getDefaultAccountLabel(
                                        translationString,
                                        {
                                            ...destination.lastAccount,
                                            visible: true,
                                            index: destination.index,
                                        },
                                        evmEnabled,
                                    ),
                                    folder: folder.name,
                                }}
                            />
                        </Text>
                    </Row>
                    <Text intent="neutral" priority="secondary">
                        <Translation
                            id="TR_GLOBAL_RECEIVE_FOLDER_NEW_DESCRIPTION"
                            values={{ network: asset.networkName }}
                        />
                    </Text>
                    {hasError && (
                        <Banner
                            intent="critical"
                            description={<Translation id="TR_GLOBAL_RECEIVE_NO_ACCOUNT_FOUND" />}
                        />
                    )}
                </Column>
            )}
        </Modal>
    );
};
