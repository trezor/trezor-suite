import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { AccountLabel } from '@suite/account';
import { Translation, useTranslation } from '@suite/intl';
import { selectAllAccountsToList } from '@suite-common/wallet-core';
import { Checkbox, Column, Input, Modal, Row, Text } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { type FolderIconId } from '#src/types/wallet/accountFolders';

import { FolderIcon } from '../FolderIcon';
import { FolderIconPicker } from './FolderIconPicker';
import { type AccountManager, type FolderDialogState } from './useManageAccounts';

type FolderDialogProps = {
    manager: AccountManager;
    dialog: FolderDialogState;
};

export const FolderDialog = ({ manager, dialog }: FolderDialogProps) => {
    const hidden = new Set(manager.hiddenAccountKeys);
    const accounts = useSelector(selectAllAccountsToList).filter(
        account => !hidden.has(account.key),
    );
    const { folder } = dialog;
    const [icon, setIcon] = useState<FolderIconId>(folder?.icon ?? 'green');
    const [name, setName] = useState(folder?.name ?? '');
    const [selected, setSelected] = useState(
        () =>
            new Set(
                folder?.accountKeys ??
                    (dialog.action === 'edit' && dialog.accountKey ? [dialog.accountKey] : []),
            ),
    );
    const { translationString } = useTranslation();
    const nameRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        nameRef.current?.focus();
    }, []);

    const close = () => manager.setDialog(undefined);
    const cancel = (
        <Modal.Button intent="neutral" priority="secondary" onClick={close}>
            <Translation id="TR_CANCEL" />
        </Modal.Button>
    );

    if (dialog.action === 'remove') {
        return (
            <Modal
                width={480}
                onCancel={close}
                heading={<Translation id="TR_REMOVE_FOLDER" />}
                bottomContent={
                    <>
                        {cancel}
                        <Modal.Button
                            intent="critical"
                            onClick={() => manager.removeFolder(dialog.folder)}
                            data-testid="@manage-accounts/remove"
                        >
                            <Translation id="TR_REMOVE_FOLDER" />
                        </Modal.Button>
                    </>
                }
            >
                <Column gap={12}>
                    <Row gap={8}>
                        <FolderIcon folder={dialog.folder} size={20} />
                        <Text typographyStyle="body-md-strong" overflowWrap="anywhere">
                            {dialog.folder.name}
                        </Text>
                    </Row>
                    <Translation id="TR_REMOVE_FOLDER_DETAIL" />
                </Column>
            </Modal>
        );
    }

    const trimmed = name.trim();
    const reserved = [
        translationString('TR_HOME'),
        translationString('TR_HIDDEN'),
        translationString('TR_ACCOUNT_FOLDERS_HIDDEN_ACCOUNTS'),
        translationString('TR_NO_FOLDER'),
        ...manager.folders.filter(entry => entry.id !== folder?.id).map(entry => entry.name),
    ];
    const isTaken = reserved.some(value => value.toLowerCase() === trimmed.toLowerCase());
    const canSave = trimmed.length > 0 && !isTaken;
    const save = () => {
        if (!canSave) return;
        manager.saveFolder({
            id: folder?.id ?? crypto.randomUUID(),
            name: trimmed,
            icon,
            accountKeys: [...selected],
        });
    };
    const owners = new Map(
        manager.folders.flatMap(entry => entry.accountKeys.map(key => [key, entry] as const)),
    );

    return (
        <Modal
            width={480}
            onCancel={close}
            heading={<Translation id={folder ? 'TR_EDIT_FOLDER' : 'TR_NEW_FOLDER'} />}
            bottomContent={
                <>
                    {cancel}
                    <Modal.Button
                        isDisabled={!canSave}
                        onClick={save}
                        data-testid="@manage-accounts/save"
                    >
                        <Translation id={folder ? 'TR_SAVE' : 'TR_CREATE_FOLDER'} />
                    </Modal.Button>
                </>
            }
        >
            <Column gap={16}>
                <Input
                    label={<Translation id="TR_FOLDER_NAME" />}
                    value={name}
                    innerRef={nameRef}
                    maxLength={32}
                    hasError={isTaken}
                    bottomText={isTaken && <Translation id="TR_FOLDER_NAME_TAKEN" />}
                    onChange={event => setName(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                            event.preventDefault();
                            save();
                        }
                    }}
                    data-testid="@manage-accounts/name"
                />
                <FolderIconPicker value={icon} onChange={setIcon} />
                {accounts.map(account => {
                    const owner = owners.get(account.key);

                    return (
                        <Checkbox
                            key={account.key}
                            isChecked={selected.has(account.key)}
                            onChange={() => {
                                const next = new Set(selected);
                                if (next.has(account.key)) next.delete(account.key);
                                else next.add(account.key);
                                setSelected(next);
                            }}
                            data-testid={`@manage-accounts/select/${account.symbol}/${account.accountType}/${account.index}`}
                        >
                            <Row gap={8}>
                                <TokenIcon networkSymbol={account.symbol} size={20} />
                                <AccountLabel
                                    account={account}
                                    showAccountTypeBadge
                                    accountTypeBadgeSize="small"
                                />
                                {owner && owner.id !== folder?.id && (
                                    <Text
                                        typographyStyle="body-sm"
                                        priority="secondary"
                                        ellipsisLineCount={1}
                                    >
                                        {owner.name}
                                    </Text>
                                )}
                            </Row>
                        </Checkbox>
                    );
                })}
            </Column>
        </Modal>
    );
};
