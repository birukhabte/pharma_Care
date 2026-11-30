/** @type {import('tailwindcss').Config} */
module.exports = {
	content: [
		"./src/app/**/*.{js,ts,jsx,tsx}",
		"./src/components/**/*.{js,ts,jsx,tsx}",
	],
	theme: {
		extend: {
			fontFamily: {
				sans: ['Inter', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
			},
			colors: {
				primary: {
					50: '#eff6ff',
					100: '#dbeafe',
					200: '#bfdbfe',
					300: '#93c5fd',
					400: '#3b82f6',
					500: '#0066CC',
					600: '#0055AD',
					700: '#00448A',
					800: '#003366',
					900: '#002244',
				},
			},
		},
	},
	plugins: [],
};

