# 既存パックzip(64kbps mp3)を 32kbps へ再エンコードし、STORED zip で出力する。
# ファイル集合・arcname は元zipと完全一致(ビットレートのみ変更)。loaderはSTORED前提。
# 使い方: python reencode_pack_32k.py in.zip out.zip [workdir]
import sys, os, zipfile, subprocess, tempfile, shutil
from concurrent.futures import ThreadPoolExecutor

FFMPEG = shutil.which('ffmpeg') or 'ffmpeg'

def transcode(args):
    arcname, src = args
    dst = src + '.32k.mp3'
    r = subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', src,
                        '-ar', '24000', '-ac', '1', '-b:a', '32k', '-map_metadata', '-1', dst],
                       capture_output=True)
    if r.returncode != 0 or not os.path.exists(dst):
        raise RuntimeError(f'ffmpeg failed {arcname}: {r.stderr.decode("utf-8","replace")[:200]}')
    return arcname, dst

def main():
    zin, zout = sys.argv[1], sys.argv[2]
    workdir = sys.argv[3] if len(sys.argv) > 3 else tempfile.mkdtemp(prefix='reenc_')
    os.makedirs(workdir, exist_ok=True)
    zf = zipfile.ZipFile(zin)
    entries = [i for i in zf.infolist() if not i.is_dir() and i.filename.lower().endswith('.mp3')]
    # 抽出
    tasks = []
    for idx, i in enumerate(entries):
        src = os.path.join(workdir, f'{idx}.mp3')
        with open(src, 'wb') as f:
            f.write(zf.read(i.filename))
        tasks.append((i.filename, src))
    zf.close()
    # 並列トランスコード
    results = {}
    done = 0
    with ThreadPoolExecutor(max_workers=10) as ex:
        for arcname, dst in ex.map(transcode, tasks):
            results[arcname] = dst
            done += 1
            if done % 500 == 0:
                print(f'  transcoded {done}/{len(tasks)}', flush=True)
    # STORED zipで出力(arcname保持)
    with zipfile.ZipFile(zout, 'w', zipfile.ZIP_STORED) as out:
        for i in entries:
            out.write(results[i.filename], i.filename)
    insz = os.path.getsize(zin); outsz = os.path.getsize(zout)
    print(f'{os.path.basename(zout)}: {len(entries)} files | {insz/1e6:.1f}MB -> {outsz/1e6:.1f}MB ({outsz/insz*100:.0f}%)', flush=True)
    shutil.rmtree(workdir, ignore_errors=True)

if __name__ == '__main__':
    main()
