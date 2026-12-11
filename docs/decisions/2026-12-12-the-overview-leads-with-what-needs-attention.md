# The Overview leads with what needs attention, in calm theme colours (#24)

**The Overview and the Business and Property reports were redesigned without changing what they show or where they link: a "Needs attention" list first, calm tiles in theme colours, and cards that share one set of building blocks** (Shakil asked for a smarter, less dated design; Claude chose the design, 12 Dec 2026).

- **Why attention first:** the old Overview opened with eight loud tiles of equal weight, so an overdue tenant looked the same as the subscription total. The numbers that need action now (overdue or unpaid rent, AI over budget, spending over income, card debt, a business loss) are listed first, each with a link to act; when there are none, one line says so.
- **Why calm tiles:** each tile had its own hardcoded colour, glow and animation, which read as a template and ignored the Appearance settings. Colour now carries meaning only (good, bad, needs a look), comes from the theme palette through `tone.ts`, and works in light mode.
- **Why shared blocks:** the Overview, the Business report and the Property report each had their own stat card. They now use `components/admin/dashboard/`, so all three look and behave the same.
- **Reports:** the Business report's ten stat cards became four tiles and a few plain sentences (best month, biggest client and how much depends on it, client count). The Property report got the same header and tiles, and its year picker no longer stops at 2028.
- **Not changed:** the Solar report, every number and its calculation, every link and route, and the API.
- **Instead of:** adding new reports in the same change. The analysis of which reports would serve better is in the PR, for Shakil to pick from.
