/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#185FA5",
        lowRisk: {
          DEFAULT: "#3B6D11",
          bg: "#EAF3DE",
          text: "#27500A"
        },
        mediumRisk: {
          DEFAULT: "#854F0B",
          bg: "#FAEEDA",
          text: "#633806"
        },
        highRisk: {
          DEFAULT: "#A32D2D",
          bg: "#FCEBEB",
          text: "#791F1F"
        },
        bgBeige: "#F1EFE8",
        borderBeige: "#D3D1C7",
      },
      borderRadius: {
        'component': '8px',
        'card': '12px',
      },
      fontFamily: {
        inter: ['Inter', 'sans-serif'],
      },
      borderWidth: {
        '0.5': '0.5px',
      }
    },
  },
  plugins: [],
}
