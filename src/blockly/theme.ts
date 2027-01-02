import * as Blockly from 'blockly';

export const protoflashDarkTheme = Blockly.Theme.defineTheme('protoflash_dark', {
  name: 'protoflash_dark',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#090B10',
    toolboxBackgroundColour: '#141824',
    toolboxForegroundColour: '#E2E8F0',
    flyoutBackgroundColour: '#181D2B',
    flyoutForegroundColour: '#F1F5F9',
    flyoutOpacity: 0.98,
    scrollbarColour: '#334155',
    scrollbarOpacity: 0.75,
    insertionMarkerColour: '#FF851B',
    insertionMarkerOpacity: 0.55,
    cursorColour: '#FF851B',
  },
  fontStyle: {
    family: 'Inter, system-ui, -apple-system, sans-serif',
    weight: '500',
    size: 12,
  },
});

export const protoflashLightTheme = Blockly.Theme.defineTheme('protoflash_light', {
  name: 'protoflash_light',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#FFFFFF',
    toolboxBackgroundColour: '#EEF2F7',
    toolboxForegroundColour: '#0F172A',
    flyoutBackgroundColour: '#F8FAFC',
    flyoutForegroundColour: '#0F172A',
    flyoutOpacity: 0.98,
    scrollbarColour: '#CBD5E1',
    scrollbarOpacity: 0.75,
    insertionMarkerColour: '#FF851B',
    insertionMarkerOpacity: 0.55,
    cursorColour: '#FF851B',
  },
  fontStyle: {
    family: 'Inter, system-ui, -apple-system, sans-serif',
    weight: '500',
    size: 12,
  },
});
