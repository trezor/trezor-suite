import { type ReactNode, useState } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { type TradingPaymentMethodType } from '@suite-common/trading';
import { CardList, Column, Modal, Row } from '@trezor/components';

import { FormSelectRow } from '../FormSelectRow/FormSelectRow';
import { PaymentMethodIcon } from '../PaymentMethod/PaymentMethodIcon';

export type PaymentMethodSelectOption = {
    value: TradingPaymentMethodType;
    label: string;
    amount: ReactNode;
    note: ReactNode;
};

type PaymentMethodSelectProps = {
    value: TradingPaymentMethodType;
    onChange: (paymentMethod: TradingPaymentMethodType) => void;
    options: PaymentMethodSelectOption[];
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

    const handleSelect = (paymentMethod: TradingPaymentMethodType) => {
        onChange(paymentMethod);
        setIsModalOpen(false);
    };

    return (
        <>
            <FormSelectRow
                label={<Translation id={label} />}
                onClick={() => setIsModalOpen(true)}
                isLoading={isLoading}
                data-testid="@trading/form/payment-method-select"
            >
                {!!selectedOption && (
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
                                isDisabled={isLoading}
                                onClick={() => handleSelect(option.value)}
                                data-testid={`@trading/form/payment-method-select/option/${option.value}`}
                            >
                                <Row
                                    justifyContent="start"
                                    gap={16}
                                    alignItems="start"
                                    width="100%"
                                >
                                    <PaymentMethodIcon paymentMethod={option.value} />
                                    <Column width="100%" gap={4}>
                                        <Row justifyContent="space-between" gap={8}>
                                            {option.label}
                                            {option.amount}
                                        </Row>
                                        {option.note}
                                    </Column>
                                </Row>
                            </CardList.Item>
                        ))}
                    </CardList>
                </Modal>
            )}
        </>
    );
};
