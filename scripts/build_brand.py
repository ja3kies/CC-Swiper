#!/usr/bin/env python3
"""Kit logo Oobega : écrit les SVG et PNG de la marque. Demande fontTools et rsvg-convert."""
import subprocess
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
BRAND = ROOT / "assets" / "brand"
INDIGO, PURPLE, LIME, CYAN, SOFT = "#170B42", "#6324E6", "#96FF00", "#00E5FF", "#F8F9FC"
LEAF = "#4C8A00"  # lime foncé : lisible en texte sur fond clair

# Symbole, dessiné dans un carré de 256.
MARK = f"""<g>
<path d="M50 160C22 176 16 192 28 201" fill="none" stroke="#6FC400" stroke-width="13" stroke-linecap="round"/>
<path d="M196 122C226 118 240 126 234 141" fill="none" stroke="#6FC400" stroke-width="13" stroke-linecap="round"/>
<g transform="rotate(-17 118 152)">
<rect x="56" y="92" width="134" height="138" rx="36" fill="#3D12A8"/>
<path d="M92 86H140Q146 86 146 92L148 106Q150 116 160 117L175 119Q184 121 184 130V186Q184 222 148 222H92Q56 222 56 186V122Q56 86 92 86Z" fill="{PURPLE}"/>
<rect x="88" y="124" width="24" height="50" rx="12" fill="#fff"/><rect x="132" y="124" width="24" height="50" rx="12" fill="#fff"/>
</g>
<path d="M28 201C48 224 112 215 166 190S246 160 234 141" fill="none" stroke="{LIME}" stroke-width="17" stroke-linecap="round"/>
<g transform="rotate(14 190 66)">
<path d="M190 8L222 66L190 124L158 66Z" fill="#62C400"/>
<path d="M190 8L158 66L190 78Z" fill="#B6FF4D"/><path d="M190 8L222 66L190 78Z" fill="{LIME}"/><path d="M190 124L158 66L190 78Z" fill="#7ADB00"/>
</g>
<g stroke="{LIME}" stroke-width="9" stroke-linecap="round"><path d="M110 58L117 74M141 46L141 66M84 80L97 89"/></g>
<g fill="{LIME}"><path d="M136 12q3 13 13 16q-10 3-13 16q-3-13-13-16q10-3 13-16Z"/><path d="M237 28q3 13 13 16q-10 3-13 16q-3-13-13-16q10-3 13-16Z"/></g>
</g>"""

FONT = TTFont(ROOT / "assets" / "fonts" / "bricolage-grotesque-latin.woff2")


def words(text, x, y, size, color, spacing=0, round_=0):
    """Texte converti en tracés : le logo ne dépend d'aucune police installée."""
    glyphs, cmap, scale = FONT.getGlyphSet(), FONT.getBestCmap(), size / FONT["head"].unitsPerEm
    out, cursor = [], x
    for char in text:
        name = cmap[ord(char)]
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(pen)
        out.append(f'<path transform="translate({cursor:.1f} {y}) scale({scale:.5f} {-scale:.5f})" d="{pen.getCommands()}" stroke-width="{round_ / scale:.0f}"/>')
        cursor += glyphs[name].width * scale + spacing
    stroke = f' stroke="{color}" stroke-linejoin="round"' if round_ else ""
    return f'<g fill="{color}"{stroke}>{"".join(out)}</g>', cursor


def svg(width, height, body, title="Oobega"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img"><title>{title}</title>{body}</svg>\n'


def logo(name_color, sub_color):
    name, end = words("Oobega", 268, 160, 138, name_color, 2, 6)
    sub, _ = words("SIMS CC HUB", 276, 222, 42, sub_color, 4)
    return svg(round(end + 20), 256, MARK + name + sub, "Oobega, Sims CC Hub")


def tile(size, background, inset, radius):
    scale = (size - 2 * inset) / 256
    return svg(size, size, f'<rect width="{size}" height="{size}" rx="{radius}" fill="{background}"/><g transform="translate({inset} {inset}) scale({scale:.4f})">{MARK}</g>')


def png(source, target, width):
    import os, shutil
    rsvg = shutil.which("rsvg-convert")
    if rsvg:
        subprocess.run([rsvg, "-w", str(width), "-o", str(target)], input=source.encode(), check=True)
        return
    node = shutil.which("node")
    if node:
        env = dict(os.environ)
        candidates = [str(ROOT / "node_modules"), "/tmp/resvgtest/node_modules"]
        env["NODE_PATH"] = os.pathsep.join([p for p in candidates if os.path.isdir(p)] + [env.get("NODE_PATH", "")])
        js = (
            "const {Resvg}=require('@resvg/resvg-js');"
            "const fs=require('fs');"
            "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{"
            "const r=new Resvg(d,{fitTo:{mode:'width',value:parseInt(process.env.PNG_WIDTH,10)}});"
            "fs.writeFileSync(process.env.PNG_TARGET,r.render().asPng());"
            "});"
        )
        env["PNG_WIDTH"] = str(width)
        env["PNG_TARGET"] = str(target)
        subprocess.run([node, "-e", js], input=source.encode(), check=True, env=env)
        return
    raise RuntimeError("Ni rsvg-convert ni node+@resvg/resvg-js disponibles pour générer les PNG")


def main():
    (BRAND / "oobega-mark.svg").write_text(svg(256, 256, MARK), encoding="utf-8")
    (BRAND / "oobega-logo.svg").write_text(logo(INDIGO, LEAF), encoding="utf-8")
    (BRAND / "oobega-logo-dark.svg").write_text(logo("#FFFFFF", LIME), encoding="utf-8")
    favicon = tile(256, "#FFFFFF", 8, 56)
    (ROOT / "assets" / "icon.svg").write_text(favicon, encoding="utf-8")
    png(favicon, BRAND / "oobega-icon-192.png", 192)
    png(favicon, BRAND / "oobega-icon-512.png", 512)
    png(tile(512, "#FFFFFF", 64, 0), BRAND / "oobega-maskable-512.png", 512)
    png(tile(180, "#FFFFFF", 12, 0), BRAND / "oobega-apple-180.png", 180)
    full = logo(INDIGO, LEAF)
    width = float(full.split('viewBox="0 0 ')[1].split()[0])
    inner = full.split("</title>")[1].rsplit("</svg>", 1)[0]
    scale = 960 / width
    png(svg(1200, 630, f'<rect width="1200" height="630" fill="{SOFT}"/><g transform="translate(120 {315 - 128 * scale:.0f}) scale({scale:.4f})">{inner}</g>'), BRAND / "oobega-og.png", 1200)


if __name__ == "__main__":
    main()
