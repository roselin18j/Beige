# Beige Store (React)

React + Vite version of the Beige skin, body and hair care storefront.

## Run it

```bash
npm install
npm run dev      # local dev server at http://localhost:5173
npm run build    # production build into dist/
```

Requires Node.js 18+.

## Structure

```
src/
  main.jsx               entry point
  App.jsx                page layout + all shared state (cart, wishlist, filters, modal)
  styles.css             all styles (same design as the original HTML)
  data/products.js       product catalogue, categories, price formatter
  components/
    Header.jsx           top bar, logo, nav, login / wishlist / bag buttons
    Hero.jsx             hero banner
    ServiceStrip.jsx     shipping / Razorpay strip
    Shop.jsx             category tabs, search, product grid
    ProductCard.jsx      single product tile (+ ProductArt placeholder)
    Closing.jsx          closing banner
    Footer.jsx
    Modal.jsx            reusable overlay (Esc / click outside closes)
    modals/              Cart, Wishlist, Product detail, Login, Skin test, Try-on
```

## Catalog and checkout

Manage product data and recipes in the admin panel. The storefront reads catalog, cart, order and assessment data from Beige Backend. Set `VITE_API_BASE_URL` to the backend origin and `VITE_USER_ENDPOINT` to `/user` for local development.

## Live shade preview

Open **AI Look Advisor → Try live shades** and enable the camera. The preview needs HTTPS or localhost and a browser with WebAssembly and camera access. MediaPipe runs face tracking in the browser and draws the selected colours over the live feed.

The preview loads its versioned WebAssembly runtime from jsDelivr and its face landmark model from Google by default. For a self-hosted setup, set `VITE_FACE_LANDMARKER_WASM_URL` to the directory containing the matching runtime files and `VITE_FACE_LANDMARKER_MODEL_URL` to the model file URL.
