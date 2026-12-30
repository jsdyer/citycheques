# City Cheques

[City Cheques on CoolCode](https://coolcode.ca/citycheques/) · [Sources and method](https://coolcode.ca/citycheques/#method)

[Play Michelin vs Costco](https://coolcode.ca/citycheques/#tie=suppliers&view=play) or look up what Surrey and Burnaby paid suppliers in 2024 and 2025.

<!-- coolcode:guide -->
Guess which supplier got more, then change the years or explore matching totals across the two cities. Tap a supplier to check the PDF. In the full search, a missing year can mean a different name, a payment below the threshold or a line outside this index.
<!-- /coolcode:guide -->

## Check the comparison

[Reveal the totals](https://coolcode.ca/citycheques/#tie=suppliers&view=answer) to open the original PDFs. Surrey reported $69,507 for Michelin in 2025 (page 132). Burnaby reported $69,507 for Costco in 2024 (page 77). These are annual supplier totals in Canadian dollars. The schedules give no item breakdown.

[Compare two years with one](https://coolcode.ca/citycheques/#tie=suppliers&view=answer&left=both&right=2025). Surrey also paid Michelin $66,197 in 2024 (page 128), bringing its two-year total to $135,704. Burnaby paid Costco $135,961 in 2025 alone (page 75), a difference of $257.

Explore ties counts each distinct printed amount found in both cities once, even if several names or years match. This snapshot has 23 such amounts. The match list shows every corresponding row in the selection. Equal dollar figures alone tell us nothing about the goods or services supplied.

## What the records mean

City financial statements list payments to suppliers over $25,000. The index covers selected organizations. The organization filter selects 2,998 of 3,530 lines. Sums of the full printed lines exceed the four published subtotals by $6 to $19. Both are shown separately. Change is only computed for names that match within a city after case, accent, spacing and punctuation normalization.

The footer shows the date the inputs were checked. This is a reviewed snapshot. The date does not imply continuous monitoring. The publisher links, file names and SHA-256 checksums are in [sources.json](sources.json).

## Privacy and navigation

Search and selection run locally. The tool uses no cookies or browser storage. The link you copy includes the selected record or comparison, so check the URL before sharing it. The shared CoolCode counter identifies the tool. Following a source link opens the publisher’s site. Fonts are self-hosted with their licences in web/. Use relative paths for assets and keep the final navigation pass in scripts/build.py after generating all pages.

## Expand or customize

For the opening comparison, edit the two entries in [web/versus.json](web/versus.json). Use each exact printed name and city, a short display label and a starting year. Keep Surrey on the left and Burnaby on the right to match the illustrations. The build requires exactly one row per year for each chosen supplier. It embeds those four rows so play works while the index loads. If replacing the example, review the follow-up years in web/versus.mjs, artwork, wording, tests and hub links.

1. Edit [web/presets.json](web/presets.json). Append any supplier search as a JSON string. The first entry opens by default. Visitors can use the complete index.
2. A preset change needs no network refresh. For a source change, download the official files, check their layout and coverage, calculate each digest with `sha256sum` and edit the URL, file name and digest in sources.json. Advance edition to the actual review date. Install Poppler’s pdftotext for collection. Add the PDF page range, year, city, line count and printed subtotal to each source entry. Recheck the fields and validation in scripts/collect.py for a new edition.
3. Run `python3 scripts/collect.py --output /tmp/citycheques-review.json`. Add `--cache /path/to/files` to read the named files offline. Review changes in counts, any missing values, the worked examples and exact source references before copying the result to web/records.json. Keep earlier releases available in Git. Update dates and examples in web/index.html, tool.json, this guide and the tests as needed.
4. Run the checks below. Preview with `python3 -m http.server 8000 --directory dist`. Check the selected examples and the sources on desktop and mobile. Commit only reviewed inputs, source, tests and documentation. Verify both Git email fields and run `git push origin main`. The Pages workflow builds offline and publishes after tests pass.
5. Verify the live page, then follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) including guide, metadata and operations checks.

## Checks

The build requires Python 3. Browser checks use Playwright and Chromium.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```
