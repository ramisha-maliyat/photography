"""Generate a static image inventory; no dependencies beyond Python."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'}


def image_paths():
    return sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / 'images').rglob('*')
                  if p.is_file() and p.suffix.lower() in EXTENSIONS)


def manifest_text():
    return 'window.AUNIM_IMAGES = ' + json.dumps(image_paths(), ensure_ascii=True) + ';\n'


def sync_images():
    (ROOT / 'js' / 'image-manifest.js').write_text(manifest_text(), encoding='utf-8')
    return len(image_paths())


if __name__ == '__main__':
    print(f'Image inventory updated: {sync_images()} photograph(s).')
