# Stylcetics

Dallas interior styling and design studio website.

## Local preview

Open `index.html` through any static server, for example:

```bash
python3 -m http.server 4173
```

## Booking and contact

- Consultations book through the studio Calendly: https://calendly.com/stylcetics
- The contact form posts to Web3Forms, the same service used on https://stylcetics.com
- The public Web3Forms access key lives in `js/config.js` as `web3formsKey`
- If the form request fails, the page shows an error and a mailto link to `hello@stylcetics.com`. It never reports a fake success.

To rotate the form key, replace `web3formsKey` in `js/config.js` with the new Web3Forms access key.

## Content sources

Service names, prices, founder story, location, and social links come from stylcetics.com. Project photography includes rooms supplied by the studio owner.
