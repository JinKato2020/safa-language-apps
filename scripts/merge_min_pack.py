# 元zip(in)と32k再エンコzip(out)を比較し、ファイル毎に小さい方を採用してSTORED zipを作る。
# 既に小さい(=32k以下)ファイルは元のまま=劣化なし。64kだけ32kに置換=容量削減。
# 使い方: python merge_min_pack.py in.zip reenc.zip merged.zip
import sys, zipfile

def main():
    zin, zre, zout = sys.argv[1], sys.argv[2], sys.argv[3]
    zi = zipfile.ZipFile(zin); zr = zipfile.ZipFile(zre)
    ri = {i.filename: i for i in zi.infolist() if i.filename.lower().endswith('.mp3')}
    rr = {i.filename: i for i in zr.infolist() if i.filename.lower().endswith('.mp3')}
    improved = 0; saved = 0; total_in = 0; total_out = 0
    with zipfile.ZipFile(zout, 'w', zipfile.ZIP_STORED) as out:
        for name, ii in ri.items():
            insz = ii.file_size; total_in += insz
            re_i = rr.get(name)
            if re_i is not None and re_i.file_size < insz:
                out.writestr(name, zr.read(name)); total_out += re_i.file_size
                improved += 1; saved += insz - re_i.file_size
            else:
                out.writestr(name, zi.read(name)); total_out += insz
    import os
    print(f'{os.path.basename(zout)}: files={len(ri)} improved={improved} '
          f'{total_in/1e6:.1f}MB -> {total_out/1e6:.1f}MB (saved {saved/1e6:.1f}MB)', flush=True)
    # 改善0ならアップロード不要(元と同一)
    print('UPLOAD' if improved > 0 else 'SKIP', flush=True)

if __name__ == '__main__':
    main()
