import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  images: { unoptimized: true },
  // The Messenger app shows up only when a Groq key is configured (see
  // src/app/api/chat/route.ts). The key itself never reaches the browser.
  env: { NEXT_PUBLIC_AGENT_ENABLED: process.env.GROQ_API_KEY ? "1" : "" },
};

export default nextConfig;
