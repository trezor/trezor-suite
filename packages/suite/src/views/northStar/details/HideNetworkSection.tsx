import { useState } from 'react';

import { Translation } from '@suite/intl';
import { Button, Column, Paragraph, Row } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useUpdateMultichainAccount } from './useUpdateMultichainAccount';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type HideNetworkSectionProps = {
    multichainAccountId: MultichainAccountId;
    networkSymbol: NetworkSymbol;
    hiddenNetworkSymbols: readonly NetworkSymbol[];
    isHidden: boolean;
    /** Hiding a network that holds funds changes the totals, so it asks first. */
    hasFunds: boolean;
    isLastShownNetwork: boolean;
};

export const HideNetworkSection = ({
    multichainAccountId,
    networkSymbol,
    hiddenNetworkSymbols,
    isHidden,
    hasFunds,
    isLastShownNetwork,
}: HideNetworkSectionProps) => {
    const [isConfirming, setIsConfirming] = useState(false);
    const updateMultichainAccount = useUpdateMultichainAccount(multichainAccountId);

    const setIsNetworkHidden = (shouldHide: boolean) => {
        updateMultichainAccount({
            hiddenNetworkSymbols: shouldHide
                ? [...hiddenNetworkSymbols, networkSymbol]
                : hiddenNetworkSymbols.filter(symbol => symbol !== networkSymbol),
        });
        setIsConfirming(false);
    };

    if (isHidden) {
        return (
            <Button
                size="small"
                intent="neutral"
                priority="secondary"
                onClick={() => setIsNetworkHidden(false)}
                data-testid="@north-star/network-details/show-network"
            >
                <Translation id="TR_NS_SHOW_NETWORK" />
            </Button>
        );
    }

    if (isLastShownNetwork) {
        return (
            <Paragraph typographyStyle="body-sm" color="contentSecondary">
                <Translation id="TR_NS_LAST_NETWORK" />
            </Paragraph>
        );
    }

    if (isConfirming) {
        return (
            <Column gap={12} alignItems="flex-start">
                <Paragraph typographyStyle="body-sm" color="contentSecondary">
                    <Translation id="TR_NS_HIDE_NETWORK_CONFIRM" />
                </Paragraph>
                <Row gap={8}>
                    <Button
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        onClick={() => setIsConfirming(false)}
                    >
                        <Translation id="TR_NS_CANCEL" />
                    </Button>
                    <Button
                        size="small"
                        intent="critical"
                        onClick={() => setIsNetworkHidden(true)}
                        data-testid="@north-star/network-details/hide-network/confirm"
                    >
                        <Translation id="TR_NS_HIDE_NETWORK" />
                    </Button>
                </Row>
            </Column>
        );
    }

    return (
        <Button
            size="small"
            intent="neutral"
            priority="secondary"
            onClick={() => (hasFunds ? setIsConfirming(true) : setIsNetworkHidden(true))}
            data-testid="@north-star/network-details/hide-network"
        >
            <Translation id="TR_NS_HIDE_NETWORK" />
        </Button>
    );
};
