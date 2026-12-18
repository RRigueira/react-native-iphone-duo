'use strict';

/**
 * Jest mock for `react-native-iphone-duo`.
 *
 *   jest.mock(
 *     'react-native-iphone-duo',
 *     () => require('react-native-iphone-duo/jest')
 *   );
 */

const { useSyncExternalStore } = require('react');

const DEFAULT_STATE = {
  isSupported: false,
  verticalBarEdge: 'unspecified',
  hingeStatus: 'unknown',
  hingeAngle: 0,
  regions: [],
  foldOrientation: null,
};

let _state = DEFAULT_STATE;
const _listeners = new Set();

function _notify() {
  _listeners.forEach((listener) => listener());
}

function getState() {
  return _state;
}

function subscribe(listener) {
  _listeners.add(listener);
  return () => {
    _listeners.delete(listener);
  };
}

function useIphoneDuo() {
  return useSyncExternalStore(subscribe, getState, getState);
}

function useVerticalBarSide() {
  const { verticalBarEdge } = useIphoneDuo();
  if (verticalBarEdge === 'leading') {
    return 'left';
  }
  return verticalBarEdge === 'trailing' ? 'right' : null;
}

function getFoldOrientation(region) {
  return region.frame.width > region.frame.height ? 'horizontal' : 'vertical';
}

// Same rules as src/layout.ts. `leading` stays on the left.
function getDuoLayout(state, windowSize) {
  const edge = state.verticalBarEdge;
  const fold = state.regions.find((region) => region.kind === 'division' && region.active);
  let occlusionToClear = null;
  let foldSide = null;

  if (
    (edge === 'leading' || edge === 'trailing') &&
    windowSize.width > 0 &&
    windowSize.height > 0
  ) {
    let lowestBottom = -Infinity;
    for (const region of state.regions) {
      if (region.kind !== 'occlusion' || !region.active) {
        continue;
      }
      const frame = region.frame;
      const onBar = edge === 'leading' ? frame.x : windowSize.width - (frame.x + frame.width);
      const opposite = edge === 'leading' ? windowSize.width - (frame.x + frame.width) : frame.x;
      const top = frame.y;
      const bottomInset = windowSize.height - (frame.y + frame.height);
      if (!(onBar <= opposite && onBar <= top && onBar <= bottomInset)) {
        continue;
      }
      const bottom = frame.y + frame.height;
      if (occlusionToClear == null || bottom > lowestBottom) {
        occlusionToClear = region;
        lowestBottom = bottom;
      }
    }
  }

  if (
    state.foldOrientation != null &&
    fold != null &&
    windowSize.width > 0 &&
    windowSize.height > 0
  ) {
    if (state.foldOrientation === 'vertical') {
      const left = fold.frame.x;
      const right = windowSize.width - (fold.frame.x + fold.frame.width);
      foldSide = right > left ? 'right' : 'left';
    } else {
      const above = fold.frame.y;
      const below = windowSize.height - (fold.frame.y + fold.frame.height);
      foldSide = below > above ? 'below' : 'above';
    }
  }

  return { occlusionToClear, foldSide };
}

function _activeFold(regions, hingeStatus) {
  if (hingeStatus !== 'partiallyOpen') {
    return null;
  }
  return regions.find((r) => r.kind === 'division' && r.active) ?? null;
}

function useFoldRegion() {
  const { regions, hingeStatus } = useIphoneDuo();
  return _activeFold(regions, hingeStatus);
}

// Like the real module, the fold orientation follows the regions and hinge
// unless a test sets it explicitly.
function __setState(partial) {
  const next = { ..._state, ...partial };
  if (!('foldOrientation' in partial)) {
    const fold = _activeFold(next.regions, next.hingeStatus);
    next.foldOrientation = fold ? getFoldOrientation(fold) : null;
  }
  _state = next;
  _notify();
}

function __reset() {
  _state = DEFAULT_STATE;
  _notify();
}

module.exports = {
  __esModule: true,
  DEFAULT_STATE,
  getState,
  subscribe,
  useIphoneDuo,
  useVerticalBarSide,
  useFoldRegion,
  getFoldOrientation,
  getDuoLayout,
  __setState,
  __reset,
};
