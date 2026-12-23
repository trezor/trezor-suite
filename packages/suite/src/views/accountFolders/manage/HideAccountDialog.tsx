import { AccountLabel } from '@suite/account';
import { Translation } from '@suite/intl';
import { Banner, Box, Column, Modal, Row, Text } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { ManagedBalance } from './ManagedBalance';
import { type AccountManager, type HideDialogState } from './useManageAccounts';

type HideAccountDialogProps = {
    manager: AccountManager;
    dialog: HideDialogState;
};

export const HideAccountDialog = ({ manager, dialog }: HideAccountDialogProps) => {
    const { accountReference, folder, warning } = dialog;
    const account = manager.byReference.get(accountReference);
    const close = () => manager.setDialog(undefined);

    if (!account) return null;

    return (
        <Modal
            width={480}
            onCancel={close}
            heading={<Translation id="TR_HIDE_ACCOUNT_TITLE" />}
            bottomContent={
                <>
                    <Modal.Button intent="neutral" priority="secondary" onClick={close}>
                        <Translation id="TR_CANCEL" />
                    </Modal.Button>
                    <Modal.Button
                        onClick={() => manager.confirmHide(dialog)}
                        data-testid="@manage-accounts/confirm-hide"
                    >
                        <Translation id="TR_HIDE_ACCOUNT" />
                    </Modal.Button>
                </>
            }
        >
            <Column gap={16}>
                <Row gap={12}>
                    <TokenIcon networkSymbol={account.symbol} size={24} />
                    <Box flex="1" minWidth={0}>
                        <AccountLabel
                            account={account}
                            showAccountTypeBadge
                            accountTypeBadgeSize="small"
                        />
                    </Box>
                    <ManagedBalance accountKeys={account.key} />
                </Row>
                {folder && (
                    <Text overflowWrap="anywhere">
                        <Translation
                            id="TR_HIDE_ACCOUNT_FROM_FOLDER"
                            values={{ folder: <strong>{folder.name}</strong> }}
                        />
                    </Text>
                )}
                {warning && (
                    <Banner
                        intent="warning"
                        icon
                        title={<Translation id={warning} />}
                        description={<Translation id="TR_HIDE_ACCOUNT_DESCRIPTION" />}
                    />
                )}
            </Column>
        </Modal>
    );
};
