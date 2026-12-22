# How the picture works

`draw-year.mjs` turns the last 12 months of contributions into the street of towers on my profile. A GitHub Action runs it every Monday.

To name a tower, add a line to `data/milestones.json` with the dates, a title and a short note. `kind` sets the color: `prize` is red, `hackathon` is blue and `club` is teal. Leave out the title to color the days without a label.

`draw-prizes.mjs` draws the three posters. The lettering in `glyphs.json` is [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), used under the SIL Open Font License.
