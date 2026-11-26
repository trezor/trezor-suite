import { useState } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    type TradingPaymentMethodListProps,
    type TradingPaymentMethodProps,
} from '@suite-common/trading';
import { CardList, Modal, Row, Skeleton } from '@trezor/components';

import { PaymentMethodIcon } from '../../ui/payment-methods/PaymentMethodIcon';
import { FormSelectRow } from '../FormSelectRow/FormSelectRow';

export type PaymentMethodSelectValue = TradingPaymentMethodProps;

type PaymentMethodSelectProps = {
    value: PaymentMethodSelectValue;
    onChange: (paymentMethod: PaymentMethodSelectValue) => void;
    options: TradingPaymentMethodListProps[];
    label: TranslationKey;
    isLoading?: boolean;
};

export const PaymentMethodSelect = ({
    value,
    onChange,
    options,
    label,
    isLoading = false,
}: PaymentMethodSelectProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const selectedOption = options.find(option => option.value === value);

    const handleSelect = (paymentMethod: PaymentMethodSelectValue) => {
        onChange(paymentMethod);
        setIsModalOpen(false);
    };

    return (
        <>
            <FormSelectRow
                label={<Translation id={label} />}
                onClick={() => setIsModalOpen(true)}
                isDisabled={isLoading}
                data-testid="@trading/form/payment-method-select"
            >
                {isLoading && <Skeleton animate />}
                {!isLoading && !!selectedOption && (
                    <Row gap={8} alignItems="center">
                        <PaymentMethodIcon paymentMethod={selectedOption.value} size={20} />
                        {selectedOption.label}
                    </Row>
                )}
            </FormSelectRow>
            {isModalOpen && (
                <Modal
                    width={480}
                    onCancel={() => setIsModalOpen(false)}
                    heading={<Translation id={label} />}
                >
                    <CardList>
                        {options.map(option => (
                            <CardList.Item
                                key={option.value}
                                onClick={() => handleSelect(option.value)}
                                data-testid={`@trading/form/payment-method-select/option/${option.value}`}
                            >
                                <Row gap={16} alignItems="center">
                                    <PaymentMethodIcon paymentMethod={option.value} />
                                    {option.label}
                                </Row>
                            </CardList.Item>
                        ))}
                    </CardList>
                </Modal>
            )}
        </>
    );
};
