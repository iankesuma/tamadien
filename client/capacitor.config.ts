import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.tamadien.app',
  appName: 'Tamadien',
  webDir: 'dist',
  includePlugins: ['@capacitor/app', '@capacitor/preferences'],
  android: {
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
