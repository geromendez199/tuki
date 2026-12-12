# Patterns to avoid

Recurring "looks fine but has no personality" patterns in AI-generated UI. Don't use these without a specific reason.

## Layout

- **Templated full-page structure**: hero → 3-card feature grid → logo strip → pricing → FAQ → footer, shipped as-is
- **Reflexive 3-column cards**: laying out exactly three cards side by side regardless of how many items there actually are or how important each is
- **All-centered composition**: centering the heading, CTA, and body copy by default, producing an unvaried layout
- **Bento grids**: filling the page with variable-sized grid cells without regard to how the content actually relates
- **"1 · 2 · 3" numbered step rows**: arranging steps for visual rhythm rather than for what the steps actually mean

## Decoration and color

- **Purple/blue gradient orbs**: blurred gradient circles floating behind the hero
- **Overused glassmorphism**: applying translucency + blur to every card
- **Neon-on-dark**: defaulting to permanent dark mode with glowing cyan/violet borders
- **Unmotivated shadow-lg**: applying heavy shadows to every element with no hierarchy intent
- **Overly smooth 3D blobs/illustrations**: plastic-looking abstract 3D illustrations used purely as decoration

## Labels and text

- **Number + small label + gradient card**: the templated stat-card pattern of a big number with a faint gray micro-label underneath. Omit the label if context already conveys the meaning
- **All-caps section labels**: overusing decorative uppercase labels like "FEATURES"
- **Meaningless 3-word captions**: putting abstract words like "Fast," "Secure," "Simple" under icons with no further content
- **Self-reassuring labels added by the AI**: annotations that exist for the developer's peace of mind rather than the user's benefit

## Typography and fonts

- **Defaulting to Inter/Poppins/Space Grotesk/Geist**: picking these as the default when the project's tokens don't specify them
- **Decorative serif-italic accents**: mixing in one italic serif word on an otherwise sans-serif page for no reason
- **Decorative monospace**: using a monospace font purely for "hacker vibes"

## How to use this

Before implementing new UI, or when reviewing existing UI, check it against this list. If something matches, briefly explain to the user why the pattern should be avoided and propose an alternative.
