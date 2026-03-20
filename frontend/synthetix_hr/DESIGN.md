# Design System Specification: The Intelligent Layer

## 1. Overview & Creative North Star
**Creative North Star: "The Digital Curator"**

This design system rejects the "dashboard fatigue" common in HR tech. Instead of overwhelming the user with dense grids and harsh borders, we treat data as a curated editorial experience. The system is built on **Organic Precision**—a philosophy that balances the clinical accuracy of AI with the human-centric nature of HR. 

We break the "template" look through **Intentional Asymmetry**: side-by-side comparisons that aren't perfectly mirrored, and vertical timelines that use breathing room to signify temporal distance. By layering surfaces rather than boxing them in, we create an environment that feels expansive, authoritative, and sophisticated.

---

## 2. Colors & Surface Architecture
Our palette uses deep Navies for institutional trust, while Indigo and Teal represent the "spark" of AI intelligence.

### The "No-Line" Rule
**Borders are a failure of hierarchy.** In this system, 1px solid borders are prohibited for sectioning. Boundaries must be defined solely through background color shifts or subtle tonal transitions. 
*   *Implementation:* Use `surface-container-low` for a sidebar sitting on a `surface` background. The eye will perceive the edge without the cognitive load of a line.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—like stacked sheets of frosted glass.
*   **Level 0 (Base):** `surface` (#f7f9fb)
*   **Level 1 (Sections):** `surface-container-low` (#f2f4f6)
*   **Level 2 (Cards/Modules):** `surface-container-lowest` (#ffffff)
*   **Level 3 (Popovers/Modals):** `surface-bright` (#f7f9fb) with Glassmorphism.

### The "Glass & Gradient" Rule
To elevate AI-driven insights (like a skill-match reasoning block), use **Glassmorphism**. Apply a semi-transparent `secondary-container` with a `backdrop-blur` of 12px. Main CTAs should utilize a subtle linear gradient from `primary` (#000000) to `primary-container` (#111c2d) at a 135-degree angle to provide "visual soul."

---

## 3. Typography: Editorial Authority
We utilize a dual-typeface system to distinguish between storytelling and data.

*   **The Voice (Manrope):** Used for `display` and `headline` scales. Its geometric but warm curves provide a modern, premium feel. Use `headline-lg` (2rem) for high-impact talent insights.
*   **The Engine (Inter):** Used for `title`, `body`, and `label` scales. Inter’s high x-height ensures that complex data tables and "reasoning blocks" remain legible at small sizes.
*   **Hierarchy Note:** Always pair a `display-sm` headline with `body-md` in `on-surface-variant` (#45464d) to create a sophisticated, low-contrast secondary level that highlights the primary data point.

---

## 4. Elevation & Depth
### The Layering Principle
Depth is achieved by "stacking" surface tiers. Place a `surface-container-lowest` card on a `surface-container-low` section. This creates a soft, natural lift.

### Ambient Shadows
When an element must float (e.g., a candidate profile preview), use an **Ambient Shadow**:
*   **X: 0, Y: 8px, Blur: 24px.**
*   **Color:** `on-surface` (#191c1e) at **4% opacity**.
*   This mimics natural light rather than a "drop shadow" effect.

### The "Ghost Border" Fallback
If a border is required for accessibility in high-density tables, use a **Ghost Border**: `outline-variant` (#c6c6cd) at **15% opacity**. Never use 100% opaque lines.

---

## 5. Signature Components

### Progress Indicators (The Fluid Path)
Use `tertiary` (#000000) for tracks and `tertiary-fixed` (#71f8e4) for the progress fill. Avoid "capsule" ends; use the `DEFAULT` (8px) radius for a more architectural look.

### Side-by-Side Comparison Tables
Forbid vertical divider lines. Use alternating background shifts: `surface-container-lowest` for the primary candidate and `surface-container-low` for the benchmark. Use `spacing-8` (2rem) between columns to let the data breathe.

### Expandable Reasoning Blocks
These blocks house AI logic. Style them using `secondary-container` (#6063ee) with a 10% opacity. Use `title-sm` for the header and `body-sm` for the "trace" text. The corner radius must be `lg` (16px) to signify a "thought bubble" or internal logic space.

### Vertical Timelines (Learning Paths)
The "spine" of the timeline should be a `2px` path in `outline-variant`. Milestones use `secondary-fixed-dim` (#c0c1ff) for completed states and `surface-dim` for future states.

### Action Chips
*   **Skill Match:** `on-tertiary-container` text on `tertiary-fixed` background.
*   **Gap/Alert:** `on-error-container` text on `error-container` background.
*   Radius: `full` (9999px) to contrast against the `8px-12px` card geometry.

---

## 6. Do’s and Don'ts

### Do
*   **Do** use `spacing-12` and `spacing-16` for top-level section margins to create an editorial feel.
*   **Do** use `on-surface-variant` for helper text to keep the visual noise low.
*   **Do** apply `surface-tint` (#545f73) at 5% opacity over hero images to unify them with the navy brand palette.

### Don't
*   **Don't** use black (#000000) for text. Use `on-surface` (#191c1e) to maintain a premium, softened look.
*   **Don't** use standard "Select" dropdowns. Use a `surface-container-highest` trigger with a glassmorphism menu.
*   **Don't** use dividers in lists. Use `spacing-4` (1rem) of vertical white space to separate list items.
*   **Don't** use "hard" corners or "perfectly round" corners for cards. Stick strictly to the `DEFAULT` (8px) to `lg` (16px) scale.