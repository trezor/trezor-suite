import { useState } from 'react';
import type { ReactNode } from 'react';
import { useWatch } from 'react-hook-form';

import { Translation, useTranslation } from '@suite/intl';
import { PaymentMethodIcon } from '@suite/trading';
import {
    TRADING_FORM_PAYMENT_METHOD_SELECT,
    type TradingPaymentMethodListProps,
    type TradingPaymentMethodProps,
    selectTradingPaymentMethodsByType,
    selectTradingSelectedPaymentMethodByType,
} from '@suite-common/trading';
import { GhostContainer, Icon, Row, Skeleton, Text } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useTradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { type TradingTradeBuySellType } from '#src/types/trading/trading';
import { type TradingFormInputDefaultProps } from '#src/types/trading/tradingForm';

import { PaymentMethodModal } from './PaymentMethodModal';

type TradingFormInputPaymentMethodValueContentProps = {
    isFormLoading: boolean;
    hasPaymentMethods: boolean;
    displayLabel: ReactNode;
    paymentMethod: TradingPaymentMethodProps;
};

const TradingFormInputPaymentMethodValueContent = ({
    isFormLoading,
    hasPaymentMethods,
    displayLabel,
    paymentMethod,
}: TradingFormInputPaymentMethodValueContentProps) => {
    if (isFormLoading) {
        return <Skeleton animate />;
    }

    return (
        <Row gap={16}>
            <Row gap={8} alignItems="center">
                <PaymentMethodIcon paymentMethod={paymentMethod} size={20} />
                <Text typographyStyle="body-sm">{displayLabel}</Text>
            </Row>
            {hasPaymentMethods && (
                <Icon as={CaretRightIcon} size={16} intent="neutral" priority="secondary" />
            )}
        </Row>
    );
};

export const TradingFormInputPaymentMethod = ({ label }: TradingFormInputDefaultProps) => {
    const { translationString } = useTranslation();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const {
        type,
        form: {
            state: { isFormLoading },
        },
    } = useTradingFormContext<TradingTradeBuySellType>();

    const options = useSelector(state => selectTradingPaymentMethodsByType(state, type));

    const paymentMethod = useWatch({ name: TRADING_FORM_PAYMENT_METHOD_SELECT }) as
        TradingPaymentMethodListProps | undefined;
    const hasPaymentMethods = options.length > 0;

    const selectedOption = useSelector(state =>
        selectTradingSelectedPaymentMethodByType(state, type, paymentMethod?.value),
    );

    const displayLabel = hasPaymentMethods
        ? (selectedOption?.label ?? '')
        : translationString('TR_TRADING_NO_METHODS_AVAILABLE');

    return (
        <>
            <GhostContainer
                onClick={() => setIsModalOpen(true)}
                isDisabled={!hasPaymentMethods || isFormLoading}
                borderRadius={0}
                data-testid="@trading/form/payment-method-select"
            >
                <Row justifyContent="space-between" padding={{ vertical: 20, horizontal: 16 }}>
                    <Text
                        typographyStyle="body-sm"
                        align="start"
                        data-testid="@trading/form/payment-method-select/value"
                        intent="neutral"
                        priority="secondary"
                    >
                        {label && <Translation id={label} />}
                    </Text>
                    <TradingFormInputPaymentMethodValueContent
                        isFormLoading={isFormLoading}
                        hasPaymentMethods={hasPaymentMethods}
                        displayLabel={displayLabel}
                        paymentMethod={selectedOption?.value ?? ''}
                    />
                </Row>
            </GhostContainer>
            {isModalOpen && hasPaymentMethods && (
                <PaymentMethodModal onClose={() => setIsModalOpen(false)} heading={label} />
            )}
        </>
    );
};
