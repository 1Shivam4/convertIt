import nextPlugin from "@next/eslint-plugin-next";
import tsParser from "@typescript-eslint/parser";

export default [
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      "@next/next": nextPlugin,
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
    },
  },
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.object.name='document'][callee.property.name=/^(querySelector|querySelectorAll|getElementById|getElementsByClassName|createElement)$/]",
          message:
            "Direct DOM queries/creation via `document.*` are forbidden. Use React `useRef()`, state, or Next.js `<Script>` instead.",
        },
      ],
      "no-restricted-properties": [
        "error",
        {
          property: "innerHTML",
          message:
            "Direct innerHTML mutation is forbidden. Use React JSX rendering.",
        },
        {
          property: "appendChild",
          message:
            "Direct appendChild is forbidden. Use React state or portals.",
        },
        {
          property: "removeChild",
          message:
            "Direct removeChild is forbidden. Use React state conditional rendering.",
        },
      ],
    },
  },
  {
    files: [
      "app/lib/pdf/pdfToImageUtils.ts",
      "app/lib/utils/download.ts",
      "components/TurnstileWidget.tsx",
      "components/pdf-converter/PDFPageGrid.tsx",
    ],
    rules: {
      "no-restricted-syntax": "off",
      "no-restricted-properties": "off",
    },
  },
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "node_modules/**",
    ],
  },
];
