import type { DuoState, ReservedRegion } from './types';

export type WindowSize = {
  width: number;
  height: number;
};

/** Which side of the active fold holds the larger pane. Equal panes go left or above. */
export type FoldSide = 'left' | 'right' | 'above' | 'below';

export type DuoLayout = {
  /** Lowest active occlusion that sits on the vertical bar's edge, or null. */
  occlusionToClear: ReservedRegion | null;
  /** Larger pane beside the active fold, or null when there is no active fold. */
  foldSide: FoldSide | null;
};

type HorizontalEdge = 'leading' | 'trailing';

/**
 * `leading` is the left edge of the window and `trailing` is the right.
 * This helper does not consult layout direction.
 */
function inset(
  frame: ReservedRegion['frame'],
  windowSize: WindowSize,
  edge: HorizontalEdge | 'top' | 'bottom'
): number {
  switch (edge) {
    case 'leading':
      return frame.x;
    case 'trailing':
      return windowSize.width - (frame.x + frame.width);
    case 'top':
      return frame.y;
    case 'bottom':
      return windowSize.height - (frame.y + frame.height);
  }
}

function sitsOnBarEdge(
  region: ReservedRegion,
  edge: HorizontalEdge,
  windowSize: WindowSize
): boolean {
  const onBar = inset(region.frame, windowSize, edge);
  const opposite = inset(
    region.frame,
    windowSize,
    edge === 'leading' ? 'trailing' : 'leading'
  );
  const top = inset(region.frame, windowSize, 'top');
  const bottom = inset(region.frame, windowSize, 'bottom');
  return onBar <= opposite && onBar <= top && onBar <= bottom;
}

function occlusionToClear(
  state: DuoState,
  windowSize: WindowSize
): ReservedRegion | null {
  const edge = state.verticalBarEdge;
  if (edge !== 'leading' && edge !== 'trailing') {
    return null;
  }
  if (windowSize.width <= 0 || windowSize.height <= 0) {
    return null;
  }

  let lowest: ReservedRegion | null = null;
  let lowestBottom = -Infinity;
  for (const region of state.regions) {
    if (region.kind !== 'occlusion' || !region.active) {
      continue;
    }
    if (!sitsOnBarEdge(region, edge, windowSize)) {
      continue;
    }
    const bottom = region.frame.y + region.frame.height;
    if (lowest == null || bottom > lowestBottom) {
      lowest = region;
      lowestBottom = bottom;
    }
  }
  return lowest;
}

function foldSide(state: DuoState, windowSize: WindowSize): FoldSide | null {
  if (
    state.foldOrientation == null ||
    windowSize.width <= 0 ||
    windowSize.height <= 0
  ) {
    return null;
  }
  const fold = state.regions.find(
    (region) => region.kind === 'division' && region.active
  );
  if (fold == null) {
    return null;
  }

  if (state.foldOrientation === 'vertical') {
    const left = fold.frame.x;
    const right = windowSize.width - (fold.frame.x + fold.frame.width);
    return right > left ? 'right' : 'left';
  }

  const above = fold.frame.y;
  const below = windowSize.height - (fold.frame.y + fold.frame.height);
  return below > above ? 'below' : 'above';
}

export function getDuoLayout(
  state: DuoState,
  windowSize: WindowSize
): DuoLayout {
  return {
    occlusionToClear: occlusionToClear(state, windowSize),
    foldSide: foldSide(state, windowSize),
  };
}
