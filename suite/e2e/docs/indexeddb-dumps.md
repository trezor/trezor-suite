# IndexedDB dumps for E2E tests

`IndexedDbFixture.seedFromDump()` restores a captured snapshot of the Suite
IndexedDB (`trezor-suite`) into the browser used by a Playwright test. This is
useful for starting a test from a non-trivial wallet state (e.g. remembered
wallets, cached metadata) without having to recreate it via UI interactions.

## Dump format

The dump is a JSON file with the following shape (v1):

```json
{
    "version": 1,
    "stores": {
        "<storeName>": [
            {
                "key": "...",
                "value": {/* ... */}
            }
        ]
    }
}
```

- `stores` contains one entry per IndexedDB object store.
- `key` is only used when the store has no `keyPath` (i.e. out-of-line keys);
  otherwise it is ignored and the key is read from `value`.

## How to create a dump

1. Open Suite in the browser (e.g. http://localhost:8000) and bring it to the
   wallet state you want to capture.
2. Open DevTools > Console and run:

    ```js
    (async () => {
        const db = await new Promise((resolve, reject) => {
            const req = indexedDB.open('trezor-suite');
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });

        const stores = [...db.objectStoreNames];
        const result = { version: 1, stores: {} };

        for (const storeName of stores) {
            const tx = db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const entries = await new Promise((resolve, reject) => {
                const rows = [];
                const req = store.openCursor();
                req.onsuccess = () => {
                    const cursor = req.result;
                    if (!cursor) {
                        resolve(rows);
                        return;
                    }
                    rows.push({ key: cursor.key, value: cursor.value });
                    cursor.continue();
                };
                req.onerror = () => reject(req.error);
            });
            result.stores[storeName] = entries;
        }

        const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'trezor-suite-db.json';
        a.click();
        URL.revokeObjectURL(url);
        console.log('Exported stores:', stores);
    })();
    ```

3. Save the downloaded `trezor-suite-db.json` under `suite/e2e/fixtures/`.
4. Import the JSON file in your test and pass it to
   [`IndexedDbFixture.seedFromDump()`](../support/indexedDb.ts).

## `remembered-wallet-db-lite.json`

Used by [`swap-inputs`](../tests/trading/swap-inputs.test.ts),
[`buy-inputs`](../tests/trading/buy-inputs.test.ts),
[`send-address-validation`](../tests/wallet/send-address-validation.test.ts) and
[`asset-home`](../tests/dashboard/asset-home.test.ts). It holds a single remembered hidden
wallet, the same wallet the trading tests use:

- **Seed:** `mnemonic_secret` from trezor-user-env, with passphrase protection enabled
  (`deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true }`).
- **Passphrase:** the trading test passphrase, read from the `E2E_TEST_PASSPHRASE` variable
  (`suite/e2e/.env` locally, the `E2E_TEST_PASSPHRASE` secret in CI). Never write its value
  into docs, tests or commit messages.
- **Networks:** `btc`, `eth`, `arb`, `base`, `sol`.
- **Funded accounts:** Bitcoin #2, Ethereum #1, Ethereum #3, Solana #4 and Base #1. Suite
  refreshes balances from the backend after loading, so the dump decides which accounts exist,
  not what they hold.
- **Base #1** holds the dust that `asset-home` needs: ETH, USDC and DAI under $1 each, and
  1000 E2EU, an ERC-20 deployed only for the test (`0xBC9D0B7a56185aa2da3077885F1F429dFF7E639A`)
  so that Suite always has one unrecognized token to show.

To rebuild it, start Suite with an emulator set up as above, enable the networks, add the
hidden wallet with the trading test passphrase and wait for discovery to finish. Eject the
standard wallet before exporting, otherwise the dump holds two wallets. Then follow the steps
above, update `sellBalance` in `swap-inputs` to the live USDC balance of Ethereum #3, the
Solana token account and wallet address in `send-address-validation`, and the Base token
contracts in `asset-home`.
