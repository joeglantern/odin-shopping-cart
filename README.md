# The Till

The Odin Project, React, project "Shopping Cart". A practice shop whose cart is a till receipt.

- Three pages on one router (`src/routes.jsx`): home, shop and cart, under a layout with the navigation bar. The cart link carries a torn receipt stub with the number of items, read out as "Cart, 3 items".
- The shop loads the 20 products from the Fake Store API (no key). Each card has a quantity box (1 to 99), steppers and Add to cart. Wrong numbers are named under the box and the button waits; the cart holds at most 99 of one thing and says how many more fit.
- The cart is a receipt: each line with its quantity, steppers, the line total and Remove, then the total. Removing offers "Put it back", which returns the line to its place; by keyboard the focus moves to it.
- Prices are kept in cents. The cart is saved in localStorage; a copy that cannot be read is moved aside and the page says so.
- A slow API gets a note after 4 seconds and a clear failure after 10; a failed or junk answer shows "The Fake Store did not answer. Your cart is kept." with Try again. Products with a bad id, price or picture host are dropped, and a picture that fails shows the first letter.
- Styled with CSS Modules, as the course recommends. The build adds a Content-Security-Policy that allows only fakestoreapi.com for data and pictures.

Live at https://joeglantern.github.io/odin-shopping-cart/ (GitHub Pages, `gh-pages` branch). The build copies `index.html` to `404.html`, so a direct visit to `/odin-shopping-cart/shop` or a reload on the cart still draws the right page. Visits are counted with Cloudflare Web Analytics.

```
npm ci --ignore-scripts
npm test
npm run build
```
