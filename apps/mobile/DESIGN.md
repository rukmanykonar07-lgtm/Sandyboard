---
name: Sandyboard Admin
description: A calm, course-indexed operations workspace for a coaching centre.
world: "seed:ac159c28cbae5f17"
colors:
  navy: "#091426"
  heading-ink: "#0B1C30"
  body-ink: "#24344D"
  secondary-ink: "#34445C"
  muted-ink: "#52627A"
  paper: "#FFFFFF"
  canvas: "#F2F6FB"
  rule: "#C5D3E5"
  teal: "#214BD8"
  teal-wash: "#EFF4FF"
  green: "#24664F"
  green-wash: "#E4F0EA"
  amber: "#815712"
  amber-wash: "#FAF0DA"
  rose: "#A5473E"
  rose-wash: "#F8E9E6"
  sidebar-active: "#214BD8"
typography:
  display:
    fontFamily: "PlusJakartaSans_700Bold"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.24
    letterSpacing: "-0.7px"
  title:
    fontFamily: "PlusJakartaSans_700Bold"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "PlusJakartaSans_400Regular"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter"
    fontSize: "11px"
    fontWeight: 700
    letterSpacing: "0.4px"
rounded:
  xs: "6px"
  sm: "8px"
  md: "10px"
  lg: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "14px"
  xl: "16px"
  panel: "18px"
  page: "24px"
components:
  action-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    height: "46px"
    padding: "0 15px"
  filter-control:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "0 10px"
  panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.heading-ink}"
    rounded: "{rounded.lg}"
    padding: "18px"
  sidebar-item-active:
    backgroundColor: "{colors.sidebar-active}"
    textColor: "{colors.paper}"
    rounded: "{rounded.lg}"
    height: "46px"
    padding: "0 12px"
---

# Design System: Sandyboard Admin

## Overview

**Creative North Star: "The Centre Course Index"**

The Centre Course Index makes daily school operations feel orderly and legible. A deep ink-blue rail anchors the workspace, cool paper holds the records, and teal marks the course structure and active navigation. The visual language favors compact, ruled groups and clear hierarchy over decorative dashboard chrome.

The same standard → batch → subject structure carries across the overview and detail sections. On wide screens, the course index and attention list sit side by side; on narrow screens, information stacks and the five-item primary navigation stays at the bottom. The preview banner is part of the interface's trust language: all displayed figures and actions are synthetic development examples, not live centre records. The desktop rail reserves its expanded width while opening so it never covers page content.

**Key Characteristics:**
- Ink-blue navigation with a teal active state
- Cool paper surfaces grouped by fine rules and restrained corners
- Compact operational typography with clear status colors
- One consistent course hierarchy across sections

## Colors

The palette pairs inky blue with cool, pale green-gray paper; teal identifies the course index, while muted amber, green, and rose distinguish operational states.

### Primary
- **Centre Navy** (`{colors.navy}`): Persistent desktop navigation, primary actions, and key labels that need strong emphasis.
- **Index Teal** (`{colors.teal}`): Active navigation, course progress, and confirmed index marks.

### Neutral
- **Cool Canvas** (`{colors.canvas}`): The page background around records.
- **Paper White** (`{colors.paper}`): Panels, controls, and rows that need a clean reading surface.
- **Heading Ink** (`{colors.heading-ink}`): Page and panel headings and the strongest record text.
- **Body Ink** (`{colors.body-ink}`): Secondary values, dates, and content labels.
- **Muted Blue Gray** (`{colors.muted-ink}`): Explanatory copy and metadata.
- **Quiet Rule** (`{colors.rule}`): Panel outlines and row dividers.

### Named Rules
**The Status Tint Rule.** Pair amber, green, and rose text with their corresponding pale wash; do not use a status hue alone to communicate state.

## Typography

**Display Font:** Plus Jakarta Sans (React Native family `PlusJakartaSans_700Bold`)  
**Body Font:** Inter (supporting admin copy also uses `PlusJakartaSans_400Regular`)

**Character:** Inter stays crisp and compact at operational density. Heavy weights distinguish page and panel hierarchy; regular and semibold text keep supporting details readable.

### Hierarchy
- **Display** (700, 34px, 42px line height): Current page heading.
- **Headline** (800, 25px, 32px line height): Main metric values.
- **Title** (700, 19px): Panel headings.
- **Body** (400–700, 14–15px, 21–22px line height): Instructions, names, and supporting descriptions.
- **Label** (700–800, 11–12px): Compact field labels, status captions, and navigation labels.

## Layout

At widths of 1020px and above, use a 252px left navigation rail and a centered content column capped at 1480px. The collapsed rail uses 68px and the content inset follows its expanded or collapsed width, avoiding overlap. Wide content uses 32px horizontal and 28px top padding, with 26px between major groups. Below 1020px, remove the rail, use a 60px mobile header, 18px page gutters, and a 64px bottom navigation; the page content stacks and wraps instead of forcing wide tables. Keep the standard and batch scope controls beside the page heading when space allows and place them as full-width paired controls on smaller screens.

Use 14–18px internal panel padding, 15–16px between neighboring groups, and thin horizontal rules to organize dense index rows. The course index may use columns on wide screens; on mobile, show batch details as compact wrapped metadata. Preserve the scope and sample-data notice while navigating between sections.

## Elevation & Depth

Depth is mostly tonal and structural: pale page canvas surrounds white panels, selected rows gain a quiet teal wash, and thin gray-green borders define containers. Avoid routine card shadows. The scope dropdown is the exception; it lifts above nearby content with a restrained blue-gray shadow (0px 5px 12px, 14% opacity).

## Shapes

Use softly squared corners, generally 4–7px, on panels, inputs, navigation items, and status chips. Separate rows with one-pixel rules instead of rounding every item into a pill. Small icon marks and avatars may use the same compact corners; reserve a fuller capsule only for decision badges.

## Components

### Buttons
- **Character:** Familiar, quiet controls with strong color reserved for the primary action.
- **Primary:** Centre Navy background, white 13px bold label, 46px minimum height, 15px horizontal padding, 6px corners.
- **Filter controls:** White background, one-pixel cool rule, 48px minimum height, 10px horizontal padding, 6px corners; keep the field caption and selected scope visible together.
- **Secondary actions:** Use pale teal/green or pale rose fills with matching text for neutral, approve, and reject actions. Keep labels explicit.
- **Pressed:** Metric cards shift to a pale teal wash; do not depend on a hover-only cue for touch interactions.

### Chips
- **Style:** Status and count chips use compact padding, 4px corners, and a pale semantic wash with matching dark text.
- **State:** Selected grade and day chips invert to Centre Navy with white text; unselected controls remain white with a cool outline.

### Cards / Containers
- **Corner Style:** 7px on panels and metric groups.
- **Background:** Paper White on the cool canvas.
- **Shadow Strategy:** Flat at rest, with a one-pixel rule; see Elevation & Depth for the dropdown exception.
- **Border:** Quiet Rule around standalone panels and across row boundaries.
- **Internal Padding:** 18px for general panels and 14px for compact metric cards.

### Inputs / Fields
- **Style:** White field, one-pixel blue-green outline, 5px corners, 14px Inter text, and 10–12px horizontal padding.
- **Focus:** Keep focus visible and maintain the field outline; all controls must retain a clear keyboard-focus treatment when implemented on web.

### Navigation
- **Desktop:** 252px Centre Navy rail, 46px rows, 5px vertical gaps, 7px row corners, pale text, and a solid teal active row.
- **Mobile:** Keep the primary five destinations in a 64px navy bottom bar; the active item uses a teal tile. The menu exposes the full section list.

### Course Index
Group batches beneath their standard with a pale, ruled standard header. Wide rows align subject, attendance, diary, and progress values; narrow rows retain the same hierarchy and wrap those values below the batch name. Teal progress and paired status colors make exceptions scannable without replacing the labels.

## Do's and Don'ts

### Do:
- **Do** keep standard and batch scope visible beside the current section heading.
- **Do** group records by standard, then batch, then subject or person.
- **Do** use thin rules and tonal surfaces to distinguish groups before adding shadows.
- **Do** keep the development preview label and the synthetic-data disclosure visible on every preview section.
- **Do** keep overview information operational and avoid detailed learner/guardian records there.

### Don't:
- **Don't** imply sample figures, approvals, reminders, payments, or announcements are live or have been sent.
- **Don't** use a different dashboard hierarchy for each section; retain the centre course index.
- **Don't** rely on color alone for attendance, diary, fee, or request status.
- **Don't** compress the mobile course index into a horizontally scrolling table.

## Student reports and remarks

The Students workspace keeps reports and teacher remarks as separate tabs so academic scores are not mixed with classroom notes. Reports lead with a scoped subject-average summary, then list individual assessment records. Remarks lead with the learner and note context, and can be ordered newest-first or grouped by learners with the most notes. Both views share period filters and student search. Keep Inter for all admin copy through `AppText`, navy for structure, teal for reports, amber for remarks and caution, green for positive outcomes, and rose for absences or errors. The summary strip is a single divided surface rather than a row of competing metric cards. Assessment and remark rows may fade in with a short stagger; the motion must stop for reduced-motion users.
