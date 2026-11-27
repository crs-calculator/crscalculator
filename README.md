# CRS Calculator

Free Express Entry CRS calculator and guides, built as a static site and deployed on Cloudflare Workers with static assets.

## Deploy

Pushes to `main` deploy automatically through Cloudflare Workers Builds. The Worker name is `crscalculator`.

## Structure

- `index.html`: CRS calculator tool and homepage content
- `crs-engine.js`: scoring engine (IRCC November 3, 2026 grid)
- `fsw-calculator.js`: FSW 67-point grid engine (IRPR s.78)
- `noc-data.js`: 186 high-wage NOC codes
- Eight tools: CRS calculator, CLB calculator, NOC lookup, FSW 67-point calculator, eligibility checker, principal applicant comparison, what-if simulator, proof of funds calculator
- Twelve guides: what is a CRS score, cut-off scores, FSW 67-point grid, category-based draws, PNP 600 points, CEC, FST, ECA, proof of funds, how to increase your CRS score, November 2026 changes, latest draws
- Five required pages: About, Contact, Privacy, Terms, Disclaimer
- `_redirects`: clean URL redirects
- `sitemap.xml`, `robots.txt`, `og-image.png`

All scoring facts are verified against official IRCC pages on canada.ca.
