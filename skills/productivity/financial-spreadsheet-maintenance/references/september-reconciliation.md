# September reconciliation reference

Validated accounting pattern from the finance workbook update:

- Expenses: 4,852.91 ₽ = transfers 3,208 + fast food 900 + groceries 495.94 + digital goods 248 + other expenses 0.97.
- Income: 2,250 ₽ = father 1,000 + other income 450 + money kept from costume 800.
- Refundable deposit: 3,000 ₽, tracked separately and excluded from income.
- Period net: 2,250 − 4,852.91 = −2,602.91 ₽.
- Current account balance: 1,061.51 ₽, supplied as the actual balance and not derived from September because the card had been used before tracking began.

Implementation detail: keep the current balance in a dedicated summary row with currency formatting and update it whenever new financial information is entered. Read the summary back after every write and verify all five figures above when this dataset is involved.
