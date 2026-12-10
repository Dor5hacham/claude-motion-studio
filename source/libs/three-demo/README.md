# three-demo

Source of `site/vendor/three-demo.js`, the bundle behind the
`three-configurator` card (Product configurator) in `index.html`.

The page opens from `file://`, so it cannot load ES modules. esbuild bundles
`three-entry.js` and Three.js into one classic script. The script sets
`window.LIBS_THREE`, and `site/catalog/techniques/libs.js` uses it to register the card.
`LIBS_THREE.THREE` is the whole Three.js namespace; `site/catalog/techniques/libs-2.js`
uses it for the `l2-three-island` and `l2-three-flight` cards.

## Rebuild

Run these commands in this folder in any terminal (bash on macOS or Linux, Git Bash or PowerShell on Windows):

```
npm install
npm run build
```

The build overwrites `../../../site/vendor/three-demo.js`.
The committed bundle starts with a hand-written header comment (versions, license
and source). The build does not write it: esbuild keeps the three.js license
comment at the end of the file (`--legal-comments=eof`). Put the header back after
a rebuild. `three-entry.js` is under the repository's MIT License.
Afterwards, delete `node_modules` and `package-lock.json` so that no install stays in `source/libs/three-demo`.

## Versions

- three 0.186.1 (MIT, see `site/vendor/three.LICENSE.txt`)
- esbuild 0.28.2
