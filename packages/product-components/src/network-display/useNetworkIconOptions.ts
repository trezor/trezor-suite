import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useServices } from '@trezor/dependency-injection';
import { type NetworkConfigState, type NetworkSymbol } from '@trezor/network-module-types';

import { selectNetworkOptions } from './networkDisplaySelectors';
import { type TokenIconSize } from '../components/TokenIcon/tokenIconTypes';
import { injectHasNetworkIcon } from '../services/networkServices';
import { getNetworkIcons } from '../utils/getNetworkIcons';

type UseNetworkIconOptionsParams = {
    networks?: readonly NetworkSymbol[];
    iconSize: TokenIconSize;
    isToken?: boolean;
};

export const useNetworkIconOptions = ({
    networks,
    iconSize,
    isToken,
}: UseNetworkIconOptionsParams) => {
    const { hasNetworkIcon } = useServices(injectHasNetworkIcon);
    const networkOptions = useSelector((state: NetworkConfigState) =>
        selectNetworkOptions(state, networks),
    );

    return useMemo(
        () => getNetworkIcons({ hasNetworkIcon }, { networks: networkOptions, iconSize, isToken }),
        [hasNetworkIcon, networkOptions, iconSize, isToken],
    );
};
