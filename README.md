# Swipe Vote Mobile Web App Scaffold

Mobile-first scaffold for a swipe-based binary voting app:

- Swipe right (or tap **Yes**) to vote yes
- Swipe left (or tap **No**) to vote no
- Pull down from the top of the card view, or tap the **Results** tab, to view aggregated totals

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Notes

- This is a front-end scaffold with mocked aggregate totals in `app.js`.
- Replace the mocked result persistence with a backend API to support real cross-user aggregation.
