# @trezor/connect-webextension

[![NPM](https://img.shields.io/npm/v/@trezor/connect-webextension.svg)](https://www.npmjs.org/package/@trezor/connect-webextension)

The `@trezor/connect-webextension` package provides an implementation of `@trezor/connect` designed specifically for MV3 web extensions. Key features include:

- Compatibility with service worker environments.
- Full access to the TrezorConnect API.
- Popup-based user interaction through Suite Web.
- Response delivery back to the calling service worker.

## Architecture

This package exclusively uses the `externally_connectable` API. It does **not** inject `connect-script`, does **not** use inline iframes as in the previous @trezor/connect versions.

The flow is:

1. The service worker checks for suite-desktop app. If running, it opens a websocket connection to it. If not, it opens Suite Web in a browser (in Firefox only to show an error, see below).
2. The user handles their request inside the dedicated Trezor UI
3. Response is returned to your application

### Firefox

Firefox does not support `externally_connectable` for web pages, so Suite Web cannot answer your extension there. In Firefox, Connect uses only Trezor Suite desktop. When Suite desktop cannot be reached, the call fails with `Desktop_ConnectionMissing` and Connect opens Suite Web on its error screen. Later failures bring that tab back instead of opening new ones while it still shows the error screen, as long as the background script stays loaded and the `host_permissions` from the setup below let it read the URL of the tab. The screen offers to open Suite desktop only when no Trezor Bridge is running; otherwise it says that the environment is not supported. Firefox for Android opens no tab, because Suite desktop does not run there. With `coreMode: 'suite-web'`, `TrezorConnect.init` fails with `Handshake_Error`.

Firefox adds `upgrade-insecure-requests` to the default content security policy of Manifest V3 extensions. It turns the `ws://127.0.0.1` connection to Suite desktop into `wss://`, which fails, so Connect never reaches Suite desktop even when it runs. Set a policy without it in `manifest.json`:

```json
"content_security_policy": {
  "extension_pages": "script-src 'self'"
}
```

## Setup

### 1) manifest.json

Allow Suite Web origins to message your extension using `externally_connectable`, and declare `host_permissions` for the same origin so the service worker can read the URL of the Suite Web tab it sends messages to. Without both, the Suite Web flow would not be available.

```json
"externally_connectable": {
  "matches": [
    "https://suite.trezor.io/*"
  ]
},
"host_permissions": [
  "https://suite.trezor.io/*"
]
```

### 2) Service worker

Import the library in your service worker (MV3 background):

```javascript
import TrezorConnect from '@trezor/connect-webextension';
```

The library is available in the service worker context. If you need to call it from your extension UI, communicate with the service worker using your own messaging layer.

Note: the service worker may be suspended when idle, so you should wake it up before invoking `TrezorConnect`.
