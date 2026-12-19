import { useEffect, useRef, useState } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { type AccountKey } from '@suite-common/wallet-types';
import { Column, Input, Modal, Row, Text } from '@trezor/components';
import { isNotUndefined } from '@trezor/utils';

import { getReferenceKey } from '#src/reducers/wallet/accountFolders';
import { type FolderIconId } from '#src/types/wallet/accountFolders';

import { FolderIcon } from '../FolderIcon';
import { FolderAccountPicker } from './FolderAccountPicker';
import { FolderIconPicker } from './FolderIconPicker';
import { type AccountManager, type FolderDialogState } from './useManageAccounts';

type FolderDialogProps = {
    manager: AccountManager;
    dialog: FolderDialogState;
};

export const FolderDialog = ({ manager, dialog }: FolderDialogProps) => {
    const { folder } = dialog;
    const [icon, setIcon] = useState<FolderIconId>(folder?.icon ?? 'green');
    const [name, setName] = useState(folder?.name ?? '');
    const getReferences = (keys: AccountKey[]) =>
        keys
            .map(key => manager.byKey.get(key))
            .filter(isNotUndefined)
            .map(getReferenceKey);
    const [references, setReferences] = useState(() =>
        getReferences(
            folder?.accountKeys ??
                (dialog.action === 'edit' && dialog.accountKey ? [dialog.accountKey] : []),
        ),
    );
    const selected = new Set(
        references.map(reference => manager.byReference.get(reference)?.key).filter(isNotUndefined),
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
            sort: folder ? (folder.sort ?? 'custom') : 'network',
            icon,
            accountKeys: [...selected],
        });
    };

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
                <FolderAccountPicker
                    folderId={folder?.id}
                    selected={selected}
                    onChange={keys => setReferences(getReferences([...keys]))}
                />
            </Column>
        </Modal>
    );
};
