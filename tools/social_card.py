"""Draw the social card of universes.floatingpragma.ai from the six story pictures.

Usage (from the site folder):
    python3 -I tools/social_card.py            writes figures/social-card.svg
    python3 tools/social_card.py --png         also renders figures/social-card.png (needs Playwright)

The card reuses the drawings of the story on the Start page: the shared figures
(Ada, Bea, Cal, Dee, a page, a clock, the arrow tips) are copied from the
<defs> of section #kid-story in index.html, so a change there reaches the card
on the next run. The PNG is 2400 x 1260 pixels (1200 x 630 at twice the
density), the size that X, Mastodon and the link previews of chat apps expect
for a large card.
"""
import asyncio
import pathlib
import re
import sys

SITE = pathlib.Path(__file__).resolve().parent.parent
SVG = SITE / "figures" / "social-card.svg"
PNG = SITE / "figures" / "social-card.png"

# The spacetime box of story picture 4, in that picture's own coordinates.
BOX = """<path d="M66 64 104 36H232L196 64z" fill="#e9d2a8" stroke="#b98f52" stroke-linejoin="round"/>
<path d="M196 64 232 36V114L196 140z" fill="#d6b987" stroke="#b98f52" stroke-linejoin="round"/>
<rect x="66" y="64" width="130" height="76" fill="#e2c697" stroke="#b98f52"/>
<text x="131" y="94" text-anchor="middle" font-size="15" font-weight="800" fill="#6b4a17" letter-spacing=".05em">SPACETIME</text>
<text x="131" y="107" text-anchor="middle" font-size="8.5" fill="#8a6a36">one clock for everything</text>
<path d="M146 36l-4-8M162 36l4-8" stroke="#203038" stroke-width="1.5" stroke-linecap="round"/><use href="#kst-clock" x="154" y="24"/>
<g font-size="8.5" font-weight="700" fill="#7a4a1c" text-anchor="middle">
<g transform="rotate(-8 100 124)"><rect x="70" y="116.5" width="60" height="15" rx="7.5" fill="#fbe9d6" stroke="#c58d5a"/><text x="100" y="127">dark matter</text></g>
<g transform="rotate(7 162 124)"><rect x="133" y="116.5" width="58" height="15" rx="7.5" fill="#fbe9d6" stroke="#c58d5a"/><text x="162" y="127">dark energy</text></g>
<g transform="rotate(-36 214 84)"><rect x="192" y="77" width="44" height="14" rx="7" fill="#fbe9d6" stroke="#c58d5a"/><text x="214" y="87" font-size="8">inflation</text></g></g>"""

# The thought bubble of story picture 5.
CLOUD = "M150 62Q136 60 140 46 136 30 154 30 160 14 180 20 196 8 212 22 236 20 236 40 248 54 232 64 222 76 204 68 188 78 172 68 158 72 150 62z"


def story_defs():
    html = (SITE / "index.html").read_text(encoding="utf-8")
    section = html[html.index('<section id="kid-story"'):]
    match = re.search(r"<defs>\n(<marker id=\"kst-tip\".*?)</defs></svg>", section, re.S)
    if not match:
        sys.exit("social_card.py: the shared figures of #kid-story were not found")
    return match.group(1)


def scene():
    # Story picture 2 (the friends on their homes), lowered to make room for
    # Ada's thought bubble from picture 5, with the box of picture 4 inside it.
    return f"""<g clip-path="url(#card-inside)"><g transform="translate(628 36) scale(1.9)">
<circle cx="130" cy="495" r="262" fill="#dff1ee" stroke="#7fb0a8" stroke-width="1.5"/>
<path fill="none" stroke="#7fb0a8" d="M10 262.1 40 282.9 70 240 100 268.7 130 233 160 268.7 190 240 220 282.9 250 262.1M40 282.9 100 268.7H160L220 282.9M100 268.7 84 295M100 268.7 118 295M160 268.7 142 295M160 268.7 178 295"/>
<g fill="#f2b441" stroke="#b97f12" stroke-width="1.2" stroke-linejoin="round"><path d="M10 262.1 70 240 40 282.9z"/><path d="M70 240 130 233 100 268.7z"/><path d="M130 233 190 240 160 268.7z"/><path d="M190 240 250 262.1 220 282.9z"/></g>
<g fill="none" stroke="#8aa5a0" stroke-width="1.3" stroke-dasharray="3 3" marker-end="url(#kst-tip-soft)"><path d="M110 186Q130 166 150 186"/><path d="M170 188Q190 172 210 200"/></g>
<use href="#kst-page" transform="translate(130 174) rotate(8)"/><use href="#kst-page" transform="translate(190 182) rotate(16)"/>
<use href="#kst-ada" transform="translate(40 262)"/><use href="#kst-bea" transform="translate(100 248)"/><use href="#kst-cal" transform="translate(160 248)"/><use href="#kst-dee" transform="translate(220 262)"/>
<g fill="#fff" stroke="#8aa5a0" stroke-width="1.3"><circle cx="48" cy="199" r="3"/><circle cx="57" cy="180" r="4.4"/><circle cx="69" cy="158" r="6"/>
<path transform="translate(-176.8 -4.5) scale(1.78)" stroke-width=".73" d="{CLOUD}"/></g>
<g transform="translate(59.3 20.55) scale(.7)">{BOX}</g>
<text x="190" y="290" text-anchor="middle" font-size="10" fill="#2c6e66" stroke="#dff1ee" stroke-width="5" stroke-linejoin="round" paint-order="stroke">the holographic screen</text>
</g></g>"""


def card():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="'Avenir Next', Avenir, 'Segoe UI', sans-serif">
<title>Universes · OPH Observatory</title>
<desc>Ada lives on a holographic screen. She thinks it is a box. Drawn from the six story pictures on the Start page of universes.floatingpragma.ai by tools/social_card.py.</desc>
<defs>
<clipPath id="card-inside"><rect x="29" y="29" width="1142" height="572" rx="27"/></clipPath>
{story_defs()}</defs>
<rect width="1200" height="630" fill="#f4f3ed"/>
<rect x="28" y="28" width="1144" height="574" rx="28" fill="#fff" stroke="#d0d4c9" stroke-width="2"/>
<rect x="76" y="72" width="46" height="46" rx="11" fill="#29564c"/>
<text x="99" y="106" text-anchor="middle" font-size="44" fill="#eaece1">◎</text>
<text x="138" y="105" font-size="31" font-weight="700" letter-spacing="-1.1" fill="#202e2c">Universes</text>
<rect x="296" y="80" width="1.6" height="30" fill="#d0d4c9"/>
<text x="314" y="104" font-size="22" font-weight="600" fill="#202e2c">OPH Observatory</text>
<g font-size="52" font-weight="700" letter-spacing="-1.9" fill="#202e2c">
<text x="74" y="222">Ada lives on a</text>
<text x="74" y="286">holographic screen.</text>
<text x="74" y="350" fill="#7157bf">She thinks it’s a box.</text></g>
<g font-size="23" fill="#3e586a">
<text x="76" y="418">What would scientists like us measure</text>
<text x="76" y="451">in holographic universes of different sizes?</text>
<text x="76" y="484">And what would they conclude?</text></g>
{scene()}
</svg>
"""


async def render():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=2)
        await page.goto(SVG.as_uri())
        await page.wait_for_timeout(400)
        await page.screenshot(path=str(PNG), clip={"x": 0, "y": 0, "width": 1200, "height": 630})
        await browser.close()


if __name__ == "__main__":
    SVG.write_text(card(), encoding="utf-8")
    print("wrote", SVG.relative_to(SITE))
    if "--png" in sys.argv:
        asyncio.run(render())
        print("wrote", PNG.relative_to(SITE))
