# Contributing a Samsung Frame TV preset

**Every new or revised TV specification requires a photo of the completed frame installed on the exact TV being submitted.** A render, slicer screenshot, partial assembly or test coupon cannot establish physical fit. Code-only and documentation-only changes do not require a photo.

## Add one record

1. Copy [tvs/LS03FA-50.json](tvs/LS03FA-50.json) to `tvs/SERIES-INCHES.json`. Use a specific series or regional variant when the chassis differs. Use uppercase letters, digits, hyphens and underscores. Keep the size out of the series name.
2. Choose an unused stable integer ID from 1 through 5000. IDs identify presets independently of screen size. Keep existing IDs unchanged. The original 50-inch preset uses 50. Another 50-inch TV needs a different ID.
3. Replace every measurement and the source URL. Use the manufacturer drawing for that exact model or a public measurement record. Always check the actual set. No changes to Python, JavaScript or OpenSCAD are needed for another compatible rectangular TV.

| Field | What to measure |
|---|---|
| series, diagonal_inches | Model family or variant and nominal whole-inch screen size |
| width_mm, height_mm | Bare chassis in landscape orientation, excluding stand, removable bezel and projecting sensor |
| depth_mm | Chassis depth at the edge |
| sensor_right_mm | From the TV's right edge to the nearest sensor edge, facing the display |
| sensor_width_mm | Width of the entire bottom sensor housing |
| source | Public HTTPS measurement reference |

Set both sensor fields to zero only when no relief is needed. The generator assumes a wall-mounted rectangular chassis and at most one bottom relief. For other geometries, discuss the required CAD changes before submitting a preset.

## Build and test

From the project root, with Python 3.10+ and OpenSCAD installed, run the following.

```sh
python3 televisions.py
python3 -m unittest discover -s tests
python3 build.py --site-only
python3 verify.py
```

Open `dist/index.html`, choose your model and download its print kit. Check TV.json, Plan.csv and Magnets.csv against the set. Follow [PRINTING.md](PRINTING.md) for coupon testing, safe retention and assembly. Check both profiles and all plate layouts digitally. Physically complete at least one full build for each submitted TV. State exactly which combination you tested.

- Confirm the frame sits square, without pressure on the panel or visible clipping of a full-screen image.
- Check all four corners, vents, controls, remote and applicable light or motion sensors.
- Check each magnetic target and clearance. Test retention with the frame supported and independent anti-drop restraint in place. Record slipping, sag, gaps and any adjustments. A photo cannot establish holding strength.
- If a test fails, resolve the issue and retest before requesting approval.

## Submit photographic evidence

Open a pull request and fill out the template. Use a separate level-three heading for each changed record. The heading must match its filename without .json. For example, a change to tvs/LS03FA-50.json uses this heading.

```markdown
### LS03FA-50
```

Drag a unique photo into the **pull request description** below that heading using GitHub’s attachment uploader. Show the whole installed frame with all four corners and a visible screen border. Add close-ups if the relief or joints are hard to see. Use your own pictures and remove location metadata, reflections of people, serial numbers and personal information. Do not commit photographs to the repository. Attachments on a public PR may be public.

Include the full model code, year, data source, measurements, tested profile, plate, material, magnets, observations and test duration. Include any deviations from the stock design. Editing the description reruns the check.

## Reviewer checklist

The automated check looks for a distinct GitHub-uploaded image reference per added or modified JSON file. It does not authenticate the photo or verify what it shows. Inspect the image and the fit report before approving. Confirm source, model, dimensions, clearances and the configuration actually tested. Ask for missing evidence. Do not infer that other sizes or configurations have been physically tested.

Maintainers should require the **TV specs and installed-frame photos** check and a human review on the default branch. Direct pushes bypass the PR check. The four original LS03FA records are drawing-based prototypes without submitted fit photos. They are not retroactively certified.
