---
name: product-comparison
description: "Use when comparing products from links and prices."
version: 0.1.0
author: Hermes Agent
license: MIT
platforms: [windows, macos, linux]
metadata:
  hermes:
    tags: [Shopping, Product Research, Comparisons, Value Analysis]
    related_skills: [product-price-monitor, grounded-citations]
---

# Product Comparison

Use this skill for one-off comparisons of products supplied by the user, especially when source pages are dynamic, seller-specific, or partially inaccessible. The deliverable is a practical recommendation tied to constraints and budget, not a specification dump.

## When to Use

Use when the user supplies product links or exact product variants and wants a purchase recommendation that accounts for specifications, price, and intended workload.

## Procedure

1. **Define hard requirements.** Extract explicit minimums such as RAM, storage, size, OS, intended workloads, and budget. Treat them as filters before ranking.
2. **Pin the exact variant.** Record model, processor, RAM, storage, screen, OS, seller, condition, and price. URLs and slugs can be wrong or stale; trust structured product data or an authoritative manufacturer page over the slug alone.
3. **Retrieve and cross-check.** Use the product page first, then manufacturer specifications or a reputable retailer for missing fields. Mark fields that could not be verified. Do not silently fill gaps from a similar model.
4. **Normalize.** Separate performance, capacity, display, battery, upgradeability, warranty/OS, and price. Check whether RAM and storage are soldered, whether quoted storage differs from the URL, and whether Windows is included.
5. **Compare value.** Calculate absolute and percentage price premium. Ask whether the expensive item provides a meaningful benefit for the stated workload. More RAM/storage may justify a premium for long-term heavy workloads, but not automatically for ordinary office, browser, media, and programming use.
6. **Recommend by scenario.** Give one default choice at actual prices, then say when the alternative is worth buying. A stronger product on specifications can still be the worse purchase if its premium is disproportionate.
7. **State decisive caveats.** Put only purchase-blocking checks in the conclusion: exact RAM/SSD capacity, OS, seller/condition, keyboard layout, warranty, and upgradeability.

## Recommendation Heuristics

- `16 GB RAM` and `512 GB SSD` satisfy the baseline for ordinary work; `24 GB/1 TB` is a real advantage but must be priced against workload and budget.
- For CPUs in the same general mobile-performance class, avoid benchmark-like certainty without a cited benchmark or reliable power-limit data. Qualify integrated-GPU claims because cooling and TDP can reverse small differences.
- A 25-30% price premium needs a concrete reason: substantially more memory/storage, much better display or battery, or a clearly higher workload ceiling. Otherwise favor the cheaper model and suggest an external SSD for capacity needs.
- Include OS as part of value. A cheaper laptop without Windows is not directly comparable to one with Windows until installation effort and license cost are considered.

## Communication Style

Lead with the recommendation and reason in one short paragraph. Use a compact table only when it improves the decision. Keep caveats concrete. Say plainly when source access prevented verification. Do not call a product "objectively best" when the decision depends on a large price difference or workload.

## Source Handling

Use inline citations for externally retrieved claims when sources are available, following `grounded-citations`. Register sources at retrieval time and distinguish manufacturer data from retailer data. For inaccessible marketplace pages, use the exact URL as a lead to identify the product, but cite only accessible corroborating sources and label marketplace price/availability as user-provided or unverified unless retrieved live.

## Pitfalls

- Ranking by specifications while ignoring actual price.
- Assuming a URL containing `1TB` means the page really offers 1 TB.
- Treating a product family name as an exact configuration.
- Comparing a Windows-equipped model with a no-OS model without mentioning the difference.
- Calling one integrated GPU definitively faster without accounting for laptop power limits.
- Recommending the expensive model without explaining what the extra money buys for this user.

## Verification Checklist

- [ ] Every model meets or is explicitly flagged against hard RAM/storage requirements.
- [ ] Exact variant and OS are pinned.
- [ ] Current prices are identified as live-source data or user-provided.
- [ ] Price difference is calculated and interpreted in context.
- [ ] At least one scenario-based recommendation is given.
- [ ] Unverified fields and seller/condition risks are stated.

## Supporting Detail

See `references/value-comparison-notes.md` for the compact decision pattern and lessons from a laptop comparison involving conflicting marketplace URLs and retailer data.
