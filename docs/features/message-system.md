# Message System

Message system was implemented to allow sending emergency messages to Trezor Suite app to a user with specific stack.

[Example messages](https://www.notion.so/1d622e7079c14f64a03fa17f50bce14f?v=b8649de184c3437abb983990c5513e5f)

[Issue on Github](https://github.com/trezor/trezor-suite/issues/2752)

[Notion for production deployment](https://www.notion.so/satoshilabs/Message-system-production-release-c0ac4275461f4755bc9050ff2de57425)

## Features of message system

### Messages

There are multiple ways of displaying message to a user:

- banner
    - looks like a cookie bar above the page
- modal
    - _TODO: missing implementation_
- context
    - messages on specific places in app (e.g. settings page, banner in account page)

### Feature

Disabling some feature with an explanation message.

### A/B testing

The ability to create A/B testing.

## Implementation

### Config

The system of messages is based on a configuration file in which messages with specific conditions ​are described. If specific conditions are satisfied, the message is shown to a user.

Current configuration file is located in `suite-common/message-system/config` folder. Its name is `config.vX.json`. The `X` express current version messaging system.

The config is fetched at launch of the application and then every minute. It remembers the previously fetched config to inform the user even if he is offline. For this reason, the latest available config during build time is bundled with the application.

If fetching of a new config fails, the fetching process is repeated every 30 seconds.

#### Data source (Remote vs Local)

You can choose where Suite loads the message-system config from:

- **Remote server (default)** – config is fetched on startup and then polled at a fixed interval (desktop/web vs. mobile may differ).
- **Local file** – config is loaded from the repository bundle; no network (useful for development).

This setting is available in **Settings → Debug → Message System info**.

### Schema

The configuration structure is specified in JSON file using JSON schema. The file can be found in `suite-common/message-system/schema` folder. Its name is `config.schema.vX.json`.

We use JSON schema for 2 reasons:

- generating TypeScript types
- validating configuration file

### Types

Types are generated from JSON-schema during the `build:libs` process or can be generated manually by `yarn workspace @suite-common/message-system msg-system-types`. A `messageSystem.ts` file is created in `suite-common/suite-types/src` folder.

- This file should never be changed manually.
- This file is committed into the repository.

### Signing

To ensure the authenticity of a configuration file, JSON Web Signatures are used. The configuration file is signed by a private key using elliptic curves (ES256) and the data specified in the config are used. The authenticity is verified on client side using corresponding public key.

### CI job

#### Validation

- Validation of configuration file is performed in CI job in `validation` phase. It is used to detect possible structure and semantic errors.
- It can be run locally by `yarn workspace @suite-common/message-system validate-config` script.

#### Signing

- Signing of the configuration file is performed:
    - in CI job in `prebuild` phase for distribution and
    - manually by `yarn message-system-sign-config` (or `yarn build:libs`) script for local development.
- The results are saved into `suite-common/message-system/files` as two files:
    - `config.v1.jws` to be uploaded to `https://data.trezor.io/config/$environment/config.vX.jws`
    - `config.v1.ts` to be bundled with application
- Development private key is baked into project structure together with public keys for both development and production.
- Production private key is available only on `codesign` branch in Github CI.
- Development private key can be found in `suite-common/message-system/scripts/sign-config.ts` file, the public keys can be found in `packages/env-utils/src/jws.ts` file.

### Versioning of implementation

For incompatible changes, bump `VERSION` in [`suite-common/message-system-core/src/constants.ts`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/message-system-core/src/constants.ts) and update the CI jobs. Search the repository for `config.v1` to find hardcoded filenames.

### Config Structure

Structure of config, types and optionality of specific keys can be found in the schema or in generated types. Example config is commented below.

```json
{
    // Version of message system implementation. Bump if new version is not backward compatible.
    "version": 1,
    // Datetime in ISO8601 when was config created.
    "timestamp": "2021-03-03T03:48:16+00:00",
    // Version of config. New config is accepted only if sequence number is higher.
    "sequence": 1,
    "actions": [
        {
            /*
            - User's stack has to match one of the condition objects to show this message.
            - The bitwise operation is OR.
            */
            "conditions": [
                /*
                - All keys are optional (duration, os, environment, browser, settings, transport,
                  devices, architecture (To be implemented))
                - If a value is specified then all its subkeys have to be specified
                - The bitwise operation is AND.
                */
                {
                    /*
                    - Datetime in ISO8601 from / to which date this message is valid.
                    - If duration category is used, then both times have to be set.
                    */
                    "duration": {
                        "from": "2021-03-01T12:10:00.000Z",
                        "to": "2022-01-31T12:10:00.000Z"
                    },
                    /*
                    For os, environment, browser and transport.
                    - All values (except for revision in environment) are version definitions
                    - Semver npm library is used for working with versions https://www.npmjs.com/package/semver.
                    - "*" = all versions; "!" = not for this type of browser/os/...
                    - Options: gte, lt, ranges, tildes, carets,... are supported, see semver lib for more info.
                    */
                    "os": {
                        "macos": ["10.14", "10.18", "11"],
                        "linux": "*",
                        "windows": "!",
                        "android": "*",
                        "ios": "13",
                        "chromeos": "*"
                    },
                    // revision is optional
                    "environment": {
                        "desktop": "<21.5",
                        "mobile": "!",
                        "web": "<22",
                        "revision": "7281ac61483e38d974625c2505bfe5efd519aacb"
                    },
                    "browser": {
                        "firefox": ["82", "83"],
                        "chrome": "*",
                        "chromium": "!"
                    },
                    "transport": {
                        "bridge": ["2.0.30", "2.0.27"],
                        "webusbplugin": "*"
                    },
                    /*
                    - If key is not available (undefined), then it can be whatever.
                    - Currently supported keys are "tor" and coin symbols from "enabledNetworks".
                    - The bitwise operation is OR.
                    */
                    "settings": [
                        {
                            "tor": true,
                            "btc": true
                        },
                        {
                            "tor": false,
                            "ltc": true
                        }
                    ],
                    // Empty device array is targeting users without a connected device.
                    "devices": [
                        {
                            // Possible values: "1" +  "T1B1", "T" + "T2T1", "T2B1", "T3B1", "T3T1"
                            // in case of targeting "T1B1" or "T2T1", for backwards compatibility use old (1, T) and new naming (T1B1, T2T1 together in a new object
                            // in case of targeting "T2B1" in Suites before device release, please use all three "T2B1", "Safe 3" and empty string ""
                            "model": "T1B1",
                            /*
                            Beware
                            - firmware version in bootloader mode is unavailable on T1B1
                            - bootloader version is available only in bootloader mode
                            */
                            "firmware": "2.4.1",
                            "bootloader": "2.0.4",
                            // Possible values: "*", "bitcoin-only", and "regular"
                            "variant": "bitcoin-only",
                            "firmwareRevision": "*",
                            "vendor": "trezor.io"
                        }
                    ]
                }
            ],
            "message": {
                // Used for remembering dismissed messages.
                "id": "0f3ec64d-c3e4-4787-8106-162f3ac14c34",
                /*
                - Existing banners have defined priorities.
                - The range is 0 to 100.
                */
                "priority": 100,
                // When a user closes the message, it will never show again until the user clear app storage.
                "dismissible": true,
                /*
                Variants:
                - info (blue)
                - warning (orange)
                - critical (red)
                */
                "variant": "warning",
                // Options: banner, modal, context, feature
                "category": "banner",
                /*
                - Message in language of Suite app is shown to a user.
                - Only official languages are required, community are optional
                */
                "content": {
                    "en": "New Trezor firmware is available!",
                    "de": "Neue Trezor Firmware ist verfügbar!"
                },
                // optional headline following the language structure of content
                "headline": {
                    "en": "Update your Trezor",
                    "de": "Neue"
                },
                // Call to action. Used only for banner and context.
                "cta": {
                    /*
                    Options: "internal-link" or "external-link"
                    - internal-link is route name, see routes.ts file
                        - anchor property can be used, see anchors.ts file
                    - external-link is url address
                    */
                    "action": "internal-link",
                    // Route name or url address according to action.
                    "link": "settings-device",
                    "anchor": "@device-settings/firmware-version",
                    /*
                    - Label of call to action button shown to a user.
                    */
                    "label": {
                        "en": "Update now",
                        "de": "Jetzt aktualisieren"
                    }
                },
                // Used only for modals. (To be implemented)
                "modal": {
                    "title": {
                        "en": "Update now",
                        "de": "Jetzt aktualisieren"
                    },
                    "image": "https://example.com/example.png"
                },
                // Used only for context.
                "context": {
                    "domain": ["coins.receive", "coins.btc"]
                },
                // Used only for feature
                "feature": [
                    {
                        "domain": "coinjoin",
                        "flag": false
                    }
                ]
            }
        }
    ],
    // Used for AB testing
    "experiments": [
        {
            // Same as for actions, check conditions above
            "conditions": [
                {
                    "environment": {
                        "desktop": ">=24.5.1",
                        "mobile": "!",
                        "web": ">=24.5.1"
                    },
                    // It's very useful to define a duration for each experiment that starts the next day at the earliest,
                    // to minimize changing the application under the hands of those who have it open at the moment.
                    "duration": {
                        "from": "2021-03-01T12:10:00.000Z",
                        "to": "2022-01-31T12:10:00.000Z"
                    },
                    // Country-based targeting is now evaluated only after the user visits the staking or trading section.
                    // This behavior is currently implemented only for the desktop/web version.
                    "countryCodes": ["CZ", "US"]
                }
            ],
            // Detail of an experiment
            "experiment": {
                // Used as a selector for the test
                // For `id` use UUID and then use mapping in `suite-common/message-system/src/experiment/experiments.ts`
                "id": "e2e8d05f-1469-4e47-9ab0-53544e5cad07",
                // Array of testing groups - minimum length of items is two
                // The sum of group percentages must equal 100 in total
                "groups": [
                    {
                        // Name of variant - any string
                        "variant": "A",
                        // The percentage range a user can be assigned to (0-100)
                        "percentage": 30
                    },
                    {
                        "variant": "B",
                        "percentage": 70
                    }
                ]
            }
        }
    ]
}
```

#### How to update

When updating message system config, sequence number must always be higher than the previous one. Once released config cannot be rolled back to the previous one with lower sequence number. A new one with higher sequence number has to be created.

Updated config is automatically uploaded by CI job to the corresponding S3 bucket based on the current branch.

#### Priorities of messages

Based on the priority of the message, the message is displayed to the user. 0 is the lowest priority, 100 is the highest priority.
Current priorities of existing banners can be found [here](https://github.com/trezor/trezor-suite/blob/145a43d21ee94461d3f013c1dc23241dd27b0224/packages/suite/src/components/suite/Banners/index.tsx).

#### Targeting Linux version

Unfortunately, it is not possible to target specific distributions and versions of Linux. It is possible to only target all Linux users using `*` or exclude all Linux users using `!`.

#### Experiment implementation

The experiment is based on the `instanceId` used by analytics. It will remain active regardless of user consent. However, no data will be sent to analytics without user consent.

##### Component experiment

To create an experiment for components, use ExperimentWrapper.tsx. It requires the `id` of the test and the `components` to be tested as properties. Check the implementation details for more information [here](https://github.com/trezor/trezor-suite/blob/develop/suite-common/message-system/src/ExperimentWrapper.tsx).

### Application steps

1. Config is fetched on load of application and is stored in Redux state. To be persisted between sessions, is is mirrored into IndexDB.
1. Conditions of config are evaluated on specific Redux actions. See `messageSystemMiddleware.ts` [file](https://github.com/trezor/trezor-suite/blob/145a43d21ee94461d3f013c1dc23241dd27b0224/packages/suite/src/middlewares/suite/messageSystemMiddleware.ts).
1. If conditions of a message satisfy the user's stack, the message is accordingly propagated. If it is dismissible, its ID is saved to Redux state (IndexDB) on close, to avoid displaying it next time.

### Desktop main process gate

On desktop the Electron main process acquires the config on its own, in
`suite-app/desktop-app-main/src/modules/message-system.ts`: it verifies the JWS persisted in
`electron-store` at launch, polls for a newer one and never accepts a lower sequence. The signature
is verified in JavaScript (`src/libs/verifyMessageSystemJws.ts`), because the `crypto` module of
Electron does not support the secp256k1 curve of the config keys. Main evaluates only the conditions
whose every key is `duration` or `environment`, because the facts behind the other keys (`devices`,
`transport`, `settings`, `countryCodes`, `os`) are reported by the renderer, and with
`--bridge-daemon` or an auto-started launch no renderer is ever created.

An active killswitch in that result stops the local servers of main: the bundled bridge (including
its 30 s watcher), `/connect-ws`, the http-receiver, the MCP server and the HID bridge, which only
a deeplink starts. Connections that are already open are closed. The tray shows `Trezor Suite is disabled`,
also when the user has the tray turned off, because a headless boot has no other way to tell them. A
config that drops the killswitch brings everything back without an app restart, except the HID
bridge, which only ever starts on request.

Only a killswitch with `dismissible: false` closes the gate. The user may dismiss a dismissible one
and keep using the app, and main does not know that they did.

The gate always follows the last config that verified:

| Config                                  | Gate                                                         |
| --------------------------------------- | ------------------------------------------------------------ |
| None yet (first launch, wiped profile)  | Open at least until the first fetch succeeds                 |
| Persisted one is outdated               | Follows it until a newer one is fetched                      |
| Persisted one fails the signature check | It is deleted, then as if there was none                     |
| Fetched one fails the check or is older | Unchanged, the fetched config is dropped and retried in 30 s |
| Cannot be downloaded                    | Unchanged, retried in 30 s                                   |

A `duration` is evaluated at launch and with every successful fetch, so a killswitch that ends while
the computer is offline stays active until the next one.

The acquisition runs after `createInterceptor()` so that it is Tor-aware and whitelist-checked, it is
postponed while Tor is wanted but not running yet, because `interceptFetch` proxies a request only
once Tor is up, and it is skipped entirely with `--offline-mode` or under Playwright.

Main does not start Tor on its own. `module/tor-status-update` is emitted from inside the tor
module, which only the renderer loads (`handshake/load-tor-module`), so in a headless boot
(`--bridge-daemon` or an auto-started launch) of a profile with Tor enabled nothing ever reports
Tor as running. The acquisition then stays postponed - it logs a warning once and keeps retrying -
and main's gate is whatever the persisted config said at launch. A killswitch published while such
a process runs cannot reach it until it is launched with a window; for the same reason "nothing is
served while a Tor bootstrap fails" does not hold either, because the background modules load
regardless of Tor. Main driving the Tor bootstrap itself is follow-up work.

The cache is also main's only startup source. The generated local config
(`suite-common/message-system/files/config.v1.ts`) that the renderer falls back to is not part of
the main bundle, so on a first launch - or after the profile was wiped - main starts with an open
gate and closes it only once a remote fetch succeeded, which offline never happens: a build shipped
with the killswitch already raised in that file does not gate anything in main. The background
modules do not wait for the first acquisition in UI mode, and in a headless boot they wait for at
most 5 s, so on the first launch after a killswitch was published the bridge, the http-receiver and
`/connect-ws` are up until that fetch finishes. Bundling the local config into main as the floor is
follow-up work.

#### Scope of the main process gate

Main owns the gate only for the surfaces it serves on its own. It is not (yet) the single
evaluation point on desktop: the renderer keeps its own acquisition and evaluation, so messages,
feature flags and experiments reach the UI through Redux as described above. Nothing is pushed
across the process boundary in either direction, which has consequences worth knowing before
relying on either side:

- A desktop build runs two independent acquisition loops against `data.trezor.io`, each with its
  own fetch clock and its own sequence, so the config is downloaded twice per fetch interval.
- The two can disagree for up to a fetch interval. Main's gate can already be closed - the bridge,
  `/connect-ws` and the http-receiver stopped - while the renderer still renders a normal UI, in
  which case the user sees a transport error rather than the killswitch screen.
- The Message Manager debug tooling (config source Local, manually added messages, experiment
  inclusion overrides) acts on renderer Redux only. It cannot exercise or reproduce main's gate,
  and with the Local source selected the renderer keeps showing no killswitch while main's gate
  may stay closed.

Making main the single evaluation point - renderer facts reported to main, the verified config and
the evaluation result pushed back, the renderer's own acquisition dropped on desktop, and the debug
tooling commanding main - is follow-up work. So is turning the message system into an injected
service (see `skills/dependency-injection/SKILL.md`): `createMessageSystemOwner` is one
implementation with one consumer, threaded through the main process `Dependencies`, so there is no
service contract for it yet and no renderer, web or mobile implementation behind one. The contract
belongs to the commit that introduces the second implementation.

### Message Manager (UI)

Built-in UI to inspect and test messages:

- Visual list of messages (banner/context/etc.) with details (translations, conditions, devices, CTA).

- Filtering by category and active only.

#### Development workflow (recommended)

1. Go to **Settings → Debug → Message System info**

1. Switch the **Config source** to **Local**

1. Open **Message Manager** and click **Add new message**, fill the JSON (validated by the same schema).

1. The message is added **only to app state** (not to the config file).

1. Verify behavior in the UI.

1. Use **Copy to clipboard** and paste the JSON into the config file to make it permanent.

1. Run validation/signing (_yarn messages_).

1. Test that everything works from a local file

### Followup

Ideas and non-critical bugs can be added to the followup [issue](https://github.com/trezor/trezor-suite/issues/3693).
