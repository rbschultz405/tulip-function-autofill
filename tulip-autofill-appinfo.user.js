// ==UserScript==
// @name         Tulip Function Auto-Fill App Info
// @namespace    https://tulip.co/
// @version      1.1
// @description  After selecting a connector function in a Run Function action, auto-fills App Name, Step Name, Station, App Version, and Operator fields with their App Info values.
// @match        https://*.tulip.co/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    // ─── Configuration ───────────────────────────────────────────────
    var FIELD_MAP = {
        'Station':        'Station Name',
        'App Name':       'App Name',
        'App Version':    'App Version',
        'Step Name':      'Step Name',
        'Operator':       'Logged-in User',
        'Operator Name':  'Name'
    };

    var SOURCE_TEXT = 'App info';

    // ─── Helpers ─────────────────────────────────────────────────────

    // Trigger a React-compatible change on a native <select>.
    // React listens on the element's value setter, so we need to use
    // the native setter to bypass React's synthetic event system.
    function setNativeSelectValue(selectEl, value) {
        var nativeSetter = Object.getOwnPropertyDescriptor(
            window.HTMLSelectElement.prototype, 'value'
        ).set;
        nativeSetter.call(selectEl, value);
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Set a native <select> to the option whose trimmed text matches `text`.
    function setSelectByText(selectEl, text) {
        var options = selectEl.options;
        for (var i = 0; i < options.length; i++) {
            var optText = (options[i].textContent || '').replace(/\u00a0/g, ' ').trim();
            if (optText === text) {
                setNativeSelectValue(selectEl, options[i].value);
                console.log('[Tulip AutoFill] ✓ Set select to "' + text + '" (value=' + options[i].value + ')');
                return true;
            }
        }
        console.log('[Tulip AutoFill] ✗ Could not find option "' + text + '" in select with ' + options.length + ' options');
        return false;
    }

    // Find the parameter label for a datasource-selector by walking up the DOM.
    function findParamLabel(selectEl) {
        // Strategy: walk up through parent elements looking for text that matches a key in FIELD_MAP
        var el = selectEl.parentElement;
        var depth = 0;
        while (el && depth < 8) {
            // Look at direct text content of children (not nested deep)
            var children = el.children;
            for (var i = 0; i < children.length; i++) {
                var child = children[i];
                // Skip the select itself and its container
                if (child.contains(selectEl)) continue;
                var text = child.textContent.trim();
                if (FIELD_MAP.hasOwnProperty(text)) {
                    return { label: text, row: el };
                }
            }
            el = el.parentElement;
            depth++;
        }
        return null;
    }

    // ─── Core Logic ──────────────────────────────────────────────────

    function autoFillParameters() {
        var sourceSelects = document.querySelectorAll('select[data-testid="datasource-selector"]');

        if (sourceSelects.length === 0) {
            console.log('[Tulip AutoFill] No datasource-selector dropdowns found on page.');
            return;
        }

        console.log('[Tulip AutoFill] Found ' + sourceSelects.length + ' datasource-selector dropdowns');

        var filled = 0;

        sourceSelects.forEach(function (sourceSelect, index) {
            var info = findParamLabel(sourceSelect);

            if (!info) {
                console.log('[Tulip AutoFill] Row ' + index + ': could not determine param label');
                return;
            }

            var paramName = info.label;
            var row = info.row;

            console.log('[Tulip AutoFill] Row ' + index + ': label="' + paramName + '"');

            // Check if source already set to App info
            var currentIdx = sourceSelect.selectedIndex;
            var currentText = currentIdx >= 0 ? (sourceSelect.options[currentIdx].textContent || '').trim() : '';

            if (currentText === SOURCE_TEXT) {
                console.log('[Tulip AutoFill] "' + paramName + '" source already App info');
            } else {
                var sourceSet = setSelectByText(sourceSelect, SOURCE_TEXT);
                if (!sourceSet) return;
            }

            // Wait for the value dropdown to appear after source is set
            var targetValue = FIELD_MAP[paramName];
            var attempts = 0;
            var maxAttempts = 20;

            var pollForValue = setInterval(function () {
                attempts++;
                // Look for the value dropdown in the same row area
                var valueSelect = null;

                // Search in the row element
                if (row) {
                    valueSelect = row.querySelector('select[data-testid="step-info-value-specifier"]');
                }

                // Fallback: search siblings/nearby
                if (!valueSelect) {
                    var parent = sourceSelect.parentElement;
                    if (parent) {
                        valueSelect = parent.querySelector('select[data-testid="step-info-value-specifier"]');
                    }
                    if (!valueSelect && parent && parent.parentElement) {
                        valueSelect = parent.parentElement.querySelector('select[data-testid="step-info-value-specifier"]');
                    }
                }

                if (valueSelect && valueSelect.options.length > 1) {
                    clearInterval(pollForValue);
                    var valueSet = setSelectByText(valueSelect, targetValue);
                    if (valueSet) {
                        filled++;
                        console.log('[Tulip AutoFill] ✓ "' + paramName + '" → "' + targetValue + '"');
                    }
                } else if (attempts >= maxAttempts) {
                    clearInterval(pollForValue);
                    console.log('[Tulip AutoFill] ✗ Timed out waiting for value dropdown for "' + paramName + '"');
                }
            }, 200);
        });
    }

    // ─── Observer ────────────────────────────────────────────────────

    var debounceTimer = null;
    var previousRowCount = 0;

    var observer = new MutationObserver(function () {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(function () {
            var currentRows = document.querySelectorAll('select[data-testid="datasource-selector"]');
            if (currentRows.length > 0 && currentRows.length !== previousRowCount) {
                previousRowCount = currentRows.length;
                console.log('[Tulip AutoFill] DOM changed: ' + currentRows.length + ' datasource rows detected');
                autoFillParameters();
            }
        }, 1000);
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    // ─── Keyboard Shortcut ───────────────────────────────────────────
    // Ctrl+Shift+F = manual trigger
    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey && e.shiftKey && e.key === 'F') {
            e.preventDefault();
            console.log('[Tulip AutoFill] Manual trigger (Ctrl+Shift+F)');
            previousRowCount = 0; // Reset so it runs regardless
            autoFillParameters();
        }
    });

    // ─── Status ──────────────────────────────────────────────────────
    console.log('[Tulip AutoFill] v1.1 loaded on ' + window.location.hostname);
    console.log('[Tulip AutoFill] Hotkey: Ctrl+Shift+F to manually trigger');

})();
