import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: false,
	turbopack: {
		root: __dirname,
	},
	experimental: {
		optimizePackageImports: ['lucide-react', 'recharts'],
	},
	productionBrowserSourceMaps: false,
	poweredByHeader: false,
	compiler: {
		removeConsole: process.env.NODE_ENV === 'production',
	},
	output: 'standalone',
	images: {
		unoptimized: true,
	},
	webpack: (config, { dev }) => {
		if (dev) {
			config.parallelism = 1;
		}
		return config;
	},
};

export default nextConfig;

