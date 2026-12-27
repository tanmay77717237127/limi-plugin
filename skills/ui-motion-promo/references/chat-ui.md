# Cloning a chat app's UI (Claude-style, light)

Measured from screenshots of Claude's light reply view and built at full size on a 1920x1080 canvas (column 1260px wide, left edge at 330). Change the brand pieces (logo, product name) to the product the video is for; keep the layout so it reads as the real app.

## Colours

| Role | Value |
|---|---|
| Page | `#F8F8F6` |
| Composer and steps box | `#FFFFFF` |
| Borders | `#DEDDD7`, dividers `#E8E7E2` |
| Text | `#121212` |
| Secondary text | `#7C7B75` |
| User bubble | `#EEEDE8` |
| Result panel | `#F1F0EB` |
| Send button | clay `#CD6F47` |
| Stop button | `#121212` with a white 16px rounded square |

## Type

- Interface: Inter 27px; user bubble 28px.
- Assistant reply: a serif. Claude uses Tiempos, with Source Serif as its own fallback; Source Serif 4 at 30px on a 44px line is the closest free match. Paragraph gap 22px.
- Section title ("Generations"): 27px, weight 500.

## Layout, top to bottom

| Piece | Details |
|---|---|
| Attached image (user) | 300px square, radius 20, right-aligned above the bubble |
| User bubble | radius 22, padding 20x28, right-aligned, 14px under the image |
| "Using {app} ⌄" | secondary text, shimmering while it runs, "Used {app}" after |
| Steps box | white, 1.5px border, radius 22, rows 66px, divider between rows. Each row: grey action then dark name, a chevron when it opens. First row is a plain-language summary |
| Tool result header | the app's real logo 28px, "{app} {tool_name}" in grey, a `</>` icon at the right |
| Result title | 40px under the header |
| Result panel | radius 24, padding 20, 18px gaps, tiles 296px square, radius 14 |
| Reply | 40px under the panel, full column width |
| Action row | 36px under the reply: copy, read aloud, thumbs up, thumbs down, retry at 24px with 24px gaps, then "Just now" |
| Composer | 190px tall, radius 30, padding 28x26; "+" at left; mic and the send/stop slot (52px, radius 14) at right. Docked 48px above the bottom |

## Behaviour

- Placeholder "Type / for skills" before typing, "Reply…" after sending.
- Attachment row opens inside the composer (a 120px thumbnail, radius 14) as a photo is dropped in, and closes on send.
- The thread scrolls up as the reply grows, with a soft fade under the docked composer.
