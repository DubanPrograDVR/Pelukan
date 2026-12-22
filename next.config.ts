import type { NextConfig } from 'next';

const config: NextConfig = {
  devIndicators: false,
  // Hay otro package-lock.json en la carpeta del usuario; la raíz es esta.
  turbopack: { root: import.meta.dirname },
};

export default config;
