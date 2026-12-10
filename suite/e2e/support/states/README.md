# Named states

A state is a named starting point for a test or for an agent walking through a change: the device and its seed, the
wallets, the networks and the backend. One file per state, collected in [`index.ts`](./index.ts); each state
`satisfies` the type in [`suiteState.ts`](./suiteState.ts), so a test sees its exact values.

## In a test

Take the parts the test needs. Only the mocked network goes to the Blockbook mock; the others keep their default
backends:

```ts
import { asNetworkSymbol } from '@trezor/network-module-types';

import { rememberedEvmWallet } from '../../support/states';

const { deviceSetup, networks, backend } = rememberedEvmWallet;

test.use({ deviceSetup });

test.beforeEach(async ({ onboardingPage, settingsPage, blockbookMock }) => {
    await blockbookMock.start(backend.symbol);
    await onboardingPage.completeOnboarding();
    await settingsPage.changeNetworks({
        enableNetworks: networks.map(symbol =>
            symbol === backend.symbol
                ? {
                      symbol: asNetworkSymbol(symbol),
                      backend: { type: 'blockbook', url: blockbookMock.url },
                  }
                : asNetworkSymbol(symbol),
        ),
    });
});
```

## Outside the tests

Agent tooling applies the same states to a running Suite build: on the emulator through onboarding and discovery, or,
for a state with `seedAccounts`, as a remembered wallet through the `suite.seed` automation tool
([docs/tests/automation-tools.md](../../../../docs/tests/automation-tools.md)), without a device. It loads each state
file on its own with Node's type stripping, outside this repo's build, so:

- a state file imports types only (`import type`), and nothing but [`index.ts`](./index.ts) imports values;
- seeds are public test seeds: a name trezor-user-env knows (`mnemonic_all`) or a phrase the e2e mocks are made for;
- descriptors in `seedAccounts` are those seeds' public accounts.
