import type { DuoState, ReservedRegion } from '../types';

const WINDOW = { width: 800, height: 600 };

function region(
  partial: Partial<ReservedRegion> & Pick<ReservedRegion, 'kind' | 'frame'>
): ReservedRegion {
  return {
    margins: { top: 0, left: 0, bottom: 0, right: 0 },
    active: true,
    ...partial,
  };
}

function state(partial: Partial<DuoState> = {}): DuoState {
  return {
    isSupported: true,
    verticalBarEdge: 'trailing',
    hingeStatus: 'unknown',
    hingeAngle: 0,
    regions: [],
    foldOrientation: null,
    ...partial,
  };
}

function load() {
  jest.resetModules();
  return require('../index') as typeof import('../index');
}

describe('getDuoLayout', () => {
  const { getDuoLayout } = load();

  it('clears the lowest active occlusion on the bar edge', () => {
    const status = region({
      kind: 'occlusion',
      frame: { x: 760, y: 0, width: 40, height: 40 },
    });
    const camera = region({
      kind: 'occlusion',
      frame: { x: 760, y: 80, width: 40, height: 40 },
    });
    const otherSide = region({
      kind: 'occlusion',
      frame: { x: 0, y: 500, width: 40, height: 80 },
    });
    const layout = getDuoLayout(
      state({ regions: [status, camera, otherSide] }),
      WINDOW
    );
    expect(layout.occlusionToClear).toBe(camera);
  });

  it('ignores an inactive occlusion and an unspecified bar edge', () => {
    const camera = region({
      kind: 'occlusion',
      frame: { x: 760, y: 0, width: 40, height: 40 },
      active: false,
    });
    expect(
      getDuoLayout(state({ regions: [camera] }), WINDOW).occlusionToClear
    ).toBeNull();
    expect(
      getDuoLayout(
        state({
          verticalBarEdge: 'unspecified',
          regions: [{ ...camera, active: true }],
        }),
        WINDOW
      ).occlusionToClear
    ).toBeNull();
  });

  it('returns the larger pane, and left or above when the panes match', () => {
    const verticalFold = region({
      kind: 'division',
      frame: { x: 200, y: 0, width: 40, height: 600 },
    });
    expect(
      getDuoLayout(
        state({
          hingeStatus: 'partiallyOpen',
          foldOrientation: 'vertical',
          regions: [verticalFold],
        }),
        WINDOW
      ).foldSide
    ).toBe('right');

    const centered = region({
      kind: 'division',
      frame: { x: 380, y: 0, width: 40, height: 600 },
    });
    expect(
      getDuoLayout(
        state({
          foldOrientation: 'vertical',
          regions: [centered],
        }),
        WINDOW
      ).foldSide
    ).toBe('left');

    const horizontalFold = region({
      kind: 'division',
      frame: { x: 0, y: 400, width: 800, height: 40 },
    });
    expect(
      getDuoLayout(
        state({
          foldOrientation: 'horizontal',
          regions: [horizontalFold],
        }),
        WINDOW
      ).foldSide
    ).toBe('above');
  });

  it('has no fold side when the hinge is not an active fold', () => {
    const fold = region({
      kind: 'division',
      frame: { x: 200, y: 0, width: 40, height: 600 },
    });
    expect(
      getDuoLayout(
        state({ hingeStatus: 'fullyOpen', regions: [fold] }),
        WINDOW
      ).foldSide
    ).toBeNull();
  });

  it('matches the jest mock', () => {
    const camera = region({
      kind: 'occlusion',
      frame: { x: 760, y: 80, width: 40, height: 40 },
    });
    const fold = region({
      kind: 'division',
      frame: { x: 200, y: 0, width: 40, height: 600 },
    });
    const duo = state({
      hingeStatus: 'partiallyOpen',
      foldOrientation: 'vertical',
      regions: [camera, fold],
    });
    const mock = require('../../jest') as typeof import('../../jest');
    expect(mock.getDuoLayout(duo, WINDOW)).toEqual(getDuoLayout(duo, WINDOW));
  });
});
