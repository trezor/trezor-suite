import { type ReactNode, useState } from 'react';

import { Translation } from '@suite/intl';
import { Box, CardList, Column, Grid, Modal, Skeleton } from '@trezor/components';

import { FormSelectRow } from '../FormSelectRow/FormSelectRow';
import { KycRequiredLabel } from '../KycRequiredLabel/KycRequiredLabel';
import { ProviderLabel } from '../ProviderLabel/ProviderLabel';
import { type ProviderLabelValues } from '../ProviderLabel/providerLabelMapper';

type ProviderSelectOption = ProviderLabelValues & {
    value: string;
    amount: ReactNode;
    note: ReactNode;
};

type ProviderSelectProps = {
    value: string;
    onChange: (provider: string) => void;
    options: ProviderSelectOption[];
    isLoading?: boolean;
};

export const ProviderSelect = ({
    value,
    onChange,
    options,
    isLoading = false,
}: ProviderSelectProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const selectedOption = options.find(option => option.value === value);

    const handleSelect = (provider: string) => {
        onChange(provider);
        setIsModalOpen(false);
    };

    return (
        <>
            <FormSelectRow
                label={<Translation id="TR_TRADING_PROVIDER" />}
                onClick={() => setIsModalOpen(true)}
                isLoading={isLoading}
                data-testid="@trading/selected-offer-provider"
            >
                <ProviderLabel
                    name={selectedOption?.name}
                    logoUrl={selectedOption?.logoUrl}
                    iconSize={20}
                    gap={8}
                />
            </FormSelectRow>
            {isModalOpen && (
                <Modal
                    onCancel={() => setIsModalOpen(false)}
                    isBackdropCancelable
                    heading={<Translation id="TR_TRADING_SHOW_OFFERS" />}
                    data-testid="@trading/offers/modal"
                    width={600}
                    maxHeight={680}
                >
                    <Box padding={{ bottom: 16 }}>
                        <CardList>
                            {options.map(option => (
                                <CardList.Item
                                    key={option.value}
                                    onClick={() => handleSelect(option.value)}
                                    data-testid="@trading/offers/quote"
                                    isDisabled={isLoading}
                                >
                                    <Column width="100%">
                                        <Grid
                                            columns="250px 1fr 1fr"
                                            gap={16}
                                            alignItems="center"
                                            width="100%"
                                        >
                                            <ProviderLabel
                                                name={option.name}
                                                logoUrl={option.logoUrl}
                                                iconSize={32}
                                            />
                                            <KycRequiredLabel />
                                            <Column justifyContent="flex-end">
                                                {isLoading ? (
                                                    <Skeleton animate width={100} />
                                                ) : (
                                                    option.amount
                                                )}
                                            </Column>
                                        </Grid>
                                        {option.note}
                                    </Column>
                                </CardList.Item>
                            ))}
                        </CardList>
                    </Box>
                </Modal>
            )}
        </>
    );
};
