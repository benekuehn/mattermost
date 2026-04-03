// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useEffect, useMemo, useState} from 'react';
import {useSelector} from 'react-redux';

import {Preferences} from 'mattermost-redux/constants';
import {getTheme} from 'mattermost-redux/selectors/entities/preferences';

import {
    getEffectiveTheme,
    getThemeAppearancePreference,
    prefersDarkColorScheme,
    THEME_APPEARANCE_CHANGE_EVENT,
} from 'utils/theme_preferences';
import {applyTheme} from 'utils/utils';

import type {GlobalState} from 'types/store';

import {ThemeContext} from './theme_context';

export default function ThemeProvider({children}: {children: React.ReactNode}) {
    // This keeps track of if we're in a themed part of the app. Realistically, it should only ever be 0 (unthemed) or
    // 1 (themed), but using a counter lets us handle cases where the start/stop functions are called multiple times or
    // in the wrong order.
    const [usingUserTheme, setUsingUserTheme] = useState(0);
    const [followSystemTheme, setFollowSystemTheme] = useState(getThemeAppearancePreference() === 'system');
    const [systemPrefersDark, setSystemPrefersDark] = useState(prefersDarkColorScheme());

    const savedTheme = useSelector((state: GlobalState) => {
        if (usingUserTheme > 0) {
            return getTheme(state);
        }

        return Preferences.THEMES.denim;
    });

    const effectiveTheme = useMemo(() => {
        return getEffectiveTheme(savedTheme, followSystemTheme, systemPrefersDark ? 'dark' : 'light');
    }, [followSystemTheme, savedTheme, systemPrefersDark]);

    useEffect(() => {
        const handleThemeAppearancePreferenceChange = () => {
            setFollowSystemTheme(getThemeAppearancePreference() === 'system');
        };

        window.addEventListener(THEME_APPEARANCE_CHANGE_EVENT, handleThemeAppearancePreferenceChange);

        return () => {
            window.removeEventListener(THEME_APPEARANCE_CHANGE_EVENT, handleThemeAppearancePreferenceChange);
        };
    }, []);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleColorSchemeChange = (event: MediaQueryListEvent) => {
            setSystemPrefersDark(event.matches);
        };

        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleColorSchemeChange);
        } else {
            mediaQuery.addListener(handleColorSchemeChange);
        }

        return () => {
            if (mediaQuery.removeEventListener) {
                mediaQuery.removeEventListener('change', handleColorSchemeChange);
            } else {
                mediaQuery.removeListener(handleColorSchemeChange);
            }
        };
    }, []);

    useEffect(() => {
        applyTheme(effectiveTheme);
    }, [effectiveTheme]);

    const context = useMemo(() => ({
        startUsingUserTheme: () => setUsingUserTheme((count) => count + 1),
        stopUsingUserTheme: () => setUsingUserTheme((count) => count - 1),
    }), []);

    return (
        <ThemeContext.Provider value={context}>
            {children}
        </ThemeContext.Provider>
    );
}
