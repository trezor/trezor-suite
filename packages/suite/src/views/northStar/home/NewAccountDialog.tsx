import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { Modal } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AccountAppearanceFields } from '../common/AccountAppearanceFields';
import {
    type MultichainAccountsRootState,
    selectNextMultichainAccountIndex,
} from '../multichainAccounts/multichainAccountSelectors';
import { createMultichainAccountThunk } from '../multichainAccounts/multichainAccountThunks';
import { type MultichainAccountIcon } from '../multichainAccounts/multichainAccountTypes';
import {
    getDefaultMultichainAccountColour,
    getDefaultMultichainAccountIcon,
    getDefaultMultichainAccountName,
} from '../multichainAccounts/multichainAccountUtils';
import { northStarActions } from '../state/northStarSlice';

/** Asks for a name, an icon and a colour, then adds an empty account at the next number. */
export const NewAccountDialog = () => {
    const nextIndex = useSelector((state: MultichainAccountsRootState) =>
        selectNextMultichainAccountIndex(state),
    );
    const [name, setName] = useState(getDefaultMultichainAccountName(nextIndex));
    const [icon, setIcon] = useState<MultichainAccountIcon>(
        getDefaultMultichainAccountIcon(nextIndex),
    );
    const [colour, setColour] = useState(getDefaultMultichainAccountColour(nextIndex));
    const { dispatch } = useServices(injectDispatch);

    const close = () => dispatch(northStarActions.setIsNewAccountDialogOpen(false));

    const create = () => {
        if (name.trim() === '') {
            return;
        }

        dispatch(createMultichainAccountThunk({ name: name.trim(), icon, colour }));
        close();
    };

    return (
        <Modal
            heading={<Translation id="TR_NS_NEW_ACCOUNT" />}
            onCancel={close}
            data-testid="@north-star/new-account"
            bottomContent={
                <>
                    <Modal.Button
                        onClick={create}
                        isDisabled={name.trim() === ''}
                        data-testid="@north-star/new-account/create"
                    >
                        <Translation id="TR_NS_CREATE_ACCOUNT" />
                    </Modal.Button>
                    <Modal.Button intent="neutral" priority="secondary" onClick={close}>
                        <Translation id="TR_NS_CANCEL" />
                    </Modal.Button>
                </>
            }
        >
            <AccountAppearanceFields
                name={name}
                icon={icon}
                colour={colour}
                onNameChange={setName}
                onIconChange={setIcon}
                onColourChange={setColour}
                onSubmit={create}
            />
        </Modal>
    );
};
