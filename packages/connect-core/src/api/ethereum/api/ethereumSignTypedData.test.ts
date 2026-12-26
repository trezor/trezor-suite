import EthereumSignTypedData from './ethereumSignTypedData';

describe('EthereumSignTypedData button request data', () => {
    it('sends values that JSON does not know as the text the device shows', () => {
        const method = new EthereumSignTypedData({
            payload: {
                method: 'ethereumSignTypedData',
                path: "m/44'/60'/0'/0/0",
                metamask_v4_compat: true,
                data: {
                    types: {
                        EIP712Domain: [
                            { name: 'chainId', type: 'uint256' },
                            { name: 'salt', type: 'bytes32' },
                        ],
                        Mail: [
                            { name: 'amount', type: 'uint256' },
                            { name: 'data', type: 'bytes' },
                        ],
                    },
                    primaryType: 'Mail',
                    domain: { chainId: 1n, salt: new Uint8Array(32).fill(7).buffer },
                    message: { amount: 10n ** 21n, data: new Uint8Array([1, 171]) },
                },
            },
        });

        const { message } =
            method.getButtonRequestData('ButtonRequest_Other', 'should_show_domain') ?? {};

        expect(JSON.parse(message ?? '')).toMatchObject({
            domain: { chainId: '1', salt: `0x${'07'.repeat(32)}` },
            message: { amount: '1000000000000000000000', data: '0x01ab' },
        });
    });
});
