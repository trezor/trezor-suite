import { Address } from '@suite/address';

type AccountAddressProps = {
    value: string;
};

export const AccountAddress = ({ value }: AccountAddressProps) => (
    <Address
        value={value}
        isTruncated
        truncatedFormat="short"
        isChunked={false}
        typographyStyle="body-sm"
        intent="neutral"
        priority="secondary"
        data-testid="@wallet/account/address"
    />
);
