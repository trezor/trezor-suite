import { Translation } from '@suite/intl';
import { Modal, Paragraph } from '@trezor/components';

type HideAccountWithBalanceModalProps = {
    onConfirm: () => void;
    onCancel: () => void;
};

export const HideAccountWithBalanceModal = ({
    onConfirm,
    onCancel,
}: HideAccountWithBalanceModalProps) => (
    <Modal
        heading={<Translation id="TR_HIDE_ACCOUNT_WITH_BALANCE_HEADING" />}
        onCancel={onCancel}
        bottomContent={
            <>
                <Modal.Button onClick={onConfirm} data-testid="@account/hide-with-balance/confirm">
                    <Translation id="TR_HIDE_ACCOUNT" />
                </Modal.Button>
                <Modal.Button onClick={onCancel} intent="neutral" priority="secondary">
                    <Translation id="TR_CANCEL" />
                </Modal.Button>
            </>
        }
    >
        <Paragraph>
            <Translation id="TR_HIDE_ACCOUNT_WITH_BALANCE_DESCRIPTION" />
        </Paragraph>
    </Modal>
);
