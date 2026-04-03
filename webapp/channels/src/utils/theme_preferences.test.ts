// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Preferences} from 'mattermost-redux/constants';

import {getEffectiveTheme} from './theme_preferences';

describe('theme_preferences', () => {
    test('returns the saved theme when system mode is disabled', () => {
        const theme = getEffectiveTheme(Preferences.THEMES.indigo, false, 'light');

        expect(theme).toBe(Preferences.THEMES.indigo);
    });

    test('returns Codex Light in light mode when system mode is enabled', () => {
        const theme = getEffectiveTheme(Preferences.THEMES.indigo, true, 'light');

        expect(theme).toBe(Preferences.THEMES.codex_light);
    });

    test('returns Codex Dark in dark mode when system mode is enabled', () => {
        const theme = getEffectiveTheme(Preferences.THEMES.quartz, true, 'dark');

        expect(theme).toBe(Preferences.THEMES.codex_dark);
    });
});
