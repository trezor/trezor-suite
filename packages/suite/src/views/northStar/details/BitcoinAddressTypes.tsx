import styled from 'styled-components';

import { AccountTypeBadge } from '@suite/account';
import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Column, Paragraph, Switch } from '@trezor/components';

import { DetailsSection } from './DetailsSection';
import { useUpdateMultichainAccount } from './useUpdateMultichainAccount';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

const AddressTypeRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
`;

type BitcoinAddressTypesProps = {
    multichainAccountId: MultichainAccountId;
    accounts: readonly Account[];
    disabledAccountTypes: readonly string[];
};

/** One switch per Bitcoin address type in use. Turning one off only hides it. */
export const BitcoinAddressTypes = ({
    multichainAccountId,
    accounts,
    disabledAccountTypes,
}: BitcoinAddressTypesProps) => {
    const updateMultichainAccount = useUpdateMultichainAccount(multichainAccountId);

    const enabledCount = accounts.filter(
        ({ accountType }) => !disabledAccountTypes.includes(accountType),
    ).length;

    const toggle = (accountType: string) =>
        updateMultichainAccount({
            disabledAccountTypes: disabledAccountTypes.includes(accountType)
                ? disabledAccountTypes.filter(type => type !== accountType)
                : [...disabledAccountTypes, accountType],
        });

    return (
        <DetailsSection
            title={<Translation id="TR_NS_ADDRESS_TYPES" />}
            data-testid="@north-star/network-details/address-types"
        >
            <Paragraph typographyStyle="body-sm" color="contentSecondary">
                <Translation id="TR_NS_ADDRESS_TYPES_DESCRIPTION" />
            </Paragraph>
            <Column gap={12} alignItems="stretch">
                {accounts.map(account => {
                    const isEnabled = !disabledAccountTypes.includes(account.accountType);

                    const labelId = `north-star-address-type-${account.accountType}`;

                    return (
                        // The switch itself cannot be named, so the row is a group that takes
                        // its name from the address type next to it.
                        <AddressTypeRow key={account.key} role="group" aria-labelledby={labelId}>
                            <span id={labelId}>
                                <AccountTypeBadge
                                    accountType={account.accountType}
                                    shouldDisplayNormalType
                                    path={account.path}
                                    networkType={account.networkType}
                                />
                            </span>
                            <Switch
                                isChecked={isEnabled}
                                // The last type stays on: a network without any type shows nothing.
                                isDisabled={isEnabled && enabledCount === 1}
                                onChange={() => toggle(account.accountType)}
                                data-testid={`@north-star/network-details/address-type/${account.accountType}`}
                            />
                        </AddressTypeRow>
                    );
                })}
            </Column>
        </DetailsSection>
    );
};
