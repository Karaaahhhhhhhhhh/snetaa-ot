#!/usr/bin/env python3
"""Icônes du Carnet de séance (carnet/) : carnet à spirale blanc sur fond violet SNETAA,
lignes de notes, stylo orange et signet carmin. Usage : python3 outils/carnet/icones.py"""
import math, pathlib, cairocffi as cairo
R = pathlib.Path(__file__).resolve().parents[2] / 'carnet'
R.mkdir(exist_ok=True)
V, V2, O, C, N = (0x60/255, 0x10/255, 0x80/255), (0x7a/255, 0x2a/255, 0x9c/255), (0xE8/255, 0x68/255, 0), (0xC8/255, 0, 0x30/255), (0x1d/255, 0x2b/255, 0x4f/255)

def arrondi(c, x, y, w, h, r):
    c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2); c.close_path()

def dessin(taille, plein, echelle):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, taille, taille); c = cairo.Context(s)
    c.scale(taille / 512, taille / 512)
    # fond : dégradé violet
    g = cairo.LinearGradient(0, 0, 512, 512); g.add_color_stop_rgb(0, *V2); g.add_color_stop_rgb(1, *V)
    if plein: c.rectangle(0, 0, 512, 512)
    else: arrondi(c, 16, 16, 480, 480, 104)
    c.set_source(g); c.fill()
    # contenu centré, réduit pour la zone de sécurité des icônes « maskable »
    c.translate(256, 256); c.scale(echelle, echelle); c.translate(-256, -262)
    # ombre du carnet
    arrondi(c, 140, 118, 238, 300, 26); c.set_source_rgba(0, 0, 0, .22); c.fill()
    # page
    arrondi(c, 128, 104, 238, 300, 26); c.set_source_rgb(1, 1, 1); c.fill()
    # signet carmin
    c.move_to(316, 104); c.line_to(346, 104); c.line_to(346, 172); c.line_to(331, 158); c.line_to(316, 172); c.close_path(); c.set_source_rgb(*C); c.fill()
    # spirale
    for i in range(6):
        y = 136 + i * 46
        c.set_source_rgb(*V); c.arc(128, y, 11, 0, 2 * math.pi); c.fill()
        c.set_source_rgb(.82, .78, .86); c.set_line_width(7); c.set_line_cap(cairo.LINE_CAP_ROUND)
        c.move_to(108, y); c.line_to(140, y); c.stroke()
    # lignes de notes
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    for i, (l, col) in enumerate([(150, V), (120, N), (165, N), (95, N), (130, N)]):
        y = 168 + i * 44; c.set_line_width(13 if i == 0 else 10)
        c.set_source_rgb(*col) if i == 0 else c.set_source_rgba(*col, .55)
        c.move_to(168, y); c.line_to(168 + l, y); c.stroke()
    # stylo orange en diagonale
    c.save(); c.translate(360, 330); c.rotate(math.radians(40))
    arrondi(c, -20, -150, 40, 190, 14); c.set_source_rgb(*O); c.fill()
    c.rectangle(-20, -118, 40, 14); c.set_source_rgba(1, 1, 1, .85); c.fill()
    c.move_to(-20, 36); c.line_to(20, 36); c.line_to(0, 78); c.close_path(); c.set_source_rgb(.98, .86, .72); c.fill()
    c.move_to(-7, 63); c.line_to(7, 63); c.line_to(0, 78); c.close_path(); c.set_source_rgb(*N); c.fill()
    c.restore()
    return s

for nom, t, plein, e in [('icon-192.png', 192, False, .92), ('icon-512.png', 512, False, .92), ('icon-maskable-512.png', 512, True, .74), ('apple-touch-icon.png', 180, True, .86), ('favicon-64.png', 64, False, .95)]:
    dessin(t, plein, e).write_to_png(str(R / nom))
print('icônes écrites dans', R)
