// This is the Android implementation selected by Metro as the unsuffixed fallback.
import { useState } from 'react';
import { type ImageSourcePropType, Pressable, StyleSheet } from 'react-native';

import ContentCopyIcon from '@expo/material-symbols/content_copy.xml';
import DownloadIcon from '@expo/material-symbols/download.xml';
import QRCodeIcon from '@expo/material-symbols/qr_code.xml';
import ShareIcon from '@expo/material-symbols/share.xml';
import { DropdownMenu, DropdownMenuItem, Host, Icon, Text } from '@expo/ui/jetpack-compose';
import { fillMaxSize } from '@expo/ui/jetpack-compose/modifiers';
import * as Haptics from 'expo-haptics';

import { useNativeStyles } from '@trezor/styles-native';

import type { ContextMenuIcon, ContextMenuProps } from './ContextMenu.types';

const iconSourceByIcon: Record<ContextMenuIcon, ImageSourcePropType> = {
    share: ShareIcon,
    download: DownloadIcon,
    qrCode: QRCodeIcon,
    copy: ContentCopyIcon,
};

export const ContextMenu = ({ actions, children, style }: ContextMenuProps) => {
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);
    // Rows mount the native host on the first long-press, so long lists (e.g. transaction inputs)
    // do not hold native views for menus nobody opens. It stays mounted to keep the close animation.
    const [isHostMounted, setIsHostMounted] = useState(false);
    const {
        utils: { colors, isDarkColor },
    } = useNativeStyles();
    // Without an explicit scheme, the host follows the system scheme, not the in-app theme.
    const colorScheme = isDarkColor(colors.surfaceFillPage) ? 'dark' : 'light';

    const handleLongPress = () => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setIsHostMounted(true);
        setIsMenuExpanded(true);
    };

    const handleDismissMenu = () => {
        setIsMenuExpanded(false);
    };

    return (
        <Pressable onLongPress={handleLongPress} style={style}>
            {children}
            {/* The children stay in the React Native tree so Yoga keeps constraining them (text
            truncation, flex shrinking). The host only overlays them as the menu anchor. */}
            {isHostMounted && (
                <Host
                    colorScheme={colorScheme}
                    pointerEvents="none"
                    style={StyleSheet.absoluteFill}
                >
                    <DropdownMenu
                        expanded={isMenuExpanded}
                        onDismissRequest={handleDismissMenu}
                        modifiers={[fillMaxSize()]}
                    >
                        <DropdownMenu.Items>
                            {actions.map(({ label, icon, onPress }) => (
                                <DropdownMenuItem
                                    key={label}
                                    onClick={() => {
                                        handleDismissMenu();
                                        void onPress();
                                    }}
                                >
                                    <DropdownMenuItem.LeadingIcon>
                                        <Icon source={iconSourceByIcon[icon]} />
                                    </DropdownMenuItem.LeadingIcon>
                                    <DropdownMenuItem.Text>
                                        <Text>{label}</Text>
                                    </DropdownMenuItem.Text>
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenu.Items>
                    </DropdownMenu>
                </Host>
            )}
        </Pressable>
    );
};
