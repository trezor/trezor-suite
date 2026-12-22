import { type MouseEvent, type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import styled, { css } from 'styled-components';

import { type ExtendedMessageDescriptor, Translation, type TranslationKey } from '@suite/intl';
import { type Route, gotoThunk, selectRouteName } from '@suite/router';
import {
    Badge,
    Icon,
    type IconComponent,
    Paragraph,
    Row,
    ShortcutBadge,
    type ShortcutBadgeProps,
    StatusBadge,
    TOOLTIP_DELAY_LONG,
    TOOLTIP_DELAY_SHORT,
    Tooltip,
    type TooltipProps,
    commonFocusStyles,
} from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { useResponsiveContext } from '@trezor/suite';

const Container = styled.button<{ $isActive?: boolean }>`
    flex: 1;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 8px;
    border-radius: 12px;
    transition:
        background 0.2s ease-in-out,
        box-shadow 0.2s ease-in-out,
        outline 0.2s ease-in-out,
        outline-offset 0.2s ease-in-out;
    cursor: pointer;
    border: 0;
    background: none;
    -webkit-app-region: no-drag;

    &:focus-visible {
        ${commonFocusStyles}
    }

    &:disabled {
        cursor: not-allowed;
    }

    &:hover:not(:disabled) {
        background: ${({ theme }) => theme.elementFillGhostHovered};
    }

    ${({ $isActive, theme }) =>
        $isActive &&
        css`
            background: ${theme.elementFillElevated} !important;
            box-shadow: ${theme.elementShadowElevated};
        `}
`;

// An untranslated `name` is only for experimental features hidden from regular users.
type NavigationItemName =
    | { nameId: TranslationKey; values?: ExtendedMessageDescriptor['values']; name?: never }
    | { name: string; nameId?: never; values?: never };

export type NavigationItemProps = NavigationItemName & {
    icon: IconComponent;
    expanded?: boolean;
    routes?: Route['name'][];
    goToRoute?: Route['name'];
    preserveParams?: boolean;
    isActive?: boolean;
    isDisabled?: boolean;
    tooltipContent?: ReactNode;
    tooltipMaxWidth?: TooltipProps['tooltipMaxWidth'];
    hasIndicator?: boolean;
    hasNewContentIndicator?: boolean;
    newContentBadgeLabelId?: TranslationKey;
    isNewContentIndicatorAnimated?: boolean;
    'data-testid'?: string;
    onClick?: () => void;
    shortcut?: ShortcutBadgeProps['shortcut'];
};

const Title = (props: NavigationItemName) =>
    props.name !== undefined ? props.name : <Translation id={props.nameId} values={props.values} />;

const NavItem = (props: NavigationItemProps) => {
    const {
        icon,
        expanded,
        routes,
        goToRoute,
        isActive,
        isDisabled,
        tooltipContent,
        tooltipMaxWidth,
        hasIndicator,
        hasNewContentIndicator,
        newContentBadgeLabelId = 'TR_NEW',
        isNewContentIndicatorAnimated,
        'data-testid': dataTest,
        preserveParams,
        onClick,
        shortcut,
    } = props;
    const title = <Title {...props} />;
    const activeRoute = useSelector(selectRouteName);
    const { dispatch } = useServices(injectDispatch);

    const handleClick = (e: MouseEvent) => {
        e.stopPropagation();

        onClick?.();

        if (goToRoute !== undefined) {
            dispatch(
                gotoThunk({
                    routeName: goToRoute,
                    ...(preserveParams === true ? { preserveParams } : undefined),
                }),
            );
        }
    };

    const isActiveRoute = routes?.some(route => route === activeRoute);
    const isItemActive = isActive || isActiveRoute;

    const defaultTooltipContent = shortcut ? (
        <Row gap={12}>
            {title}
            <ShortcutBadge shortcut={shortcut} />
        </Row>
    ) : (
        title
    );
    const isTooltipActive = !!tooltipContent || !expanded || shortcut !== undefined;
    const isNewContentBadgeShown = expanded === true && hasNewContentIndicator === true;
    const isNewContentDotShown =
        expanded !== true && hasNewContentIndicator === true && hasIndicator !== true;
    const isIconIndicatorShown = hasIndicator === true || isNewContentDotShown;
    const iconIndicatorIntent = hasIndicator === true ? 'critical' : 'explore';
    const navigationItemTestId = dataTest || `@suite/menu/${goToRoute}`;

    return (
        <Tooltip
            cursor={isDisabled ? 'not-allowed' : 'pointer'}
            flex="1"
            content={tooltipContent ?? defaultTooltipContent}
            tooltipMaxWidth={tooltipMaxWidth}
            isActive={isTooltipActive}
            delayShow={expanded && !tooltipContent ? TOOLTIP_DELAY_LONG : TOOLTIP_DELAY_SHORT}
            placement="right"
        >
            <Container
                $isActive={isItemActive}
                onClick={handleClick}
                data-testid={navigationItemTestId}
                type="button"
                disabled={isDisabled}
                aria-current={isItemActive ? 'page' : undefined}
            >
                <StatusBadge
                    isShown={isIconIndicatorShown}
                    isAnimated={
                        hasIndicator === true
                            ? isIconIndicatorShown
                            : isNewContentDotShown && isNewContentIndicatorAnimated
                    }
                    intent={iconIndicatorIntent}
                    offset={{ x: -6, y: 5 }}
                >
                    <Icon
                        as={icon}
                        size={24}
                        intent="neutral"
                        isDisabled={isDisabled}
                        priority={isItemActive ? 'primary' : 'secondary'}
                        pointerEvents="none"
                    />
                </StatusBadge>
                {expanded && (
                    <Row
                        flex="1"
                        minWidth={0}
                        gap={8}
                        justifyContent="space-between"
                        alignItems="center"
                    >
                        <Paragraph
                            typographyStyle="body-md"
                            intent="neutral"
                            isDisabled={isDisabled}
                            priority={isItemActive ? 'primary' : 'secondary'}
                            minWidth={0}
                            overflowWrap="anywhere"
                        >
                            {title}
                        </Paragraph>
                        {isNewContentBadgeShown && (
                            <Badge
                                size="medium"
                                intent="explore"
                                isAnimated={isNewContentIndicatorAnimated}
                                data-testid={`${navigationItemTestId}/new-content-indicator`}
                            >
                                <Translation id={newContentBadgeLabelId} />
                            </Badge>
                        )}
                    </Row>
                )}
            </Container>
        </Tooltip>
    );
};

export const NavigationItem = (props: NavigationItemProps) => {
    const { isSidebarCollapsed } = useResponsiveContext();

    return <NavItem expanded={!isSidebarCollapsed} {...props} />;
};
