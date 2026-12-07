import { useSelector } from 'react-redux';

import { type NetworksRootState, selectNativeTokenName } from '@suite-common/networks';
import { Text, type TextProps } from '@suite-native/atoms';
import { type NetworkSymbol } from '@trezor/network-module-types';

type NativeTokenNameProps = Omit<TextProps, 'children'> & {
    networkSymbol: NetworkSymbol;
};

/** The name of a network's native token. */
export const NativeTokenName = ({ networkSymbol, ...textProps }: NativeTokenNameProps) => {
    const name = useSelector((state: NetworksRootState) =>
        selectNativeTokenName(state, networkSymbol),
    );

    return <Text {...textProps}>{name}</Text>;
};
