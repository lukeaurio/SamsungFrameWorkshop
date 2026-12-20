# Frame Workshop • source edition

An OpenSCAD model, a Python build script and a Three.js viewer for compatible wall-mounted Samsung Frame televisions. The default is a 50-inch TV, Classical moulding and a Bambu P1S. Unzip the project before using it.

## Licensing

[PolyForm Noncommercial 1.0.0](LICENSE) covers the software. [CC BY-NC-SA 4.0](LICENSES/CC-BY-NC-SA-4.0.txt) covers original creative design elements and guides. For commercial licensing, contact the repository maintainer. See [licensing details](LICENSING.md) for attribution and scope.

## Build the site and a printable project

Extract this ZIP to a new folder. It includes the earlier TV catalog, GitHub workflows, viewer, development server, OpenSCAD model and a command-line print exporter. Install Python 3.10+, OpenSCAD with CLI support, and Node.js 20+. No pip or npm packages are required. Run from the project root.

    python build.py

The default build creates dist/index.html, dist/catalog.json and the standalone Customizer model dist/Frame.scad. It also renders a 50-inch LS03FA Classical Gesso kit for the P1S in dist/print. That folder contains the configured SCAD, an STL ZIP, one multi-plate 3MF and a ZIP of individual 3MF plates. The catalog starts with Smooth selected so you can choose any finish. The native print target defaults to Gesso.

To render just the kit, even in a clean checkout without a website build, run the following.

    python build.py --kit --tv 50 --profile Classical --plate 256 --texture Gesso

Use the stable numeric ID in tvs/*.json, not the advertised diagonal. Profiles are Classical and Modern. Plate codes are 180, 256 and 320. Textures are Smooth, Stipple, Gesso and Wood. Use --out to choose a different kit folder. Set NODE or OPENSCAD to override the executable paths. For a site-only build run python build.py --site-only. The local editor and site-only build do not need Node.

### Render directly inside OpenSCAD

Run python televisions.py to generate dist/Frame.scad, or open the configured SCAD in any kit. Choose texture in the Customizer. Use mode trim_coupon for a small sample or trim for a single decorative piece. Render with F6 and export STL. A full textured assembly has many triangles. Render individual pieces instead of fusing the entire assembly for printing.

    openscad -o sample.stl -D 'texture="Gesso"' -D 'mode="trim_coupon"' dist/Frame.scad

This command uses POSIX shell quoting. The template at model/Frame.scad also runs directly in Custom TV mode. All relief geometry, including sensor cuts and miters, runs inside OpenSCAD. The build uses Node only for plate layout and archive packaging. The offline viewer has a JavaScript implementation of the relief algorithm so it can work without a desktop CAD install. If you change texture math, update both implementations and run node tests/native.cjs.

## Add another television

Copy one JSON file in [tvs/](tvs/), enter the new chassis measurements and run `python televisions.py` to generate `dist/Frame.scad`. See [contributors.MD](contributors.MD) for the field definitions, fit tests and **mandatory completed-frame photo** for TV additions or revisions. The original LS03FA records are unverified prototypes. The [pull request template](.github/pull_request_template.md) and TV contributions workflow collect evidence for review.

Keep the repository layout at the Git root, including .github. In branch rules, make the TV specs and installed-frame photos check required and require a reviewer. The workflow cannot set repository rules itself.

## Magnetic edition

The keyed plates register the backs of glued rail joints. Classical trim now has one more part per side than its backing, so always regenerate both layers. Older parts are incompatible. Read PRINTING.md for coupon tests, material guidance and retention limits. Each new print kit includes PRINTING.md and Magnets.csv.

Parameters in model/Frame.scad are in mm except mag_percent. The magnet seat depth is mag_thickness minus gap plus mag_air. Leave clearance for adhesive, protective film and print tolerances. mag_play is per side. mag_back is the distance along the return from the back of the face to the pocket start. The mag_overrides array accepts [side, piece, local center] entries. Edit this in a model dedicated to the measured configuration. An override in the shared source affects every preset with that piece number. Check the printed table again after changing dimensions or printer. The assembler uses split coordinates in echo records to retain precision and emits a shape signature for equivalent parts. Include new per-piece features in the signature if extending the model.

## Use it immediately

Run the release build below if dist is absent. Open **dist/index.html** in a WebGL browser. No server, network, package install or CAD software is required for the compiled presets. Switch size, profile or plate, then choose **STL kit** for the corresponding STL files, configured Frame.scad and Plan.csv. The Section view shows the actual test coupons. Read PRINTING.md before printing or mounting.

## Edit the model and see the result

Install Python 3.10+ and the OpenSCAD command-line executable. The build uses only the Python standard library. It was tested on Linux with OpenSCAD 2021.01. Use python3 or py instead of python where appropriate. Run these commands from the extracted project directory.

    python serve.py

Open http://127.0.0.1:8765/ in a browser on that same machine. Edit **model/Frame.scad** or a TV JSON record and save. The editor checks the source hash every 2.2 seconds, reloads the saved defaults and renders fresh meshes. A render can take several seconds. Changes to HTML or JavaScript need a browser refresh. Stop the server with Ctrl+C.

To try different dimensions without modifying the source, choose Custom in the corresponding selector, change the numeric fields and click Render with OpenSCAD. Use OpenSCAD to download a configured copy before reloading. Browser settings are temporary and never overwrite your project. To make changes permanent, edit the model defaults in the source. Set DEFAULT in televisions.py to choose a different startup TV. Local editing is intended for trusted project files on your own machine.

If OpenSCAD is outside PATH, set OPENSCAD to the executable path. For example, on macOS use the following command.

    export OPENSCAD=/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD

On Windows PowerShell use the console executable if available.

    $env:OPENSCAD = 'C:\Program Files\OpenSCAD\openscad.com'
    py serve.py

## Release a new offline site

    python build.py
    python verify.py

Build renders every combination via the OpenSCAD CLI. Set JOBS=1 for lower memory usage. Share dist/index.html directly or serve that file on a static host. dist/catalog.json is an intermediate for quick UI rebuilds. After editing only web assets, run the following commands.

    python build.py --web-only
    python verify.py

The fast build refuses a stale SCAD revision. Use a full build after changing CAD. A deployed copy must be replaced after rebuilding. No hosting account or external service is involved.

## How the files connect

1. **televisions.py** compiles the tvs/*.json records into a standalone copy of **model/Frame.scad**. The template opens in Custom mode and defines segmentation, relief, joints and printable geometry. The printed module is shared by the part exports and assembled model. The place module applies and emits the same assembly transforms.
2. **build.py** reads the Customizer header and requests the layout using OpenSCAD echo output. It renders each distinct part as a binary STL, validates bed bounds, counts assembly instances and generates each ZIP. A digest identifies identical meshes across presets.
3. **web/app.js** displays the SCAD meshes and assembly transforms. **web/print.js** adds optional physical trim relief, packs plates and writes the selected meshes to STL and 3MF. **web/template.html** contains the layout and style. **vendor/** contains Three.js r160 and its MIT license.
4. **serve.py** reruns the same compiler for the current inputs on loopback. **verify.py** checks source revisions, configured CAD, assembly quantities, ZIP integrity, closed mesh edges and byte identity between preview and print files.

## Maintaining the interface

Keep editable scalar assignments above the mode selector on their own lines, in the form name = 12; with decimal numbers or double-quoted strings. The build derives the three preset axes from the tv, profile and plate Customizer choice lists. Zero is reserved for manual values. Only edit the JSON catalog for a new TV. The generator supplies TV_OPTIONS and TV_ROWS automatically. To change the classical cross section, edit contour in the SCAD model. Coordinates are distance across the nominal 44 mm face and height above the backing. Keep an adequate base and update the clipping height if raising the relief beyond its current envelope.

New part types require an export branch in printed, a placement, and a stable filename in build.py. Changes to the echo record format also require a corresponding reader update. Keep the SCAD file standalone so the exported copy remains portable. The viewer and custom server do not execute uploaded SCAD.

This is a prototype. Digital checks do not establish physical attachment, clearances or load capacity.

## Surface and plate exports

The browser offers Smooth, Fine stipple, Antique gesso and Wood grain for both profiles. Smooth is the default. The texture generator is part of this project and runs locally without BumpMesh or a slicer plugin. It uses the cross section, cutout coordinates, miter flags and assembly origins from OpenSCAD. Physical relief is generated only on the decorative trim and its sample. Wood runs along each rail and restarts at corners. The three relief styles have nominal peaks of 0.20, 0.30 and 0.245 mm respectively. Filament, nozzle, layer height and slicer simplification affect visibility. The optional manual BumpMesh workflow is in PRINTING.md.

The source catalog compiles 36 base layouts for the four supplied TVs. Veneer is the flat 1.6 mm facing for textured Modern, chosen automatically. The viewer calculates the final relief on demand. The exported SCAD file selects the active texture. The separate Veneer setting is the flat Modern face. Textured trim uses an unchamfered seam, a tiny draft on vertical steps and a common noise field along each rail. Changes to the profile or segmentation should be checked against the relief generator.

- **All plates** exports one unsliced 3MF project with repeated parts and test pieces. The test group includes one spare strap. Production counts exclude the test group.
- **Individual plates** exports a ZIP with one independent 3MF per plate, guide, part list, CAD, magnet locations and plate coordinates.
- **STL kit** exports unique meshes for the selected finish. Use Plan.csv for quantities and Plates.csv for placement and the extra test strap.
- **Section** displays the trim sample where applicable. Finish color is only a preview.

The 3MF exporter targets Bambu Studio's project layout and OrcaSlicer. It uses the BambuStudio-02.00.00.00 compatibility marker, names Frame Workshop as designer and writes the standard core mesh plus slicer-specific plate metadata. Generic 3MF readers can display all items on one large canvas. For those readers use individual files. The project offers a reference printer and nozzle only. Always choose your actual machine and slicing presets and check the preview. No machine instructions or G-code are included. Plate packing uses 4 mm gaps and reserves the lower-left corner on the 256 mm class. It does not model machine-specific tooling, wipe towers or brim growth.

Node 20+ can run the export tests after build.py. No npm install is needed.

    node tests/print.cjs
    node tests/native.cjs
    node compare.cjs

The second command makes a four-finish comparison in dist for the 50-inch Classical P1S. From the low-Y edge up the plate the samples are Smooth, Stipple, Gesso and Wood. The browser bundles fflate 0.8.2 with its license to write archives locally. Large textured exports can take several seconds. The Pages workflow runs layout checks and compares native relief triangles with the viewer before deployment. Its default print output is available as a separate Actions artifact.
