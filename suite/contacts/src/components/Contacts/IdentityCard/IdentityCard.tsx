import { QRCodeSVG } from 'qrcode.react';

import { Translation } from '@suite/intl';
import { Box, Button, Card, Column, Flex, H3, Paragraph, Row, Text } from '@trezor/components';
import { copyToClipboard } from '@trezor/dom-utils';

import { useContactIdentity } from './useContactIdentity';
import { ContactsErrorMessage } from '../ContactsErrorMessage';

export const IdentityCard = () => {
    const { contactId, error, isShowing, showOnTrezor } = useContactIdentity();

    return (
        <Card data-testid="@contacts/identity">
            <Column gap={12} alignItems="stretch">
                <H3>Your contact ID</H3>
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    Your payment card carries this ID. Ask people who add you to compare it with the
                    one your Trezor shows.
                </Paragraph>

                {contactId !== undefined ? (
                    // The code and the text as two boxes of the same size side by side.
                    <Row gap={16} alignItems="stretch" flexWrap="wrap">
                        {/* Another Suite adds this ID by scanning it, so the ID need not travel between computers as text. */}
                        {/* A white box with a margin, so a camera finds the code on any card colour. */}
                        <div
                            style={{
                                backgroundColor: '#ffffff',
                                borderRadius: 8,
                                padding: 12,
                            }}
                        >
                            {/* Fixed colours: the theme's text colour is white in the dark theme. */}
                            <Flex
                                width={160}
                                height={160}
                                data-testid="@contacts/own-contact-id/qr"
                            >
                                <QRCodeSVG
                                    value={contactId}
                                    fgColor="#000000"
                                    bgColor="#ffffff"
                                    level="Q"
                                    style={{ width: '100%', height: '100%' }}
                                />
                            </Flex>
                        </div>
                        {/* The ID as text, for reading it out or comparing it with the Trezor screen. */}
                        <Box width={184} padding={16} borderRadius={8} borderWidth={1}>
                            <Column height="100%" justifyContent="center">
                                <Text
                                    isMonospaced
                                    typographyStyle="body-md"
                                    wordBreak="break-all"
                                    data-testid="@contacts/own-contact-id"
                                >
                                    {contactId}
                                </Text>
                            </Column>
                        </Box>
                    </Row>
                ) : (
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        Connect and unlock your Trezor to see your contact ID.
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
                        data-testid="@contacts/own-contact-id/show-on-trezor"
                    >
                        Show on Trezor
                    </Button>
                    {contactId !== undefined && (
                        <Button
                            size="small"
                            priority="secondary"
                            onClick={() => copyToClipboard(contactId)}
                        >
                            <Translation id="TR_COPY_TO_CLIPBOARD" />
                        </Button>
                    )}
                </Row>
            </Column>
        </Card>
    );
};
