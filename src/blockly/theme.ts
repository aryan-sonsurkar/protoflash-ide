import * as Blockly from 'blockly';

export const protoflashDarkTheme = Blockly.Theme.defineTheme('protoflash_dark', {
  name: 'protoflash_dark',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#000000',
    toolboxBackgroundColour: '#0A0A0C',
    toolboxForegroundColour: '#F4F4F5',
    flyoutBackgroundColour: '#141418',
    flyoutForegroundColour: '#F4F4F5',
    flyoutOpacity: 0.98,
    scrollbarColour: '#3F3F46',
    scrollbarOpacity: 0.7,
    insertionMarkerColour: '#7C3AED',
    insertionMarkerOpacity: 0.5,
    cursorColour: '#7C3AED',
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
    toolboxBackgroundColour: '#F8FAFC',
    toolboxForegroundColour: '#0F172A',
    flyoutBackgroundColour: '#F1F5F9',
    flyoutForegroundColour: '#0F172A',
    flyoutOpacity: 0.98,
    scrollbarColour: '#CBD5E1',
    scrollbarOpacity: 0.7,
    insertionMarkerColour: '#7C3AED',
    insertionMarkerOpacity: 0.5,
    cursorColour: '#7C3AED',
  },
  fontStyle: {
    family: 'Inter, system-ui, -apple-system, sans-serif',
    weight: '500',
    size: 12,
  },
});
