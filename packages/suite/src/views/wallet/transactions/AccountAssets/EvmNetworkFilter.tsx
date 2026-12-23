import { useAssetSearchNetworkSelect } from '@suite/assets';
import { useTranslation } from '@suite/intl';
import { Box, Row, Select, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type EvmNetworkFilterProps = {
    networks: NetworkSymbol[];
    selectedNetwork?: NetworkSymbol;
    onChange: (network?: NetworkSymbol) => void;
};

export const EvmNetworkFilter = ({
    networks,
    selectedNetwork,
    onChange,
}: EvmNetworkFilterProps) => {
    const { translationString } = useTranslation();
    const { options, selectedOption } = useAssetSearchNetworkSelect({
        networks,
        selectedNetwork,
        onChange,
        allNetworksLabel: translationString('TR_ALL_NETWORKS'),
    });

    return (
        <Box width="fit-content" maxWidth="100%">
            <Select
                aria-label={translationString('TR_EVM_CHOOSE_NETWORK')}
                options={options}
                value={selectedOption}
                onChange={option => onChange(option.value)}
                size="small"
                isClean
                openMenuOnFocus={false}
                maxMenuHeight={360}
                formatOptionLabel={option => (
                    <Row gap={8}>
                        {option.icon}
                        <Text typographyStyle="body-sm" textWrap="nowrap">
                            {option.label}
                        </Text>
                    </Row>
                )}
                data-testid="@wallet/evm-filter"
            />
        </Box>
    );
};
