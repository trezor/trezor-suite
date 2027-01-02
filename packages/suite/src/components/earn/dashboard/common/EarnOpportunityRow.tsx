import { type ReactNode } from 'react';

import { AssetIcon, AssetItemIdentityLayout } from '@suite/assets';
import { type TokenAddress } from '@suite-common/tokens';
import { CardList, Column, Icon, Row } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnActivateButton } from './EarnActivateButton';

type EarnOpportunityRowProps = {
    networkSymbol: NetworkSymbol;
    /** The token of the opportunity; the native one of the network when left out. */
    contractAddress?: TokenAddress;
    name: ReactNode;
    description: ReactNode;
    rate: ReactNode;
    potentialRewards: ReactNode;
    /** A network without an account has nothing to open yet, so its row offers to enable it. */
    hasAccount: boolean;
    onClick: () => void;
    'data-testid': string;
};

export const EarnOpportunityRow = ({
    networkSymbol,
    contractAddress,
    name,
    description,
    rate,
    potentialRewards,
    hasAccount,
    onClick,
    'data-testid': dataTestId,
}: EarnOpportunityRowProps) => (
    <CardList.Item onClick={hasAccount ? onClick : undefined} data-testid={dataTestId}>
        <AssetItemIdentityLayout
            icon={
                <AssetIcon
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    showNetworkIcon={contractAddress !== undefined}
                    wrappedTokenIcon="network"
                    isBordered={false}
                    isTransparent
                    size={40}
                />
            }
            primaryContent={name}
            secondaryContent={description}
        />

        <Row gap={12} flex="none">
            <Column alignItems="flex-end">
                {rate}
                {potentialRewards}
            </Column>

            {hasAccount ? (
                <Icon as={CaretRightIcon} size={20} color="contentSecondary" />
            ) : (
                <EarnActivateButton symbol={networkSymbol} />
            )}
        </Row>
    </CardList.Item>
);
