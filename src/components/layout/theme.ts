/** Theme handling shared by the inline boot script and the toggle. */
export const THEME_KEY = "ek_theme";
export type ThemeChoice = "light" | "dark" | "system";

/** Runs before first paint (inlined in <head>). Keep it tiny and dependency-free. */
export const THEME_SCRIPT = `(function(){try{var c=localStorage.getItem("${THEME_KEY}")||"system";var d=c==="dark"||(c==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
