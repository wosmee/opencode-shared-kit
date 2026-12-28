# Catalog schema example

This reference is a compact starting point for a Russian-language visual catalog with filters and AI generation.

## SQLite starter schema

```sql
CREATE TABLE designs (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  source_url TEXT,
  source_type TEXT NOT NULL CHECK (
    source_type IN ('owned', 'licensed', 'link_only', 'ai_generated')
  ),
  shape TEXT NOT NULL,
  length TEXT NOT NULL,
  style TEXT NOT NULL,
  colors_json TEXT NOT NULL DEFAULT '[]',
  decor_json TEXT NOT NULL DEFAULT '[]',
  technique_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'published', 'hidden')
  ),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

## Canonical Russian values

- `shape`: `миндаль`, `квадрат`, `овал`, `stiletto`
- `length`: `короткие`, `средние`, `длинные`
- `style`: `минимализм`, `френч`, `яркий`, `нежный`, `геометрия`
- `colors`: `белый`, `чёрный`, `розовый`, `красный`, `молочный`, `золотой`
- `decor`: `стразы`, `фольга`, `блёстки`, `линии`, `рисунок`
- `technique`: `френч`, `градиент`, `втирка`, `рисунок`, `однотонный`

For a low-volume prototype, JSON arrays are acceptable. Validate values against these lists in the admin form rather than accepting arbitrary strings.

## Seed card

```json
{
  "title": "Молочный маникюр с золотыми линиями",
  "description": "Молочная база и тонкие золотые линии на двух ногтях.",
  "image_url": "uploads/designs/0001.webp",
  "source_type": "owned",
  "shape": "миндаль",
  "length": "средние",
  "style": "минимализм",
  "colors": ["молочный", "золотой"],
  "decor": ["фольга", "линии"],
  "technique": ["рисунок"]
}
```
