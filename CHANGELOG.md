# Changelog

Release numbers follow [Semantic Versioning](https://semver.org): MAJOR.MINOR.PATCH.

- MAJOR: a new generation of the app. 2.0.0 is reserved for the rebuilt version.
- MINOR: new or changed features.
- PATCH: fixes only.

Releases before 1.99.0 were numbered v1 to v98; they are described in the commit history.

## [1.99.3] - 2026-12-29

### Fixed
- Sizes on turned tile are never upside down and lie flat wherever they fit.
- The cut card shows the piece the way it lies on the drawing, not turned to suit the card.
- On tile turned a quarter, sizes are written width × height as seen, on the drawing, in the cut list and in the PDF.
- Labels of angled pieces stay on the piece. The curb label no longer covers the wall size.
- Tablets: the number cards use the whole width and no longer cut off sizes; larger undo and redo buttons.
- Full screen: a card opens above the number row. The cut card is readable in the dark theme.

## [1.99.2] - 2026-12-28

### Fixed
- The drawing no longer jumps or changes size when narrow pieces appear or disappear while the tile moves.
  The extra warning row is gone: the red card shows the count, and the Auto button lights up.
- The first redraw after opening a surface no longer shifts the drawing.

## [1.99.1] - 2026-12-28

### Fixed
- One finger on the tile moves the tile again, at once and at any zoom; the arrows are always on the screen.
  The separate "Move tile" mode from 1.99.0 is gone. Two fingers still never shift the tile.

## [1.99.0] - 2026-12-28

### Changed
- Two fingers always zoom and move the drawing, wherever they land, and the point between them stays in place.
- One finger moves the drawing. The tile moves only after "Move tile", from anywhere on the drawing, with Cancel and Done.
- Double tap on a zoomed drawing shows the whole drawing again.
- Niches and cut-outs are dragged from their hold menu ("Move").
- Room plan: tap an item to select it, then drag it. One finger on anything else moves the drawing.
- The release number is shown at the bottom of the project list.

### Fixed
- After a long press, one finger could act as two and zoom the drawing.
- A pinch could shift the tile, a plan item or a room corner.
- Moving the plan with one finger before the first zoom broke the drawing.
- Open joints at the edges (under 1/4 in) were counted as tile, on the cut list and in the order.
- Notches and holes smaller than 1.5% of a large tile were missing from the cut list.
