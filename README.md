# Brain in a skull

![A glowing, coloured brain inside a see-through skull, with a timeline along the bottom](pictures/whole.jpg)

A 3D brain made out of your notes or saved AI chats. Each light is one note, and lines join the ones about similar things. Press play and watch it grow.

**See it:** https://brain-in-a-skull.pages.dev

There are no words in it. Only dates, sizes, topics and links are kept, so you can show it to people without showing them your notes. The dates and how many notes you wrote each day are still visible, so have a think before you put yours online.

Click a light to see what it's joined to:

![One light with lines running to the six lights it is linked to](pictures/links.jpg)

![The brain and skull from the side](pictures/side.jpg)

## Run the demo

    python3 -m http.server 8000 -d site

Open http://localhost:8000 in a browser.

## Use your own notes

1. Edit `topics.json`. Each topic has a name, a colour, a position in the brain and the words that belong to it. Notes that match nothing go in the last topic.
2. Run `python3 build.py ~/my-notes` on a folder of Markdown files. It needs more than 30.
3. Open the page again.

Topic names are shown on the page, so keep them dull if you plan to share it. `topics.json` holds your word list: don't publish that file if the words are private.

## What's inside

- `build.py` sorts the notes into topics, finds related ones (TF-IDF) and places them inside the brain. Plain Python, nothing to install.
- `bake.mjs` sculpts the brain and skull from maths. The results are already in `site/`; to remake them: `node bake.mjs site`
- `site/` is the page itself, drawn with [three.js](https://threejs.org) (MIT licence, included).

MIT licence.
