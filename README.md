# كتب وله — Kutub Wala

Static website for the Kutub Wala publishing house: its releases, the publisher's note on each book, reader reviews, and where to find each book in Kuwait's libraries.

## Structure

```
index.html      Entry point (Arabic, RTL)
styles.css      All styles
data.js         Book and site data
logo3d.js       Animated 3D logo
app.js          Rendering and routing
assets/         Logos, backgrounds, frame, book covers
```

## Running locally

No build step. Serve the folder with any static server, for example:

```sh
python3 -m http.server 8000
```

then open http://localhost:8000.
