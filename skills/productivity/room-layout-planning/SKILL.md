---
name: room-layout-planning
description: Use for room layouts from scans, media, and measurements.
---

# Room layout planning

Use this skill when the user wants to redesign, rearrange, or furnish a room using a LiDAR/3D scan, images, video, or manually measured dimensions.

## Core workflow

1. **Clarify the project type before analyzing the current layout.** Distinguish between (a) rearranging existing furniture, (b) selecting all-new furniture for an upcoming renovation, and (c) visualizing an already chosen design. For a replacement project, treat current furniture and scan geometry as constraints/context—not as objects that must be retained.
2. **Inventory the source files before interpreting them.** Identify archive contents, 3D format, media dimensions/duration, and whether the model is GLTF/GLB or a different scene format. Extract a working copy without altering the original upload.
2. **Separate reliable geometry from scan artifacts.** LiDAR can distort mirrors, glass, glossy surfaces, curtains, dark objects, and occluded corners. Treat mirrored wardrobes as unreliable scan zones and use measured dimensions for them.
3. **Establish coordinate meaning before calculating.** Ask or infer which walls are the long and short walls, then explicitly map every object to a wall and corner. Do not infer that all listed distances lie on the same wall.
4. **Record a dimension table with units.** Keep room dimensions, wall openings, offsets, sill/radiator constraints, and every furniture dimension distinct. Preserve uncertainty labels such as “approximately” rather than silently converting them to exact values.
5. **Build a top-down plan in words or diagram.** State wall orientation, door position and offset, window/sill extent, furniture orientation, and which faces point toward which wall. When photos are available, first anchor every image to its camera direction (for example, “camera at the window looking toward the door”) and reconcile all photos with the measurements. Never infer the wall behind the camera from a cropped image. Confirm the spatial interpretation before doing derived calculations or modelling.
6. **Create 3D only after topology is confirmed.** Start with a labeled, dimensioned block model, clearly distinguishing the existing LiDAR layout from proposed replacement furniture. Do not present arbitrary blocks as a faithful reconstruction. Before sharing a local viewing link, verify in a real browser that the scene itself, its JavaScript dependencies, and its scan assets render—not merely that the page returns HTTP 200.
7. **Calculate only after the geometry is confirmed.** Check fit, remaining wall lengths, door swing, wardrobe-door clearance, circulation width, window/radiator access, and furniture depth. Use a tool for arithmetic rather than mental math.
8. **Propose multiple arrangements only when enough constraints are known.** Mark unknowns (for example table depth, door swing, radiator position) and avoid presenting an arrangement as final until they are resolved.
9. **Validate with real-world measurements.** Before recommending purchases or moving heavy furniture, require measurements for the missing dimensions and verify that the proposed clearances are usable.

## Spatial interpretation guardrails

- A wall opening on a 250 cm short wall is not automatically part of a 380 cm long wall calculation.
- “Distance from the door to the wardrobe” must include the wall on which that distance is measured and whether it refers to the wardrobe side, front, or corner.
- “Furniture is on the same long wall” describes wall assignment, not necessarily adjacency or orientation.
- If a wardrobe is flush against one short wall and one long wall, model it as a corner object; its 180 cm width runs along the long wall while its 60.5 cm depth projects across the room.
- When the user corrects the orientation, discard prior derived sums and recalculate from the corrected topology.
- Always repeat the interpreted layout in a compact text plan before asking for remaining measurements.

## Source-specific pitfalls

- Mirrors can make a LiDAR scan look like a larger room or create duplicated/fragmented geometry. Do not use mirror reflections as evidence of free space.
- A video contact sheet is useful for identifying object types and constraints but is not a substitute for scale-accurate measurements.
- A GLB may contain embedded binary buffers and textures; inspect its JSON metadata and preserve the original archive.
- Distinguish furniture height from plan-view length/depth; only plan-view dimensions affect floor layout.

## Reporting format

Use a concise structure:

- **Room:** length × width, openings, sill/radiator constraints
- **Furniture:** each item with dimensions and uncertainty
- **Confirmed topology:** which wall/corner each item occupies and orientation
- **Unknowns:** only the measurements that materially affect the next decision
- **Next step:** the smallest set of measurements needed to produce candidate plans

Include a simple ASCII plan when orientation could be misunderstood. Avoid claiming exact placement when the scan or user description does not establish it.

## New-furniture planning (when existing furniture is being replaced)

When the user plans a renovation and replacement of most or all furniture, do not optimize the current layout or preserve current furniture dimensions by default. Treat existing items as measurement references and derive a fresh furniture brief from room geometry, circulation, light, and the user's priorities.

1. Translate stated rules into hard constraints before proposing layouts. Typical constraints include: no tall wardrobe on the window wall; wardrobe with sliding doors; wardrobe with a hanging section plus shelves or drawers; desk as a plain tabletop without shelving/upper tiers; bed width is a preference rather than a hard constraint when the user says it is lower priority.
2. Recommend purchase dimensions as ranges plus a preferred target, not just one exact size. Check plan-view width and depth, door/window conflicts, sliding-door access, and usable circulation.
3. For a narrow rectangular room, compare at least two bed widths and show the resulting passage width numerically. Do not call 70–80 cm “comfortable” without qualification; label it as workable/tight and distinguish circulation from furniture operating clearance.
4. Keep tall storage away from the window unless the user explicitly permits it. A lower desk may be placed near the window only after checking sill projection, curtains, radiator access, and window opening.
5. Separate wardrobe storage requirements from external dimensions: verify that the proposed width can physically accommodate a hanging bay and a shelf/drawer bay after doors, side panels, and internal dividers are accounted for.
6. Ask only for measurements that can change the recommendation: door swing and exact opening location, window width/position and sill height/depth, radiator/heat source, and desk depth/clearance. If the user has already supplied a scan or note, inspect it before asking them to resend information.

For this room-planning class, report the result as: hard constraints, recommended dimensions, candidate topologies, clearance checks, unresolved measurements, and a purchase brief. Existing furniture should be treated as disposable unless the user says otherwise.
