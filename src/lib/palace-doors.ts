/**
 * Inline script for the palace-door intro (PalaceDoors). Runs before the doors paint and
 * hides them when: reduced motion is on, ?intro=0 is set, or the visitor lands directly
 * on a non-home deep route (unless ?intro=1 is passed). Fresh opens/refreshes of the
 * home page ("/", "/en", "/gu", "/hi") show the ceremonial entrance; in-app client
 * navigations back to "/" do not replay it (guarded inside PalaceDoors.tsx).
 */
export const PALACE_DOORS_SCRIPT = `try{var d=document.documentElement,p=location.pathname,s=location.search,isHome=/^\\/(en|gu|hi)?\\/?$/.test(p);if(matchMedia("(prefers-reduced-motion: reduce)").matches||/[?&]intro=0/.test(s)||(!isHome&&!/[?&]intro=1/.test(s))){d.setAttribute("data-door","seen")}}catch(e){}`;
