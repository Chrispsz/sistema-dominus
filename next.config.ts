import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  images: {
    // v8.0 — avatars/paintings vêm do CDN da Tencent (game.gtimg.cn).
    // Com next/image o Vercel otimiza e cacheia na edge: o CDN CN é lento
    // do Brasil; servindo pela nossa borda, a 2ª visita é instantânea.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "game.gtimg.cn",
        pathname: "/**",
      },
    ],
    // avatars nunca mudam de conteúdo por URL → cache de 31 dias
    minimumCacheTTL: 2678400,
  },
};

export default nextConfig;
