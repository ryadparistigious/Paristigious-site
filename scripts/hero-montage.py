"""
Montage vidéo du hero de l'accueil, uniquement à partir des vraies photos et
vidéos du client (aucune image générée).

  - public/videos/accueil-paysage.mp4 (1920 × 1080) : photos seules.
  - public/videos/accueil-portrait.mp4 (1080 × 1920) : photos et vidéos client.

Netteté : chaque plan est recadré sur la photo d'origine puis agrandi une seule
fois (lanczos, légère accentuation) ; le zoom lent est calculé sur une image
suréchantillonnée ×2 pour éviter le scintillement ; compression CRF 26.
Aucun fond flou : chaque plan remplit le cadre avec la photo elle-même.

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

SEG = 3.6    # durée de chaque plan (s)
FADE = 0.9   # durée du fondu enchaîné (s)
FPS = 25
ZOOM = 0.06  # zoom total sur la durée d'un plan
SS = 2       # suréchantillonnage du zoom

# Plans photo : ('photo', fichier, cadrage)
#   cadrage = (cx, cy) : centre du recadrage, de 0 à 1 ;
#   ou (x0, y0, x1, y1) : zone qui doit rester entièrement visible (zoom serré dessus).
CONVOI = (0.14, 0.40, 0.86, 0.56)  # les 4 vans alignés devant le bâtiment
# Ordre fixé par le client (10/12/2026).
PAYSAGE = [
    ('photo', 'berline-prestige-interieur.jpg', (0.5, 0.42)),
    ('photo', 'convoi-vans-esplanade.jpg', CONVOI),
    ('photo', 'minicar-interieur.jpg', (0.5, 0.5)),
    ('photo', 'sprinter-vip-jour.jpg', (0.5, 0.74)),
    ('photo', 'berline-nuit-paris.jpg', (0.5, 0.56)),
    ('photo', 'berline-facade-palace.jpg', (0.5, 0.76)),
    ('photo', 'van_eiffel.jpg', (0.5, 0.57)),
]
PORTRAIT = [
    ('photo', 'berline-prestige-interieur.jpg', (0.5, 0.5)),
    # En portrait, 4 vans côte à côte seraient minuscules : travelling le long du convoi.
    ('pan', 'convoi-vans-esplanade.jpg', (0.10, 0.90, 0.51)),
    ('photo', 'minicar-interieur.jpg', (0.5, 0.5)),
    ('photo', 'sprinter-vip-jour.jpg', (0.6, 0.5)),
    ('photo', 'berline-nuit-paris.jpg', (0.55, 0.5)),
    ('photo', 'berline-facade-palace.jpg', (0.5, 0.5)),
    ('photo', 'van_eiffel.jpg', (0.58, 0.5)),
]


def dims(path):
    out = subprocess.check_output(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path],
        text=True,
    )
    w, h = out.strip().split(',')[:2]
    return int(w), int(h)


def crop_box(w, h, W, H, frame):
    """Plus grand recadrage au format W:H centré sur (cx, cy), ou plus petit
    recadrage W:H contenant entièrement la zone (x0, y0, x1, y1)."""
    r = W / H
    if len(frame) == 4:
        x0, y0, x1, y1 = frame[0] * w, frame[1] * h, frame[2] * w, frame[3] * h
        cw = max(x1 - x0, (y1 - y0) * r) * 1.08  # petite marge autour
        cw = min(cw, w, h * r)
        ch = cw / r
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    else:
        cw, ch = (h * r, h) if w / h > r else (w, w / r)
        cx, cy = frame[0] * w, frame[1] * h
    x = max(0, min(w - cw, cx - cw / 2))
    y = max(0, min(h - ch, cy - ch / 2))
    return round(cw), round(ch), round(x), round(y)


def photo_chain(i, path, W, H, frame):
    w, h = dims(path)
    cw, ch, x, y = crop_box(w, h, W, H, frame)
    n = round(SEG * FPS)
    return (
        f'[{i}:v]crop={cw}:{ch}:{x}:{y},scale={W * SS}:{H * SS}:flags=lanczos,setsar=1,'
        f"zoompan=z='1+{ZOOM}*on/{n}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d={n}:s={W}x{H}:fps={FPS},"
        f'unsharp=5:5:0.45,format=yuv420p,trim=duration={SEG},setpts=PTS-STARTPTS[s{i}]'
    )


def pan_chain(i, path, W, H, frame):
    """Travelling horizontal de x0 à x1 (fractions), centré verticalement sur cy :
    la bande est mise à la hauteur du cadre puis parcourue de gauche à droite."""
    w, h = dims(path)
    x0, x1, cy = frame
    bw = round((x1 - x0) * w)
    bh = min(h, round(bw * 0.5 / W * H))  # le cadre couvre la moitié de la bande
    y = round(max(0, min(h - bh, cy * h - bh / 2)))
    sw = round(bw * H / bh / 2) * 2
    return (
        f'[{i}:v]crop={bw}:{bh}:{round(x0 * w)}:{y},scale={sw}:{H}:flags=lanczos,setsar=1,'
        f"crop={W}:{H}:x='({sw}-{W})*t/{SEG}':y=0,"
        f'unsharp=5:5:0.45,format=yuv420p,trim=duration={SEG},setpts=PTS-STARTPTS[s{i}]'
    )


def video_chain(i, W, H, dur):
    return (
        f'[{i}:v]scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},setsar=1,fps={FPS},'
        f'unsharp=5:5:0.5,format=yuv420p,trim=duration={dur},setpts=PTS-STARTPTS[s{i}]'
    )


def build(segments, W, H, out, crf=26):
    inputs, chains, durs = [], [], []
    for i, seg in enumerate(segments):
        if seg[0] == 'video':
            _, path, start, dur = seg
            inputs += ['-ss', str(start), '-t', str(dur), '-i', path]
            chains.append(video_chain(i, W, H, dur))
            durs.append(dur)
        else:
            kind, name, frame = seg
            path = os.path.join(A, name)
            if kind == 'pan':
                inputs += ['-loop', '1', '-framerate', str(FPS), '-t', str(SEG), '-i', path]
            else:
                inputs += ['-i', path]  # une seule image ; zoompan en tire tout le plan
            chains.append((pan_chain if kind == 'pan' else photo_chain)(i, path, W, H, frame))
            durs.append(SEG)
    graph = chains[:]
    prev, offset = 's0', 0.0
    for i in range(1, len(segments)):
        offset += durs[i - 1] - FADE
        graph.append(f'[{prev}][s{i}]xfade=transition=fade:duration={FADE}:offset={offset:.3f}[x{i}]')
        prev = f'x{i}'
    total = offset + durs[-1]
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', *inputs,
           '-filter_complex', ';'.join(graph), '-map', f'[{prev}]', '-an',
           '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', str(crf),
           '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', f'{total:.3f}', out]
    subprocess.run(cmd, check=True)
    print(f'{os.path.relpath(out, ROOT)} : {total:.1f} s, {os.path.getsize(out) / 1e6:.1f} Mo')


os.makedirs(OUT, exist_ok=True)
build(PAYSAGE, 1920, 1080, os.path.join(OUT, 'accueil-paysage.mp4'))
if all(os.path.exists(s[1]) for s in PORTRAIT if s[0] == 'video'):
    build(PORTRAIT, 1080, 1920, os.path.join(OUT, 'accueil-portrait.mp4'), crf=29)  # plus léger pour les téléphones
else:
    print('Sources vidéo brutes absentes : version portrait non régénérée.', file=sys.stderr)
