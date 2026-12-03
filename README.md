# Billing grid walkthrough

Static page protected by a password set in Vercel.

## Deploy

1. Push this folder to GitHub and import it in Vercel (Framework Preset: Other, no build command)
2. In Project Settings > Environment Variables, add `WALKTHROUGH_PASSWORD` with the password you want
3. Deploy, or redeploy if the project already existed when you added the variable

Visitors see a page asking for the password only. Once entered, it is remembered in that browser for 12 hours.
