import * as Blockly from 'blockly';

export const protoflashDarkTheme = Blockly.Theme.defineTheme('protoflash_dark', {
  name: 'protoflash_dark',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#0A0E17',
    toolboxBackgroundColour: '#0F172A',
    toolboxForegroundColour: '#F8FAFC',
    flyoutBackgroundColour: '#131C31',
    flyoutForegroundColour: '#F8FAFC',
    flyoutOpacity: 0.96,
    scrollbarColour: '#334155',
    scrollbarOpacity: 0.7,
    insertionMarkerColour: '#FF7700',
    insertionMarkerOpacity: 0.5,
    cursorColour: '#FF7700',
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
    workspaceBackgroundColour: '#F8FAFC',
    toolboxBackgroundColour: '#EEF2F7',
    toolboxForegroundColour: '#0F172A',
    flyoutBackgroundColour: '#E2E8F0',
    flyoutForegroundColour: '#0F172A',
    flyoutOpacity: 0.96,
    scrollbarColour: '#94A3B8',
    scrollbarOpacity: 0.7,
    insertionMarkerColour: '#FF7700',
    insertionMarkerOpacity: 0.5,
    cursorColour: '#FF7700',
  },
  fontStyle: {
    family: 'Inter, system-ui, -apple-system, sans-serif',
    weight: '500',
    size: 12,
  },
});
