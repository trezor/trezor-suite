import { Translation } from '@suite/intl';
import { Button, Column, Input, Paragraph, Row, TextButton } from '@trezor/components';

import { useContactsRelaysForm } from '../../../useContactsRelaysForm';

export type RelaysFormProps = {
    onDone: () => void;
};

export const RelaysForm = ({ onDone }: RelaysFormProps) => {
    const { text, setText, invalidUrl, isSaveDisabled, save, reset } = useContactsRelaysForm();

    const saveAndClose = () => {
        save();
        onDone();
    };

    const resetAndClose = () => {
        reset();
        onDone();
    };

    return (
        <Column gap={8} alignItems="stretch" width="100%">
            <Input
                label={<Translation id="TR_CONTACTS_SETUP_RELAYS_INPUT_LABEL" />}
                value={text}
                onChange={event => setText(event.target.value)}
                hasError={invalidUrl !== undefined}
                bottomText={
                    invalidUrl !== undefined ? (
                        <Translation
                            id="TR_CONTACTS_SETUP_RELAYS_INVALID"
                            values={{ url: invalidUrl }}
                        />
                    ) : (
                        <Translation id="TR_CONTACTS_SETUP_RELAYS_INPUT_HINT" />
                    )
                }
                data-testid="@contacts/setup/relays/input"
            />
            <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                <Translation id="TR_CONTACTS_SETUP_RELAYS_CHANGE_NOTE" />
            </Paragraph>
            <Row gap={8}>
                <Button
                    size="small"
                    isDisabled={isSaveDisabled}
                    onClick={saveAndClose}
                    data-testid="@contacts/setup/relays/save"
                >
                    <Translation id="TR_SAVE" />
                </Button>
                <Button
                    size="small"
                    priority="secondary"
                    onClick={resetAndClose}
                    data-testid="@contacts/setup/relays/default"
                >
                    <Translation id="TR_CONTACTS_SETUP_RELAYS_DEFAULT" />
                </Button>
                <TextButton
                    size="small"
                    onClick={onDone}
                    data-testid="@contacts/setup/relays/cancel"
                >
                    <Translation id="TR_CANCEL" />
                </TextButton>
            </Row>
        </Column>
    );
};
