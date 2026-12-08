"""
Montage vidéo du hero de l'accueil, à partir des photos et vidéos du client.

Deux fichiers, parce que les sources sont des photos de téléphone en portrait :
  - public/videos/accueil-paysage.mp4 (1280 × 720) : photos seules, recadrées
    à la main sur le véhicule, lent zoom et fondus enchaînés. Les vidéos du
    client (576 px de large) seraient floues étirées en plein écran paysage.
  - public/videos/accueil-portrait.mp4 (720 × 1280) : photos et vidéos du
    client, pour les écrans en portrait.

Lancer : python scripts/hero-montage.py   (nécessite ffmpeg dans le PATH)
Les sources vidéo brutes sont dans _medias-client/ (hors dépôt) : sans elles,
seule la version paysage peut être régénérée.
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'src', 'assets')
RAW = os.path.join(ROOT, '_medias-client', 'whatsapp')
OUT = os.path.join(ROOT, 'public', 'videos')

SEG = 3.6   # durée de chaque plan (s)
FADE = 0.9  # durée du fondu enchaîné (s)
FPS = 25
ZOOM = 0.07  # zoom total sur la durée d'un plan

# (fichier, centre vertical du cadrage de 0 à 1)
PAYSAGE = [
    ('berline-nuit-paris.jpg', 0.56),
    ('berline-hotel-particulier-nuit.jpg', 0.64),
    ('berline-prestige-interieur.jpg', 0.42),
    ('berline-facade-palace.jpg', 0.76),
    ('berline-port-plaisance.jpg', 0.62),
    ('sprinter-vip-jour.jpg', 0.62),
    ('minicar-interieur.jpg', 0.5),
]

# Photos : (fichier, centre horizontal) ; vidéos : ('video', chemin, début, durée)
PORTRAIT = [
    ('photo', 'berline-nuit-paris.jpg', 0.55),
    ('video', os.path.join(RAW, 'WhatsApp Video 2026-11-28 at 15.15.16.mp4'), 4.2, SEG + 0.4),
    ('photo', 'van-tour-eiffel-nuit.jpg', 0.5),
    ('video', os.path.join(RAW, 'WhatsApp Video 2026-11-28 at 15.15.16 (1).mp4'), 4.6, 3.0),
    ('photo', 'berline-port-plaisance.jpg', 0.5),
    ('photo', 'berline-prestige-jardin.jpg', 0.62),
]


def dims(path):
    out = subprocess.check_output(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path],
        text=True,
    )
    w, h = out.strip().split(',')[:2]
    return int(w), int(h)


def photo_chain(i, path, W, H, focus, vertical_focus):
    """Recadre la photo au format W:H (centre réglable), puis lent zoom."""
    w, h = dims(path)
    if w / h > W / H:  # photo plus large que le cadre : on coupe à gauche / droite
        ch, cw = h, round(h * W / H)
        x, y = round(max(0, min(w - cw, focus * w - cw / 2))), 0
    else:  # photo plus haute : on coupe en haut / en bas
        cw, ch = w, round(w * H / W)
        x, y = 0, round(max(0, min(h - ch, vertical_focus * h - ch / 2)))
    d = SEG
    # Zoom lissé : agrandissement progressif puis recadrage au centre.
    return (
        f'[{i}:v]crop={cw}:{ch}:{x}:{y},scale={W}:{H},setsar=1,fps={FPS},'
        f"scale=w='trunc({W}*(1+{ZOOM}*t/{d})/2)*2':h=-2:eval=frame,"
        f'crop={W}:{H},format=yuv420p,trim=duration={d},setpts=PTS-STARTPTS[s{i}]'
    )


def video_chain(i, W, H, dur):
    return (
        f'[{i}:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,fps={FPS},'
        f'format=yuv420p,trim=duration={dur},setpts=PTS-STARTPTS[s{i}]'
    )


def build(segments, W, H, out):
    inputs, chains, durs = [], [], []
    for i, seg in enumerate(segments):
        if seg[0] == 'video':
            _, path, start, dur = seg
            inputs += ['-ss', str(start), '-t', str(dur), '-i', path]
            chains.append(video_chain(i, W, H, dur))
            durs.append(dur)
        else:
            _, name, focus = seg
            path = os.path.join(A, name)
            inputs += ['-loop', '1', '-framerate', str(FPS), '-t', str(SEG), '-i', path]
            chains.append(photo_chain(i, path, W, H, focus, focus))
            durs.append(SEG)
    # Fondus enchaînés successifs entre les plans.
    n = len(segments)
    graph = chains[:]
    prev, offset = 's0', 0.0
    for i in range(1, n):
        offset += durs[i - 1] - FADE
        graph.append(f'[{prev}][s{i}]xfade=transition=fade:duration={FADE}:offset={offset:.3f}[x{i}]')
        prev = f'x{i}'
    total = offset + durs[-1]
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', *inputs,
           '-filter_complex', ';'.join(graph), '-map', f'[{prev}]', '-an',
           '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '30',
           '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', f'{total:.3f}', out]
    subprocess.run(cmd, check=True)
    print(f'{os.path.relpath(out, ROOT)} : {total:.1f} s, {os.path.getsize(out) / 1e6:.1f} Mo')


os.makedirs(OUT, exist_ok=True)
build([('photo', name, focus) for name, focus in PAYSAGE], 1280, 720, os.path.join(OUT, 'accueil-paysage.mp4'))
if all(os.path.exists(s[1]) for s in PORTRAIT if s[0] == 'video'):
    build(PORTRAIT, 720, 1280, os.path.join(OUT, 'accueil-portrait.mp4'))
else:
    print('Sources vidéo brutes absentes : version portrait non régénérée.', file=sys.stderr)
