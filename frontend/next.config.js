/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['lh3.googleusercontent.com', 'your-storage-domain.com'],
  },
  serverExternalPackages: ['@prisma/client'],
  outputFileTracingRoot: process.cwd(),
}

module.exports = nextConfig