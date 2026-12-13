# A11yScout

**Make room for everyone.** A friendly accessibility checker that helps you spot common barriers on public web pages and understand how to start fixing them.

> A11yScout is an educational first pass, not a complete accessibility audit. Automated checks do not replace manual review or testing with assistive technologies and people with disabilities.

## Features

- Prioritized findings with plain-language explanations and suggested fixes
- WCAG references and a preview of the affected HTML
- Sample report to explore without scanning a site
- JSON download and a shareable text summary

## Checks

| Check | WCAG reference |
| --- | --- |
| Images missing alternative text | 1.1.1 Non-text Content |
| Form fields without accessible names | 4.1.2 Name, Role, Value |
| Missing page language | 3.1.1 Language of Page |
| Placeholder links and empty button labels | 2.4.4 Link Purpose / 4.1.2 Name, Role, Value |
| Low contrast in inline color pairs | 1.4.3 Contrast (Minimum) |

Contrast is estimated only when text and background colors are declared inline. Decorative images may correctly use empty alternative text, so review findings in context.

## Run locally

**Requirements:** Python 3.9 or newer. No packages to install.

1. Open a terminal in the project folder.
2. Run:

   ```bash
   python server.py
   ```

3. Open [http://localhost:8000](http://localhost:8000).
4. Choose **Explore a sample report**, or enter a public page URL such as `https://www.w3.org/WAI/demos/bad/` and select **Start the scan**.

Keep the terminal open while using the app. Opening `index.html` directly does not start the scan service.

## Sample report

Explore the sample in the app or view [`sample-report.json`](https://github.com/Samrath2312/a11yscout/blob/main/sample-report.json).

## Limitations

The scanner reads the page's initial HTML. It does not run JavaScript, inspect the browser-rendered accessibility tree, or check stylesheet-based color contrast, keyboard behavior, and many other WCAG requirements. Some websites block automated requests. If a scan cannot run, try another public page or use the sample report.

Scans run through the local Python server, which fetches the page and returns findings to your browser. The server does not save scan results; download or copy a report if you want to keep it.

## Built with

HTML, CSS, vanilla JavaScript, and Python's standard library.
