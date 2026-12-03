import { AccountLabeling } from '@suite/account';
import { Address } from '@suite/address';
import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Column, GhostContainer, Icon, Row, Text } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';

type ReceiveAccountPickerProps = {
    account: Account | null;
    address: string | undefined;
    onClick: () => void;
};

export const ReceiveAccountPicker = ({ account, address, onClick }: ReceiveAccountPickerProps) => (
    <GhostContainer
        onClick={onClick}
        data-testid="@trading/receive-address-picker"
        cursor="pointer"
        borderRadius={0}
    >
        <Row
            alignItems="center"
            justifyContent="space-between"
            padding={{ vertical: account && address ? 20 : 16, horizontal: 16 }}
        >
            <Text typographyStyle="body-sm" align="start" intent="neutral" priority="secondary">
                <Translation
                    id={
                        account || !address
                            ? 'TR_BUY_RECEIVING_ACCOUNT'
                            : 'TR_BUY_RECEIVING_ADDRESS'
                    }
                />
            </Text>
            <Row gap={16}>
                <Column alignItems="flex-end">
                    {account && address ? (
                        <Text
                            typographyStyle="body-sm"
                            as="div"
                            data-testid="@trading/selected-receive-account"
                            ellipsisLineCount={1}
                            maxWidth={200}
                        >
                            <AccountLabeling
                                account={account}
                                accountTypeBadgeSize="small"
                                showAccountTypeBadge
                            />
                        </Text>
                    ) : (
                        <>
                            {address ? (
                                <Address
                                    value={address}
                                    typographyStyle="body-sm"
                                    intent="neutral"
                                    isTruncated
                                />
                            ) : (
                                <Text
                                    typographyStyle="body-sm"
                                    intent="neutral"
                                    priority="secondary"
                                >
                                    <Translation id="TR_RECEIVE_ACCOUNT_NOT_SELECTED" />
                                </Text>
                            )}
                        </>
                    )}
                </Column>

                <Icon as={CaretRightIcon} size={16} intent="neutral" priority="secondary" />
            </Row>
        </Row>
    </GhostContainer>
);
