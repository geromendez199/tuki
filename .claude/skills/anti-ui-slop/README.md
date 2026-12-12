# Anti UI Slop

An agent skill that keeps AI-generated UI from defaulting to templated, over-labeled "AI slop." It enforces project design tokens and blocks common generic patterns (gradient orbs, reflexive 3-card grids, unnecessary micro-labels, default Inter/shadcn look, and so on).

Works with [Cursor](https://cursor.com), [Claude Code](https://claude.ai/code), [Codex](https://openai.com/codex), and other agents supported by the [skills](https://skills.sh) CLI.

## Install

### With `npx skills` (recommended)

Install into the **current project** (shared with the team via git):

```bash
npx skills add minagishl/anti-ui-slop
```

Install **globally** (available across all projects on this machine):

```bash
npx skills add minagishl/anti-ui-slop -g
```

Target a specific agent (skip the interactive picker):

```bash
# Cursor
npx skills add minagishl/anti-ui-slop -a cursor -y

# Claude Code
npx skills add minagishl/anti-ui-slop -a claude-code -y

# Multiple agents
npx skills add minagishl/anti-ui-slop -a cursor -a claude-code -y
```

Useful follow-ups:

```bash
# Confirm it's installed
npx skills ls -a cursor

# Update to the latest version
npx skills update anti-ui-slop

# Remove
npx skills remove anti-ui-slop
```

### Manual install

Copy or clone this repo into your agent's skills directory:

| Scope   | Cursor                           | Claude Code                      |
| ------- | -------------------------------- | -------------------------------- |
| Project | `.cursor/skills/anti-ui-slop/`   | `.claude/skills/anti-ui-slop/`   |
| Global  | `~/.cursor/skills/anti-ui-slop/` | `~/.claude/skills/anti-ui-slop/` |

The folder must contain `SKILL.md` at its root (and optionally `references/`).

## After install

1. Copy `references/design-tokens.md` into the project (or fill it in place) and set real color, typography, spacing, and reference-direction values.
2. Do not generate UI while tokens are still blank — settle them with the user (or extract them from existing code / Figma) first.
3. The skill triggers automatically when generating or reviewing UI. You can also invoke it explicitly (e.g. `/anti-ui-slop` in Cursor Agent chat).

## What it does

When UI work is in scope, the agent should:

1. Read `references/design-tokens.md` and lock tokens before implementing
2. Skim `references/patterns-to-avoid.md` so banned patterns stay top of mind
3. Prefer a concrete design reference (Linear, Vercel, Stripe, …) over vague "make it nice"
4. Self-review against the pre-delivery checklist before shipping output

## Structure

```
anti-ui-slop/
├── SKILL.md                     # Trigger conditions and workflow
├── LICENSE
└── references/
    ├── patterns-to-avoid.md     # Banned layout / color / label patterns
    └── design-tokens.md         # Per-project token template
```

## License

[MIT](./LICENSE)
