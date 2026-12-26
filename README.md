# Healthy Choices

Say, snap or type what you're eating or craving, and get one easy way to make it better. It respects your diet and foods you avoid, and only talks about food.

## How it works

- **Page** (`src/`): React and Tailwind. Shrinks photos and converts recordings to WAV in the browser.
- **API** (`worker/`): a Cloudflare Worker that also serves the page. It holds the API key, checks limits, and calls:
  - Claude Haiku 5.5 for the critique (`worker/critique.ts`, which also holds the prompt)
  - Whisper on Workers AI for speech to text (`worker/transcribe.ts`)
- **Food only:** the model labels each request. Unless the label is `food`, the server replies with a fixed message and drops the model's words.
- **Storage:** no meals, photos or recordings. Diet settings and the current conversation stay in the browser. The only stored server data is a daily request count.

## Run it

```bash
npm install
cp .dev.vars.example .dev.vars   # then add your Anthropic API key
npm run dev                      # http://localhost:5173, everything except voice
npm run dev:voice                # with voice; needs `npx wrangler login` first
```

Browsers only allow the microphone on `localhost` or HTTPS, so test on a phone after deploying.

## Check it

```bash
npm test         # validation, limits and fixed messages; no key needed
npm run eval     # answer quality against the real API; costs under a cent or two
```

`npm run eval` uses the key in `.dev.vars`, or `ant auth login` if that is blank (ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart).

## Deploy

```bash
npx wrangler login      # first time only
npm run deploy
```

Live at https://healthy.food-choices.workers.dev. The key is stored as a Cloudflare secret and kept between deploys. To change it: `npx wrangler secret put ANTHROPIC_API_KEY`.

## Limits

`PER_MINUTE` (per visitor) and `PER_DAY` (whole site) are in `wrangler.jsonc`. For a hard spending stop, use an Anthropic key with prepaid credit and auto-reload turned off.

## License

[MIT](LICENSE)
