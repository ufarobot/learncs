# learncs.ru Component Registry

This registry prevents "CSS zoo" drift. A component is a reusable visual role with one default appearance. A new variant is allowed only when it is named here and has a documented reason.

## Rule

- Do not use one class for two visual roles.
- Do not change a component on one page with page-specific selectors unless the variant is registered here first.
- If a requested page-level change would make a shared component look different, either update the shared component everywhere or create a named variant.
- Components used on the homepage or apply page must keep the approved styling from `assets/styles.css`.
- Landing blocks are selected by layout template, not by content topic. Do not create `teacher-*`, `camp-*`, `student-*`, or course-name CSS families for ordinary landing content.
- Responsive behavior is part of a component. Every template and variant must define a usable mobile layout, not only a desktop composition.
- Prefer the mobile patterns already tested on the homepage before adding new component behavior.

## Layout Templates

Landing pages are assembled from `blocks[]` in Markdown frontmatter. `template` names describe composition only.

Approved templates:

- `hero-split` — first-screen headline, lead, actions, optional media, and short fact cards.
- `split-media` — media on one side, copy on the other, optional detail cards and proof line.
- `card-grid` — repeated cards with text or lists.
- `media-stack` — copy plus one or more images/screenshots, optional support cards and metrics.
- `image-showcase` — heading, optional text, plus one large centered image or screenshot.
- `two-column-list` — two or more list panels in a responsive grid.
- `centered-summary` — compact centered statement, price, terms, or key condition.
- `logo-grid` — centered grid of partner, result, or institution logos without card frames.
- `faq-accordion` — question and answer list.
- `curriculum-accordion` — long course-program accordion with optional module media and structured topic lists.
- `cta-panel` — closing action panel.

`cta-panel` may render either one primary action link or a compact order form when the conversion needs to happen on the page. The form can include a required group of contact-method checkboxes in two columns. Use the existing field colours and focus treatment, and allow multiple answers. The form variant keeps the same soft panel surface, uses standard primary button styling, stacks fields on mobile, may include quiet direct-contact links, and posts to an external endpoint without adding a page-specific visual family.

`curriculum-accordion` is for long expandable content where each item can include an image plus paragraphs, topic headings, and lists. It uses the shared section intro, neutral divider rows, native `details` controls, and collapses to a single-column panel on mobile so images and copy never create horizontal overflow.

Allowed template controls:

- `surface`: `white` or `muted`.
- `columns`: `1`, `2`, `3`, or `4` where the template supports grids; `cardStyle: media` with `columns: 1` renders repeated media rows.
- `cardStyle`: `plain`, `module`, or `media`; use `module` for compact scan cards with one key fact, and `media` for image-led cards where the image is part of the content argument.
- `captionPlacement`: caption layout for image-led cards where the text is tied to the screenshot/photo, not a separate text column.
- `captionPlacement: below-media` places title and text together under the image.
- `captionPlacement: title-above-media` places the card title above a large image and keeps a muted caption below it; use for detailed screenshots that need most of the container width.
- `wideLast`: boolean for grid layouts that need the final card to span the row.
- `spacing`: `connected` for neighboring sections that form one narrative group and need the same compact distance between blocks.
- `mediaPlacement`: `left` or `right` for `split-media` when the same layout needs the media on a specific side.
- `size`: `normal`, `large`, or `wide` for `image-showcase`; use `wide` only for detailed screenshots that need the full container width.
- `align: center` for `image-showcase` when the section is primarily a centered visual proof or gallery.

New templates are allowed only for a new layout composition. New subject matter should use an existing template.

Temporary experiments should not create new templates, variants, or page-specific CSS families. Promote an experiment into this registry only when the user explicitly fixes it for production.

Responsive expectations:

- grids collapse before cards or text columns become too narrow;
- `split-media` blocks collapse to one column on mobile, with content using the available page width;
- headings and body copy must not break into word-per-line columns;
- images keep explicit max-widths and must not grow just because a layout column grows;
- mobile behavior should follow the proven homepage patterns unless a named variant documents another behavior.

## Hero Context

### `pretitle`

Use for quiet text above a hero headline.

Default:

- `color: var(--pretitle)`
- no background
- no border
- no padding
- no pill styling

Use in:

- homepage hero;
- future product/course hero sections where the line is descriptive, not a category chip.

Do not use:

- as a filled chip;
- with beige fill or border.

## Actions

### `button-primary`

Use for the primary conversion action. It must stay learncs blue.

### `button-secondary` / `button-quiet`

Use for secondary navigation or lower-emphasis actions. They must not compete with the primary CTA.

### `button-accent`

Use for one time-sensitive secondary action that needs a soft visual cue without competing with the primary blue CTA. It follows `button-secondary` sizing, text color, weight, and border behavior, with only the default surface changed to `--accent-soft`.

### `footer-cta`

Use for one context-backed footer action, such as subscribing to a related external channel. It must include a short title explaining the action before the button, use the standard `button-primary` styling for the action itself, and keep legal/navigation links visually quiet.

## Media

### `hero-visual`

Use for the hero student illustration/media object.

Default:

- transparent background;
- no border;
- no rectangular crop;
- image uses `width: auto`, `height: auto`, `max-width`, `max-height: none`, `object-fit: contain`.

All media templates must define a max-width for images. Images must not depend on `width: 100%` alone, because a wider layout column can otherwise upscale a photo.

### `logo-grid`

Use when a section consists primarily of several external logos: universities, partners, platforms, or result markers.

Default:

- centered section intro;
- three columns on desktop and one column on mobile;
- no cards, borders, shadows, or tinted surfaces around individual logos;
- each image has an explicit max-width and max-height and uses `object-fit: contain`;
- logos keep their original colors and proportions.

Do not use:

- for ordinary text cards;
- as a decorative logo cloud without a concrete content claim;
- with recolored logos unless the source brand system provides that version.

## Cards

Cards are for repeated items or genuinely framed tools. Page sections should not become nested card stacks.

Approved card roles:

- summary card;
- content card;
- module card;
- support card;
- payment card;
- FAQ item.

### `hero-facts-card`

Use for the homepage hero fact strip when the facts combine product value and practical conditions and need more scanning space than an unframed strip.

Allowed pages:

- homepage.

Default:

- three separate cards on desktop;
- one column on mobile;
- `background: var(--surface)`;
- `border: 1px solid rgba(17, 17, 17, 0.06)`;
- `box-shadow: var(--shadow-soft)`;
- no image;
- headings use `--ink`, body text uses `--muted`.
- one short practical condition can use the shared `.text-accent-practical` role when it must read as emphasis, not as a link.

New card variants must define:

- role;
- allowed pages;
- surface token;
- border behavior;
- shadow behavior;
- image behavior;
- desktop, tablet, and mobile behavior;
- contrast requirements.

### `module-card`

Use for compact factual cards in a `card-grid` where each card carries one practical answer: schedule, format, price, curriculum module, or similar.

Default:

- white surface;
- subtle neutral border;
- `--shadow-soft` for separation on white backgrounds;
- optional `subtitle` can carry one key fact such as duration or price;
- optional `.text-accent-practical` can emphasize a short practical condition.

## Utility Page Patterns

### `navigator-hub`

Use only for `/navigator/`, where the page is an editorial directory rather than a course landing page.

Architecture:

- `/navigator/` may be built as a separate MkDocs subsite on the same domain;
- source material text remains in `src/content/materials`, and generated MkDocs material pages should not be edited by hand;
- `public/navigator` is generated only so Astro dev preview can serve the same MkDocs navigator locally;
- shared MkDocs UI files may be copied from `git-cs-book` during the build, but only one-way from textbook to navigator;
- navigator work must not write to `git-cs-book`, and navigator-specific overrides must stay in `navigator-docs/docs/stylesheets/navigator.css`.

Default:

- no sales CTA in the header or footer;
- first screen explains that this is a material navigator, not course enrollment;
- default presentation is a clean document-style index: local material links grouped under quiet section labels, with a short "Главное" block, topic blocks, and a topic-grouped channel archive when many imported posts exist;
- keep navigator lists link-first: no source labels, reading time, descriptions, pretitle clutter, redundant section explanations, card grids, sidebars, numbered cards, date-heavy blog listings, oversized hero type, or route panels;
- when channel posts clearly form a sequence, the topic sections should link to a local series page rather than several separate posts;
- links in the navigator should primarily point to local `/materials/` pages;
- external Telegram/Habr post links should not be visible primary actions in the navigator;
- a more visual variant may use a featured article, start list, route cards, a map preview, article cards, and resource rows only when explicitly chosen again;
- illustrations must help explain the material: use images from the source article/post, diagrams, screenshots, maps, or technical visuals; do not generate realistic people for navigator or material covers;
- responsive behavior collapses all multi-column layouts to one readable column on mobile.

Do not use:

- on the homepage;
- as a replacement for course landing blocks;
- with a subscription or lead-form closing CTA unless explicitly requested for this page.

### `article-page`

Use for local editorial pages under `/materials/` and practical guides under `/software/`.

Default:

- no sales CTA in the header or footer;
- title, description, date, reading time, and source label appear before the article body;
- external Habr/Telegram/podcast links are treated as sources, not the primary reading path;
- material cover images should come from the corresponding source material or be a useful diagram, screenshot, map, or technical visual; omit the cover when no relevant source image exists;
- do not use generated realistic people for material covers;
- prose uses the shared typography scale and collapses to one column on mobile.

Practical guides reuse the same article layout through `GuideLayout.astro`.
Shared technical prose rules in `assets/article.css` support numbered steps,
code examples and source tables. Tables and code scroll within the document
when needed; screenshots keep their natural proportions and link to the full
image. Guide pages use a compact description, a return link and no sales CTA.
Generated code examples keep Astro's `github-dark` syntax palette inside
`pre.astro-code.github-dark`; those colours are not page-level design tokens.

### `site-nav`: student resources

The homepage groups learning resources under the single `Ученикам` entry;
its existing school ranking and enquiry actions stay separate. Student pages,
games, and installation guides share `studentNav`: Ученикам, Мои курсы,
Учебник, Игры, Установка. Installation opens the software group inside the
student hub, which includes Java/IDEA, C++/CLion, Python/PyCharm, and Karel. Mark the exact
current page with `aria-current="page"`; a guide within installation uses
`aria-current="location"`. Use the existing header and menu behavior, without
an additional fixed navigation bar. Internal links stay in the current tab.
The standalone game catalogue mirrors these labels and destinations.

### `resource-links`

Use for compact utility pages where the primary job is to collect external and internal links, such as `/students/`.

Default:

- compact page heading with one explanatory line;
- related links are grouped into three columns on desktop, one column at the existing narrow breakpoint;
- use clear section headings and quiet top dividers;
- blue is used only for functional links;
- helper text stays muted and short;
- no nested cards, decorative media, or conversion panel by default;
- on mobile the layout remains one readable column with normal page gutters.

### `data-ranking`

Use for public rankings where the primary job is to search, filter, and compare a static dataset.

Default:

- compact factual heading and an unframed summary strip;
- one restrained data visualization may precede the table when it helps compare the leading results;
- segmented controls switch between related datasets;
- search and filters stay directly above the results;
- the desktop view uses one framed table without nested cards or shadows;
- on mobile each table row becomes a compact labeled grid with no horizontal page overflow;
- blue is reserved for active controls and links;
- the complete dataset is built into the page and does not require third-party services at runtime.

### `catalog-page`

The approved standalone game catalogue at `/game/` reuses LearnCS typography,
white page background, blue controls, and image-led cards. Its class and topic
filters, screenshot galleries, and image dialog stay inside `.catalog-page`;
JavaScript has its own scope. Images preserve their intrinsic proportions and
use a responsive maximum. Data is embedded, screenshots load from Steam CDN.
Publish the supplied document through `public/game/index.html` without a sales
CTA or course schema. Link to it from `/students/`, not from the homepage.

## Variants

No visual variant is implicit. To create one:

1. Add it to this registry.
2. Add CSS with a named modifier class.
3. Add or update the homepage/apply example when it affects visible composition.
4. Add or update `tools/check-design.py` when the rule can be checked automatically.
