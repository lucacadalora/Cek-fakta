# Design Guidelines: Hoax Detection Platform

## Design Approach

**Selected Framework**: Design System Approach with Trust-First Principles
- **Primary System**: Material Design 3 (content-rich, clear hierarchy, strong credibility signals)
- **Reference Inspiration**: Government design systems (gov.uk), Reuters/BBC for editorial trust
- **Rationale**: Fact-checking requires unwavering trust. Users must perceive the platform as authoritative, transparent, and unbiased. Material Design 3's adaptive color system and structured components support complex information architecture while maintaining clarity.

## Core Design Principles

1. **Credibility First**: Every design decision reinforces trustworthiness
2. **Transparency Through Hierarchy**: Complex verdicts made digestible through clear visual structure
3. **Bilingual Clarity**: Seamless ID/EN switching without layout shifts
4. **Evidence Prominence**: Source citations and archival links are heroes, not footnotes

---

## Color Palette

### Light Mode
- **Primary**: 214 84% 45% (Trust Blue - governmental, authoritative)
- **Surface**: 0 0% 98% (Clean white backgrounds)
- **On-Surface**: 220 13% 18% (Near-black for maximum readability)
- **Success (True)**: 145 63% 42% (Verified green)
- **Warning (Misleading)**: 38 92% 50% (Caution amber)
- **Error (Hoax/Disinfo)**: 0 72% 51% (Critical red)
- **Neutral (Unverified)**: 220 9% 46% (Subdued gray)
- **Surface Variant**: 220 14% 96% (Cards, elevated surfaces)
- **Outline**: 220 13% 87% (Dividers, borders)

### Dark Mode
- **Primary**: 214 100% 70% (Lighter blue for contrast)
- **Surface**: 220 13% 10% (Deep charcoal, not pure black)
- **On-Surface**: 0 0% 95% (Off-white text)
- **Success**: 145 50% 55% (Accessible green)
- **Warning**: 38 80% 60% (Readable amber)
- **Error**: 0 60% 60% (Softened red)
- **Neutral**: 220 8% 60% (Medium gray)
- **Surface Variant**: 220 13% 14% (Elevated cards)
- **Outline**: 220 13% 25% (Subtle dividers)

**IMPORTANT**: All form inputs, search bars, and text fields must maintain consistent dark mode styling with surface-variant backgrounds and outline borders.

---

## Typography

**Font Families** (via Google Fonts CDN):
- **Primary**: Inter (400, 500, 600, 700) - UI, body text, navigation
- **Monospace**: JetBrains Mono (400, 500) - URLs, hashes, technical data

**Type Scale**:
- **Display (Hero)**: text-4xl md:text-5xl, font-bold, tracking-tight
- **Headline**: text-2xl md:text-3xl, font-semibold
- **Title**: text-xl font-semibold
- **Body Large**: text-base leading-relaxed (verdicts, evidence)
- **Body**: text-sm leading-normal (descriptions, metadata)
- **Caption**: text-xs text-on-surface/70 (timestamps, auxiliary info)
- **Code/Technical**: font-mono text-sm (SHA-256 hashes, URLs)

---

## Layout System

**Spacing Primitives** (Tailwind units):
- **Component Spacing**: Use 4, 6, 8 units for consistent rhythm
  - `p-4`: Compact card padding
  - `p-6`: Standard section padding
  - `p-8`: Generous container padding
  - `gap-4`: Grid/flex gaps
  - `space-y-6`: Vertical section spacing
  - `space-y-8`: Major section breaks

**Container Widths**:
- Main content: `max-w-5xl mx-auto` (optimal reading width for verdicts)
- Dashboard/Admin: `max-w-7xl mx-auto` (data tables, analytics)
- Input forms: `max-w-2xl mx-auto` (focused, distraction-free)

**Grid Systems**:
- Evidence cards: `grid-cols-1 md:grid-cols-2 gap-4`
- Historical search results: `grid-cols-1 gap-3`
- Dashboard stats: `grid-cols-2 md:grid-cols-4 gap-4`

---

## Component Library

### A. Navigation & Header
- **Top Navigation**: Sticky, backdrop-blur-lg bg-surface/80, shadow-sm
- **Logo**: Text-based "VeriCheck Indonesia" with shield icon (trust symbol)
- **Language Toggle**: Pill switch (ID/EN) with flag icons
- **Search History**: Dropdown with recent claims, keyboard accessible

### B. Input Components

**One-Box Search Interface** (Hero Element):
- Large textarea with placeholder: "Paste URL, text, or drag image..."
- File drop zone with dashed border, hover state with primary color
- Action buttons row: "Check Fact" (primary), "View Examples" (text)
- Real-time validation: URL preview cards, character count for text
- OCR indicator: Camera icon with "Processing image..." state

**Form Inputs** (Consistent Dark Mode):
- Background: bg-surface-variant
- Border: border border-outline focus:border-primary
- Text: text-on-surface
- Placeholder: placeholder:text-on-surface/50

### C. Verdict Display (Critical Component)

**Verdict Card Structure**:
```
┌─────────────────────────────────────────┐
│ [LABEL BADGE]              [FIS: 72/100]│
│                                          │
│ Claim Summary (text-xl, bold)           │
│ Checked: [timestamp] • Sources: [count] │
│                                          │
│ ┌─ Rationale ───────────────────────┐   │
│ │ Body text with inline citations   │   │
│ └───────────────────────────────────┘   │
│                                          │
│ [View Evidence →] [Share] [Archive All] │
└─────────────────────────────────────────┘
```

**Label Badges** (rounded-full px-4 py-1.5):
- **True**: bg-success/10 text-success border border-success/20
- **Misleading**: bg-warning/10 text-warning border border-warning/20
- **Hoax**: bg-error/10 text-error border border-error/20
- **Disinformation**: bg-error text-on-error (filled, high severity)
- **Unverified**: bg-neutral/10 text-neutral border border-neutral/20

**Fact Integrity Score (FIS)**:
- Circular progress indicator: 0-39 (red), 40-69 (amber), 70-100 (green)
- Display: Large numeral with "/100" suffix
- Tooltip on hover: Breakdown of 5 scoring factors

### D. Evidence Components

**Source Citation Card**:
- Publisher name (font-semibold) with Tier badge (T0/T1/T2/T3)
- Quoted passage in blockquote with quotation marks
- Publish date + Archive link (Wayback) + Hash (first 8 chars, expandable)
- Stance indicator: checkmark (entail), X (contradict), ? (unknown)

**Historical Match Indicator**:
- Banner at top: "Similar claim checked 47 times • Last verified 2 days ago"
- Timeline visualization showing verdict consistency over time
- Link to historical search: "View all related claims →"

### E. Dashboard & Analytics

**Stat Cards** (for admin/trends):
- Metric number (text-3xl font-bold)
- Label + change indicator (↑ 12% from last week)
- Mini sparkline graph for trends

**Hoax Pattern Table**:
- Sortable columns: Claim, Category, Frequency, Last Seen
- Color-coded severity: High (red), Medium (amber), Low (gray)
- Geographic heat map for distribution

### F. Interactive Elements

**Buttons**:
- Primary: bg-primary text-on-primary hover:bg-primary/90 (for "Check Fact")
- Secondary: bg-surface-variant text-on-surface hover:bg-surface-variant/80
- Text: text-primary hover:underline (for "View Examples")
- Icon buttons: p-2 rounded-lg hover:bg-surface-variant

**Loading States**:
- Skeleton screens for verdict cards (shimmer animation)
- Progress stepper: "Analyzing → Searching → Verifying → Complete"
- Estimated time remaining indicator

---

## Accessibility & Localization

- **WCAG AAA contrast ratios** for all text (7:1 for body, 4.5:1 for large text)
- **Keyboard navigation**: Tab order follows logical flow, Esc to close modals
- **Screen reader**: ARIA labels for all interactive elements, status announcements
- **Bilingual**: Language toggle preserves scroll position, no layout shift between ID/EN
- **RTL Ready**: Prepare for Arabic/Urdu support in Phase 2

---

## Images & Visual Assets

**Icons** (Heroicons via CDN):
- Shield (logo, trust indicator)
- MagnifyingGlass (search)
- DocumentCheck (verified)
- ExclamationTriangle (warning)
- XCircle (hoax)
- Clock (unverified)
- Archive (Wayback links)
- Globe (sources)

**Illustrations** (Use sparingly):
- Empty state: Illustration of magnifying glass over document (when no searches yet)
- Error state: Friendly "We couldn't verify this" illustration
- Success confirmation: Checkmark badge animation

**NO hero images** - This is a utility app, not a marketing page. Focus visual hierarchy on the input box and verdict results.

---

## Animations (Minimal, Purposeful)

- **Verdict reveal**: Fade-in + slide-up (300ms ease-out) when results load
- **FIS counter**: Animated count-up to final score (1000ms)
- **Historical match**: Subtle pulse on match indicator
- **Skeleton loaders**: Gentle shimmer (no aggressive flashing)
- **NO decorative animations**: Every motion must serve functional feedback

---

## Special Considerations

**Trust Indicators**:
- Display "Archived on [date]" with Wayback logo for evidence permanence
- Show SHA-256 hash (first 8 chars) with copy button for verification
- Tier badges (T0/T1/T2/T3) with tooltip explaining source authority

**Mobile Optimization**:
- Sticky verdict summary at bottom on mobile (quick glance)
- Collapsible evidence sections (accordion pattern)
- Swipeable citation cards for easy browsing

**Performance**:
- Lazy load evidence cards (only visible viewport)
- Virtualized scrolling for historical search (1000+ results)
- Optimistic UI: Show "Checking..." state immediately, stream results

This design system balances authoritative credibility with modern usability, ensuring users trust the platform while easily understanding complex fact-check verdicts.