# SkillSwap

A skill-exchange platform for students: teach what you know, learn what you love. Built as a school project with plain HTML, CSS and JavaScript (no framework, no build step). The interface is in French.

## Features

- Browse ads with filters by type (offer / request), domain, and keyword search
- 5-step form to publish an ad, with validation and a live preview
- Published ads are saved in the browser (`localStorage`) and appear in the list and in your dashboard
- Dashboard with tabs: your ads (with delete), messages, editable profile, help
- Responsive layout with a mobile menu, keyboard-friendly focus styles, and reduced-motion support
- User input is escaped before rendering (no HTML injection)

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8000
```

## Project structure

```
index.html        Home page
annonces.html     Ad listing and filters
publier.html      Multi-step publishing form
dashboard.html    User dashboard
css/style.css     Shared styles
js/app.js         Shared nav/footer, data, and page logic
```

## Deploy on GitHub Pages

Repository **Settings → Pages → Deploy from a branch → `main` / root**. The site is fully static.

## Notes

- Demo data only: the sample ads, messages and testimonials are fictional.
- There is no backend: data lives in the visitor's browser and is not shared between users.

## Ideas for next steps

- Real backend and authentication (Firebase, Supabase, or Node + a database)
- Messaging between users, ratings after an exchange
- Edit an existing ad

## License

MIT
