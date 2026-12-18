import { useMemo } from 'react';

import styled from 'styled-components';

import { selectIsDebugModeActive } from '@suite/debug';
import { Translation } from '@suite/intl';
import { type Network, type ServerType } from '@suite-common/wallet-config';
import { getDefaultBackendType } from '@suite-common/wallet-utils';
import { Select } from '@trezor/components';
import { isDesktop } from '@trezor/env-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

const Capitalize = styled.span`
    text-transform: capitalize;
`;

const useBackendOptions = (network: Network, isDebugModeActive: boolean) => {
    const getBackendLabel = (backend: string) => {
        switch (backend) {
            case 'default':
                return <Translation id="TR_BACKEND_DEFAULT_SERVERS" />;
            case 'evm-rpc':
                return <Translation id="TR_BACKEND_CUSTOM_RPC" />;
            default:
                return (
                    <Translation
                        id="TR_BACKEND_CUSTOM_SERVERS"
                        values={{
                            type: (
                                <Capitalize data-testid={`@settings/advance/${backend}`}>
                                    {backend}
                                </Capitalize>
                            ),
                        }}
                    />
                );
        }
    };

    return useMemo(
        () =>
            (
                [
                    'default',
                    ...network.backendOptions.map(option => option.type),
                ] satisfies ServerType[]
            )
                .filter(backend => {
                    switch (backend) {
                        case 'default':
                            return network.symbol !== 'regtest';
                        case 'electrum':
                            return isDesktop();
                        case 'evm-rpc':
                            return (
                                isDebugModeActive ||
                                getDefaultBackendType(network.symbol) === 'evm-rpc'
                            );
                        default:
                            return true;
                    }
                })
                .map(backend => ({
                    label: getBackendLabel(backend),
                    value: backend,
                })),
        [network, isDebugModeActive],
    );
};

type BackendTypeSelectProps = {
    network: Network;
    value: ServerType;
    onChange: (type: ServerType) => void;
};

export const BackendTypeSelect = ({ network, value, onChange }: BackendTypeSelectProps) => {
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const backendOptions = useBackendOptions(network, isDebugModeActive);

    if (!backendOptions.length) {
        return null;
    }

    return (
        <Select
            value={backendOptions.find(option => option.value === value)}
            openMenuOnFocus={false}
            onChange={option => {
                onChange(option.value);
            }}
            options={backendOptions}
            data-testid="@settings/advance/select-type"
            size="small"
        />
    );
};
