export interface DesktopAppInfo {
  appName: string;
  version: string;
  platform: string;
}

export interface DesktopAPI {
  isDesktop: boolean;
  platform: string;
  print: () => Promise<{ ok: boolean; error?: string }>;
  getInfo: () => Promise<DesktopAppInfo | null>;
}

declare global {
  interface Window {
    desktopAPI?: DesktopAPI;
  }
}

export {};
