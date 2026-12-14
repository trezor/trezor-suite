import { Translation } from '@suite/intl';
import { openDeferredModal } from '@suite/modal';
import { MAX_CONTACT_NAME_LENGTH } from '@suite-common/contacts';
import { Banner, Button, Column, Input, Modal, Paragraph, Row, Text } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { FirstPassphraseContactNote } from './FirstPassphraseContactNote';
import { useAddContactForm } from './useAddContactForm';
import { ContactNameErrorMessage } from '../../ContactNameErrorMessage';
import { ContactsErrorMessage } from '../../ContactsErrorMessage';

export type AddContactModalProps = {
    staticSessionId: StaticSessionId;
    onClose: () => void;
};

export const AddContactModal = ({ staticSessionId, onClose }: AddContactModalProps) => {
    const form = useAddContactForm({ onAdded: onClose });
    const { dispatch } = useServices(injectDispatch);

    const isConfirming = form.step === 'confirming';
    const isQueued = form.step === 'queued';

    const scanNpub = async () => {
        const scanned = await dispatch(openDeferredModal({ type: 'qr-reader' }));

        if (typeof scanned === 'string') {
            form.setNpub(scanned.trim().replace(/^nostr:/i, ''));
        }
    };

    return (
        <Modal
            heading={<Translation id="TR_CONTACTS_ADD" />}
            width={600}
            onCancel={isConfirming ? undefined : onClose}
            isBackdropCancelable={!isConfirming}
            bottomContent={
                isQueued ? (
                    <Modal.Button onClick={onClose}>
                        <Translation id="TR_CLOSE" />
                    </Modal.Button>
                ) : (
                    <>
                        <Modal.Button
                            isLoading={isConfirming}
                            onClick={form.submit}
                            data-testid="@contacts/add/submit"
                        >
                            <Translation id="TR_CONTACTS_ADD" />
                        </Modal.Button>
                        <Modal.Button
                            intent="neutral"
                            priority="secondary"
                            isDisabled={isConfirming}
                            onClick={onClose}
                        >
                            <Translation id="TR_CANCEL" />
                        </Modal.Button>
                    </>
                )
            }
        >
            <Column gap={16} alignItems="stretch">
                <FirstPassphraseContactNote staticSessionId={staticSessionId} />
                <Input
                    label={<Translation id="TR_CONTACTS_NPUB_LABEL" />}
                    value={form.npub}
                    onChange={event => form.setNpub(event.target.value)}
                    isDisabled={isConfirming || isQueued}
                    hasError={form.npubError}
                    bottomText={
                        form.npubError ? <Translation id="TR_CONTACTS_ERROR_INVALID_NPUB" /> : null
                    }
                    data-testid="@contacts/add/npub"
                />
                <Row>
                    <Button
                        size="small"
                        priority="secondary"
                        isDisabled={isConfirming || isQueued}
                        onClick={scanNpub}
                        data-testid="@contacts/add/scan-npub"
                    >
                        <Translation id="TR_SCAN_QR_CODE" />
                    </Button>
                </Row>
                <Input
                    label={<Translation id="TR_CONTACTS_NAME_LABEL" />}
                    value={form.name}
                    onChange={event => form.setName(event.target.value)}
                    maxLength={MAX_CONTACT_NAME_LENGTH}
                    isDisabled={isConfirming || isQueued}
                    hasError={form.nameError !== undefined}
                    bottomText={
                        form.nameError !== undefined ? (
                            <ContactNameErrorMessage reason={form.nameError} />
                        ) : (
                            <Translation
                                id="TR_CONTACTS_NAME_HINT"
                                values={{ max: MAX_CONTACT_NAME_LENGTH }}
                            />
                        )
                    }
                    data-testid="@contacts/add/name"
                />

                {isConfirming && form.canonicalNpub !== undefined ? (
                    <Banner
                        intent="info"
                        title={<Translation id="TR_CONTACTS_ADD_CONFIRM_ON_TREZOR" />}
                        description={
                            <Text isMonospaced typographyStyle="body-sm">
                                {form.canonicalNpub}
                            </Text>
                        }
                    />
                ) : (
                    <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_CONTACTS_ADD_CONFIRM_HINT" />
                    </Paragraph>
                )}

                {/* The name may also stay queued because the Trezor has no WARD place for the
                wallet, which the error then says instead of pointing at wardd. */}
                {isQueued && (
                    <Banner
                        intent="warning"
                        description={
                            form.error !== undefined ? (
                                <ContactsErrorMessage error={form.error} />
                            ) : (
                                <Translation id="TR_CONTACTS_RESULT_QUEUED" />
                            )
                        }
                    />
                )}

                {!isQueued && form.error !== undefined && (
                    <Banner
                        intent="critical"
                        description={<ContactsErrorMessage error={form.error} />}
                    />
                )}
            </Column>
        </Modal>
    );
};
