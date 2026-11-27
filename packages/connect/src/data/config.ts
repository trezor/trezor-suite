import type { FirmwareRule } from '@trezor/connect-common';
import { TREZOR_USB_DESCRIPTORS } from '@trezor/transport-common';

type Config = {
    webusb: typeof TREZOR_USB_DESCRIPTORS;
    supportedFirmware: Array<FirmwareRule>;
};

export const config: Config = {
    webusb: TREZOR_USB_DESCRIPTORS,
    supportedFirmware: [
        {
            coin: ['xrp', 'txrp'],
            methods: ['getAccountInfo'],
            min: { T1B1: '0', T2T1: '2.1.0' },
            max: undefined, // NOTE: max field is not used anywhere at the moment, it is here for type compatibility
            comment: [
                "Since firmware 2.1.0 there is a new protobuf field 'destination_tag' in RippleSignTx",
            ],
        },
        {
            coin: ['eth', 'tsep', 'thod'],
            min: { T1B1: '1.8.0', T2T1: '2.1.0' },
            comment: ['There were protobuf backwards incompatible changes.'],
        },
        {
            coin: ['ada', 'tada'],
            min: { T1B1: '0', T2T1: '2.4.3' },
            comment: ['Since 2.4.3 there is initialize.derive_cardano message'],
        },
        {
            methods: ['rippleGetAddress', 'rippleSignTransaction'],
            min: { T1B1: '0', T2T1: '2.1.0' },
            comment: [
                "Since firmware 2.1.0 there is a new protobuf field 'destination_tag' in RippleSignTx",
            ],
        },
        {
            methods: ['cardanoGetAddress', 'cardanoGetPublicKey'],
            min: { T1B1: '0', T2T1: '2.4.3' },
            comment: ['Since 2.4.3 Cardano derivation behavior has changed'],
        },
        {
            methods: ['cardanoSignTransaction'],
            min: { T1B1: '0', T2T1: '2.6.0' },
            comment: ['Before 2.6.0 not all Cardano transactions were supported'],
        },
        {
            methods: ['cardanoGetNativeScriptHash'],
            min: { T1B1: '0', T2T1: '2.4.3' },
            comment: ['Since 2.4.3 Cardano derivation behavior has changed'],
        },
        {
            methods: ['tezosSignTransaction'],
            min: { T1B1: '0', T2T1: '2.1.8' },
            comment: [
                'Since 2.1.8 there are new protobuf fields in tezos transaction (Babylon fork)',
            ],
        },
        {
            methods: ['stellarSignTransaction'],
            min: { T1B1: '1.9.0', T2T1: '2.3.0' },
            comment: [
                'There were protobuf backwards incompatible changes with introduction of 1.9.0/2.3.0 firmwares',
            ],
        },
        {
            capabilities: ['replaceTransaction', 'amountUnit'],
            min: { T1B1: '1.9.4', T2T1: '2.3.5' },
            comment: ['new sign tx process since 1.9.4/2.3.5'],
        },
        {
            capabilities: ['decreaseOutput'],
            min: { T1B1: '1.10.0', T2T1: '2.4.0' },
            comment: ['allow reduce output in RBF transaction since 1.10.0/2.4.0'],
        },
        {
            capabilities: ['eip1559'],
            min: { T1B1: '1.10.4', T2T1: '2.4.2' },
            comment: ['new eth transaction pricing mechanism (EIP1559) since 1.10.4/2.4.2'],
        },
        {
            capabilities: ['taproot', 'signMessageNoScriptType'],
            min: { T1B1: '1.10.4', T2T1: '2.4.3' },
            comment: [
                'new btc accounts taproot since 1.10.4/2.4.3 (BTC + TEST only)',
                'SignMessage with no_script_type support',
            ],
        },
        {
            methods: ['ethereumSignTypedData'],
            min: { T1B1: '1.10.5', T2T1: '2.4.3' },
            comment: ['EIP-712 typed signing support added in 1.10.5/2.4.3'],
        },
        {
            capabilities: ['eip712-domain-only'],
            min: { T1B1: '1.10.6', T2T1: '2.4.4' },
            comment: ['EIP-712 domain-only signing, when primaryType=EIP712Domain'],
        },
        {
            capabilities: ['coinjoin'],
            methods: [
                'authorizeCoinjoin',
                'cancelCoinjoinAuthorization',
                'getOwnershipId',
                'getOwnershipProof',
                'setBusy',
                'unlockPath',
            ],
            min: { T1B1: '1.12.1', T2T1: '2.5.3' },
        },
        {
            capabilities: ['tutorial'],
            methods: ['showDeviceTutorial'],
            min: {
                T1B1: '0',
                T2T1: '0',
                T3T1: '2.8.0',
            },
        },
        {
            methods: ['authenticateDevice'],
            min: {
                T1B1: '0',
                T2T1: '0',
                T3T1: '2.8.0',
            },
        },
        {
            capabilities: ['tropicDeviceAuthentication'],
            min: {
                // devices that don't support 'authenticateDevice' don't have to be listed here
                T2B1: '0',
                T3B1: '0',
                T3T1: '0',
                T3W1: '2.9.3',
            },
        },
        {
            capabilities: ['mcuDeviceAuthentication', 'authenticityProofChunk'],
            min: {
                // devices that don't support 'authenticateDevice' don't have to be listed here
                T2B1: '0',
                T3B1: '0',
                T3T1: '0',
                T3W1: '2.12.1',
            },
        },
        {
            capabilities: ['getFirmwareHash'],
            methods: ['getFirmwareHash'],
            min: { T1B1: '1.11.1', T2T1: '2.5.1' },
        },
        {
            methods: ['solanaGetPublicKey', 'solanaGetAddress', 'solanaSignTransaction'],
            min: {
                T1B1: '0',
                T2T1: '2.6.4',
                T2B1: '2.6.4',
            },
        },
        {
            methods: ['solanaSignMessage'],
            min: {
                T1B1: '0',
                T2T1: '2.12.4',
                T2B1: '2.12.4',
                T3B1: '2.12.4',
                T3T1: '2.12.4',
                T3W1: '2.12.4',
            },
            comment: ['Solana off-chain message signing (OCMS v1) added in 2.12.4'],
        },
        {
            capabilities: ['chunkify'],
            min: {
                T1B1: '0',
                T2T1: '2.6.3',
                T2B1: '2.6.3',
            },
            comment: [
                "Since firmware 2.6.3 there is a new protobuf field 'chunkify' in almost all getAddress and signTx methods",
            ],
        },
        {
            methods: ['changeLanguage'],
            min: {
                T1B1: '0',
                T2T1: '2.7.0',
                T2B1: '2.7.0',
            },
        },
        {
            capabilities: ['entropyCheck'],
            min: { T1B1: '1.13.1', T2T1: '2.8.7', T2B1: '2.8.7', T3B1: '2.8.7', T3T1: '2.8.7' },
        },
        {
            capabilities: ['evmApproval'],
            min: { T1B1: '0', T2T1: '2.9.0', T2B1: '2.9.0', T3B1: '2.9.0', T3T1: '2.9.0' },
            comment: ['EVM approval flow for ERC20 tokens, introduced in firmware 2.9.0'],
        },
        {
            capabilities: ['slip24'],
            methods: ['getNonce'],
            min: { T1B1: '0', T2T1: '2.9.1', T2B1: '2.9.1', T3B1: '2.9.1', T3T1: '2.9.1' },
            comment: ['Since firmware 2.9.1 SLIP-24 is supported'],
        },
        {
            methods: ['cardanoSignMessage'],
            min: { T1B1: '0', T2T1: '2.9.1', T2B1: '2.9.1', T3B1: '2.9.1', T3T1: '2.9.1' },
            comment: ['Cardano SignMessage call added in 2.9.1'],
        },
        {
            methods: ['nostrGetPublicKey', 'nostrSignEvent'],
            firmwareType: 'production',
            min: { T1B1: '0', T2T1: '0', T2B1: '0', T3B1: '0', T3T1: '0', T3W1: '0' },
            comment: [
                'Nostr is only available on debug / unsigned firmware builds.',
                'On production firmware the method is rejected as FIRMWARE_NOT_SUPPORTED.',
            ],
        },
        {
            capabilities: ['evolu'],
            methods: [
                'evoluGetNode',
                'evoluSignRegistrationRequest',
                'evoluGetDelegatedIdentityKey',
            ],
            min: {
                T1B1: '0',
                T2T1: '0',
                T2B1: '2.11.0',
                T3B1: '2.11.0',
                T3T1: '2.11.0',
                T3W1: '2.11.0',
            },
        },
        // TODO(ward): gate the WARD methods once the introducing firmware version is known.
        // The WARD methods (wardGetEntry / wardSetEntry / wardSetPointer / wardQueueSetEntry / wardQueueGetEntry /
        // wardQueueDeleteEntry / wardFlushQueue / wardResetApp / wardDisplayAddress / wardDeleteEntry) have no supportedFirmware rule, so
        // they fall back to DEFAULT_FIRMWARE_RANGE and connect treats them as supported on ANY
        // firmware -- the device then rejects the unknown message with a generic Failure instead of
        // connect returning a clean FIRMWARE_NOT_SUPPORTED / FIRMWARE_OLD. Add a rule here (mirror the
        // evolu block above: per-model `min`, plus `firmwareType: 'production'` if WARD ships
        // debug-only like nostr, and/or a `capabilities: ['ward']` flag) when the WARD firmware branch
        // lands and pins the version. Blocked on that; placeholder so it is not forgotten before release.
        {
            capabilities: ['monero'],
            methods: [
                'moneroGetAddress',
                'moneroGetWatchKey',
                'moneroKeyImageSync',
                'moneroSignTransaction',
            ],
            min: {
                T1B1: '0',
                T2T1: '2.5.3',
                T2B1: '2.5.3',
            },
        },
        {
            capabilities: ['telemetry'],
            methods: ['telemetryGet'],
            min: { T1B1: '0', T2T1: '0', T2B1: '0', T3B1: '0', T3T1: '0', T3W1: '2.11.0' },
            comment: ['Supported since 2.11.0, only on T3W1'],
        },
        {
            capabilities: ['evmClearSigning'],
            min: {
                T1B1: '0',
                T2T1: '2.12.1',
                T2B1: '2.12.1',
                T3B1: '2.12.1',
                T3T1: '2.12.1',
                T3W1: '2.12.1',
            },
            comment: ['Ethereum clear signing for known contracts/function selectors since 2.12.1'],
        },
        {
            methods: ['ethereumSignAuth7702'],
            min: {
                T1B1: '0',
                T2T1: '2.12.4',
                T2B1: '2.12.4',
                T3B1: '2.12.4',
                T3T1: '2.12.4',
                T3W1: '2.12.4',
            },
            comment: [
                'EIP-7702 authorization/revocation since 2.12.4, T1B1 does not support it at all.',
                'The message is experimental - the device additionally requires experimental features',
                'to be enabled, and authorization (unlike revocation) requires safety checks to be lowered.',
            ],
        },
    ],
};
