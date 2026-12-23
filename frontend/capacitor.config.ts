import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sumit.edumanage',
  appName: 'EduManage',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
