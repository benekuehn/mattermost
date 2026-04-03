// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';
import type {RefObject} from 'react';
import {FormattedMessage} from 'react-intl';

import type {Theme} from 'mattermost-redux/selectors/entities/preferences';

import ExternalLink from 'components/external_link';
import SettingItemMax from 'components/setting_item_max';
import SettingItemMin from 'components/setting_item_min';
import type SettingItemMinComponent from 'components/setting_item_min';

import {Constants} from 'utils/constants';
import {
    getEffectiveTheme,
    getThemeAppearancePreference,
    setThemeAppearancePreference,
} from 'utils/theme_preferences';
import {applyTheme} from 'utils/utils';

import type {ModalData} from 'types/actions';

import CustomThemeChooser from './custom_theme_chooser/custom_theme_chooser';
import PremadeThemeChooser from './premade_theme_chooser';

type Props = {
    currentTeamId: string;
    theme: Theme;
    selected: boolean;
    areAllSectionsInactive: boolean;
    updateSection: (section: string) => void;
    setRequireConfirm?: (requireConfirm: boolean) => void;
    allowCustomThemes: boolean;
    showAllTeamsCheckbox: boolean;
    applyToAllTeams: boolean;
    actions: {
        saveTheme: (teamId: string, theme: Theme) => void;
        deleteTeamSpecificThemes: () => void;
        openModal: <P>(modalData: ModalData<P>) => void;
    };
};

type State = {
    isSaving: boolean;
    type: string;
    showAllTeamsCheckbox: boolean;
    applyToAllTeams: boolean;
    followSystemTheme: boolean;
    serverError: string;
    theme: Theme;
};

export default class ThemeSetting extends React.PureComponent<Props, State> {
    minRef: RefObject<SettingItemMinComponent>;
    originalTheme: Theme;
    originalFollowSystemTheme: boolean;
    constructor(props: Props) {
        super(props);

        this.state = {
            ...this.getStateFromProps(props),
            isSaving: false,
            serverError: '',
        };

        this.originalTheme = Object.assign({}, this.state.theme);
        this.originalFollowSystemTheme = this.state.followSystemTheme;
        this.minRef = React.createRef();
    }

    componentDidUpdate(prevProps: Props) {
        if (prevProps.selected && !this.props.selected) {
            this.resetFields();
        }
        if (prevProps.selected && !this.props.selected && this.props.areAllSectionsInactive) {
            this.focusEditButton();
        }
    }

    componentWillUnmount() {
        if (this.props.selected) {
            applyTheme(getEffectiveTheme(this.props.theme, getThemeAppearancePreference() === 'system'));
        }
    }

    getStateFromProps(props = this.props): State {
        const theme = {...props.theme};
        if (!theme.codeTheme) {
            theme.codeTheme = Constants.DEFAULT_CODE_THEME;
        }

        return {
            theme,
            type: theme.type || 'premade',
            showAllTeamsCheckbox: props.showAllTeamsCheckbox,
            applyToAllTeams: props.applyToAllTeams,
            followSystemTheme: getThemeAppearancePreference() === 'system',
            serverError: '',
            isSaving: false,
        };
    }

    focusEditButton(): void {
        this.minRef.current?.focus();
    }

    submitTheme = async (): Promise<void> => {
        const teamId = this.state.applyToAllTeams ? '' : this.props.currentTeamId;

        this.setState({isSaving: true});

        await this.props.actions.saveTheme(teamId, this.state.theme);
        setThemeAppearancePreference(this.state.followSystemTheme ? 'system' : 'saved');

        if (this.state.applyToAllTeams) {
            await this.props.actions.deleteTeamSpecificThemes();
        }

        this.props.setRequireConfirm?.(false);
        this.originalTheme = Object.assign({}, this.state.theme);
        this.originalFollowSystemTheme = this.state.followSystemTheme;
        this.props.updateSection('');
        this.setState({isSaving: false});
    };

    updateTheme = (theme: Theme): void => {
        const themeChanged = this.haveThemesChanged(this.state.theme, theme) || this.state.followSystemTheme !== this.originalFollowSystemTheme;

        this.props.setRequireConfirm?.(themeChanged);

        this.setState({theme});
        applyTheme(getEffectiveTheme(theme, this.state.followSystemTheme));
    };

    updateType = (type: string): void => this.setState({type});

    updateFollowSystemTheme = (followSystemTheme: boolean): void => {
        const themeChanged = this.haveThemesChanged(this.originalTheme, this.state.theme) || followSystemTheme !== this.originalFollowSystemTheme;

        this.props.setRequireConfirm?.(themeChanged);

        this.setState({followSystemTheme});
        applyTheme(getEffectiveTheme(this.state.theme, followSystemTheme));
    };

    resetFields = (): void => {
        const state = this.getStateFromProps();
        state.serverError = '';
        this.setState(state);

        applyTheme(getEffectiveTheme(state.theme, state.followSystemTheme));

        this.props.setRequireConfirm?.(false);
    };

    handleUpdateSection = (section: string): void => this.props.updateSection(section);

    haveThemesChanged = (themeA: Theme, themeB: Theme): boolean => {
        const keys = new Set([...Object.keys(themeA), ...Object.keys(themeB)]);
        for (const key of keys) {
            if (themeA[key] !== themeB[key]) {
                return true;
            }
        }

        return false;
    };

    render() {
        let serverError;
        if (this.state.serverError) {
            serverError = this.state.serverError;
        }

        const displayCustom = this.state.type === 'custom';

        let custom;
        let premade;
        if (!this.state.followSystemTheme && displayCustom && this.props.allowCustomThemes) {
            custom = (
                <div key='customThemeChooser'>
                    <CustomThemeChooser
                        theme={this.state.theme}
                        updateTheme={this.updateTheme}
                    />
                </div>
            );
        } else if (!this.state.followSystemTheme) {
            premade = (
                <div key='premadeThemeChooser'>
                    <br/>
                    <PremadeThemeChooser
                        theme={this.state.theme}
                        updateTheme={this.updateTheme}
                    />
                </div>
            );
        }

        let themeUI;
        if (this.props.selected) {
            const inputs = [];

            inputs.push(
                <div
                    key='followSystemTheme'
                    className='checkbox'
                >
                    <label>
                        <input
                            id='followSystemTheme'
                            type='checkbox'
                            checked={this.state.followSystemTheme}
                            onChange={(e) => this.updateFollowSystemTheme(e.target.checked)}
                        />
                        <FormattedMessage
                            id='user.settings.display.theme.followSystem'
                            defaultMessage='Follow system appearance on this device'
                        />
                    </label>
                    <div className='pt-2'>
                        <FormattedMessage
                            id='user.settings.display.theme.followSystemHelp'
                            defaultMessage='When enabled, the webapp uses Codex Light in light mode and Codex Dark in dark mode. This setting is local to this browser.'
                        />
                    </div>
                </div>,
            );

            if (!this.state.followSystemTheme && this.props.allowCustomThemes) {
                inputs.push(
                    <div
                        key='premadeCustom'
                        className='user-settings__radio-group-inline'
                    >
                        <div className='radio radio-inline'>
                            <label>
                                <input
                                    id='standardThemes'
                                    type='radio'
                                    name='theme'
                                    checked={!displayCustom}
                                    onChange={this.updateType.bind(this, 'premade')}
                                />
                                <FormattedMessage
                                    id='user.settings.display.theme.premadeThemes'
                                    defaultMessage='Premade Themes'
                                />
                            </label>
                        </div>
                        <div className='radio radio-inline'>
                            <label>
                                <input
                                    id='customThemes'
                                    type='radio'
                                    name='theme'
                                    checked={displayCustom}
                                    onChange={this.updateType.bind(this, 'custom')}
                                />
                                <FormattedMessage
                                    id='user.settings.display.theme.customTheme'
                                    defaultMessage='Custom Theme'
                                />
                            </label>
                        </div>
                    </div>,
                );

                inputs.push(premade, custom);

                inputs.push(
                    <div key='otherThemes'>
                        <br/>
                        <ExternalLink
                            id='otherThemes'
                            href='http://docs.mattermost.com/help/settings/theme-colors.html#custom-theme-examples'
                            location='user_settings_theme'
                        >
                            <FormattedMessage
                                id='user.settings.display.theme.otherThemes'
                                defaultMessage='See other themes'
                            />
                        </ExternalLink>
                    </div>,
                );
            } else if (!this.state.followSystemTheme) {
                inputs.push(premade);
            }

            let allTeamsCheckbox = null;
            if (this.state.showAllTeamsCheckbox) {
                allTeamsCheckbox = (
                    <div className='checkbox user-settings__submit-checkbox'>
                        <label>
                            <input
                                id='applyThemeToAllTeams'
                                type='checkbox'
                                checked={this.state.applyToAllTeams}
                                onChange={(e) => this.setState({applyToAllTeams: e.target.checked})}
                            />
                            <FormattedMessage
                                id='user.settings.display.theme.applyToAllTeams'
                                defaultMessage='Apply new theme to all my teams'
                            />
                        </label>
                    </div>
                );
            }

            themeUI = (
                <SettingItemMax
                    title={
                        <FormattedMessage
                            id='user.settings.display.theme.title'
                            defaultMessage='Theme'
                        />
                    }
                    inputs={
                        <fieldset>
                            <legend className='hidden-label'>
                                <FormattedMessage
                                    id='user.settings.display.theme.title'
                                    defaultMessage='Theme'
                                />
                            </legend>
                            <div>
                                {inputs}
                            </div>
                        </fieldset>
                    }
                    submitExtra={allTeamsCheckbox}
                    submit={this.submitTheme}
                    disableEnterSubmit={true}
                    saving={this.state.isSaving}
                    serverError={serverError}
                    isFullWidth={true}
                    updateSection={this.handleUpdateSection}
                />
            );
        } else {
            themeUI = (
                <SettingItemMin
                    title={
                        <FormattedMessage
                            id='user.settings.display.theme.title'
                            defaultMessage='Theme'
                        />
                    }
                    describe={
                        <FormattedMessage
                            id='user.settings.display.theme.describe'
                            defaultMessage='Open to manage your theme'
                        />
                    }
                    section={'theme'}
                    updateSection={this.handleUpdateSection}
                    ref={this.minRef}
                />
            );
        }

        return themeUI;
    }
}
