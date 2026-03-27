import reducer, {
  pageChanged,
  getMostRecentOverviewPage,
} from './history';
import { ASSET_ROUTE, DEFAULT_ROUTE } from '../../helpers/constants/routes';

describe('History Duck', () => {
  const initialState = {
    history: {
      mostRecentOverviewPage: DEFAULT_ROUTE,
      redirectAfterDefaultPage: null,
    },
  };

  describe('reducer', () => {
    it('initializes with the default route as mostRecentOverviewPage', () => {
      const state = reducer(undefined, { type: 'INIT' });
      expect(state.mostRecentOverviewPage).toStrictEqual(DEFAULT_ROUTE);
    });

    it('updates mostRecentOverviewPage when navigating to the default route', () => {
      const assetState = reducer(undefined, pageChanged(`${ASSET_ROUTE}/0x123`));
      expect(assetState.mostRecentOverviewPage).toStrictEqual(
        `${ASSET_ROUTE}/0x123`,
      );

      const homeState = reducer(assetState, pageChanged(DEFAULT_ROUTE));
      expect(homeState.mostRecentOverviewPage).toStrictEqual(DEFAULT_ROUTE);
    });

    it('updates mostRecentOverviewPage when navigating to an asset route', () => {
      const assetPath = `${ASSET_ROUTE}/0xabc`;
      const state = reducer(undefined, pageChanged(assetPath));
      expect(state.mostRecentOverviewPage).toStrictEqual(assetPath);
    });

    it('does not update mostRecentOverviewPage when navigating to settings or other routes', () => {
      const assetPath = `${ASSET_ROUTE}/0xabc`;
      const assetState = reducer(undefined, pageChanged(assetPath));

      const settingsState = reducer(assetState, pageChanged('/settings'));
      expect(settingsState.mostRecentOverviewPage).toStrictEqual(assetPath);
    });
  });

  describe('getMostRecentOverviewPage selector', () => {
    it('returns the mostRecentOverviewPage from state', () => {
      expect(getMostRecentOverviewPage(initialState)).toStrictEqual(
        DEFAULT_ROUTE,
      );
    });
  });
});
