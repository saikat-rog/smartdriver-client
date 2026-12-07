# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Driver PIN setup

Run the updated `smartdriver-server` alongside this client. Set `DRIVER_PIN_ENCRYPTION_KEY` on the server to a persistent, private 32-byte key encoded as 64 hexadecimal characters. You can generate a key with `openssl rand -hex 32`. Keep the same key across restarts and back it up securely so the server can still read existing PINs. PIN sessions require a strong `JWT_SECRET` of at least 32 characters. Admin PIN access also requires a custom `ADMIN_PASSWORD`.

The client uses a fictional WhatsApp number for the **Forgot PIN?** demo. Set `VITE_SUPPORT_WHATSAPP_NUMBER` to your live support number with country code, then rebuild the client to route recovery requests there.

In the admin panel, open a driver record and select **Show PIN**. For older accounts without a PIN, select **Issue PIN** and share it after verifying the driver’s identity. The server logs each issue and reveal.
