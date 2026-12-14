import { useState } from 'react';

import { Translation } from '@suite/intl';
import { addStellarContractTokenThunk } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectGetAssetActivation } from '@trezor/network-module-suite-types';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type StellarTokenInput,
    StellarTokenInputModal,
} from '#src/components/suite/modals/ReduxModal/UserContextModal/StellarTokenInputModal';

type StellarManualTokenActivationProps = {
    account: Account;
};

export const StellarManualTokenActivation = ({ account }: StellarManualTokenActivationProps) => {
    const [isTokenInputOpen, setIsTokenInputOpen] = useState(false);

    const { dispatch, getAssetActivation } = useServices(injectDispatch, injectGetAssetActivation);

    const submitToken = (token: StellarTokenInput) => {
        setIsTokenInputOpen(false);

        if (token.standard === 'STELLAR-CONTRACT') {
            dispatch(
                addStellarContractTokenThunk({ accountKey: account.key, contract: token.contract }),
            );

            return;
        }

        getAssetActivation(account.symbol)?.activate({
            account,
            contractAddress: `${token.assetCode}-${token.assetIssuer}`,
        });
    };

    return (
        <>
            <Button
                intent="neutral"
                priority="secondary"
                size="medium"
                onClick={() => setIsTokenInputOpen(true)}
                data-testid="@wallet/inactive-tokens/activate-manually"
            >
                <Translation id="TR_ACTIVATE_MANUALLY" />
            </Button>
            {isTokenInputOpen && (
                <StellarTokenInputModal
                    onSubmit={submitToken}
                    onCancel={() => setIsTokenInputOpen(false)}
                />
            )}
        </>
    );
};
