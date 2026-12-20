# Frame Workshop • Magnetic prototype

For a wall-mounted, landscape LS03FA. This overlay has one inward-facing magnet seat per rail. The positions are design assumptions. Confirm the actual attraction points on your TV before ordering a full set or printing full rails. No pull, shear, thermal, mounting or lifetime test has been performed. The frame is decorative and must never support the TV.

## First prints

1. Print Coupon.stl and test a single rectangular 20 × 10 × 2 mm magnet magnetized through the 2 mm thickness. The long edge follows the rail. The printed seat is 20.4 × 10.4 × 0.8 mm. The face of the magnet projects 1.2 mm from the return. With the frame centered the nominal remaining clearance is 0.3 mm before adhesive, protective film and print error. Allow for those thicknesses. Do not force it onto the TV.
2. Print Joint-B.stl on the left, Joint-A.stl on the right and one extra Strap.stl. Print as exported with keys up. Butt the two recessed ends together. Flip the strap keys down into the two square sockets. The strap should seat without force. The keys locate parts during gluing. They are not snap locks. Adjust fit if needed, starting at 0.20 mm per side. Use a second pair to test bonding, filling and paint. For Classical also print Trim-Coupon.stl to test the decorative finish.
3. Hold the secured coupon at each intended position. Check the actual magnetic targets, polarity, edge clearance, image, controls and vents. Use Magnets.csv to locate centers clockwise along each side as viewed from the front. The corner column starts at the outer frame corner, not the TV. Subtract (Outside minus TV width) / 2 to measure from the corresponding TV corner. The local column measures from each piece start. Check the entire width of the magnet. If a position misses its target, change mag_percent or set mag_overrides in the model, then regenerate the kit. Recheck after any size or segmentation change.
4. Print the entries marked yes for sensor relief in Plan.csv and check them against the TV. The classical layer can span a different set of pieces. Only proceed when the coupons and sensor fit. A single coupon cannot establish load capacity.

## Build and finish away from the television

Use one kit only. Plan.csv gives counts, including repeated plates. The printed test pieces are extra. Check exclusion zones, supports and brim clearance in the slicer. Default usable lengths are 170, 246 and 310 mm. H2D assumes single-nozzle operation. The defaults for the 50-inch Classical P1S are 16 rails, 20 trim pieces, 12 straps, 4 elbows and 16 separately purchased magnets.

Dry-fit rails face down on a flat protected bench. As viewed from the front, start Top-01 at top left and number each side clockwise. Bottom runs right to left. Mirror this layout on the bench. Check the diagonals. The 45 degree miters take keyed L plates. The straight seams take 36 mm straps centered over the seams. The rear recess is 2 mm deep with a 1.8 mm plate and allowance for adhesive. The 0.8 mm keys face into the sockets. The shallow grooves vent excess adhesive.

Bond mating ends and plates using a filament-compatible adhesive. With 3D Gloop use the formulation for your actual polymer. Keep mating surfaces unpainted and follow the product label and safety data sheet. Clamp flat until set and let the assembly fully cure before moving. Keep glue out of the magnet pockets. Support long rails during handling.

Classical mouldings print flat back down. Flip the assembled backing face up. Lay the trim out independently, largest roll outward, with the short end pieces against the miters. The seams deliberately cross the backing joints. Match by side and sequence, never pair trim and backing by number. Bond the flat backs and let cure. Smooth Modern rails need no trim.

Straight joints have filler bevels in the smooth version. For texture, see finishes below.

## Magnetic retention

Use an adhesive rated for both magnet coating and printed polymer. Verify polarity individually, bond into the prepared pockets and cure off the TV. Keep loose magnets out of reach of children and pets. The kit includes neither magnets nor a safety tether. Do not rely on catalog pull ratings to predict sliding resistance. Test the complete frame under support on a representative fixture. Use independent anti-drop restraint anchored separately from the TV before leaving the frame installed. If retention, clearance or heat stability is uncertain, leave the frame off. Never drill into the TV or attach anything to the display.

## CAD reference

In Frame.scad use mode segment or trim, side 0 to 3 clockwise starting at top, piece starting at 1. Other modes include strap, elbow, coupon, trim_coupon, joint_a and joint_b. Render with F6 and export STL. The assembly mode is for inspection. Use the project build for updated ZIPs and placement tables.

[Samsung LS03FA drawings, pages 1 and 10](https://www.hillresi.com/wp-content/uploads/2025/05/Dimensions_-Frame-LS03FA.pdf) supply the body and sensor references. No magnetic target map is assumed.

## Plate downloads and finishes

Open the 3MF as a project in OrcaSlicer or Bambu Studio. It contains geometry and named plates, without sliced toolpaths. Confirm printer, nozzle, filament, bed type, margins, exclusions, brim, cooling and layer height before slicing. The selected plate size is a starting layout. For 256 mm the reference machine is a P1S. Other models using this size may have different exclusions. The 320 class assumes the H2D single-nozzle bed. Use Print by layer. Slice only the sample plate first. It includes the coupons and an extra strap for the joint test. Plate membership is slicer-specific. If your slicer merges plates, use the individual plate files in the plate bundle.

Smooth finish only • Bondo glazing and spot putty is optional for small cosmetic gaps. Use compatible primer and thin coats on a test print first. Sand gently with a shaped block. Keep filler away from mating surfaces. Follow product ventilation and protective equipment instructions.

Textured finish • Skip Bondo, heavy primer and sanding on textured faces. Dry-fit seams carefully, align the peaks and keep adhesive off the relief. Print the decorative layer flat back down. Textured Modern uses a separate 1.6 mm face layer called Veneer in OpenSCAD. Glue it like the Classical moulding. Test a 0.12 mm layer height with a 0.4 mm nozzle. Texture can soften visible print lines but cannot close physical gaps.

Frame.scad generates fine stipple, antique gesso and wood grain on the decorative layer. Select texture and set mode to trim_coupon for a quick test or trim for a specific side and piece. Render one part at a time. Full textured assembly rendering can be expensive. For Modern with texture, print the separate face pieces as well as the structural rails. The generated ZIP and 3MF already include these pieces. A separate optional workflow is to load smooth Trim files into BumpMesh, include only the visible relief, exclude ends, sensor cutouts and glue surfaces and start with a small displacement. Use the smooth coupon first. Avoid double texturing. Do not apply Bondo to BumpMesh surfaces either.
