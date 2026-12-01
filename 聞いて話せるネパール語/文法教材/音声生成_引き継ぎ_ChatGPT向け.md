# 【引き継ぎ】App A（聞いて話せるネパール語）音声生成仕様 — ChatGPT向け

> **2.2.14の配信手順（2026-12-01）**　本書は2026-11-10時点の3言語の音声生成記録です。現在の教材配信には `scripts/publish_content_ota.ps1` を使います。「似た発音」の単語・音節ペアと4言語の解説は `expo-app/data/similar-sounds.json` で編集します。

> **情報鮮度：2026-11-10 にリポジトリの実コードを直接確認して作成**（声/鍵/パイプライン/元テキスト構造を一次確認済み）。
> 仕様の確定は **v2移行（2026-10-27）** の決定に基づく（ネパール語を Kore→Hemkala標準速度へ全面移行、en=Wavenet-F）。

このドキュメントだけで、App A の音声（ネパール語＝学習対象／日本語・英語＝母語UI）を**同じ声・同じ品質で再現生成**できるようにまとめたもの。声は言語ごとに固定（厳守）。

---

## 0. 前提
- アプリ：**聞いて話せるネパール語**（iOS。学習対象＝ネパール語 ne、母語UI＝日本語 ja／英語 en）。
- 音声は3言語ぶん：**ne（学習対象）／ ja（日本語訳の読み）／ en（英語訳の読み）**。
- 音声は**すべてDL/OTA配信**（アプリ本体にバンドルしない）。音源マスターは Git 管理 → 32k化 → GitHub Release で配信。

---

## 1. 確定音声（★★厳守：言語ごとに声を固定。混ぜない）

| 言語 | エンジン | 声名 | 速度 | 出力 | 備考 |
|---|---|---|---|---|---|
| **ne** ネパール語 | **Microsoft Azure Speech** | **`ne-NP-HemkalaNeural`**（女性） | **標準（prosody指定なし）** | `audio-24khz-48kbitrate-mono-mp3` | Googleに ne-NP 音声は無いためAzure必須 |
| **ja** 日本語 | **Google Cloud TTS** | **`ja-JP-Neural2-B`** | `speakingRate: 0.95` | MP3 | 読み対策SSML可（§6） |
| **en** 英語 | **Google Cloud TTS** | **`en-US-Wavenet-F`** | `speakingRate: 0.95` | MP3 | 読み対策SSML可（§6） |

> ⚠️ **声の食い違い注意**：古い `scripts/_regen-meru-appa.mjs` のコメントは「ne=Hemkala+prosody−5% / en=Neural2-F」とあるが、**App A の現行＝出荷済みの正は上表**：
> - ne は **prosody なし（標準速度）**（2026-10 にユーザー試聴で標準速度を採用。−5%は旧/App B系）。
> - en は **Wavenet-F**（`scripts/build-en-audio.mjs` の `EN_VOICE='en-US-Wavenet-F'` が実体）。
> App A の全ネパール語音声は 2026-10 に **Kore(ヒンディー代用)→Hemkala に全面移行済み**。今後も Hemkala 標準で統一。

---

## 2. APIエンドポイントと鍵（値は .env から読む。チャットに貼らない）

- **Google TTS（ja/en）**
  - Endpoint: `https://texttospeech.googleapis.com/v1/text:synthesize?key=<KEY>`
  - Key: `聞いて話せるネパール語/.env` の **`VITE_GOOGLE_TTS_API_KEY`**
  - ※このキーのGoogle Cloudプロジェクトは課金有効化済み（無効だと403）。
- **Azure Speech（ne）**
  - Endpoint: `https://<REGION>.tts.speech.microsoft.com/cognitiveservices/v1`（SSMLをPOST）
  - Key/Region: `聞いて話せる日本語/.env` の **`AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION`**（region=`japaneast`）
  - ※App A の .env に Azure キーは無い。App B(聞いて話せる日本語)の .env を参照する運用。
  - リソース：`safa-nepali-tts`（RG `safa-speech` / japaneast / Free F0）。**F0はレート制限が厳しい**ので bulk は逐次＋リトライ。

---

## 3. 生成コード（Node.js・そのまま使える）

```js
import fs from 'node:fs'; import path from 'node:path';
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// --- .env 読み込み（App A=Google, App B=Azure） ---
const rdEnv = p => { const e={}; try { for (const l of fs.readFileSync(p,'utf8').split(/\r?\n/)) { const m=l.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/); if(m) e[m[1]]=m[2].replace(/^["']|["']$/g,''); } } catch {} return e; };
const envA = rdEnv('聞いて話せるネパール語/.env');
const envB = rdEnv('聞いて話せる日本語/.env');
const GKEY = envA.VITE_GOOGLE_TTS_API_KEY;
const AKEY = envA.AZURE_SPEECH_KEY || envB.AZURE_SPEECH_KEY;
const AREG = envA.AZURE_SPEECH_REGION || envB.AZURE_SPEECH_REGION;
const GEP = 'https://texttospeech.googleapis.com/v1/text:synthesize?key=' + GKEY;
const AEP = `https://${AREG}.tts.speech.microsoft.com/cognitiveservices/v1`;

// --- Google（ja / en）---
async function gSyn(text, voice) { // voice = { languageCode, name }
  for (let a=1;a<=8;a++){
    const r = await fetch(GEP,{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({ input:{text}, voice, audioConfig:{audioEncoding:'MP3', speakingRate:0.95} })});
    if (r.status===429||r.status>=500){ await sleep(2000*a); continue; }
    if (!r.ok) throw new Error('G'+r.status+' '+(await r.text()).slice(0,120));
    return Buffer.from((await r.json()).audioContent,'base64');
  }
}
const JA = { languageCode:'ja-JP', name:'ja-JP-Neural2-B' };
const EN = { languageCode:'en-US', name:'en-US-Wavenet-F' };

// --- Azure（ne＝Hemkala 標準速度：prosody を付けない）---
async function aSyn(text) {
  const x = `<speak version="1.0" xml:lang="ne-NP"><voice name="ne-NP-HemkalaNeural">${esc(text)}</voice></speak>`;
  for (let a=1;a<=10;a++){
    const r = await fetch(AEP,{method:'POST',headers:{
      'Ocp-Apim-Subscription-Key':AKEY,'Content-Type':'application/ssml+xml',
      'X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3','User-Agent':'safa-tts'}, body:x});
    if (r.status===429||r.status===400||r.status>=500){ await sleep(3000*a); continue; }
    if (!r.ok) throw new Error('A'+r.status+' '+(await r.text()).slice(0,120));
    return Buffer.from(await r.arrayBuffer());
  }
}
```

---

## 4. 音声ファイルの命名・配置（★キーがズレると無音になる）

**マスター配置：`聞いて話せるネパール語/audio/<lang>/{conv,gram}/*.mp3`**（lang = `ne` / `ja` / `en`）

| モード | ファイル名 | 例 | 元テキスト（ne） | 元テキスト（ja/en） |
|---|---|---|---|---|
| 会話 conv | `{theme}-{level}-{index}.mp3`（3パート） | `15-1-14.mp3` | `expo-app/data/examples.json`<br>キー=`"theme-level"`→配列、各 `.ne` | ja=同配列 `.jp`／en=`expo-app/data/overlays/en.json` の `examplesL1["theme-level"][index]` |
| 文法 gram | `{theme}-{index}.mp3`（2パート） | `8-1.mp3` | `expo-app/data/grammarExamples.json`<br>キー=`"theme"`→配列、各 `.ne` | ja=同配列 `.jp`／en=`overlays/en.json` の `grammarL1["theme"][index]` |

- index は **1始まり**（配列の0始まりに+1）。
- 文法テーマ：**1〜34＝本編、35＝付録A（動詞活用）、36＝付録B（繋辞活用）**。
- アプリ側のキー判定：`-` で分割し **3パート=会話／2パート=文法**（`packLoader.ts buildCoreAudioMaps`）。だからファイル名のハイフン数を厳守。

**生成ループ例（文法 ne）**
```js
const g = JSON.parse(fs.readFileSync('聞いて話せるネパール語/expo-app/data/grammarExamples.json','utf8'));
for (const k of Object.keys(g)) {
  for (let i=0;i<g[k].length;i++){
    const out = `聞いて話せるネパール語/audio/ne/gram/${k}-${i+1}.mp3`;
    if (fs.existsSync(out)) continue;             // 再実行安全（既存スキップ）
    fs.writeFileSync(out, await aSyn(g[k][i].ne));
    await sleep(150);                              // Azure F0 レート対策
  }
}
```
（ja は `g[k][i].jp` を `gSyn(.., JA)`、en は overlays/en.json の `grammarL1[k][i]` を `gSyn(.., EN)`。会話は examples.json / overlays examplesL1 で同様。）

---

## 5. パイプライン（音源マスター → 32k圧縮 → 配信）

1. `audio/<lang>/{conv,gram}` にmp3を更新（＝唯一の正）。**Gitにcommit**（Releaseビルドが参照）。
2. **32k化＆配信**は専用CIワークフローで（ローカルにffmpeg不可環境あり）：
   - `.github/workflows/publish-packs-appa-v2.yml`（ffmpeg入り・`contents:write`権限あり）を `dry_run=false` で実行。
   - 中身は `python 聞いて話せるネパール語/scripts/build_appa_packs_32k.py --publish`：
     - `audio/<lang>/{conv,gram}/*.mp3` を **32kbps mono 24kHz** に再エンコード（既に≤32kなら元採用）→ STORED zip（`audio-core.zip`=ne / `audio-en.zip` / `audio-ja.zip`）。
     - `catalog.json` の **audioVersion を +1**（端末が再DLする契機）。
     - GitHub Release **`packs-appa-v2`**（repo `JinKato2020/safa-language-apps`）へ `--clobber` でupload。
3. テキスト（core.json / overlay-ja,en.json）を変えた場合は別途 `version` も+1して同Releaseへupload（音声だけなら不要）。

> 配信先タグ：**`packs-appa-v2`**。アプリは `catalog.json` を見て差分DL。audioVersion が上がると音声を再取得。

---

## 6. 注意点（品質・事故防止）
- **ne は必ず Azure Hemkala**。Google には ne-NP 音声が0個（WaveNet含む）。hi-IN等で代用しない（ヒンディー訛りになる）。
- **非決定的**：生成のたびにバイトは変わる（声は同一）。ハッシュ比較で同定しない。声は**声名で固定**。
- **Azure F0 レート制限**：bulk（例：会話1800文）は逐次＋`sleep`＋429/400リトライ。急ぐなら S0（従量・激安）に上げる。
- **読み対策SSML（ja/en）**：同形異義語等の誤読は `scripts/_newthemes_ssml.json`（`{ja:{text:[{word,reading}]}, en:{...}}`）で `<sub alias="読み">語</sub>` に置換して合成する実装が既存（`_regen-meru-appa.mjs`参照）。必要な語だけ登録。
- **文字数と費用**：全再生成でも ne≈11万字 / ja+en≈18万字程度。Azure F0・Google無料枠内でほぼ¥0（超過時 $16/100万字）。

---

## 7. 既存スクリプト（参考・流用元）
- `scripts/_regen-meru-appa.mjs` … 1文を ne/ja/en 再生成する雛形（声の固定・SSML・Azure/Google併用）。※en/ne声は本書§1で上書き（Wavenet-F・標準速度）。
- `scripts/build-en-audio.mjs` … en=Wavenet-F@0.95 の実体。
- `scripts/build_appa_packs_32k.py` … 32k化＋Release公開。
- `expo-app/src/packLoader.ts` / `expo-app/src/pack/compose.ts` … アプリ側のDL・結合・音声キー判定。

---

## まとめ（最短手順）
1. `.env` から鍵ロード（Google=App A / Azure=App B）。
2. 元テキスト（examples.json / grammarExamples.json / overlays）から **ne=Hemkala標準 / ja=Neural2-B@0.95 / en=Wavenet-F@0.95** で合成。
3. `audio/<lang>/{conv,gram}/{キー}.mp3`（会話=3パート/文法=2パート, index 1始まり, 付録=35/36）へ保存＆commit。
4. CI `publish-packs-appa-v2.yml`（dry_run=false）で 32k化→Release `packs-appa-v2` へ公開（audioVersion+1）。
