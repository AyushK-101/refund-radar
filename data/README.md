# UCI Online Retail import

Source: Chen, D. (2015), [Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail), UCI Machine Learning Repository, DOI 10.24432/C5BW33, CC BY 4.0. The original UK dataset records prices in GBP.

Download the source ZIP from the dataset page, extract `Online Retail.xlsx` to `data/uci/`, and run `node scripts/import-uci.cjs`. The source workbook and ZIP are ignored by Git. Generated aggregates and synthetic examples are stored under `data/generated/`.

For illustration only, every GBP amount is converted at a fixed assumed £1 = ₹105. This is not a historical exchange rate. The charts show line-item totals, not net revenue or observed bank transactions. A cancellation invoice is not proof of a refund.

The first 100 cancellation rows also seed four rotating, fictional scenarios. Their bank debits, emails, credit amounts and outcomes are generated, not observed in UCI. `synthetic-cases.json` holds the source row and synthetic evidence; `synthetic-ground-truth.json` holds evaluation labels separately. No current inference pipeline consumes those labels. These cases are demonstration fixtures, not an independently validated benchmark.
