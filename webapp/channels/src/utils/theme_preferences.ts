// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Preferences} from 'mattermost-redux/constants';
import type {Theme, ThemeKey} from 'mattermost-redux/selectors/entities/preferences';

import LocalStorageStore from 'stores/local_storage_store';

export const THEME_APPEARANCE_CHANGE_EVENT = 'themeappearancechange';

const THEME_APPEARANCE_PREFERENCE_KEY = 'themeAppearancePreference';

const SYSTEM_LIGHT_THEME_KEY: ThemeKey = 'codex_light';
const SYSTEM_DARK_THEME_KEY: ThemeKey = 'codex_dark';

export type ThemeAppearancePreference = 'saved' | 'system';
export type ColorSchemePreference = 'light' | 'dark';

export function getThemeAppearancePreference(): ThemeAppearancePreference {
    return LocalStorageStore.getItem(THEME_APPEARANCE_PREFERENCE_KEY) === 'system' ? 'system' : 'saved';
}

export function setThemeAppearancePreference(preference: ThemeAppearancePreference) {
    LocalStorageStore.setItem(THEME_APPEARANCE_PREFERENCE_KEY, preference);
    window.dispatchEvent(new CustomEvent(THEME_APPEARANCE_CHANGE_EVENT));
}

export function prefersDarkColorScheme(): boolean {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function getPreferredColorScheme(): ColorSchemePreference {
    return prefersDarkColorScheme() ? 'dark' : 'light';
}

export function getSystemTheme(colorScheme: ColorSchemePreference): Theme {
    const key = colorScheme === 'dark' ? SYSTEM_DARK_THEME_KEY : SYSTEM_LIGHT_THEME_KEY;
    return Preferences.THEMES[key];
}

export function getEffectiveTheme(theme: Theme, useSystemTheme: boolean, colorScheme = getPreferredColorScheme()): Theme {
    if (!useSystemTheme) {
        return theme;
    }

    return getSystemTheme(colorScheme);
}
