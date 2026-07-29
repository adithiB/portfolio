import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    /**
     * An unrelated package-lock.json sits in the user profile directory, and
     * Turbopack's workspace-root inference picks the *outermost* lockfile it
     * finds. Left alone it roots the build at C:\Users\<user>, which widens
     * file watching and build-trace collection to the whole home directory.
     * Pin the root to this project instead.
     */
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
