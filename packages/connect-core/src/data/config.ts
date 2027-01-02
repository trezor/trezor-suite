import type { FirmwareRule } from '@trezor/connect-common';
import { TREZOR_USB_DESCRIPTORS } from '@trezor/transport-common';

// Parent node of the normal and legacy Ethereum (and EVM) accounts, checked by the discovery entropy check.
export const ENTROPY_CHECK_ETHEREUM_XPUB_PATH = "m/44'/60'/0'";
// Node of the first normal bitcoin account (SegWit)
export const ENTROPY_CHECK_BTC_XPUB_PATH = "m/84'/0'/0'";
export const ENTROPY_CHECK_XPUB_PATHS = [
    ENTROPY_CHECK_BTC_XPUB_PATH,
    ENTROPY_CHECK_ETHEREUM_XPUB_PATH,
] as const;

type Config = {
    webusb: typeof TREZOR_USB_DESCRIPTORS;
    supportedFirmware: Array<FirmwareRule>;
};

export const config: Config = {
    webusb: TREZOR_USB_DESCRIPTORS,
    supportedFirmware: [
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
            capabilities: ['eip7702'],
            // T1B1 min '0' marks it unsupported; Core signs EIP-7702 authorizations since 2.12.5.
            min: {
                T1B1: '0',
                T2T1: '2.12.5',
                T2B1: '2.12.5',
                T3B1: '2.12.5',
                T3T1: '2.12.5',
                T3W1: '2.12.5',
            },
            comment: [
                'EIP-7702 (set-code) authorization signing added to Core in 2.12.5; T1B1 unsupported.',
                'Required so older firmware, which would ignore the experimental auth7702 field and',
                'sign a plain EIP-1559 transaction, is rejected before signing.',
            ],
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
            methods: ['authorizeCoinjoin', 'cancelCoinjoinAuthorization'],
            min: { T1B1: '1.13.0', T2T1: '2.7.2' },
            comment: [
                'CoinJoinRequest without affiliate mask_public_key and signature is accepted since 1.13.0/2.7.2',
            ],
        },
        {
            methods: ['getOwnershipId', 'getOwnershipProof', 'setBusy', 'unlockPath'],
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
                // Informational only: T3T1 < 2.8.0 is unsupported, because 2.8.0 is marked as required in @trezor/connect-data.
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
                // 2.9.3 is the first production release of T3W1, which effectively marks all production Trezor Safe 7 devices as capable.
                // That means the FW version cannot be spoofed to bypass the Tropic requirement: see checkFirmwareRevision.ts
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
                // Informational only: T3W1 < 2.12.1 is unsupported, because 2.12.1 is marked as required in @trezor/connect-data.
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
            capabilities: ['solanaV1Transaction'],
            min: {
                T1B1: '0',
                T2T1: '2.13.1',
                T2B1: '2.13.1',
                T3B1: '2.13.1',
                T3T1: '2.13.1',
                T3W1: '2.13.1',
            },
            comment: [
                'Solana v1 transaction format (SIMD-0385) added in 2.13.1.',
                'Older firmware rejects v1 transactions as an unsupported version.',
            ],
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
            capabilities: ['contacts'],
            methods: ['contactGetIdentity', 'contactAuthorize'],
            // Every model is listed, as one left out would be allowed with any firmware.
            min: {
                T1B1: '0',
                T2T1: '2.13.3',
                T2B1: '2.13.3',
                T3B1: '2.13.3',
                T3T1: '2.13.3',
                T3W1: '2.13.3',
                UNKNOWN: '2.13.3',
            },
            comment: [
                'Paying a contact by name, experimental in Core; T1B1 unsupported.',
                'Required so older firmware, which would ignore the contact of an output and show a bare',
                'address, is rejected before signing.',
                'TODO: no released firmware has it. 2.13.3 is the version in development on firmware main;',
                'raise it unless trezor-firmware#8606 and #8608 are released in 2.13.3.',
            ],
        },
    ],
};
