"""Small helpers the scripts share: the caption font, and errors a person can act on."""
import base64, io, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SETUP = f'Install what the scripts need: "{sys.executable}" -m pip install -r "{os.path.join(HERE, "..", "requirements.txt")}"'

try:
    import numpy  # noqa: F401
    from PIL import ImageFont
except ImportError as e:
    sys.exit(f"Python can't find {e.name}. {SETUP}")


def caption_font(size):
    """Arimo, kept as text so the skill folder holds text files only"""
    data = base64.b64decode(open(os.path.join(HERE, '..', 'assets', 'fonts', 'Arimo-Regular.ttf.b64')).read())
    return ImageFont.truetype(io.BytesIO(data), size)


def run(cmd):
    """a command's output, or a clear stop"""
    try:
        r = subprocess.run([str(c) for c in cmd], capture_output=True)
    except FileNotFoundError:
        sys.exit(f"{cmd[0]} isn't installed. Get ffmpeg (it includes ffprobe) at https://ffmpeg.org/download.html")
    if r.returncode:
        sys.exit(f"{cmd[0]} stopped: {r.stderr.decode(errors='replace').strip()[-300:]}")
    return r.stdout


def need(path, how):
    if not os.path.isfile(path):
        sys.exit(f"Can't find {path}. {how}")
    return path


def video_info(path):
    """(width, height, seconds of picture)"""
    info = json.loads(run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path]))
    v = next((s for s in info['streams'] if s['codec_type'] == 'video'), None)
    if not v:
        sys.exit('there is no picture in it')
    return v['width'], v['height'], float(v.get('duration') or info['format'].get('duration') or 0)
