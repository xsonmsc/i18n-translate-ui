# i18n-translate-ui

Local UI for translating i18n JSON files with **Ollama** (qwen2.5:7b) using the `i18n-ai-translate` core.

## Upstream Reference

This project is built on top of the original `i18n-ai-translate` by Taaha Mahdi.
Please see the upstream repository for the core engine, license, and full documentation.

- Upstream: `https://github.com/taahamahdi/i18n-ai-translate`

## Install

```bash
npm install
```

## Run

```bash
npm run dev
```

Open `http://localhost:3000`.

## Ollama

Default model: `qwen2.5:7b`

```bash
ollama run qwen2.5:7b
```

Override with env vars:

```bash
set OLLAMA_MODEL=qwen2.5:7b
set OLLAMA_HOST=http://127.0.0.1:11434
```

## Usage

1. Select a JSON file.
2. Choose source and target languages.
3. Add optional "Keep terms" (comma-separated).
4. Click Translate & Download.

Placeholders like `{{name}}`, `%s`, `{name}` are automatically protected.

## Fair Use

This UI is intended for legitimate localization workflows. Make sure you have rights to the content you translate,
and comply with any model, API, and dataset licenses. Do not use the tool to violate copyrights, terms of service,
or to generate prohibited content.
