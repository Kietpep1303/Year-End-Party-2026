// Every route of the app. Links and redirects use these, never a hard-coded URL.

export const paths = {
  // The control panel opens on its main page, the show.
  home: {
    getHref: () => "/control/show",
  },
  // The big screen: fullscreen on the projector, no app chrome.
  display: {
    getHref: () => "/display",
  },
  control: {
    // The main page: the scenes on the big screen, Scene 04 the draw.
    show: {
      getHref: () => "/control/show",
    },
    // The draw's pages, sub-pages of Scene 04.
    draw: {
      getHref: () => "/control/draw",
    },
    results: {
      getHref: () => "/control/draw/results",
    },
    settings: {
      getHref: () => "/control/draw/settings",
    },
    participants: {
      getHref: () => "/control/participants",
    },
  },
  uiKit: {
    getHref: () => "/ui-kit",
  },
} as const;
