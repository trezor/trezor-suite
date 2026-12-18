import { Translation } from '@suite/intl';
import { openDeferredModal } from '@suite/modal';
import { MAX_CONTACT_NAME_LENGTH } from '@suite-common/contacts';
import { Banner, Column, Icon, Input, Modal, Paragraph, Text } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { QrCodeIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useAddContactForm } from './useAddContactForm';
import { ContactNameErrorMessage } from '../../ContactNameErrorMessage';
import { ContactsErrorMessage } from '../../ContactsErrorMessage';

export type AddContactModalProps = {
    staticSessionId: StaticSessionId;
    onClose: () => void;
};

export const AddContactModal = ({ staticSessionId, onClose }: AddContactModalProps) => {
    const form = useAddContactForm({ staticSessionId, onAdded: onClose });
    const { dispatch } = useServices(injectDispatch);

    const isConfirming = form.step === 'confirming';

    const scanCard = async () => {
        const scanned = await dispatch(openDeferredModal({ type: 'qr-reader' }));

        if (typeof scanned === 'string') {
            form.setCard(scanned.trim());
        }
    };

    return (
        <Modal
            heading="Add contact"
            width={600}
            onCancel={isConfirming ? undefined : onClose}
            isBackdropCancelable={!isConfirming}
            bottomContent={
                <>
                    <Modal.Button
                        isLoading={isConfirming}
                        onClick={form.submit}
                        data-testid="@contacts/add/submit"
                    >
                        Add contact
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
            }
        >
            <Column gap={16} alignItems="stretch">
                <Input
                    label="Payment card or contact ID"
                    value={form.card}
                    onChange={event => form.setCard(event.target.value)}
                    isDisabled={isConfirming}
                    rightContent={
                        <Icon
                            as={QrCodeIcon}
                            isDisabled={isConfirming}
                            onClick={scanCard}
                            data-testid="@contacts/add/scan-card"
                        />
                    }
                    hasError={form.cardError}
                    bottomText={
                        form.cardError
                            ? 'This is not a payment card or a contact ID, or its address was not signed by its contact ID.'
                            : 'A payment card carries an address you can pay by name. A contact ID alone does not.'
                    }
                    data-testid="@contacts/add/card"
                />
                {form.existingContactName !== undefined ? (
                    <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                        {form.hasAddress
                            ? `This is ${form.existingContactName}'s payment card. Its address is added to the contact, without your Trezor.`
                            : `You already have this contact as ${form.existingContactName}.`}
                    </Paragraph>
                ) : (
                    <Input
                        label="Name shown on your Trezor"
                        value={form.name}
                        onChange={event => form.setName(event.target.value)}
                        maxLength={MAX_CONTACT_NAME_LENGTH}
                        isDisabled={isConfirming}
                        hasError={form.nameError !== undefined}
                        bottomText={
                            form.nameError !== undefined ? (
                                <ContactNameErrorMessage reason={form.nameError} />
                            ) : (
                                `Up to ${MAX_CONTACT_NAME_LENGTH} characters: English letters, digits, spaces and punctuation.`
                            )
                        }
                        data-testid="@contacts/add/name"
                    />
                )}

                {isConfirming && form.canonicalContactId !== undefined ? (
                    <Banner
                        intent="info"
                        title="Compare the contact ID on your Trezor, then confirm."
                        description={
                            <Text isMonospaced typographyStyle="body-sm">
                                {form.canonicalContactId}
                            </Text>
                        }
                    />
                ) : (
                    <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                        Your Trezor asks you to confirm this name for the contact ID. Before you
                        confirm, compare the whole ID with the one your contact&apos;s Trezor shows.
                    </Paragraph>
                )}

                {form.error !== undefined && (
                    <Banner
                        intent="critical"
                        description={<ContactsErrorMessage error={form.error} />}
                    />
                )}
            </Column>
        </Modal>
    );
};
