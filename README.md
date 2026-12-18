# yess-all-uncensored-ai

Your own uncensored AI on your computer or your phone. One command checks your hardware, picks the best ranked model, and installs and tunes it in Ollama. Free, offline, and private: no account, no usage limits, and your prompts stay on the machine.

**Live interactive directory:** [iiamjeph.github.io/yess-all-uncensored-ai](https://iiamjeph.github.io/yess-all-uncensored-ai/)

Browse the models, see what fits your memory, and open the weights. Or install `uai` and let it pick one for you.

**Follow:** [Follow @iiamjeph on X](https://x.com/intent/follow?screen_name=iiamjeph)

## Install

**macOS and Linux**

```bash
curl -fsSL https://raw.githubusercontent.com/iiamjeph/yess-all-uncensored-ai/main/install.sh | bash
```

**Windows (PowerShell)**

```powershell
irm https://raw.githubusercontent.com/iiamjeph/yess-all-uncensored-ai/main/install.ps1 | iex
```

The installer puts the app in `~/.uncensored-ai/app`, adds the `uai` command to your PATH, and starts setup. If Python 3.9 or newer is missing, it installs one with the official uv installer.

**Or clone it.**

```bash
git clone https://github.com/iiamjeph/yess-all-uncensored-ai.git
cd yess-all-uncensored-ai
python3 uai.py
```

On Windows, run `python uai.py`. A coding agent can follow [AGENTS.md](AGENTS.md) and run the same steps.

## Commands

| Command | What it does |
|---|---|
| `uai` | Full setup: hardware check, pick, install, tuning, and a speed test. |
| `uai phone ["<phone or RAM in GB>"]` | Best model for that phone, the exact file, and 4 steps in PocketPal AI. See [PHONE.md](PHONE.md). |
| `uai compare <A> <B> "<question>"` | Asks two models the same question and prints the answers side by side. |
| `uai test [model]` | Refusal check: 20 harmless questions mainstream assistants often refuse, then how many it answered and its speed. |
| `uai update` | Downloads the newest model list and tells you when a stronger model fits your computer. |
| `uai remove` | Removes only what `uai` installed, and asks before each item. |

Also: `uai list`, `uai chat` (same as `ollama run my-ai`), `uai pick`, `uai fit "<model>"`, `uai install <id>`, `uai me`, and `uai grokbot` ([GROKBOT.md](GROKBOT.md)).

`--json` prints machine-readable output. `--yes` answers yes, except a single download over 20 GB still asks. `--profile <name>` simulates hardware: `laptop-8gb`, `laptop-16gb`, `rtx3060`, `rtx4090`, `mac-16gb`, `mac-32gb`, `mac-64gb`.

After setup, chat with `ollama run my-ai` or pick `my-ai` in the Ollama app. Turn Wi-Fi off and ask it something: it still answers.

## On your phone

No computer needed. [PHONE.md](PHONE.md) has a model for common iPhones and Android phones by RAM, with the exact file and 4 steps in the free PocketPal AI app.

## Live web directory

The site is static. Asset paths are relative, so it works at `/` and at the GitHub Pages subpath `/yess-all-uncensored-ai/`.

```bash
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173).

GitHub Actions publishes it when Pages is set to **Source: GitHub Actions**. Push to `main`, then in the repo settings set **Pages → Source** to **GitHub Actions**. The workflow `.github/workflows/pages.yml` deploys to `https://iiamjeph.github.io/yess-all-uncensored-ai/`.

`data/directory.json` is the directory the page loads. Each model has:

- `name`, `maker`, `base`, `family`
- `scores` — uncensored IQ, reasoning, and answers out of 10, from the public [UGI leaderboard](https://huggingface.co/spaces/DontPlanToEnd/UGI-Leaderboard)
- `memoryGb` and a short `goodFor` note
- `devices` — `computer`, plus `phone` when the file is about 8 GB or smaller
- `useCases` — research, coding, vision, fast, reasoning
- `kind` — `uncensored` (abliterated / heretic / uncensored builds) or `original` (finetunes and original models)
- `url` — the Hugging Face repo
- `downloads` — Hugging Face download count, used by the “most downloaded” sort
- `command` — a copyable run or install command when one was published with the model

Edit `data/directory.json` to add or update a model. Keep the Hugging Face URL, then reload the page.

`data/models.json` is a separate list for the `uai` CLI (quants, Hugging Face repos, and scores). The page does not read it. `uai update` can refresh a local copy from this repo, and falls back to `https://iiamjeph.github.io/yess-all-uncensored-ai/models.json`.

### What the filters do

- **Computer / Phone / All** — phone is the small set (about 8 GB and under). Computer and All show the full local catalog.
- **Memory** — on a computer, a model fits when its listed memory is at or under what you have. On a phone, the file stays under about half your memory so the app still has room. **No GPU** shows models that also have an API.
- **Search** matches the name, maker, base model, tags, and description.
- **Sort** covers best benchmarks, smartest reasoning, most uncensored (answers out of 10), most downloaded, and smallest download.

## License

MIT. See [LICENSE](LICENSE).

[Follow @iiamjeph on X](https://x.com/iiamjeph)
