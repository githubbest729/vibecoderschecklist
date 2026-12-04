/* 2026 Checklist PWA App - 200-point Vibe Coder's PWA Checklist data */
(function (global) {
  "use strict";
  var CATEGORIES = [
  {
    "key": "core",
    "name": "Core PWA & Installability",
    "icon": "📦"
  },
  {
    "key": "layout",
    "name": "Layout & Responsive Architecture",
    "icon": "📐"
  },
  {
    "key": "type",
    "name": "Visual Hierarchy & Typography",
    "icon": "🔤"
  },
  {
    "key": "color",
    "name": "Color, Branding & Theming",
    "icon": "🎨"
  },
  {
    "key": "components",
    "name": "Components & Design System",
    "icon": "🧩"
  },
  {
    "key": "touch",
    "name": "Touch, Motion & Micro-Interactions",
    "icon": "👆"
  },
  {
    "key": "nav",
    "name": "Navigation & Information Architecture",
    "icon": "🧭"
  },
  {
    "key": "offline",
    "name": "Offline, Caching & Performance",
    "icon": "⚡"
  },
  {
    "key": "a11y",
    "name": "Accessibility & Inclusive Design",
    "icon": "♿"
  },
  {
    "key": "launch",
    "name": "2026 Vibe Coding, Security & Launch Polish",
    "icon": "🚀"
  }
];
  var ITEMS = [
  {
    "id": 1,
    "category": "core",
    "title": "Serve everything over HTTPS",
    "description": "Deploy on HTTPS only (GitHub Pages provides it). Service workers, install prompts and many APIs refuse to run on insecure origins.",
    "priority": "must-have",
    "tags": [
      "https",
      "security"
    ]
  },
  {
    "id": 2,
    "category": "core",
    "title": "Link a valid web app manifest",
    "description": "Add <link rel=\"manifest\" href=\"./manifest.webmanifest\"> in the head and confirm it parses without errors in DevTools > Application.",
    "priority": "must-have",
    "tags": [
      "manifest"
    ]
  },
  {
    "id": 3,
    "category": "core",
    "title": "Set name and short_name",
    "description": "Provide a full name for install dialogs and a short_name (12 characters or fewer) that fits under the home-screen icon.",
    "priority": "must-have",
    "tags": [
      "manifest",
      "branding"
    ]
  },
  {
    "id": 4,
    "category": "core",
    "title": "Use a relative start_url",
    "description": "Set start_url to \"./\" (optionally with a ?source=pwa param) so the app launches correctly from a repo sub-path.",
    "priority": "must-have",
    "tags": [
      "manifest",
      "github-pages"
    ]
  },
  {
    "id": 5,
    "category": "core",
    "title": "Define a precise scope",
    "description": "Set scope to \"./\" so navigation stays inside the app and external links open in the browser as expected.",
    "priority": "must-have",
    "tags": [
      "manifest",
      "scope"
    ]
  },
  {
    "id": 6,
    "category": "core",
    "title": "Choose a display mode",
    "description": "Use display \"standalone\" for an app-like window, and add display_override fallbacks such as window-controls-overlay only if you design for it.",
    "priority": "must-have",
    "tags": [
      "manifest",
      "display"
    ]
  },
  {
    "id": 7,
    "category": "core",
    "title": "Ship 192px and 512px PNG icons",
    "description": "Include both required sizes with correct \"sizes\" and \"type\" values. Add 72–384px sizes for older launchers and stores.",
    "priority": "must-have",
    "tags": [
      "icons"
    ]
  },
  {
    "id": 8,
    "category": "core",
    "title": "Provide maskable icons",
    "description": "Add icons with purpose \"maskable\" and keep key artwork inside the central 80% safe zone so Android shapes never crop it.",
    "priority": "must-have",
    "tags": [
      "icons",
      "android"
    ]
  },
  {
    "id": 9,
    "category": "core",
    "title": "Register a service worker",
    "description": "Register sw.js after window load with a relative path and catch errors so a failed registration never breaks the page.",
    "priority": "must-have",
    "tags": [
      "service-worker"
    ]
  },
  {
    "id": 10,
    "category": "core",
    "title": "Precache the app shell",
    "description": "On install, cache index.html, CSS, JS, icons and manifest so the app loads instantly and works offline after the first visit.",
    "priority": "must-have",
    "tags": [
      "service-worker",
      "cache"
    ]
  },
  {
    "id": 11,
    "category": "core",
    "title": "Provide an offline fallback page",
    "description": "Serve offline.html when a navigation fails with no network, with a clear message and a retry action.",
    "priority": "must-have",
    "tags": [
      "offline"
    ]
  },
  {
    "id": 12,
    "category": "core",
    "title": "Set a stable manifest id",
    "description": "Add an \"id\" so the app identity survives start_url changes and browsers do not treat an update as a brand-new app.",
    "priority": "recommended",
    "tags": [
      "manifest",
      "identity"
    ]
  },
  {
    "id": 13,
    "category": "core",
    "title": "Define theme_color and background_color",
    "description": "Set both in the manifest to match the splash and title bar, and keep them in sync with the meta theme-color tag.",
    "priority": "must-have",
    "tags": [
      "manifest",
      "color"
    ]
  },
  {
    "id": 14,
    "category": "core",
    "title": "Add install screenshots",
    "description": "List wide (1280×720) and narrow (750×1334) screenshots with form_factor so browsers can show the richer install UI.",
    "priority": "recommended",
    "tags": [
      "manifest",
      "screenshots"
    ]
  },
  {
    "id": 15,
    "category": "core",
    "title": "Add app shortcuts",
    "description": "Declare 2–4 shortcuts (for example Remaining items or Export) with icons so long-press and right-click jump straight into key tasks.",
    "priority": "recommended",
    "tags": [
      "manifest",
      "shortcuts"
    ]
  },
  {
    "id": 16,
    "category": "core",
    "title": "Fill in description, categories and lang",
    "description": "Write a clear description, add categories, and set lang and dir so stores and assistive tech understand the app.",
    "priority": "recommended",
    "tags": [
      "manifest",
      "metadata"
    ]
  },
  {
    "id": 17,
    "category": "core",
    "title": "Add a custom install button",
    "description": "Capture beforeinstallprompt, hide the default mini-infobar, show your own Install button, and hide it again after appinstalled.",
    "priority": "recommended",
    "tags": [
      "install",
      "ux"
    ]
  },
  {
    "id": 18,
    "category": "core",
    "title": "Explain install on iOS",
    "description": "Safari has no install event, so show a short modal explaining Share > Add to Home Screen and add apple-touch-icon and iOS meta tags.",
    "priority": "must-have",
    "tags": [
      "ios",
      "install"
    ]
  },
  {
    "id": 19,
    "category": "core",
    "title": "Prepare a TWA/assetlinks template",
    "description": "Include .well-known/assetlinks.json ready for Digital Asset Links so the PWA can later be wrapped for Google Play.",
    "priority": "pro",
    "tags": [
      "twa",
      "android"
    ]
  },
  {
    "id": 20,
    "category": "core",
    "title": "Run a Lighthouse installability audit",
    "description": "Run Lighthouse or Chrome DevTools installability checks before every release and fix each reported manifest or service-worker issue.",
    "priority": "must-have",
    "tags": [
      "testing",
      "audit"
    ]
  },
  {
    "id": 21,
    "category": "layout",
    "title": "Design mobile-first",
    "description": "Write base styles for a 320px screen first, then enhance upward with min-width media queries instead of overriding desktop rules.",
    "priority": "must-have",
    "tags": [
      "mobile-first"
    ]
  },
  {
    "id": 22,
    "category": "layout",
    "title": "Set the viewport meta tag",
    "description": "Use width=device-width, initial-scale=1 and never disable user zoom, so layouts scale and pinch-zoom still works.",
    "priority": "must-have",
    "tags": [
      "viewport"
    ]
  },
  {
    "id": 23,
    "category": "layout",
    "title": "Support 320px without horizontal scroll",
    "description": "Test the smallest phones and make sure no element forces sideways scrolling at 320px width.",
    "priority": "must-have",
    "tags": [
      "responsive",
      "testing"
    ]
  },
  {
    "id": 24,
    "category": "layout",
    "title": "Define a breakpoint system",
    "description": "Choose a small set of breakpoints (for example 480, 768, 1024, 1280) and reuse them as shared tokens or documented values.",
    "priority": "recommended",
    "tags": [
      "breakpoints"
    ]
  },
  {
    "id": 25,
    "category": "layout",
    "title": "Use CSS Grid for page structure",
    "description": "Build two-dimensional layouts (header, sidebar, content) with Grid and named areas for clear, maintainable structure.",
    "priority": "recommended",
    "tags": [
      "grid"
    ]
  },
  {
    "id": 26,
    "category": "layout",
    "title": "Use Flexbox for component alignment",
    "description": "Use Flexbox for one-dimensional rows such as toolbars and chips, with gap instead of margin hacks.",
    "priority": "recommended",
    "tags": [
      "flexbox"
    ]
  },
  {
    "id": 27,
    "category": "layout",
    "title": "Respect safe-area insets",
    "description": "Use env(safe-area-inset-*) with viewport-fit=cover so notches, rounded corners and home indicators never hide controls.",
    "priority": "must-have",
    "tags": [
      "safe-area",
      "ios"
    ]
  },
  {
    "id": 28,
    "category": "layout",
    "title": "Use dynamic viewport units",
    "description": "Prefer 100dvh over 100vh for full-height screens so mobile browser bars do not cause jumps or clipped content.",
    "priority": "recommended",
    "tags": [
      "viewport",
      "mobile"
    ]
  },
  {
    "id": 29,
    "category": "layout",
    "title": "Use fluid spacing and sizing",
    "description": "Use clamp(), min() and max() for padding and widths so layouts flow smoothly between breakpoints.",
    "priority": "recommended",
    "tags": [
      "fluid"
    ]
  },
  {
    "id": 30,
    "category": "layout",
    "title": "Cap readable content width",
    "description": "Limit text containers to roughly 60–75 characters (about 65ch) and center them on large screens.",
    "priority": "recommended",
    "tags": [
      "readability"
    ]
  },
  {
    "id": 31,
    "category": "layout",
    "title": "Prefer container queries for components",
    "description": "Let cards and panels adapt to their own container width with @container so they work in any layout slot.",
    "priority": "pro",
    "tags": [
      "container-queries"
    ]
  },
  {
    "id": 32,
    "category": "layout",
    "title": "Support landscape orientation",
    "description": "Do not lock orientation; verify headers, modals and bottom bars still work in short landscape viewports.",
    "priority": "recommended",
    "tags": [
      "orientation"
    ]
  },
  {
    "id": 33,
    "category": "layout",
    "title": "Handle foldables and dual screens",
    "description": "Test on foldable viewports and avoid placing critical content across the hinge; use env(viewport-segment-*) where useful.",
    "priority": "pro",
    "tags": [
      "foldables"
    ]
  },
  {
    "id": 34,
    "category": "layout",
    "title": "Prevent layout shift",
    "description": "Reserve space for images, fonts and dynamic content with width/height or aspect-ratio so CLS stays under 0.1.",
    "priority": "must-have",
    "tags": [
      "cls",
      "performance"
    ]
  },
  {
    "id": 35,
    "category": "layout",
    "title": "Use logical CSS properties",
    "description": "Use margin-inline, padding-block and inset-inline so the layout adapts to right-to-left languages.",
    "priority": "pro",
    "tags": [
      "i18n",
      "rtl"
    ]
  },
  {
    "id": 36,
    "category": "layout",
    "title": "Scale for 1280px and wider screens",
    "description": "Add multi-column dashboards, sidebars or wider grids on desktop instead of stretching a phone layout.",
    "priority": "recommended",
    "tags": [
      "desktop"
    ]
  },
  {
    "id": 37,
    "category": "layout",
    "title": "Keep sticky bars from covering content",
    "description": "Add scroll-padding and bottom padding equal to sticky header and nav height so anchors and last items stay visible.",
    "priority": "recommended",
    "tags": [
      "sticky",
      "scroll"
    ]
  },
  {
    "id": 38,
    "category": "layout",
    "title": "Make media responsive",
    "description": "Set max-width: 100% and height: auto on images and video; use srcset and sizes for different densities.",
    "priority": "must-have",
    "tags": [
      "images",
      "responsive"
    ]
  },
  {
    "id": 39,
    "category": "layout",
    "title": "Handle on-screen keyboard resize",
    "description": "Make sure inputs stay visible when the virtual keyboard opens, using visualViewport or interactive-widget meta where needed.",
    "priority": "recommended",
    "tags": [
      "keyboard",
      "mobile"
    ]
  },
  {
    "id": 40,
    "category": "layout",
    "title": "Test on real devices and emulators",
    "description": "Verify layouts on at least one small phone, a large phone, a tablet and a desktop, in both browsers and installed mode.",
    "priority": "must-have",
    "tags": [
      "testing",
      "devices"
    ]
  },
  {
    "id": 41,
    "category": "type",
    "title": "Define a modular type scale",
    "description": "Pick a ratio (such as 1.2 or 1.25) and derive heading, body and caption sizes from it for consistent hierarchy.",
    "priority": "must-have",
    "tags": [
      "scale"
    ]
  },
  {
    "id": 42,
    "category": "type",
    "title": "Use at least 16px body text on mobile",
    "description": "Keep body copy at 16px or larger, which also prevents iOS Safari from zooming into focused inputs.",
    "priority": "must-have",
    "tags": [
      "mobile",
      "readability"
    ]
  },
  {
    "id": 43,
    "category": "type",
    "title": "Set comfortable line-height",
    "description": "Use about 1.5 for body text and 1.1–1.3 for headings so lines are easy to track.",
    "priority": "must-have",
    "tags": [
      "line-height"
    ]
  },
  {
    "id": 44,
    "category": "type",
    "title": "Meet WCAG AA text contrast",
    "description": "Ensure 4.5:1 for normal text and 3:1 for large text in every theme; check with a contrast tool.",
    "priority": "must-have",
    "tags": [
      "wcag",
      "contrast"
    ]
  },
  {
    "id": 45,
    "category": "type",
    "title": "Use one primary heading per page",
    "description": "Provide a single h1 and logical h2–h4 levels so the page outline makes sense visually and for assistive tech.",
    "priority": "must-have",
    "tags": [
      "headings",
      "semantics"
    ]
  },
  {
    "id": 46,
    "category": "type",
    "title": "Limit typefaces to two families",
    "description": "Use one family for headings and one for body (or a single variable family) to keep a clear, fast design.",
    "priority": "recommended",
    "tags": [
      "fonts"
    ]
  },
  {
    "id": 47,
    "category": "type",
    "title": "Use a robust system font stack",
    "description": "Fall back to system-ui, -apple-system, Segoe UI, Roboto, sans-serif so text always renders quickly and natively.",
    "priority": "recommended",
    "tags": [
      "fonts",
      "performance"
    ]
  },
  {
    "id": 48,
    "category": "type",
    "title": "Self-host web fonts",
    "description": "If custom fonts are needed, host WOFF2 files yourself and cache them in the service worker to avoid third-party delays.",
    "priority": "recommended",
    "tags": [
      "fonts",
      "offline"
    ]
  },
  {
    "id": 49,
    "category": "type",
    "title": "Use font-display: swap",
    "description": "Show fallback text immediately and swap when the web font loads, avoiding invisible text during load.",
    "priority": "must-have",
    "tags": [
      "fonts",
      "performance"
    ]
  },
  {
    "id": 50,
    "category": "type",
    "title": "Preload critical fonts",
    "description": "Preload only the one or two font files used above the fold, with crossorigin, to cut render delays.",
    "priority": "pro",
    "tags": [
      "fonts",
      "preload"
    ]
  },
  {
    "id": 51,
    "category": "type",
    "title": "Match fallback font metrics",
    "description": "Use size-adjust and ascent-override on fallback fonts to reduce layout shift when the web font swaps in.",
    "priority": "pro",
    "tags": [
      "fonts",
      "cls"
    ]
  },
  {
    "id": 52,
    "category": "type",
    "title": "Use rem and relative units for type",
    "description": "Size text in rem so user browser font-size preferences are respected across the whole interface.",
    "priority": "must-have",
    "tags": [
      "rem",
      "accessibility"
    ]
  },
  {
    "id": 53,
    "category": "type",
    "title": "Create clear weight contrast",
    "description": "Use distinct weights (for example 400, 600, 700) to separate titles, labels and body, avoiding many similar weights.",
    "priority": "recommended",
    "tags": [
      "weight",
      "hierarchy"
    ]
  },
  {
    "id": 54,
    "category": "type",
    "title": "Limit line length and avoid walls of text",
    "description": "Break long content with headings, short paragraphs, lists and whitespace so users can scan quickly.",
    "priority": "recommended",
    "tags": [
      "scanning"
    ]
  },
  {
    "id": 55,
    "category": "type",
    "title": "Use tabular numerals for counters",
    "description": "Apply font-variant-numeric: tabular-nums to progress counts and stats so digits do not jitter as they change.",
    "priority": "pro",
    "tags": [
      "numbers",
      "polish"
    ]
  },
  {
    "id": 56,
    "category": "type",
    "title": "Handle long words and wrapping",
    "description": "Use overflow-wrap: anywhere and hyphens: auto so long URLs or words never break the layout.",
    "priority": "recommended",
    "tags": [
      "wrapping"
    ]
  },
  {
    "id": 57,
    "category": "type",
    "title": "Style links so they are recognizable",
    "description": "Give links a visible underline or other non-color cue and distinct hover, focus and visited states.",
    "priority": "must-have",
    "tags": [
      "links",
      "accessibility"
    ]
  },
  {
    "id": 58,
    "category": "type",
    "title": "Keep capitalization and truncation intentional",
    "description": "Avoid all-caps for long text; use text-wrap: balance on headings and line-clamp only where the full text is still reachable.",
    "priority": "pro",
    "tags": [
      "text-wrap"
    ]
  },
  {
    "id": 59,
    "category": "type",
    "title": "Ensure text survives 200% zoom",
    "description": "Check that text resizes to 200% without clipping, overlap or lost functionality, at both browser zoom and OS text scaling.",
    "priority": "must-have",
    "tags": [
      "zoom",
      "wcag"
    ]
  },
  {
    "id": 60,
    "category": "type",
    "title": "Establish visual hierarchy with size, space and weight",
    "description": "Make the primary action and key information obvious within three seconds using scale, spacing and contrast rather than decoration.",
    "priority": "must-have",
    "tags": [
      "hierarchy"
    ]
  },
  {
    "id": 61,
    "category": "color",
    "title": "Define semantic color tokens",
    "description": "Name colors by role (--bg, --surface, --text, --accent, --danger) rather than by hue so themes swap cleanly.",
    "priority": "must-have",
    "tags": [
      "tokens"
    ]
  },
  {
    "id": 62,
    "category": "color",
    "title": "Support light and dark themes",
    "description": "Provide complete light and dark palettes, not just an inverted filter, and test every screen in both.",
    "priority": "must-have",
    "tags": [
      "dark-mode"
    ]
  },
  {
    "id": 63,
    "category": "color",
    "title": "Add a System/Auto theme option",
    "description": "Follow prefers-color-scheme by default and let users override with Light, Dark or System, remembering the choice.",
    "priority": "must-have",
    "tags": [
      "theme",
      "preferences"
    ]
  },
  {
    "id": 64,
    "category": "color",
    "title": "Avoid pure black and pure white",
    "description": "Use soft near-black (#12151c) and near-white (#f6f7fb) backgrounds to reduce glare and halation, especially in dark mode.",
    "priority": "recommended",
    "tags": [
      "dark-mode",
      "eye-strain"
    ]
  },
  {
    "id": 65,
    "category": "color",
    "title": "Sync meta theme-color with the theme",
    "description": "Update <meta name=\"theme-color\"> in JavaScript whenever the theme changes so the browser bar matches the app.",
    "priority": "must-have",
    "tags": [
      "theme-color"
    ]
  },
  {
    "id": 66,
    "category": "color",
    "title": "Declare color-scheme",
    "description": "Set color-scheme: light dark so native controls, scrollbars and form fields match the current theme.",
    "priority": "recommended",
    "tags": [
      "color-scheme"
    ]
  },
  {
    "id": 67,
    "category": "color",
    "title": "Pick one primary accent color",
    "description": "Use a single brand accent for primary actions and focus, with tints and shades derived from it for consistency.",
    "priority": "recommended",
    "tags": [
      "brand"
    ]
  },
  {
    "id": 68,
    "category": "color",
    "title": "Reserve status colors for status",
    "description": "Use consistent green, amber, red and blue for success, warning, error and info, and never reuse them for decoration.",
    "priority": "recommended",
    "tags": [
      "status"
    ]
  },
  {
    "id": 69,
    "category": "color",
    "title": "Pair every status color with an icon or text",
    "description": "Never rely on color alone; add icons, labels or patterns so status is clear to color-blind users.",
    "priority": "must-have",
    "tags": [
      "color-blindness",
      "accessibility"
    ]
  },
  {
    "id": 70,
    "category": "color",
    "title": "Check UI-component contrast of 3:1",
    "description": "Borders of inputs, icons and focus rings need at least 3:1 against adjacent colors in all themes.",
    "priority": "must-have",
    "tags": [
      "wcag",
      "contrast"
    ]
  },
  {
    "id": 71,
    "category": "color",
    "title": "Support forced-colors / high-contrast mode",
    "description": "Test with forced-colors: active and use system colors or transparent borders so controls stay visible.",
    "priority": "recommended",
    "tags": [
      "high-contrast"
    ]
  },
  {
    "id": 72,
    "category": "color",
    "title": "Honor prefers-contrast",
    "description": "Offer stronger borders and text contrast when prefers-contrast: more is set.",
    "priority": "pro",
    "tags": [
      "high-contrast"
    ]
  },
  {
    "id": 73,
    "category": "color",
    "title": "Use color-mix or tonal scales for states",
    "description": "Generate hover, active and disabled tones from tokens with color-mix() or a defined scale rather than ad-hoc hex values.",
    "priority": "pro",
    "tags": [
      "tokens",
      "states"
    ]
  },
  {
    "id": 74,
    "category": "color",
    "title": "Keep brand colors consistent across assets",
    "description": "Match icon, splash, OG image, manifest and in-app colors so the brand feels the same everywhere.",
    "priority": "recommended",
    "tags": [
      "branding"
    ]
  },
  {
    "id": 75,
    "category": "color",
    "title": "Design dark-mode elevation",
    "description": "In dark mode, show depth with lighter surfaces and subtle borders instead of heavy black shadows.",
    "priority": "recommended",
    "tags": [
      "dark-mode",
      "elevation"
    ]
  },
  {
    "id": 76,
    "category": "color",
    "title": "Desaturate colors on dark backgrounds",
    "description": "Soften vivid accents for dark themes so they do not vibrate against dark surfaces while still passing contrast.",
    "priority": "pro",
    "tags": [
      "dark-mode"
    ]
  },
  {
    "id": 77,
    "category": "color",
    "title": "Avoid theme flash on load",
    "description": "Apply the saved theme with a tiny inline script in the head before first paint to prevent a white flash.",
    "priority": "must-have",
    "tags": [
      "theme",
      "performance"
    ]
  },
  {
    "id": 78,
    "category": "color",
    "title": "Make images and logos theme-aware",
    "description": "Provide dark-friendly logos, transparent PNG/SVG assets, and avoid baked-in light backgrounds.",
    "priority": "recommended",
    "tags": [
      "images",
      "dark-mode"
    ]
  },
  {
    "id": 79,
    "category": "color",
    "title": "Document the color system",
    "description": "Record tokens, usage rules and contrast pairs in the README or a style guide so future changes stay consistent.",
    "priority": "pro",
    "tags": [
      "documentation"
    ]
  },
  {
    "id": 80,
    "category": "color",
    "title": "Test with color-vision simulators",
    "description": "Run protanopia, deuteranopia and tritanopia simulations to confirm charts, progress bars and badges stay understandable.",
    "priority": "recommended",
    "tags": [
      "testing",
      "color-blindness"
    ]
  },
  {
    "id": 81,
    "category": "components",
    "title": "Adopt a 4px/8px spacing scale",
    "description": "Use multiples of 4px (4, 8, 12, 16, 24, 32, 48) through spacing tokens so rhythm stays consistent.",
    "priority": "must-have",
    "tags": [
      "spacing",
      "tokens"
    ]
  },
  {
    "id": 82,
    "category": "components",
    "title": "Standardize button variants",
    "description": "Define primary, secondary, ghost and danger buttons with the same height, radius, padding and states everywhere.",
    "priority": "must-have",
    "tags": [
      "buttons"
    ]
  },
  {
    "id": 83,
    "category": "components",
    "title": "Design uniform cards",
    "description": "Give cards a consistent radius, padding, border and elevation so lists and dashboards look cohesive.",
    "priority": "must-have",
    "tags": [
      "cards"
    ]
  },
  {
    "id": 84,
    "category": "components",
    "title": "Build accessible modals and dialogs",
    "description": "Use the native <dialog> or a focus-trapped modal with a labelled title, Escape to close and focus returned on close.",
    "priority": "must-have",
    "tags": [
      "modal",
      "a11y"
    ]
  },
  {
    "id": 85,
    "category": "components",
    "title": "Define an elevation scale",
    "description": "Create 3–4 shadow levels for resting, raised and overlay surfaces and apply them only by purpose.",
    "priority": "recommended",
    "tags": [
      "elevation"
    ]
  },
  {
    "id": 86,
    "category": "components",
    "title": "Use a shared border-radius scale",
    "description": "Choose small, medium, large and pill radii as tokens and avoid one-off values.",
    "priority": "recommended",
    "tags": [
      "radius",
      "tokens"
    ]
  },
  {
    "id": 87,
    "category": "components",
    "title": "Label every form control",
    "description": "Pair each input with a visible <label>, and use placeholders only as hints, never as the label.",
    "priority": "must-have",
    "tags": [
      "forms",
      "a11y"
    ]
  },
  {
    "id": 88,
    "category": "components",
    "title": "Validate forms inline and clearly",
    "description": "Validate on blur or submit, show specific messages next to fields, and link them with aria-describedby.",
    "priority": "must-have",
    "tags": [
      "forms",
      "validation"
    ]
  },
  {
    "id": 89,
    "category": "components",
    "title": "Use correct input types and autocomplete",
    "description": "Set type, inputmode, autocomplete and enterkeyhint so mobile keyboards and autofill help the user.",
    "priority": "recommended",
    "tags": [
      "forms",
      "mobile"
    ]
  },
  {
    "id": 90,
    "category": "components",
    "title": "Show loading states on actions",
    "description": "Disable repeated submits and show a spinner or inline progress so users know work is happening.",
    "priority": "recommended",
    "tags": [
      "loading",
      "feedback"
    ]
  },
  {
    "id": 91,
    "category": "components",
    "title": "Provide toast and snackbar feedback",
    "description": "Use polite, auto-dismissing toasts (with aria-live) for confirmations, with an undo action where it makes sense.",
    "priority": "recommended",
    "tags": [
      "toast",
      "feedback"
    ]
  },
  {
    "id": 92,
    "category": "components",
    "title": "Design chips, tags and badges consistently",
    "description": "Use one pill style with defined sizes and states for filters, priorities and counts.",
    "priority": "recommended",
    "tags": [
      "chips",
      "badges"
    ]
  },
  {
    "id": 93,
    "category": "components",
    "title": "Make progress indicators meaningful",
    "description": "Show determinate progress as a ring or bar with text value, and expose role=\"progressbar\" with aria values.",
    "priority": "must-have",
    "tags": [
      "progress",
      "a11y"
    ]
  },
  {
    "id": 94,
    "category": "components",
    "title": "Create consistent iconography",
    "description": "Use one icon family or one SVG style at consistent sizes and stroke widths, with labels where meaning is not obvious.",
    "priority": "recommended",
    "tags": [
      "icons"
    ]
  },
  {
    "id": 95,
    "category": "components",
    "title": "Design empty states for each component",
    "description": "Show a friendly message and next action when a list, search or filter returns nothing.",
    "priority": "must-have",
    "tags": [
      "empty-states"
    ]
  },
  {
    "id": 96,
    "category": "components",
    "title": "Style disabled and read-only states",
    "description": "Make disabled controls visibly distinct yet legible, and explain why an action is unavailable.",
    "priority": "recommended",
    "tags": [
      "states"
    ]
  },
  {
    "id": 97,
    "category": "components",
    "title": "Build a reusable component inventory",
    "description": "Keep a list of components with variants and states, and refactor duplicates into shared classes or functions.",
    "priority": "pro",
    "tags": [
      "design-system"
    ]
  },
  {
    "id": 98,
    "category": "components",
    "title": "Use CSS custom properties for component APIs",
    "description": "Expose tokens like --card-padding or --btn-bg so components can be themed without editing core CSS.",
    "priority": "pro",
    "tags": [
      "css",
      "tokens"
    ]
  },
  {
    "id": 99,
    "category": "components",
    "title": "Keep naming consistent",
    "description": "Use a clear convention such as BEM or utility-plus-component classes and stick to it across HTML, CSS and JS.",
    "priority": "recommended",
    "tags": [
      "naming",
      "maintainability"
    ]
  },
  {
    "id": 100,
    "category": "components",
    "title": "Review components in all states",
    "description": "Check default, hover, focus, active, disabled, loading, error and empty states for each component before release.",
    "priority": "must-have",
    "tags": [
      "qa",
      "states"
    ]
  },
  {
    "id": 101,
    "category": "touch",
    "title": "Make touch targets at least 44×44px",
    "description": "Size buttons, checkboxes and links to 44×44 CSS pixels minimum (48px recommended on Android).",
    "priority": "must-have",
    "tags": [
      "touch",
      "wcag"
    ]
  },
  {
    "id": 102,
    "category": "touch",
    "title": "Space targets to prevent mis-taps",
    "description": "Leave at least 8px between adjacent tappable elements, especially in lists and toolbars.",
    "priority": "must-have",
    "tags": [
      "touch",
      "spacing"
    ]
  },
  {
    "id": 103,
    "category": "touch",
    "title": "Provide visible hover states",
    "description": "Give pointer users a clear hover change, wrapped in @media (hover: hover) so touch devices do not get sticky hover.",
    "priority": "recommended",
    "tags": [
      "hover"
    ]
  },
  {
    "id": 104,
    "category": "touch",
    "title": "Provide strong focus-visible styles",
    "description": "Use :focus-visible with a 2–3px high-contrast outline and offset; never remove outlines without a replacement.",
    "priority": "must-have",
    "tags": [
      "focus",
      "a11y"
    ]
  },
  {
    "id": 105,
    "category": "touch",
    "title": "Provide active/pressed feedback",
    "description": "Add an immediate pressed state (scale or tint) within 100ms so taps feel responsive.",
    "priority": "recommended",
    "tags": [
      "feedback"
    ]
  },
  {
    "id": 106,
    "category": "touch",
    "title": "Respect prefers-reduced-motion",
    "description": "Disable or greatly reduce non-essential animation, parallax and auto-scroll when the user requests reduced motion.",
    "priority": "must-have",
    "tags": [
      "motion",
      "a11y"
    ]
  },
  {
    "id": 107,
    "category": "touch",
    "title": "Keep animations short and purposeful",
    "description": "Use 120–300ms transitions with ease-out for entrances and avoid animations that block interaction.",
    "priority": "recommended",
    "tags": [
      "motion",
      "timing"
    ]
  },
  {
    "id": 108,
    "category": "touch",
    "title": "Animate only transform and opacity",
    "description": "Stick to compositor-friendly properties to keep 60fps and avoid layout thrash.",
    "priority": "recommended",
    "tags": [
      "performance",
      "motion"
    ]
  },
  {
    "id": 109,
    "category": "touch",
    "title": "Remove the 300ms tap delay",
    "description": "Use touch-action: manipulation and a correct viewport meta so taps register instantly.",
    "priority": "recommended",
    "tags": [
      "touch",
      "performance"
    ]
  },
  {
    "id": 110,
    "category": "touch",
    "title": "Add subtle haptic feedback where supported",
    "description": "Use navigator.vibrate for brief confirmation on key actions, feature-detect it, and make it optional.",
    "priority": "pro",
    "tags": [
      "haptics"
    ]
  },
  {
    "id": 111,
    "category": "touch",
    "title": "Offer non-gesture alternatives",
    "description": "Every swipe, long-press or drag action must also be available through a visible button or menu.",
    "priority": "must-have",
    "tags": [
      "gestures",
      "a11y"
    ]
  },
  {
    "id": 112,
    "category": "touch",
    "title": "Prevent accidental overscroll and pull-to-refresh",
    "description": "Use overscroll-behavior to stop modals and inner scrollers from triggering page-level bounce or refresh.",
    "priority": "recommended",
    "tags": [
      "scroll"
    ]
  },
  {
    "id": 113,
    "category": "touch",
    "title": "Make checkboxes and toggles large and clear",
    "description": "Use large custom checkboxes or switches with clear on/off states and whole-row tap areas.",
    "priority": "must-have",
    "tags": [
      "checkbox",
      "touch"
    ]
  },
  {
    "id": 114,
    "category": "touch",
    "title": "Add skeleton or shimmer placeholders",
    "description": "Show structural placeholders instead of blank space, and stop the shimmer under reduced motion.",
    "priority": "recommended",
    "tags": [
      "loading",
      "perception"
    ]
  },
  {
    "id": 115,
    "category": "touch",
    "title": "Celebrate progress with restraint",
    "description": "Provide small, quick confirmation (a tick animation or count update) rather than distracting confetti on every action.",
    "priority": "pro",
    "tags": [
      "delight"
    ]
  },
  {
    "id": 116,
    "category": "touch",
    "title": "Avoid flashing content",
    "description": "Never flash more than three times per second, to protect users with photosensitive conditions.",
    "priority": "must-have",
    "tags": [
      "wcag",
      "safety"
    ]
  },
  {
    "id": 117,
    "category": "touch",
    "title": "Support pointer, touch, keyboard and pen",
    "description": "Use pointer events and test each input method so no interaction depends on a single device type.",
    "priority": "recommended",
    "tags": [
      "input"
    ]
  },
  {
    "id": 118,
    "category": "touch",
    "title": "Use smooth scrolling carefully",
    "description": "Apply scroll-behavior: smooth only when motion is allowed, and keep anchor jumps accurate with scroll-margin.",
    "priority": "pro",
    "tags": [
      "scroll",
      "motion"
    ]
  },
  {
    "id": 119,
    "category": "touch",
    "title": "Provide immediate optimistic UI",
    "description": "Update the interface at once on actions like checking an item and save in the background, with rollback on failure.",
    "priority": "recommended",
    "tags": [
      "perceived-speed"
    ]
  },
  {
    "id": 120,
    "category": "touch",
    "title": "Make drag-free list interactions the default",
    "description": "Keep core list workflows (check, expand, note) one tap away without needing precise gestures.",
    "priority": "recommended",
    "tags": [
      "lists",
      "touch"
    ]
  },
  {
    "id": 121,
    "category": "nav",
    "title": "Choose a navigation pattern to fit the app",
    "description": "Use bottom tabs for 3–5 primary mobile destinations and a sidebar or top nav on wide screens.",
    "priority": "must-have",
    "tags": [
      "navigation",
      "mobile"
    ]
  },
  {
    "id": 122,
    "category": "nav",
    "title": "Keep primary navigation consistent",
    "description": "Show the same nav structure and order on every screen so users always know where they are.",
    "priority": "must-have",
    "tags": [
      "consistency"
    ]
  },
  {
    "id": 123,
    "category": "nav",
    "title": "Highlight the current location",
    "description": "Mark the active nav item with color, weight and aria-current so location is clear without relying on color alone.",
    "priority": "must-have",
    "tags": [
      "aria-current",
      "wayfinding"
    ]
  },
  {
    "id": 124,
    "category": "nav",
    "title": "Support deep links",
    "description": "Make views addressable with URL hashes or paths (such as #category=core) that restore state when opened or shared.",
    "priority": "recommended",
    "tags": [
      "deep-links",
      "routing"
    ]
  },
  {
    "id": 125,
    "category": "nav",
    "title": "Handle the back button correctly",
    "description": "Use history.pushState or hash changes for modals and views so Back closes the top layer instead of leaving the app.",
    "priority": "must-have",
    "tags": [
      "history",
      "back"
    ]
  },
  {
    "id": 126,
    "category": "nav",
    "title": "Eliminate dead ends",
    "description": "Every screen needs a way forward or back, including error, empty and offline states.",
    "priority": "must-have",
    "tags": [
      "ux",
      "dead-ends"
    ]
  },
  {
    "id": 127,
    "category": "nav",
    "title": "Add a skip-to-content link",
    "description": "Provide a visible-on-focus skip link as the first focusable element so keyboard users bypass repeated navigation.",
    "priority": "must-have",
    "tags": [
      "skip-link",
      "a11y"
    ]
  },
  {
    "id": 128,
    "category": "nav",
    "title": "Limit top-level navigation items",
    "description": "Keep primary destinations to about five and move the rest into secondary menus or settings.",
    "priority": "recommended",
    "tags": [
      "ia"
    ]
  },
  {
    "id": 129,
    "category": "nav",
    "title": "Use clear, plain-language labels",
    "description": "Name items with familiar words and verbs; avoid jargon and icon-only navigation without text.",
    "priority": "must-have",
    "tags": [
      "labels"
    ]
  },
  {
    "id": 130,
    "category": "nav",
    "title": "Provide breadcrumbs or context headers",
    "description": "On deeper screens show where the user is and how to go up a level.",
    "priority": "recommended",
    "tags": [
      "breadcrumbs"
    ]
  },
  {
    "id": 131,
    "category": "nav",
    "title": "Preserve scroll position and state",
    "description": "Restore scroll position, open sections and filters when users navigate away and return.",
    "priority": "recommended",
    "tags": [
      "state",
      "scroll"
    ]
  },
  {
    "id": 132,
    "category": "nav",
    "title": "Place frequent actions within thumb reach",
    "description": "Position primary actions in the lower half of mobile screens and avoid top-corner-only controls.",
    "priority": "recommended",
    "tags": [
      "ergonomics",
      "mobile"
    ]
  },
  {
    "id": 133,
    "category": "nav",
    "title": "Offer search from anywhere",
    "description": "Make search easy to reach, support clearing, and keep results updating instantly as the user types.",
    "priority": "recommended",
    "tags": [
      "search"
    ]
  },
  {
    "id": 134,
    "category": "nav",
    "title": "Group content by user goals",
    "description": "Organize categories around tasks and user language, validated with a quick card-sort or review with real users.",
    "priority": "recommended",
    "tags": [
      "ia",
      "research"
    ]
  },
  {
    "id": 135,
    "category": "nav",
    "title": "Add a sticky progress/status header",
    "description": "Keep overall progress visible while scrolling long lists so users always see where they stand.",
    "priority": "pro",
    "tags": [
      "progress",
      "sticky"
    ]
  },
  {
    "id": 136,
    "category": "nav",
    "title": "Provide a settings and about area",
    "description": "Collect theme, backup, reset and app info in one predictable place with version number.",
    "priority": "recommended",
    "tags": [
      "settings"
    ]
  },
  {
    "id": 137,
    "category": "nav",
    "title": "Confirm destructive actions",
    "description": "Ask for confirmation (or offer undo) before clearing progress, resetting data or importing over existing data.",
    "priority": "must-have",
    "tags": [
      "safety",
      "confirmation"
    ]
  },
  {
    "id": 138,
    "category": "nav",
    "title": "Show section jump links",
    "description": "Provide a category index or chips that jump to sections in long pages with accurate scroll offsets.",
    "priority": "pro",
    "tags": [
      "anchors"
    ]
  },
  {
    "id": 139,
    "category": "nav",
    "title": "Support external link handling",
    "description": "Open outbound links with rel=\"noopener noreferrer\" and indicate that they leave the app.",
    "priority": "recommended",
    "tags": [
      "links",
      "security"
    ]
  },
  {
    "id": 140,
    "category": "nav",
    "title": "Test navigation flows end to end",
    "description": "Walk every journey (first visit, install, offline, return visit) and confirm no state or screen is unreachable.",
    "priority": "must-have",
    "tags": [
      "testing",
      "flows"
    ]
  },
  {
    "id": 141,
    "category": "offline",
    "title": "Use Cache-First for static assets",
    "description": "Serve versioned CSS, JS, icons and fonts straight from cache for instant loads, updating cache on new versions.",
    "priority": "must-have",
    "tags": [
      "caching",
      "strategy"
    ]
  },
  {
    "id": 142,
    "category": "offline",
    "title": "Use Stale-While-Revalidate for flexible content",
    "description": "Return cached copies immediately and refresh them in the background for content that can be slightly stale.",
    "priority": "recommended",
    "tags": [
      "caching",
      "strategy"
    ]
  },
  {
    "id": 143,
    "category": "offline",
    "title": "Use Network-First for HTML navigations",
    "description": "Try the network for pages so updates arrive quickly, falling back to cache and then offline.html.",
    "priority": "recommended",
    "tags": [
      "caching",
      "strategy"
    ]
  },
  {
    "id": 144,
    "category": "offline",
    "title": "Version your caches",
    "description": "Put a version in each cache name and delete old caches in the activate event so storage never bloats.",
    "priority": "must-have",
    "tags": [
      "caching",
      "versioning"
    ]
  },
  {
    "id": 145,
    "category": "offline",
    "title": "Use skipWaiting and clients.claim deliberately",
    "description": "Control when new workers activate, ideally after the user accepts an update toast, to avoid mixed-version pages.",
    "priority": "recommended",
    "tags": [
      "service-worker",
      "updates"
    ]
  },
  {
    "id": 146,
    "category": "offline",
    "title": "Show an update-available toast",
    "description": "Detect a waiting worker, show a toast with a Reload button, and reload once on controllerchange.",
    "priority": "must-have",
    "tags": [
      "updates",
      "ux"
    ]
  },
  {
    "id": 147,
    "category": "offline",
    "title": "Show online/offline status",
    "description": "Listen to online and offline events and show a clear banner explaining what still works without connection.",
    "priority": "must-have",
    "tags": [
      "offline",
      "ux"
    ]
  },
  {
    "id": 148,
    "category": "offline",
    "title": "Make core features work fully offline",
    "description": "Ensure checking, notes, filtering and export work with no network, since data lives locally.",
    "priority": "must-have",
    "tags": [
      "offline",
      "local-first"
    ]
  },
  {
    "id": 149,
    "category": "offline",
    "title": "Persist data with robust storage",
    "description": "Wrap localStorage access in try/catch, handle quota errors, and consider IndexedDB for larger data.",
    "priority": "must-have",
    "tags": [
      "storage",
      "reliability"
    ]
  },
  {
    "id": 150,
    "category": "offline",
    "title": "Request persistent storage when useful",
    "description": "Call navigator.storage.persist() after meaningful use so the browser is less likely to evict user data.",
    "priority": "pro",
    "tags": [
      "storage"
    ]
  },
  {
    "id": 151,
    "category": "offline",
    "title": "Optimize Largest Contentful Paint",
    "description": "Keep LCP under 2.5s by shrinking critical CSS, avoiding render-blocking scripts and preloading the hero asset.",
    "priority": "must-have",
    "tags": [
      "core-web-vitals",
      "lcp"
    ]
  },
  {
    "id": 152,
    "category": "offline",
    "title": "Keep Interaction to Next Paint under 200ms",
    "description": "Break up long tasks, debounce search input and defer heavy work to keep interactions snappy.",
    "priority": "must-have",
    "tags": [
      "core-web-vitals",
      "inp"
    ]
  },
  {
    "id": 153,
    "category": "offline",
    "title": "Keep Cumulative Layout Shift under 0.1",
    "description": "Reserve space for dynamic content, set image dimensions and avoid inserting UI above existing content.",
    "priority": "must-have",
    "tags": [
      "core-web-vitals",
      "cls"
    ]
  },
  {
    "id": 154,
    "category": "offline",
    "title": "Defer non-critical JavaScript",
    "description": "Use defer or type=\"module\" so scripts do not block parsing, and avoid unneeded third-party scripts.",
    "priority": "must-have",
    "tags": [
      "javascript",
      "performance"
    ]
  },
  {
    "id": 155,
    "category": "offline",
    "title": "Minify and compress assets",
    "description": "Serve minified, gzip- or brotli-compressed CSS and JS, and optimize every PNG and SVG.",
    "priority": "recommended",
    "tags": [
      "compression"
    ]
  },
  {
    "id": 156,
    "category": "offline",
    "title": "Render long lists efficiently",
    "description": "Batch DOM updates with fragments, use content-visibility: auto for offscreen sections and debounce filtering.",
    "priority": "recommended",
    "tags": [
      "lists",
      "performance"
    ]
  },
  {
    "id": 157,
    "category": "offline",
    "title": "Lazy-load below-the-fold media",
    "description": "Use loading=\"lazy\" and decoding=\"async\" on non-critical images; never lazy-load the LCP image.",
    "priority": "recommended",
    "tags": [
      "images",
      "performance"
    ]
  },
  {
    "id": 158,
    "category": "offline",
    "title": "Set a performance budget",
    "description": "Define limits such as under 100KB of JS and under 300KB total first load, and check them each release.",
    "priority": "pro",
    "tags": [
      "budget"
    ]
  },
  {
    "id": 159,
    "category": "offline",
    "title": "Cache bust safely",
    "description": "Use query-string or hash versions on assets and keep the service worker file itself uncached by long-lived headers.",
    "priority": "recommended",
    "tags": [
      "caching",
      "updates"
    ]
  },
  {
    "id": 160,
    "category": "offline",
    "title": "Test offline in DevTools and on-device",
    "description": "Use Application > Service Workers > Offline and airplane mode on a real phone, from both fresh install and update paths.",
    "priority": "must-have",
    "tags": [
      "testing",
      "offline"
    ]
  },
  {
    "id": 161,
    "category": "a11y",
    "title": "Use semantic HTML landmarks",
    "description": "Structure with header, nav, main, section and footer so assistive tech can jump between regions.",
    "priority": "must-have",
    "tags": [
      "semantics",
      "landmarks"
    ]
  },
  {
    "id": 162,
    "category": "a11y",
    "title": "Set the page language",
    "description": "Declare <html lang=\"en\"> and mark language changes so screen readers pronounce text correctly.",
    "priority": "must-have",
    "tags": [
      "lang"
    ]
  },
  {
    "id": 163,
    "category": "a11y",
    "title": "Make everything keyboard accessible",
    "description": "Ensure every interactive element is reachable and operable with Tab, Enter, Space and Escape.",
    "priority": "must-have",
    "tags": [
      "keyboard"
    ]
  },
  {
    "id": 164,
    "category": "a11y",
    "title": "Keep a logical focus order",
    "description": "Match tab order to visual order; avoid positive tabindex values and manage focus when views or dialogs change.",
    "priority": "must-have",
    "tags": [
      "focus"
    ]
  },
  {
    "id": 165,
    "category": "a11y",
    "title": "Trap and restore focus in dialogs",
    "description": "Keep focus inside open modals, and return it to the triggering control when they close.",
    "priority": "must-have",
    "tags": [
      "focus",
      "modal"
    ]
  },
  {
    "id": 166,
    "category": "a11y",
    "title": "Use native elements before ARIA",
    "description": "Prefer button, a, input and details over div with roles; add ARIA only to fill genuine gaps.",
    "priority": "must-have",
    "tags": [
      "aria",
      "semantics"
    ]
  },
  {
    "id": 167,
    "category": "a11y",
    "title": "Provide accessible names for controls",
    "description": "Give icon-only buttons aria-label or visually hidden text, and keep names consistent with visible labels.",
    "priority": "must-have",
    "tags": [
      "aria",
      "names"
    ]
  },
  {
    "id": 168,
    "category": "a11y",
    "title": "Announce dynamic changes politely",
    "description": "Use aria-live=\"polite\" regions for toasts, counts and status changes without stealing focus.",
    "priority": "must-have",
    "tags": [
      "aria-live",
      "status"
    ]
  },
  {
    "id": 169,
    "category": "a11y",
    "title": "Expose checkbox state natively",
    "description": "Use real input[type=checkbox] elements so checked state, label and keyboard support come free.",
    "priority": "must-have",
    "tags": [
      "checkbox",
      "semantics"
    ]
  },
  {
    "id": 170,
    "category": "a11y",
    "title": "Add alt text to meaningful images",
    "description": "Describe informative images, use empty alt=\"\" for decorative ones and aria-hidden on decorative SVGs.",
    "priority": "must-have",
    "tags": [
      "images",
      "alt"
    ]
  },
  {
    "id": 171,
    "category": "a11y",
    "title": "Provide visible, non-color indicators",
    "description": "Show completion with a check icon and text, not only a green tint; use underline, shape or label for states.",
    "priority": "must-have",
    "tags": [
      "color-blindness",
      "status"
    ]
  },
  {
    "id": 172,
    "category": "a11y",
    "title": "Meet 4.5:1 text contrast everywhere",
    "description": "Verify contrast on placeholders, disabled text, badges and text over images in every theme.",
    "priority": "must-have",
    "tags": [
      "wcag",
      "contrast"
    ]
  },
  {
    "id": 173,
    "category": "a11y",
    "title": "Support text spacing and zoom",
    "description": "Confirm the UI survives 200% zoom and custom text spacing (line height 1.5, letter spacing 0.12em) without loss.",
    "priority": "recommended",
    "tags": [
      "wcag",
      "zoom"
    ]
  },
  {
    "id": 174,
    "category": "a11y",
    "title": "Write descriptive link and button text",
    "description": "Avoid \"click here\"; make the destination or action clear out of context for screen reader link lists.",
    "priority": "recommended",
    "tags": [
      "links",
      "labels"
    ]
  },
  {
    "id": 175,
    "category": "a11y",
    "title": "Provide clear error identification",
    "description": "Name the field and the fix in error messages, and move focus or announce errors on submit.",
    "priority": "must-have",
    "tags": [
      "forms",
      "errors"
    ]
  },
  {
    "id": 176,
    "category": "a11y",
    "title": "Test with a screen reader",
    "description": "Walk key flows with VoiceOver, TalkBack or NVDA and fix any confusing, missing or repeated announcements.",
    "priority": "must-have",
    "tags": [
      "testing",
      "screen-reader"
    ]
  },
  {
    "id": 177,
    "category": "a11y",
    "title": "Run automated accessibility audits",
    "description": "Use axe, Lighthouse and WAVE as a baseline, knowing they catch only part of real issues.",
    "priority": "must-have",
    "tags": [
      "testing",
      "automation"
    ]
  },
  {
    "id": 178,
    "category": "a11y",
    "title": "Give enough time and avoid timeouts",
    "description": "Do not auto-dismiss important messages too fast; let users pause, extend or dismiss notifications.",
    "priority": "recommended",
    "tags": [
      "timing"
    ]
  },
  {
    "id": 179,
    "category": "a11y",
    "title": "Support voice control and switch access",
    "description": "Keep visible labels matching accessible names so voice commands like \"tap Export\" work reliably.",
    "priority": "pro",
    "tags": [
      "voice",
      "input"
    ]
  },
  {
    "id": 180,
    "category": "a11y",
    "title": "Write plain, inclusive language",
    "description": "Use short sentences and clear words, avoid idioms and ableist terms, and explain jargon on first use.",
    "priority": "recommended",
    "tags": [
      "content",
      "inclusive"
    ]
  },
  {
    "id": 181,
    "category": "launch",
    "title": "Keep secrets out of prompts and code",
    "description": "Never paste API keys, tokens or private data into AI prompts or commit them; rotate anything that leaks.",
    "priority": "must-have",
    "tags": [
      "ai",
      "secrets"
    ]
  },
  {
    "id": 182,
    "category": "launch",
    "title": "Review all AI-generated code",
    "description": "Read every generated diff, run it, and understand it before shipping; do not merge code you cannot explain.",
    "priority": "must-have",
    "tags": [
      "ai",
      "review"
    ]
  },
  {
    "id": 183,
    "category": "launch",
    "title": "Write specific, scoped prompts",
    "description": "Give the AI clear requirements, constraints, file names and acceptance criteria instead of vague asks to reduce rework.",
    "priority": "recommended",
    "tags": [
      "ai",
      "prompts"
    ]
  },
  {
    "id": 184,
    "category": "launch",
    "title": "Commit small, working checkpoints",
    "description": "Commit after each verified change so you can roll back an AI edit that breaks something.",
    "priority": "recommended",
    "tags": [
      "ai",
      "git"
    ]
  },
  {
    "id": 185,
    "category": "launch",
    "title": "Verify dependencies exist and are safe",
    "description": "Check that suggested packages are real, maintained and pinned, to avoid hallucinated or malicious (\"slopsquatted\") libraries.",
    "priority": "must-have",
    "tags": [
      "ai",
      "supply-chain"
    ]
  },
  {
    "id": 186,
    "category": "launch",
    "title": "Add a Content Security Policy",
    "description": "Set a strict CSP (via meta tag on static hosting) limiting script, style, img and connect sources.",
    "priority": "must-have",
    "tags": [
      "csp",
      "security"
    ]
  },
  {
    "id": 187,
    "category": "launch",
    "title": "Prevent XSS in user content",
    "description": "Render notes and search text with textContent or proper escaping, never innerHTML with untrusted input.",
    "priority": "must-have",
    "tags": [
      "xss",
      "security"
    ]
  },
  {
    "id": 188,
    "category": "launch",
    "title": "Validate imported JSON",
    "description": "Check structure, types and sizes of imported backup files before merging, and ignore unknown keys.",
    "priority": "must-have",
    "tags": [
      "import",
      "security"
    ]
  },
  {
    "id": 189,
    "category": "launch",
    "title": "Add referrer and permissions policies",
    "description": "Set a strict referrer policy and disable unused powerful features like camera, microphone and geolocation.",
    "priority": "recommended",
    "tags": [
      "headers",
      "security"
    ]
  },
  {
    "id": 190,
    "category": "launch",
    "title": "Use rel=\"noopener noreferrer\" on external links",
    "description": "Prevent tab-nabbing and referrer leakage when opening links in new tabs.",
    "priority": "must-have",
    "tags": [
      "links",
      "security"
    ]
  },
  {
    "id": 191,
    "category": "launch",
    "title": "Respect privacy by default",
    "description": "Store data locally, avoid analytics and trackers unless needed, and say plainly what is stored.",
    "priority": "recommended",
    "tags": [
      "privacy"
    ]
  },
  {
    "id": 192,
    "category": "launch",
    "title": "Complete Open Graph and Twitter tags",
    "description": "Add og:title, og:description, og:url, og:image (1200×630) and twitter:card with absolute canonical URLs.",
    "priority": "must-have",
    "tags": [
      "seo",
      "social"
    ]
  },
  {
    "id": 193,
    "category": "launch",
    "title": "Add title, description and canonical SEO tags",
    "description": "Write a unique title and meta description, a canonical link and a robots.txt that allows crawling.",
    "priority": "must-have",
    "tags": [
      "seo"
    ]
  },
  {
    "id": 194,
    "category": "launch",
    "title": "Design helpful empty and error states",
    "description": "Show friendly text, an icon and the next step for empty lists, failed loads and unexpected errors.",
    "priority": "must-have",
    "tags": [
      "empty-states",
      "errors"
    ]
  },
  {
    "id": 195,
    "category": "launch",
    "title": "Add global error handling",
    "description": "Catch window error and unhandledrejection events, show a recoverable message and avoid blank screens.",
    "priority": "recommended",
    "tags": [
      "errors",
      "reliability"
    ]
  },
  {
    "id": 196,
    "category": "launch",
    "title": "Provide print and Save-as-PDF styles",
    "description": "Add a @media print stylesheet that hides UI chrome, expands all items and shows completion states in black and white.",
    "priority": "recommended",
    "tags": [
      "print"
    ]
  },
  {
    "id": 197,
    "category": "launch",
    "title": "Offer export, import and Markdown summary",
    "description": "Let users back up progress as JSON, restore it and copy a Markdown report to share or archive.",
    "priority": "recommended",
    "tags": [
      "backup",
      "export"
    ]
  },
  {
    "id": 198,
    "category": "launch",
    "title": "Verify GitHub Pages paths",
    "description": "Confirm all URLs are relative, the repo sub-path works, and manifest, service worker and assets load without 404s.",
    "priority": "must-have",
    "tags": [
      "github-pages",
      "deploy"
    ]
  },
  {
    "id": 199,
    "category": "launch",
    "title": "Deploy with a repeatable checklist",
    "description": "Push to main, enable Pages from the branch root, wait for the build, then hard-refresh and re-run Lighthouse on the live URL.",
    "priority": "must-have",
    "tags": [
      "deploy",
      "release"
    ]
  },
  {
    "id": 200,
    "category": "launch",
    "title": "Run a final cross-browser release check",
    "description": "Test Chrome, Safari, Firefox and Edge on mobile and desktop in browser and installed modes, then tag the release.",
    "priority": "must-have",
    "tags": [
      "qa",
      "release"
    ]
  }
];
  global.CHECKLIST_CATEGORIES = CATEGORIES;
  global.CHECKLIST_ITEMS = ITEMS;
})(window);
