# Tulip Auto-Fill App Info

A Tampermonkey userscript that automatically fills **Run Function** parameters with their **App Info** values in the Tulip App Editor.

Instead of manually selecting "App info" → "App Name", "App info" → "Step Name", etc. every time you configure a connector function, this script does it for you the moment the parameter rows appear.

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) for your browser
2. Click the link below to install the script directly:

   **[Install tulip-autofill-appinfo.user.js](../../raw/main/tulip-autofill-appinfo.user.js)**

   *(Or: Tampermonkey → Create a new script → paste the contents of `tulip-autofill-appinfo.user.js` → Save)*

3. Navigate to your Tulip App Editor (`*.tulip.co`)
4. Add a **Run Function** action and select a function — the fields will auto-fill

## What It Does

When you select a connector function in a "Run Function" trigger action, the script detects the parameter rows and automatically sets:

| Parameter | Source | Value |
|-----------|--------|-------|
| Station | App info | Station Name |
| App Name | App info | App Name |
| App Version | App info | App Version |
| Step Name | App info | Step Name |
| Operator | App info | Logged-in User |
| Operator Name | App info | Name |

### Manual Trigger

If the auto-detection doesn't fire (e.g. you opened an existing function), press **`Ctrl+Shift+F`** to trigger it manually.

## How It Works

- Uses a `MutationObserver` to detect when new `<select data-testid="datasource-selector">` elements appear in the DOM (which happens after you pick a function)
- Identifies each parameter row by walking up the DOM to find its label text
- Sets the source dropdown to "App info" using React's native value setter (required to trigger React state updates)
- Polls for the value dropdown to render, then sets it to the matching field

### React Compatibility

Tulip's editor is built with React, which overrides native `<select>` setters. A simple `select.value = x` doesn't work. This script uses the standard workaround:

```javascript
var nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLSelectElement.prototype, 'value'
).set;
nativeSetter.call(selectEl, newValue);
selectEl.dispatchEvent(new Event('change', { bubbles: true }));
```

## Configuration

To change the field mappings, edit the `FIELD_MAP` object at the top of the script:

```javascript
var FIELD_MAP = {
    'Station':        'Station Name',
    'App Name':       'App Name',
    'App Version':    'App Version',
    'Step Name':      'Step Name',
    'Operator':       'Logged-in User',
    'Operator Name':  'Name'
};
```

Keys are the parameter label text shown in the Tulip UI. Values are the option text to select in the value dropdown.

## Requirements

- [Tampermonkey](https://www.tampermonkey.net/) (Chrome, Edge, Firefox, Safari)
- Tulip App Editor access (`*.tulip.co`)

## Disclaimer

This is an **unofficial** community tool. It is not affiliated with, endorsed by, or supported by Tulip Interfaces. Every feature works by tweaking Tulip's web UI, which can change at any time — use at your own risk.

## License

MIT
