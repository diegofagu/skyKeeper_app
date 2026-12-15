import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "cl.skykeeper.app",
  appName: "SkyKeeper",
  webDir: "dist",
  plugins: {
    CapacitorHttp: { enabled: true },
  },
};

export default config;
