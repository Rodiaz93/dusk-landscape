# Hotel Crepúsculo

A hotel that stands in the dusk landscape. Zoom in at a window to meet whoever is staying there, then through the painting on their wall to another landscape with a hotel of its own. It goes on for as long as you do. A telephone is ringing somewhere on the way down.

It is a plain web page with no libraries and no build step. To run it, serve this folder and open it, for example with `python3 -m http.server`.

- **Where things come from:** a room's address decides everything about it, so `304-207` is the same room for everyone. `js/tree.js` holds the building, `js/world.js` and `js/room.js` furnish it.
- **How it is drawn:** `js/terrain.js` paints the ground and sky pixel by pixel, `js/draw.js` is the pen for everything else, and `js/palette.js` turns the result into dots of a few inks.
- **Who is staying:** looks and habits are in `js/guests.js`, and what they say is in `js/text`, in English, Spanish and Portuguese. A new guest needs an entry in all four.
- **How it sounds:** `js/audio.js` makes the music, the weather and the telephone as it goes along.
- **The typeface:** drawn in `tools/glyphs.txt`. After a change, run `python3 tools/makefont.py`, which needs `fonttools` and `brotli`.

Run the tests with `bun test hotel/test` from the top of the repository.
