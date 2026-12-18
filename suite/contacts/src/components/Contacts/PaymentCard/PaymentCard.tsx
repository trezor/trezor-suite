import { useSelector } from 'react-redux';

import { QRCodeSVG } from 'qrcode.react';

import { AccountTypeBadge } from '@suite/account';
import { Translation } from '@suite/intl';
import { Box, Button, Card, Column, Flex, H3, Paragraph, Row, Text } from '@trezor/components';
import { copyToClipboard } from '@trezor/dom-utils';

import { usePaymentCard } from './usePaymentCard';
import { selectContactShareableAccounts } from '../../../contactsSelectors';
import { ContactsErrorMessage } from '../ContactsErrorMessage';

/**
 * The wallet's payment card: its contact ID with one address its Trezor attested. Whoever adds the
 * card pays the wallet by name, and every payment goes to that address.
 */
export const PaymentCard = () => {
    const accounts = useSelector(selectContactShareableAccounts);
    const { card, error, pendingAccountKey, create } = usePaymentCard();

    return (
        <Card data-testid="@contacts/payment-card">
            <Column gap={12} alignItems="stretch">
                <H3>Your payment card</H3>
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    Give this card to people who want to pay you by name. It carries one address
                    your Trezor signed, and every payment from them goes to that address.
                </Paragraph>

                {accounts.length === 0 && (
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        Add a Testnet or Regtest account to create a payment card.
                    </Text>
                )}

                <Row gap={8} flexWrap="wrap">
                    {accounts.map(account => (
                        <Button
                            key={account.key}
                            size="small"
                            priority="secondary"
                            isLoading={pendingAccountKey === account.key}
                            isDisabled={pendingAccountKey !== undefined}
                            onClick={() => create(account.key)}
                            data-testid={`@contacts/payment-card/create/${account.key}`}
                        >
                            <Row gap={6}>
                                {`Create for ${account.symbol.toUpperCase()} #${account.index + 1}`}
                                {/* Accounts of each type are numbered on their own. */}
                                <AccountTypeBadge
                                    accountType={account.accountType}
                                    path={account.path}
                                    networkType={account.networkType}
                                    size="small"
                                    shouldDisplayNormalType
                                />
                            </Row>
                        </Button>
                    ))}
                </Row>

                {card !== undefined && (
                    <Row gap={16} alignItems="stretch" flexWrap="wrap">
                        {/* A white box with a margin, so a camera finds the code on any card colour. */}
                        <div style={{ backgroundColor: '#ffffff', borderRadius: 8, padding: 12 }}>
                            <Flex width={200} height={200} data-testid="@contacts/payment-card/qr">
                                <QRCodeSVG
                                    value={card}
                                    fgColor="#000000"
                                    bgColor="#ffffff"
                                    level="M"
                                    style={{ width: '100%', height: '100%' }}
                                />
                            </Flex>
                        </div>
                        <Box width={320} padding={16} borderRadius={8} borderWidth={1}>
                            <Column gap={8} height="100%" justifyContent="center">
                                <Text
                                    isMonospaced
                                    typographyStyle="body-sm"
                                    wordBreak="break-all"
                                    data-testid="@contacts/payment-card/text"
                                >
                                    {card}
                                </Text>
                                <Button
                                    size="small"
                                    priority="secondary"
                                    onClick={() => copyToClipboard(card)}
                                >
                                    <Translation id="TR_COPY_TO_CLIPBOARD" />
                                </Button>
                            </Column>
                        </Box>
                    </Row>
                )}

                {error !== undefined && (
                    <Text typographyStyle="body-sm" intent="critical">
                        <ContactsErrorMessage error={error} />
                    </Text>
                )}
            </Column>
        </Card>
    );
};
