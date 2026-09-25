# Original project brief

The prompt this project was originally built from, kept for historical context.
It describes Phase 1 only and predates the simulation engine, the game library and
the battle system, so it no longer describes the product. See the README at the
repository root for what the application actually is.

---

You are acting as the lead product designer, UX designer, and full-stack engineer for a new web application.

# PROJECT

Build a web-based **Wargaming Skirmish Board Builder & Battle Simulation Platform**.

The long-term goal is to allow tabletop game designers to:

- Build virtual skirmish boards.
- Create units and profiles.
- Define weapons, armor, abilities, objectives, terrain interactions, and other game elements.
- Create custom dice mechanics and resolution systems.
- Define rules and battle mechanics.
- Place units on the board.
- Run battles and simulations directly on the board.
- Test different versions of a game's combat system.
- Analyze how rules, units, weapons, terrain, objectives, and mechanics interact.

However:

# PHASE 1 — BOARD BUILDER ONLY

For the initial build, DO NOT begin implementing the battle simulation system.

The first milestone is to create an excellent, functional, intuitive **3D/isometric skirmish board creation tool**.

The architecture should anticipate that a full simulation engine will eventually sit on top of the board system, but simulation functionality should NOT distract from getting the board editor working correctly first.

Do not build speculative features that are not required for Phase 1.

---

# CORE UX PRINCIPLE

The application should feel:

- Minimal
- Sleek
- Fast
- Uncluttered
- Professional
- Easy to understand
- Cyberpunk-inspired

I will provide reference images that should guide the visual design.

Use those images as the primary style reference rather than inventing an overly elaborate visual system from this prompt.

The UI should NOT look like a giant dashboard with every control permanently visible.

Instead, heavily use:

- Collapsible panels
- Slide-out panels
- Tabs
- Context-sensitive controls
- Floating contextual windows
- Hide/show controls

The board should remain the dominant visual element.

Only display tools when they are relevant.

---

# PRIMARY WORKSPACE

The center of the application should contain a large interactive **3D/isometric gaming board**.

The user should be able to create a board by manually entering its dimensions in inches:

WIDTH × HEIGHT

Example:

36 × 36 inches

A common/default board should be:

36 × 36"

The board must automatically display a:

**1" × 1" grid**

Therefore a 36 × 36" board contains:

36 × 36 grid squares.

The grid should be mathematically tied to the board dimensions rather than being merely decorative.

All board placement systems should use this grid.

---

# BOARD CREATION

Include a Board / Terrain panel containing the essential controls for:

- Board width
- Board height
- Create/reset board
- Grid visibility
- Grid snapping
- Board/background appearance where necessary

Do not overload this panel with unnecessary options.

Board dimensions must determine the actual coordinate system used by objects later in the simulation system.

Example:

Board coordinate:
X = 14
Y = 22

should correspond directly to a 1" grid square.

---

# CAMERA SYSTEM

The user must be able to smoothly navigate around the board.

Support intuitive mouse controls for:

- Orbit
- Pan
- Zoom
- Changing viewing angle
- Viewing height
- Viewing distance

The user should be able to inspect the board from:

- Traditional isometric views
- Higher tactical views
- Lower angled views
- Different sides of the board

Camera movement should feel smooth and predictable.

Provide a compact collapsible **Camera Controls** panel if useful, but mouse controls should be the primary interaction method.

Include a simple way to reset the camera to a useful default/isometric position.

---

# BUILD MODE

Users need to be able to place structures onto the board.

Create a clearly accessible:

**BUILD TOOL**

When Build Mode is active:

1. User selects a structure type.
2. User moves the cursor over the board.
3. Placement snaps to the 1" grid.
4. User right-click-drags across the board.
5. A rectangular preview appears showing the footprint being created.
6. The preview expands in 1" grid increments.
7. Releasing the mouse creates the structure at that size.

For example:

Dragging across 6 × 8 grid cells should create a structure with a footprint of:

6" × 8"

Show the dimensions while dragging.

Prevent the browser context menu from interfering with this interaction inside the board editor.

---

# STRUCTURES

Do NOT create highly detailed buildings.

The board editor should use intentionally simplified geometric structures.

Think:

- Rectangular blocks
- Cuboids
- Simple walls
- Simple barriers
- Minimal architectural forms

The purpose is tactical board design, not architectural rendering.

Structures should clearly communicate:

- Position
- Footprint
- Height
- Type
- Ownership/category where relevant

without visual clutter.

---

# STRUCTURE TYPES

Create a small set of useful initial structure categories.

Examples may include:

- Building
- Wall
- Barrier
- Platform
- Container / Obstacle

Keep the initial list restrained.

The system should make it easy to add additional structure types later.

Each structure type should have its own default color.

Users must be able to change the color assigned to a structure type.

---

# STRUCTURES PANEL

Create a collapsible **Structures** panel.

It should show the structure types currently available and the number of each currently placed on the board.

Example:

BUILDINGS     4
WALLS         12
BARRIERS      6
PLATFORMS     2

Counts must update automatically as objects are added or removed.

The panel can also be used to select which structure type Build Mode will create.

---

# STRUCTURE SELECTION

When Build Mode is NOT active, clicking a structure should select it.

The selected structure should be visually distinguishable without creating excessive visual noise.

Selecting a structure should open a small contextual floating panel near the structure or an appropriate screen location.

Use the reference image I provide as guidance.

The contextual structure panel should contain essential information such as:

STRUCTURE NAME / ID

TYPE

SIZE
Example:
6 × 8"

FLOOR

1 / 2 / 3 / etc.

OPACITY

Slider

And controls including:

+ Access Point

+ Doorway

+ Window

+ Wall

These controls will eventually affect movement, line-of-sight, cover, access, and simulation mechanics.

For Phase 1 they should create actual board elements and store their data correctly.

Do not treat them as decorative buttons.

---

# STRUCTURE EDITING

Once a structure has been created, users need basic editing capabilities.

Include the essential ability to:

- Select
- Move
- Resize
- Delete
- Change structure type where practical
- Change color
- Change opacity
- Change height / floor count
- Duplicate

Movement and resizing should snap to the grid.

Provide Undo and Redo.

These are core editor functions and should be treated as required functionality.

---

# FLOORS / HEIGHT

Structures need a basic vertical system because the future battle simulator will need to understand elevation.

The initial implementation does not need a complex interior-building editor.

Instead, create a simple system where structures can have:

- Height
and/or
- Floor count

The 3D representation should update accordingly.

Keep the data model flexible enough that individual floors could become more sophisticated later.

---

# STRUCTURE ELEMENTS

Users should be able to add simple elements to structures such as:

## Access Point

Generic entry/exit point.

## Doorway

Placed along a structure edge.

## Window

Placed along a structure edge.

## Wall

Allows additional internal or attached wall segments where appropriate.

These objects should snap logically to their parent structure.

Each element should be stored as an actual object in the board data model because the simulation system may eventually query them for:

- Movement
- Access
- Visibility
- Cover
- Destruction
- Interaction

---

# BOARD OBJECTS / MARKERS

Users also need to place non-structure gameplay objects.

Create a separate compact tool/panel for board markers such as:

- Objectives
- Terminals
- Points of Interest
- Loot Caches
- Deployment Zones

These should snap to the grid where appropriate.

Deployment zones may occupy multiple grid squares rather than a single point.

Each object should have:

- Unique ID
- Type
- Position
- Optional name
- Optional color
- Editable properties appropriate to its type

Keep these visually simple.

---

# SELECTION SYSTEM

Create a consistent selection model across the application.

Users should be able to click:

- Structures
- Structure elements
- Objectives
- Terminals
- Loot
- Deployment zones
- Other board objects

and receive the appropriate contextual controls.

Clicking empty board space should deselect the current object unless another interaction mode is active.

---

# INTERACTION MODES

Avoid ambiguous mouse controls.

The application should have clearly defined modes such as:

SELECT

BUILD

PLACE OBJECT

The currently active mode should always be obvious.

Do not make the user guess what clicking or dragging will do.

---

# SAVEABLE BOARD DATA

The board needs a structured underlying data model from the beginning.

A saved board should contain information such as:

- Board dimensions
- Grid configuration
- Structures
- Structure types
- Structure positions
- Dimensions
- Heights
- Floors
- Colors
- Opacity
- Doors
- Windows
- Access points
- Walls
- Objectives
- Terminals
- Loot caches
- Points of interest
- Deployment zones
- Camera state if useful
- Unique IDs

Do not make the 3D scene itself the source of truth.

Maintain a proper board state/data model and render the board from that data.

Implement basic:

- Save board
- Load board
- New board

For the first version, local/browser persistence or JSON import/export is acceptable if a backend is not yet necessary.

Design the format so cloud persistence can be added later.

---

# FUTURE SIMULATION SYSTEM

The board editor must be built with the future simulation system in mind.

Eventually the application will support concepts such as:

- Units
- Unit profiles
- Stats
- Weapons
- Armor
- Equipment
- Skills
- Abilities
- Custom dice systems
- Dice pools
- Target numbers
- Roll-over systems
- Roll-under systems
- Modifiers
- Movement
- Line of sight
- Range
- Cover
- Damage
- Injury systems
- Morale
- Objectives
- Turn structures
- Initiative
- Actions
- Reactions
- Status effects
- Custom game rules
- Victory conditions
- Battle simulations
- Repeated automated simulations
- Simulation results and analysis

DO NOT BUILD THESE SYSTEMS YET.

Simply make architectural decisions that will allow these systems to interact cleanly with the board later.

For example, board objects should have real coordinates, dimensions, heights, IDs, categories, and properties rather than merely being visual meshes.

---

# UI LAYOUT

The board should occupy most of the screen.

Use the provided reference images for the overall aesthetic.

A reasonable layout might include:

Top / compact toolbar:
- Select
- Build
- Place
- Undo
- Redo
- Save

Collapsible side panels:
- Board
- Structures
- Objects
- Camera

Contextual floating panels:
- Selected structure
- Selected board object

These are suggestions rather than rigid layout requirements.

If you identify a cleaner interaction model, use it.

The important requirement is:

**Do not permanently display every control at once.**

---

# CYBERPUNK DESIGN

Use a cyberpunk-inspired interface based primarily on the reference images I provide.

Prioritize:

- Clean geometry
- Strong typography
- Thin UI elements
- Subtle futuristic styling
- High readability
- Clearly defined interactive states
- Minimal visual clutter

Avoid turning the interface into an exaggerated sci-fi movie HUD.

Functionality and readability come first.

---

# TECHNICAL DIRECTION

Choose a modern web architecture suitable for a highly interactive 3D editor.

Strongly consider technologies such as:

- React / Next.js
- TypeScript
- Three.js
- React Three Fiber
- Drei or equivalent camera/control utilities
- Zustand or another lightweight predictable state-management solution

You may choose alternatives if there is a strong technical reason.

Keep:

- 3D rendering
- application state
- board data
- UI components
- editor tools
- future simulation logic

cleanly separated.

Do not create a monolithic component.

---

# DATA ARCHITECTURE

Treat board objects as domain entities.

Prefer a structure roughly equivalent to:

Board
→ Structures
→ Structure Elements
→ Gameplay Objects

rather than storing arbitrary Three.js meshes and attempting to infer board state from them.

The future simulation engine should eventually be able to ask questions such as:

- What occupies grid square X/Y?
- What structures intersect this line?
- What is the height of this structure?
- Is there a doorway on this edge?
- What objective exists at this coordinate?
- Is this coordinate inside a deployment zone?

Design accordingly.

---

# PERFORMANCE

The board editor should remain responsive with a realistically dense skirmish board.

Do not prematurely optimize, but avoid architectural decisions that would require re-rendering the entire application for every pointer movement.

Dragging, camera movement, building previews, and selection should feel responsive.

---

# RESPONSIVE DESIGN

Primary development should prioritize desktop use because this is a precision board-design application.

Still ensure the UI behaves reasonably at different desktop/laptop resolutions.

Do not compromise the desktop editor experience to force phone compatibility.

---

# PHASE 1 DEFINITION OF DONE

Phase 1 should not be considered complete until a user can:

1. Open the application.

2. Create a board such as 36 × 36".

3. See a correct 1" × 1" grid containing 36 × 36 cells.

4. Orbit, pan, and zoom smoothly around the board.

5. Enter Build Mode.

6. Select a structure type.

7. Drag across the board grid.

8. See a snapped live footprint preview.

9. Release the mouse and create the structure.

10. See structures rendered as simple 3D geometric forms.

11. Create multiple structure types.

12. See structure counts update automatically.

13. Select an existing structure.

14. Open its contextual property panel.

15. Move it.

16. Resize it.

17. Delete it.

18. Duplicate it.

19. Modify height/floors.

20. Modify color.

21. Modify opacity.

22. Add a doorway.

23. Add a window.

24. Add an access point.

25. Add a wall element.

26. Place objectives.

27. Place terminals.

28. Place points of interest.

29. Place loot caches.

30. Create deployment zones.

31. Edit or remove these objects.

32. Undo and redo editing actions.

33. Save the board.

34. Reload the board without losing its data.

35. Start a new board.

Only after this experience is stable should development begin moving toward the battle simulation system.

---

# IMPLEMENTATION APPROACH

Do not attempt to create the entire application in one giant pass.

Work iteratively.

Start by establishing:

1. Project architecture.
2. Board coordinate system.
3. 3D scene.
4. Grid.
5. Camera navigation.
6. Board state model.
7. Selection system.
8. Build Mode.
9. Structure placement.
10. Structure editing.
11. Contextual structure controls.
12. Board objects.
13. Save/load.
14. UI refinement.

At every stage, keep the application functional.

Do not create large amounts of placeholder UI for future systems.

Do not build the simulation interface yet.

---

# BEFORE CODING

First:

1. Review this entire request.
2. Review all visual reference images I provide.
3. Briefly describe the architecture you intend to use.
4. Identify the core application components and data entities.
5. Identify any technical decisions that could significantly affect later simulation functionality.
6. Then begin implementation.

Do not spend excessive time writing a huge planning document before beginning.

The priority is a working application.

---

# DECISION-MAKING AUTHORITY

You are encouraged to make sensible product and engineering decisions without asking me about every minor detail.

If something is required for a competent board editor and clearly falls within the core scope, implement it.

If an idea is merely a nice-to-have feature, do NOT add it yet.

When uncertain, favor:

**simplicity + strong architecture + working core functionality**

over feature count.

The end result of Phase 1 should feel like a real purpose-built tactical board editor rather than a tech demo.