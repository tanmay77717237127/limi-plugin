# Limi marketing skills for Claude Code, Cursor and Codex

<p align="center">
  <img src="assets/logo.png" alt="Limi logo" width="128" height="128">
</p>

Use [Limi](https://trylimi.com) to research competitor ads, find creators and plan your next shoot. Start with examples you already have, or use treg through Limi when your workspace has access.

## How do I turn competitor ads into a brief?

Install the Meta Ad Library research skill:

```bash
npx skills add tanmay77717237127/limi-plugin --skill meta-ad-research
```

Try this fictional example in your coding agent. It needs no Limi account or paid lookup:

> Use meta-ad-research. We want barbers to sign up for a trial of our scheduling app. It lets customers book a cancelled slot. Ad A opens on an empty appointment book and ends with a free trial. Ad B opens on a phone alert and ends with a demo. Use only these notes. Give me two openings for the same ad. Spend $0.

**One possible answer:** Open A on a barber turning an empty chair towards the door. Open B on a customer tapping “Book” for the newly available time. Cut both to the same booking confirmation. Keep the offer and audience fixed. Compare completed signups per landing page visit.

[See the full example, including the evidence and missing data](examples/marketing-research.md).

This repository is both a **Cursor plugin** (the Limi MCP server plus Limi's agent skills) and a **skills.sh skill repo** (the same skills under `skills/`).

Limi is published by Plaitr Technology LLC.

## What you get

- **Photos:** product shots, model and fashion photos, catalog sets, campaign and social images.
- **Videos:** short clips from a photo or a description, walkthrough films, UI motion promos.
- **Ads:** commercial ads for your product.
- **Websites:** multi-page sites for your brand, built from your saved products, shots and videos.
- **All top image, video and audio models** in one place, with 0% API markup.

## Pricing

- Connecting is free. Each shot uses your Limi balance, and you see the price before each shot.
- Pay as you go from $5.
- 0% API markup.
- Failed shots are free.
- Credits never expire.

## MCP server

The server is remote: `https://trylimi.com/mcp` (Streamable HTTP, OAuth). There is no API key to paste. Your client opens a browser so you can sign in to your Limi account the first time you use it.

```json
{
  "mcpServers": {
    "limi": {
      "type": "http",
      "url": "https://trylimi.com/mcp"
    }
  }
}
```

Setup steps for Cursor: [trylimi.com/mcp/cursor](https://trylimi.com/mcp/cursor). REST API docs: [trylimi.com/docs/api](https://trylimi.com/docs/api). Limi is listed in the Official MCP Registry as `com.trylimi/limi`.

## Skills

| Skill | What it does |
| --- | --- |
| [`meta-ad-research`](skills/meta-ad-research/SKILL.md) | Compares public Facebook and Instagram ads and writes an original brief with two openings to test. |
| [`creator-shortlist`](skills/creator-shortlist/SKILL.md) | Finds Instagram, TikTok or YouTube creators and shows which posts support each recommendation. |
| [`catalog-studio`](skills/catalog-studio/SKILL.md) | Shoots the standard catalog set for a product, in one house style, across clothing, Indian wear, shoes, bags, luggage and jewellery. |
| [`real-estate-walkthrough`](skills/real-estate-walkthrough/SKILL.md) | Turns a floor plan into a photorealistic walkthrough film, with every room at its real size and place. |
| [`frontend-design`](skills/frontend-design/SKILL.md) | Builds and publishes a multi-page website for a brand from its own saved products, shots and videos. |
| [`animation-reel`](skills/animation-reel/SKILL.md) | Turns a true story or your own idea into a finished cartoon short, with characters, voice, sound and captions. Runs in coding agents (needs Node 20+, ffmpeg, Python 3 and Chrome). |
| [`3d-explainer-video`](skills/3d-explainer-video/SKILL.md) | Answers a "what happens if" question with a one minute 3D cartoon, with a narrator and captions, and shows the full price first. Runs in coding agents (needs ffmpeg and Python 3.10 to 3.14). Pictures and clips come from Limi, VidLab or your own files. Shared with permission from its maker, under [its own license](skills/3d-explainer-video/LICENSE). |
| [`hand-drawn-animation`](skills/hand-drawn-animation/SKILL.md) | Makes a 9 to 15 second hand-drawn 2D cartoon with one odd character, and shows the price first. Draws with Limi; joining the clips needs Node 18+ and ffmpeg. |
| [`psychology-animation`](skills/psychology-animation/SKILL.md) | Turns one real idea about how people behave into a dark little animated story with a calm voice. Runs in coding agents (needs Node 20+, ffmpeg and Python 3.10 to 3.14). |
| [`ui-motion-promo`](skills/ui-motion-promo/SKILL.md) | Builds polished product-UI launch videos in code with Remotion. Runs in coding agents only (needs Node 18+, ffmpeg and Python 3 with numpy). |

The two research skills ship here on GitHub. [Limi's own skill library](https://trylimi.com/skills) has a separate catalog. `catalog-studio`, `real-estate-walkthrough`, `hand-drawn-animation` and `frontend-design` call Limi tools, so connect the Limi MCP server first. `ui-motion-promo`, `animation-reel` and `psychology-animation` render locally and do not need Limi; connect it to have `animation-reel` make a voice or music.

### How do I find creators for a campaign?

```bash
npx skills add tanmay77717237127/limi-plugin --skill creator-shortlist
```

> Find creators who teach independent barbers how to run a shop. Start with Instagram in India. Show me one relevant post per creator. Flag unknown audience locations. Show me the search plan before using credits. Don’t contact anyone.

### What does installing a skill give my app?

The CLI installs instructions. For live searches, [connect Limi](https://trylimi.com/mcp) and check that your workspace offers the relevant treg search. Research calls may cost credits. A Limi API key alone does not enable these searches. For the approved brief, developers can [estimate the cost of a photo or video](https://trylimi.com/docs/api/reference) before ordering it.

### Install the skills with the skills CLI

```bash
npx skills add tanmay77717237127/limi-plugin
```

To install one skill:

```bash
npx skills add tanmay77717237127/limi-plugin --skill catalog-studio
```

### Install the Cursor plugin

Once the plugin is listed, open **Cursor Settings**, go to **Plugins**, search for **Limi** and click **Install**. Then sign in to Limi when Cursor asks.

To try it before it is listed, clone this repository and point Cursor at the local plugin folder, or add the MCP server above to `.cursor/mcp.json`.

## Try these

1. "Do a shoot of my handbag using Wings." (attach one product photo)
2. "Use Limi to shoot the standard catalog set for this product."
3. "Turn this photo into a short video."
4. "Make 3 ads for my shoes."

## Repository layout

```
.
├── .cursor-plugin/
│   └── plugin.json        Cursor plugin manifest
├── mcp.json               Limi MCP server (https://trylimi.com/mcp)
├── assets/
│   └── logo.png           Limi logo
├── skills/
│   ├── meta-ad-research/SKILL.md
│   ├── creator-shortlist/SKILL.md
│   ├── catalog-studio/SKILL.md
│   ├── real-estate-walkthrough/SKILL.md
│   ├── frontend-design/SKILL.md
│   ├── 3d-explainer-video/SKILL.md
│   ├── hand-drawn-animation/SKILL.md
│   ├── psychology-animation/SKILL.md
│   └── ui-motion-promo/SKILL.md
├── README.md
└── LICENSE
```

## Links

- Site: https://trylimi.com
- MCP: https://trylimi.com/mcp
- API docs: https://trylimi.com/docs/api
- Pricing: https://trylimi.com/pricing
- Privacy: https://trylimi.com/privacy
- Terms: https://trylimi.com/terms
- Contact: tanmay@trylimi.com

## License

MIT. See [LICENSE](LICENSE). Two folders have their own terms instead: [`3d-explainer-video`](skills/3d-explainer-video/LICENSE) and [`psychology-animation`](skills/psychology-animation/LICENSE).
