# A11yScout

**Make room for everyone.** A small, human-friendly accessibility checker that helps you spot common barriers on public web pages and understand how to begin fixing them.

> A11yScout is an educational first pass, not a complete accessibility audit. Automated checks can help surface issues, but they do not replace manual review or testing with assistive technologies and people with disabilities.

## What it does

- Scans the initial HTML of a public page you enter.
- Groups findings by severity and explains each issue in plain language.
- Suggests a practical fix and references the related WCAG criterion.
- Shows a small HTML snippet for the selected issue.
- Offers a ready-to-explore sample report when a live scan is unavailable.
- Downloads a JSON report or copies a text summary to share.
- Uses a responsive interface with keyboard-friendly controls and reduced-motion support.

## Checks included

| Check | WCAG reference | Notes |
| --- | --- | --- |
| Images missing alternative text | 1.1.1 Non-text Content | Flags images with missing or empty `alt` text. Decorative images may correctly use empty alt text, so review the context. |
| Form fields without an accessible name | 4.1.2 Name, Role, Value | Looks for associated labels and common accessible naming attributes. |
| Missing page language | 3.1.1 Language of Page | Checks whether the root `<html>` element declares a language. |
| Placeholder links and empty button labels | 2.4.4 Link Purpose / 4.1.2 Name, Role, Value | Flags a few obvious patterns that need human review. |
| Low contrast in inline color pairs | 1.4.3 Contrast (Minimum) | Estimates contrast only when text and background colors are declared inline. |

## Run locally

**Requirements:** Python 3.9 or newer. No packages to install.

1. Open a terminal in the project folder.
2. Start the local app:

   ```powershell
   python server.py
   ```

3. Open [http://localhost:8000](http://localhost:8000) in your browser.
4. Choose **Explore a sample report**, or enter a complete public URL such as `https://www.w3.org/WAI/demos/bad/` and select **Start the scan**.

Keep the terminal open while using the app. If the page says it cannot reach the local scan service, start `python server.py` and open the local address above. Opening `index.html` directly as a file does not start the scan service.

## Upload to GitHub

Create an empty repository on GitHub first. Then run these commands in PowerShell from the project folder. Replace `YOUR-USERNAME` and `a11yscout` with your GitHub username and repository name:

```powershell
cd C:\Users\admin\Desktop\a11y-fix
git init
git add .
git commit -m "Build A11yScout accessibility checker"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/a11yscout.git
git push -u origin main
```

GitHub may prompt you to authenticate. These commands upload the project source and README. They do not deploy the Python scan service; a deployed version needs a host that can run the Python server and make outbound requests.

## Sample report

Select **Explore a sample report** in the app to view example findings without scanning a site. The sample fixture is also available at [`sample-report.json`](sample-report.json).

## How scanning works

The local Python server fetches a page and parses its returned HTML. It does not run the page's JavaScript or load a browser-rendered accessibility tree. Stylesheet-based color contrast, keyboard behavior, dynamic content, and many other WCAG requirements are outside this first version. Some websites block automated requests or may not return a usable page; try another public page or use the sample report.

The app only accepts publicly reachable website addresses for scans. The server does not save scan results; the report stays in the browser unless you choose to download or copy it.

## Project files

- `index.html` — app structure and page content
- `styles.css` — layout, colors, typography, and responsive styling
- `app.js` — interface behavior, sample report, and report export
- `server.py` — local web server and HTML scanning endpoint
- `sample-report.json` — example report fixture

## Built with

HTML, CSS, vanilla JavaScript, and Python's standard library. No frontend framework or third-party Python packages are required.
