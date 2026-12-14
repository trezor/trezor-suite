import { QRCodeSVG } from 'qrcode.react';

import { Translation } from '@suite/intl';
import { Button, Card, Column, Flex, H3, Paragraph, Row, Text } from '@trezor/components';
import { copyToClipboard } from '@trezor/dom-utils';

import { useContactIdentity } from './useContactIdentity';
import { ContactsErrorMessage } from '../ContactsErrorMessage';

export const IdentityCard = () => {
    const { npub, error, isShowing, showOnTrezor } = useContactIdentity();

    return (
        <Card data-testid="@contacts/identity">
            <Column gap={12} alignItems="stretch">
                <H3>
                    <Translation id="TR_CONTACTS_IDENTITY_TITLE" />
                </H3>
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_CONTACTS_IDENTITY_DESCRIPTION" />
                </Paragraph>

                {npub !== undefined ? (
                    <>
                        <Text
                            isMonospaced
                            typographyStyle="body-sm"
                            data-testid="@contacts/own-npub"
                        >
                            {npub}
                        </Text>
                        {/* Another Suite adds this ID by scanning it, so the ID need not travel between computers as text. */}
                        {/* A white box with a margin, so a camera finds the code on any card colour. */}
                        <div
                            style={{
                                alignSelf: 'flex-start',
                                backgroundColor: '#ffffff',
                                borderRadius: 8,
                                padding: 16,
                            }}
                        >
                            {/* Fixed colours: the theme's text colour is white in the dark theme. */}
                            <Flex width={200} height={200} data-testid="@contacts/own-npub/qr">
                                <QRCodeSVG
                                    value={npub}
                                    fgColor="#000000"
                                    bgColor="#ffffff"
                                    level="Q"
                                    style={{ width: '100%', height: '100%' }}
                                />
                            </Flex>
                        </div>
                    </>
                ) : (
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_CONTACTS_IDENTITY_MISSING" />
                    </Text>
                )}

                {error !== undefined && (
                    <Text typographyStyle="body-sm" intent="critical">
                        <ContactsErrorMessage error={error} />
                    </Text>
                )}

                <Row gap={8}>
                    <Button
                        size="small"
                        isLoading={isShowing}
                        onClick={showOnTrezor}
                        data-testid="@contacts/own-npub/show-on-trezor"
                    >
                        <Translation id="TR_CONTACTS_SHOW_ON_TREZOR" />
                    </Button>
                    {npub !== undefined && (
                        <Button
                            size="small"
                            priority="secondary"
                            onClick={() => copyToClipboard(npub)}
                        >
                            <Translation id="TR_COPY_TO_CLIPBOARD" />
                        </Button>
                    )}
                </Row>
            </Column>
        </Card>
    );
};
