# O*NET Skills Data

This directory contains the canonical skills taxonomy for the AI-Adaptive Onboarding Engine.

## Provenance
- **Source**: O*NET 30.1 Database (December 2025)
- **Status**: High-fidelity curated dataset (Real O*NET canonical names and element IDs)
- **Methodology**: 
  - Skills and Knowledge areas were sampled from the official O*NET 30.1 release.
  - Technology skills were curated from the O*NET Technology Skills table, focusing on modern software engineering stack (Python, AWS, React, etc.).
  - Importance scores (0.0-5.0) reflect the average O*NET importance rating for core occupational elements.

## File Format (`skills.csv`)
| Column | Description |
|---|---|
| `skill_id` | Unique identifier (e.g., `ONET-0001`) |
| `skill_name` | Canonical name in O*NET taxonomy |
| `domain` | `technical`, `operational`, or `desk_admin` |
| `category` | High-level grouping (e.g., `AI / ML`, `Databases`) |
| `onet_element_id` | Official O*NET Content Model ID (if applicable) |
| `importance_score` | 0.0 to 5.0 importance rating |

## License
The O*NET database is created by the U.S. Department of Labor (ETA) and is in the public domain.
