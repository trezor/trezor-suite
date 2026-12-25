import { useContext } from 'react';

import { ToolbarIconButton, type ToolbarIconButtonProps } from '@suite-native/atoms';

import { SideActionGroup } from './SideActionGroup';
import { IsInSideActionGroupContext, SideActionHostNameContext } from './sideBarContexts';
import { type SideActionSlot } from '../../utils/sideBarLayout';

type HeaderIconButtonProps = Pick<
    ToolbarIconButtonProps,
    'iconName' | 'accessibilityLabel' | 'onPress' | 'testID'
> & {
    slot?: SideActionSlot;
};

export const HeaderIconButton = ({ slot = 0, ...buttonProps }: HeaderIconButtonProps) => {
    const hostName = useContext(SideActionHostNameContext);
    const isInSideActionGroup = useContext(IsInSideActionGroupContext);
    const button = <ToolbarIconButton {...buttonProps} />;

    if (!hostName || isInSideActionGroup) return button;

    return <SideActionGroup slot={slot}>{button}</SideActionGroup>;
};
