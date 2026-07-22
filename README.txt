MOHTASHEMA DESIGNS — WEBSITE
=============================

WHAT'S IN THIS FOLDER
----------------------
index.html    -> the shop page (structure & content)
style.css     -> all the shop's design (colors, fonts, spacing)
script.js     -> the shop's cart, search, menu, product display
server.js     -> the server that runs everything (edit the password here)
products.json -> your product data — edited via the admin page
admin.html    -> the admin page (add/edit/delete products, no coding)
admin.js      -> admin page logic
admin.css     -> admin page styling
mohtashema-logo.png -> your logo, shown centered in the navbar
README.txt    -> this file

There are no sub-folders on purpose — everything lives together.


HOW TO VIEW IT IN VS CODE
---------------------------
This site has a small custom server (server.js) that powers the
admin page. You need Node.js installed (free, from nodejs.org — if
you're not sure, open a terminal and type "node -v"; if it shows a
version number you already have it).

To run everything:
1. Open this folder in VS Code.
2. Open a terminal inside VS Code (Terminal > New Terminal).
3. Type:  node server.js
4. You'll see:
     Website -> http://localhost:3000
     Admin   -> http://localhost:3000/admin.html
5. Open those links in your browser. Leave the terminal running —
   closing it turns the site off.


THE ADMIN PAGE (add products, prices, colours, photos, stock — no coding)
---------------------------------------------------------------------------
Go to:  http://localhost:3000/admin.html

Default password:  mohtashema2026

IMPORTANT: open server.js, find this line near the top, and change the
password before giving this to your client:
   const ADMIN_PASSWORD = "mohtashema2026";

From the admin page your client can, with zero coding:
- Add a new product: name, category, price, sizes, in stock or not
- Tick every colour a piece comes in from the fixed colour list
  (White, Black, Red, Beige, Green, Gold, Ivory, Sand, Blue, Gray, Brown)
- Click "Add Photo" under any ticked colour to upload a picture of the
  garment in that colour — it shows as a small preview right there,
  and "Remove" clears it again.
- Edit any existing product (colours and photos are pre-filled)
- Click a product's "In Stock" / "Out of Stock" badge to flip it instantly
- Delete a product

Every change saves straight into products.json and appears on the real
site immediately (just refresh the site tab). Colour photos are saved
directly inside products.json — no separate image files or hosting
needed.

This is fully self-contained — no Firebase, no Google, no outside
service. Everything lives in this folder, on your own machine (or
whatever computer/server you eventually run "node server.js" on).


HOW THE COLOUR PHOTOS SHOW UP ON THE SITE
--------------------------------------------
Once a colour has a photo attached in the admin page:
- The product card in the shop grid uses that photo automatically
  (it picks the first colour that has one).
- On the product page, each colour swatch shows that photo as a small
  circle, and clicking it swaps the main photo to match.
- The same photo shows up in "You May Also Like" and in the cart.
Colours without a photo yet just show as a plain colour circle until
one is added.


HOW TO CHANGE THE PRODUCTS / PRICES
--------------------------------------
Easiest way: use the admin page above — no file editing needed.

If you ever want to bulk-edit by hand instead, the data lives in
products.json. Each colour is stored as {"name": "Black", "photo": ""} —
keep that shape if you edit it directly.


HOW TO ADD YOUR OWN LOGO IMAGE
---------------------------------
The navbar shows your logo centered, image-only (no text next to it).
Just save your logo file in this SAME folder (no sub-folder) as:

  mohtashema-logo.png

That's it — no code changes needed. If that file isn't present, the
navbar automatically falls back to showing the text "MOHTASHEMA" so the
site never shows a broken image icon.


CLICKING A PRODUCT (product page / quick view)
---------------------------------------------------
Clicking anywhere on a product card (the photo or the name) opens a
full detail view with:
  - Colour swatches (with real photos once added in admin) and size buttons
  - A "Size chart" link that opens a measurements table
  - Quantity selector
  - "Add to Bag" and "Buy Now" (Buy Now adds the item and immediately
    opens Instagram with the order copied to the clipboard, ready to paste)
  - "You May Also Like" — related items from the same category

The size chart table (XS–XL measurements) is in index.html — search for
"Size Chart" to find and edit the numbers.


ORDERING — VIA INSTAGRAM (no WhatsApp, no phone number shown)
-------------------------------------------------------------------
There is no phone number or WhatsApp link anywhere on the site, as
requested. Every "order" or "contact" action instead:
1. Copies a neatly formatted order summary to the visitor's clipboard.
2. Opens Instagram (@mohtashema_designs) in a new tab so they can
   paste the order straight into a DM.

This applies to: the cart's "Checkout via Instagram" button, each
product's "Buy Now" button, "Book a Fitting", the contact popover,
the footer CTA, and the size-chart / custom-sizing notes.

To change the Instagram handle, open script.js and edit:
    const INSTAGRAM_USER = "mohtashema_designs";


CONTACT INFO ALREADY WIRED UP
---------------------------------
- Instagram: @mohtashema_designs (DM link used for all orders/contact)
- Facebook: your provided link
- No phone number, no WhatsApp, no email, and no store address are
  shown anywhere, as requested.

The "Contact Us" link (top-left) opens a small popup with Instagram
and Facebook only.


THE CART
----------
- Fully working: add, change quantity, remove.
- Saves in the visitor's browser (localStorage) so it survives a refresh.
- "Checkout via Instagram" copies a message listing every item, quantity
  and the total to the clipboard, then opens Instagram so the customer
  can paste and send it to you directly — no payment gateway needed.
- Currency is set to EGP. To change it, open script.js and edit:
    const CURRENCY = "EGP";


PUBLISHING THE SITE (making it public)
------------------------------------------
Because this version has its own server (server.js) and a real admin
page, "drag and drop" static hosts like Netlify Drop won't work —
you need hosting that can run Node.js.

Good free/cheap options that run Node.js:
- Render.com (has a free tier, easy "connect your project" flow)
- Railway.app
- A small VPS (DigitalOcean, Hostinger VPS, etc.) if you want full control

Whichever you pick, the steps are basically:
1. Upload this whole folder (or connect it via GitHub).
2. Tell the host to run:  node server.js
3. Set the ADMIN_PASSWORD (server.js) to something private before going live.
4. They give you a live URL.

If this step feels like a lot, just say so — I can walk you through
whichever host you pick.


DESIGN NOTES
--------------
Fonts: Cormorant Garamond (headings) + Jost (body), loaded from Google
Fonts — needs an internet connection to display correctly.
Colors: warm linen background, deep ink-green, muted antique gold,
sage accent — chosen to feel calm and considered rather than flashy.
