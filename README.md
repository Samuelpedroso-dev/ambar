# Âmbar

**A film you scroll.** One insect, one drop of resin and forty million years, rendered in real time in the browser.

### [Watch it here → samuelpedroso-dev.github.io/ambar](https://samuelpedroso-dev.github.io/ambar/)

![Eclipse](docs/capa.jpg)

| | |
|---|---|
| ![Forest](docs/floresta.jpg) | ![Resin](docs/queda.jpg) |
| ![Time](docs/tempo.jpg) | ![Inside](docs/dentro.jpg) |
| ![Dust](docs/poeira.jpg) | ![Visit](docs/visita.jpg) |

## The film

Seven scenes driven by scroll, or by the "Deixar o filme passar" button, which plays it by itself. The interface is in Portuguese.

1. **Eclipse.** A sun rises behind the stone and the title refracts through it.
2. **Forest.** Forty million years earlier, an insect flies between the trunks.
3. **Fall.** The resin runs down the bark. Sound sinks with it.
4. **Time.** Star trails close into a ring while the counter falls to zero.
5. **Inside.** Macro lens, rack focus on eyes, wings and legs.
6. **Dust.** The scanned body becomes 30,000 points, then a galaxy, then the stone again.
7. **Visit.** The exhibition room. The exhibition is fictional and the form sends nothing.

## How it is made

* **Lens.** Custom post pipeline in WebGL2 with depth of field, bloom, light shafts, anamorphic streak, halation, color grade and film grain, all in `js/pos.js`.
* **Amber.** Physical transmission plus a backlit translucency term, in `js/materia.js`.
* **World.** Forest, bark, ferns, resin, star trails and black water are written in code, with no image assets, in `js/mundo.js`.
* **Score.** Six original stems in perfect sync, written and synthesized in Python with circular convolution so they loop without a seam. The mix follows the camera.
* **Performance.** Resolution adapts to the graphics card while it runs, and refraction renders at a lower scale. Without WebGL the film still plays, as cross fading stills.

## Run locally

No build step.

```bash
python3 -m http.server 8000
```

## Credits

The insect is a real 3D scan by Geoffrey Marchal, from a model by Loïc Norgeot for Sketchfab, CC BY 4.0. Full list in [CREDITOS.md](CREDITOS.md).

Directed and coded by [Samuel Pedroso](https://github.com/Samuelpedroso-dev).
