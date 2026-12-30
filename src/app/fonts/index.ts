import localFont from "next/font/local";

/** DM Sans (vrije licentie, zie OFL.txt), door de app zelf geleverd. Latin-ext (bijv. Š) laadt pas als het nodig is. */
const dmSans = localFont({ src: "./dm-sans-latin.woff2", weight: "400 700", variable: "--font-dm" });
const dmSansExtra = localFont({
  src: "./dm-sans-latin-ext.woff2",
  weight: "400 700",
  variable: "--font-dm-ext",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

/** Klasse voor <html>. */
export const LETTER = `${dmSans.variable} ${dmSansExtra.variable}`;
