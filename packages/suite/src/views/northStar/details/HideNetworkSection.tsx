import { useState } from 'react';

import { Translation } from '@suite/intl';
import { Button, Paragraph } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { DetailsConfirmStep } from './DetailsConfirmStep';
import { useDetailsToast } from './useDetailsToast';
import { useStepFocus } from './useStepFocus';
import { useUpdateMultichainAccount } from './useUpdateMultichainAccount';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type HideNetworkSectionProps = {
    multichainAccountId: MultichainAccountId;
    accountIndex: number;
    networkSymbol: NetworkSymbol;
    hiddenNetworkSymbols: readonly NetworkSymbol[];
    isHidden: boolean;
    /** Hiding a network that holds funds changes the totals, so it asks first. */
    hasFunds: boolean;
    isLastShownNetwork: boolean;
};

export const HideNetworkSection = ({
    multichainAccountId,
    accountIndex,
    networkSymbol,
    hiddenNetworkSymbols,
    isHidden,
    hasFunds,
    isLastShownNetwork,
}: HideNetworkSectionProps) => {
    const [isConfirming, setIsConfirming] = useState(false);
    const updateMultichainAccount = useUpdateMultichainAccount(multichainAccountId);
    const showToast = useDetailsToast();
    const stepRef = useStepFocus(
        (isHidden && 'hidden') || (isConfirming && 'confirming') || 'shown',
    );

    const setIsNetworkHidden = (shouldHide: boolean) => {
        updateMultichainAccount({
            hiddenNetworkSymbols: shouldHide
                ? [...hiddenNetworkSymbols, networkSymbol]
                : hiddenNetworkSymbols.filter(symbol => symbol !== networkSymbol),
        });
        setIsConfirming(false);

        if (shouldHide) {
            showToast('TR_NS_NETWORK_HIDDEN_TOAST', {
                kind: 'show-multichain-network',
                accountIndex,
                networkSymbol,
            });
        }
    };

    const renderStep = () => {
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
                <DetailsConfirmStep
                    question={<Translation id="TR_NS_HIDE_NETWORK_CONFIRM" />}
                    confirmLabel={<Translation id="TR_NS_HIDE_NETWORK" />}
                    onConfirm={() => setIsNetworkHidden(true)}
                    onCancel={() => setIsConfirming(false)}
                    data-testid="@north-star/network-details/hide-network/confirm"
                />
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

    return <div ref={stepRef}>{renderStep()}</div>;
};
