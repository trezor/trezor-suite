import { useState } from 'react';

import { Translation } from '@suite/intl';
import { addStellarContractTokenThunk } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { StellarManageTokenModal } from '#src/components/suite/modals/ReduxModal/UserContextModal/StellarManageTokenModal';
import {
    type StellarTokenInput,
    StellarTokenInputModal,
} from '#src/components/suite/modals/ReduxModal/UserContextModal/StellarTokenInputModal';

type StellarManualTokenActivationProps = {
    accountKey: AccountKey;
    networkSymbol: NetworkSymbol;
};

export const StellarManualTokenActivation = ({
    accountKey,
    networkSymbol,
}: StellarManualTokenActivationProps) => {
    const [isTokenInputOpen, setIsTokenInputOpen] = useState(false);
    const [classicAssetKey, setClassicAssetKey] = useState<string | null>(null);

    const { dispatch } = useServices(injectDispatch);

    const submitToken = (token: StellarTokenInput) => {
        setIsTokenInputOpen(false);

        if (token.standard === 'STELLAR-CONTRACT') {
            dispatch(addStellarContractTokenThunk({ accountKey, contract: token.contract }));

            return;
        }

        setClassicAssetKey(`${token.assetCode}-${token.assetIssuer}`);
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
            {classicAssetKey !== null && (
                <StellarManageTokenModal
                    mode="activate"
                    symbol={networkSymbol}
                    contractAddress={classicAssetKey}
                    onCancel={() => setClassicAssetKey(null)}
                />
            )}
        </>
    );
};
