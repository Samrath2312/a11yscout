# A11yScout

**Make room for everyone.** A small, human-friendly accessibility checker that pairs common page issues with plain language and a practical first fix.

## Run it locally

Requires Python 3.9 or newer. No packages to install.

```bash
python server.py
```

Open [http://localhost:8000](http://localhost:8000) and choose **Explore a sample report** to see the experience, or enter a public page URL to scan it. The scanner fetches the page from your computer; some websites block automated requests, so the sample report is always available.

## What it checks

- Images missing alternative text (WCAG 1.1.1)
- Form controls without an accessible name (WCAG 4.1.2)
- Pages without a declared language (WCAG 3.1.1)
- Placeholder links and empty button labels
- Low contrast where both text and background colors are declared inline (WCAG 1.4.3)

Findings are grouped by priority and include a plain-language explanation, a proposed fix, a WCAG reference, and a preview of the affected HTML. Download a JSON report or copy a shareable text summary to your clipboard.

## Sample report

The working sample report is included in the app at **Explore a sample report** and as a portable fixture in [`sample-report.json`](sample-report.json).

## Scope

A11yScout is an educational first pass, not a complete WCAG audit. It reads the initial HTML response and does not run JavaScript, inspect the rendered accessibility tree, or calculate stylesheet-driven color contrast. The contrast estimate only checks color pairs explicitly set inline. Automated checks cannot replace testing with assistive technology and people with disabilities. URL scans require network access from the machine running the local server.

## Built with

Vanilla JavaScript, HTML, CSS, and Python's standard library. No framework or third-party runtime dependencies.
