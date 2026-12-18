# yess-all-uncensored-ai

A clean directory of free uncensored AI models you can run on your own computer or phone.

235 models, with benchmark scores, memory needs, and links straight to the weights. Pick a device, see what fits, open it on Hugging Face. Prompts stay on your machine.

Built by [Jeph](https://x.com/iiamjeph).

**Live:** [iiamjeph.github.io/yess-all-uncensored-ai](https://iiamjeph.github.io/yess-all-uncensored-ai/)

**Follow:** [Follow @iiamjeph on X](https://x.com/intent/follow?screen_name=iiamjeph)

## Run it locally

The site is static. Asset paths are relative, so it works at `/` and at the GitHub Pages subpath `/yess-all-uncensored-ai/`.

```bash
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173).

## Deploy

GitHub Actions publishes the site when Pages is set to **Source: GitHub Actions**.

1. Push to `main`.
2. In the repo settings, open **Pages** and set **Source** to **GitHub Actions**.
3. The workflow `.github/workflows/pages.yml` deploys to `https://iiamjeph.github.io/yess-all-uncensored-ai/`.

## The catalog

`data/models.json` is the directory. Each model has:

- `name`, `maker`, `base`, `family`
- `scores` — uncensored IQ, reasoning, and answers out of 10, from the public [UGI leaderboard](https://huggingface.co/spaces/DontPlanToEnd/UGI-Leaderboard)
- `memoryGb` and a short `goodFor` note
- `devices` — `computer`, plus `phone` when the file is about 8 GB or smaller
- `useCases` — research, coding, vision, fast, reasoning
- `kind` — `uncensored` (abliterated / heretic / uncensored builds) or `original` (finetunes and original models)
- `url` — the Hugging Face repo
- `downloads` — Hugging Face download count, used by the “most downloaded” sort
- `command` — a copyable run or install command when one was published with the model

Edit `data/models.json` to add or update a model. Keep the Hugging Face URL, then reload the page.

## What the filters do

- **Computer / Phone / All** — phone is the small set (about 8 GB and under). Computer and All show the full local catalog.
- **Memory** — on a computer, a model fits when its listed memory is at or under what you have. On a phone, the file stays under about half your memory so the app still has room. **No GPU** shows models that also have an API.
- **Search** matches the name, maker, base model, tags, and description.
- **Sort** covers best benchmarks, smartest reasoning, most uncensored (answers out of 10), most downloaded, and smallest download.
