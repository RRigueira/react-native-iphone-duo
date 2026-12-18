export type VerticalBarEdge = 'leading' | 'trailing' | 'unspecified';

export type HingeStatus = 'unknown' | 'closed' | 'partiallyOpen' | 'fullyOpen';

/** Which Duo screen is showing. Null until a signal identifies it. */
export type DuoDisplay = 'cover' | 'inner';

// `occlusion` regions (cameras) are covered; `division` regions (the fold)
// split the display into usable halves.
// Which way the fold runs. `vertical`: the display splits left and right (held
// like a book); `horizontal`: it splits top and bottom (held like a laptop).
export type FoldOrientation = 'vertical' | 'horizontal';

export type ReservedRegionKind = 'occlusion' | 'division';

export type ReservedRegion = {
  kind: ReservedRegionKind;
  // Points, relative to the app's root view. Already includes the margins, so
  // do not add them again.
  frame: { x: number; y: number; width: number; height: number };
  margins: { top: number; left: number; bottom: number; right: number };
  active: boolean;
};

export type DuoState = {
  // True when the OS exposes the iOS 27.1 APIs. Says nothing about whether the
  // device actually folds: check `hingeStatus` or `regions` for that.
  isSupported: boolean;
  verticalBarEdge: VerticalBarEdge;
  hingeStatus: HingeStatus;
  // Degrees, 0 closed to 180 flat. 0 when unknown.
  hingeAngle: number;
  // Not derived from hingeStatus. The recorded simulator notes do not map
  // `closed` to the cover or `fullyOpen` to the inner screen.
  display: DuoDisplay | null;
  regions: ReservedRegion[];
  // Direction of the active fold, or null when there is none (the device is
  // closed or flat, or not a foldable).
  foldOrientation: FoldOrientation | null;
};
