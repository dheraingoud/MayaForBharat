// Pinned packages a generated app may import, served to the preview by esm.sh.

const REACT = "19.3.0";
const shared = "?external=react,react-dom";

export const PACKAGES: Record<string, string> = {
  react: `https://esm.sh/react@${REACT}`,
  "react/jsx-runtime": `https://esm.sh/react@${REACT}/jsx-runtime`,
  "react-dom": `https://esm.sh/react-dom@${REACT}?external=react`,
  "react-dom/client": `https://esm.sh/react-dom@${REACT}/client?external=react`,
  "react-router": `https://esm.sh/react-router@7${shared}`,
  "lucide-react": `https://esm.sh/lucide-react@1.81.0${shared}`,
  motion: `https://esm.sh/motion@12${shared}`,
  "motion/react": `https://esm.sh/motion@12/react${shared}`,
  "date-fns": "https://esm.sh/date-fns@4",
  zod: "https://esm.sh/zod@4",
  clsx: "https://esm.sh/clsx@2",
};
