import type { PropsWithChildren } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

type ContextMenuProps = PropsWithChildren<{ style?: StyleProp<ViewStyle> }>;

export const ContextMenu = ({ children, style }: ContextMenuProps) => (
    <View style={style}>{children}</View>
);
