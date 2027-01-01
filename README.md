<p align="center">
  <a href="https://ubiquiti-in-the-box.dimitropoulos.dev">
    <img src="docs/header.webp" alt="Ubiquiti In The Box: every mount, cable and screw that comes with your gear, in one PDF.">
  </a>
</p>

<h3 align="center">
  <a href="https://ubiquiti-in-the-box.dimitropoulos.dev">ubiquiti-in-the-box.dimitropoulos.dev</a>
</h3>

**Do you have a lot of random Ubiquiti parts and pieces lying around, and you can't figure out what they're from?**

With this site you can select all the items you own and print off a PDF that shows you all the parts that came with each of them. Now you just flip through the pictures to locate the part.

## How it works

### 1. Select your products

Search by name, model or description, and check what you want. Click a photo to see it full screen, or a name to open the product in the Ubiquiti store.

![Searching for "g6 180" with two products already selected](docs/select.webp)

You can do it all from the keyboard: <kbd>/</kbd> to search, <kbd>↑</kbd> <kbd>↓</kbd> to move, and <kbd>Enter</kbd> to select. That also clears the search, so you can type the next one right away.

### 2. Press Generate PDF

Boom. It's made right in your browser and downloads when it's done.

![Six products selected, and a message that the PDF has downloaded](docs/generate.webp)

### 3. Open your PDF

It starts with a table of contents. Then every product has a page with a photo of what's in its box.

It's made for A4 paper. If yours is US Letter, change that in the settings at the top right.

![The table of contents, and the page of the Cloud Gateway Fiber](docs/pdf.webp)

### Want several photos on a page?

Print the PDF that way. Most print windows have a "pages per sheet" setting, and this is what 4 looks like:

![Four products on one sheet of paper](docs/print.webp)

## On your phone, and in the dark

![The product list in the light theme and the selected products in the dark theme, on a phone](docs/phone.webp)

## The whole catalog

If you want everything, there's [one big PDF](https://raw.githubusercontent.com/dimitropoulos/ubiquiti-in-the-box/refs/heads/main/in-the-box.pdf) with every product that has a photo. It checks for new products every day.

## Run it yourself

You need [Node.js](https://nodejs.org) 26 and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev
```

Then open http://localhost:5173.

---

Unofficial. Not made or endorsed by Ubiquiti. Photos and names are theirs.
