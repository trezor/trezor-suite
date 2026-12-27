import { useState } from 'react';

import { Translation } from '@suite/intl';
import { Button, Column, Row } from '@trezor/components';

import { useDetailsToast } from './useDetailsToast';
import { useUpdateMultichainAccount } from './useUpdateMultichainAccount';
import { AccountAppearanceFields } from '../common/AccountAppearanceFields';
import {
    type MultichainAccountIcon,
    type MultichainAccountId,
} from '../multichainAccounts/multichainAccountTypes';

type AccountEditFormProps = {
    multichainAccountId: MultichainAccountId;
    name: string;
    icon: MultichainAccountIcon;
    colour: string;
    onDone: () => void;
};

/** Edits name, icon and colour in place. Nothing is saved until the user says so. */
export const AccountEditForm = ({
    multichainAccountId,
    name: currentName,
    icon: currentIcon,
    colour: currentColour,
    onDone,
}: AccountEditFormProps) => {
    const [name, setName] = useState(currentName);
    const [icon, setIcon] = useState(currentIcon);
    const [colour, setColour] = useState(currentColour);
    const updateMultichainAccount = useUpdateMultichainAccount(multichainAccountId);
    const showToast = useDetailsToast();

    const save = () => {
        if (name.trim() === '') {
            return;
        }

        updateMultichainAccount({ name: name.trim(), icon, colour });
        showToast('TR_NS_ACCOUNT_UPDATED');
        onDone();
    };

    return (
        <Column gap={16} alignItems="stretch" data-testid="@north-star/account-details/edit-form">
            <AccountAppearanceFields
                name={name}
                icon={icon}
                colour={colour}
                onNameChange={setName}
                onIconChange={setIcon}
                onColourChange={setColour}
                onSubmit={save}
            />
            <Row gap={8}>
                <Button
                    size="small"
                    onClick={save}
                    isDisabled={name.trim() === ''}
                    data-testid="@north-star/account-details/save"
                >
                    <Translation id="TR_NS_SAVE" />
                </Button>
                <Button size="small" intent="neutral" priority="secondary" onClick={onDone}>
                    <Translation id="TR_NS_CANCEL" />
                </Button>
            </Row>
        </Column>
    );
};
