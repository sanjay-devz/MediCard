# MediCard

MediCard is a static emergency card builder with browser-local profile storage, PDF/print export, a Vercel health endpoint, and optional Vercel Web Analytics and Speed Insights.

## Deploy to Vercel

Import this repository in Vercel and set the project root to the directory containing `index.html` and `vercel.json`. This is a plain static site; it has no build step or package installation requirement. Vercel serves the root HTML/CSS/JavaScript files and automatically exposes `api/health.js` at `/api/health`.

After deploying, verify the site and health endpoint:

```sh
curl -fsS https://YOUR_DEPLOYMENT_URL/api/health
```

The endpoint should return JSON with `ok: true` and `service: "medicard"`.

## Vercel Web Analytics and Speed Insights

The static HTML includes the Vercel tracking bootstrap scripts. Enable **Web Analytics** and **Speed Insights** in the Vercel project dashboard, then redeploy. These features require the dashboard toggles and a successful deployment before Vercel serves their tracking routes or records data. Check the browser Network panel for requests under `/_vercel/insights/` and `/_vercel/speed-insights/` after deployment.

## Local preview

Serve this directory with any static web server and open its root URL. The Vercel-only tracking routes and `/api/health` endpoint are provided by Vercel and will not run on a basic static server.
