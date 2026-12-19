import { type ReactNode, useCallback, useState } from 'react';

import { selectFlag, setFlag } from '@suite/flags';
import { Translation, useTranslation } from '@suite/intl';
import { selectHasActiveModal } from '@suite/modal';
import { Badge, Box, Button, Column, IconButton, Row, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { XIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { EvmOnboardingModal } from '#src/components/wallet/EvmOnboardingModal';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';

import { useDismissTip } from './useDismissTip';

type EvmAccountTipProps = { networks: NetworkSymbol[]; children: ReactNode };

export const EvmAccountTip = ({ networks, children }: EvmAccountTipProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();
    const { isSidebarCollapsed } = useResponsiveContext();
    const hasSeenTip = useSelector(state => selectFlag(state, 'hasSeenEvmAccountTip'));
    const hasModal = useSelector(selectHasActiveModal);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const isShown = !hasSeenTip && !isModalOpen && !isSidebarCollapsed && !hasModal;
    const dismiss = useCallback(
        () => dispatch(setFlag({ key: 'hasSeenEvmAccountTip', value: true })),
        [dispatch],
    );
    const tipRef = useDismissTip({ isShown, onDismiss: dismiss });

    const closeModal = () => {
        dismiss();
        setIsModalOpen(false);
    };

    return (
        <>
            <Tooltip
                placement="right"
                width="100%"
                isOpen={isShown}
                tooltipMaxWidth={260}
                content={
                    <Column ref={tipRef} gap={8} padding={4} data-testid="@account-menu/evm-tip">
                        <Row gap={8}>
                            <Text typographyStyle="body-sm-strong">
                                <Translation id="TR_EVM_TIP_TITLE" />
                            </Text>
                            <Badge intent="brand" size="small">
                                <Translation id="TR_NEW" />
                            </Badge>
                            <IconButton
                                margin={{ left: 'auto' }}
                                size="small"
                                icon={XIcon}
                                tooltip={{ content: <Translation id="TR_CLOSE" /> }}
                                intent="neutral"
                                priority="secondary"
                                aria-label={translationString('TR_CLOSE')}
                                onClick={dismiss}
                                data-testid="@account-menu/dismiss-evm-tip"
                            />
                        </Row>
                        <Translation id="TR_EVM_TIP_TEXT" />
                        <Box>
                            <Button
                                size="small"
                                onClick={() => setIsModalOpen(true)}
                                data-testid="@account-menu/open-evm-onboarding"
                            >
                                <Translation id="TR_EVM_TIP_ACTION" />
                            </Button>
                        </Box>
                    </Column>
                }
            >
                <Box flex="1" minWidth={0}>
                    {children}
                </Box>
            </Tooltip>
            {isModalOpen && <EvmOnboardingModal networks={networks} onClose={closeModal} />}
        </>
    );
};
