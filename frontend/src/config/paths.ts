// Every route of the app. Links and redirects use these, never a hard-coded URL.

export const paths = {
  // The control panel opens on Home: the programme's sections, their scenes and actions.
  home: {
    getHref: () => "/control",
  },
  // The big screen: fullscreen on the projector, no app chrome.
  display: {
    getHref: () => "/display",
  },
  control: {
    home: {
      getHref: () => "/control",
    },
    participants: {
      getHref: () => "/control/participants",
    },
    // The settings of the whole programme: prize names, the screen, sound and fireworks.
    settings: {
      getHref: () => "/control/settings",
    },
    // The Lucky Draw's own pages, opened from a draw scene's action (4.1, 6.1), with their own tabs.
    draw: {
      root: {
        getHref: () => "/control/draw",
      },
      controller: {
        getHref: () => "/control/draw",
      },
      participants: {
        getHref: () => "/control/draw/participants",
      },
      results: {
        getHref: () => "/control/draw/results",
      },
      // How names come up and the board's settings.
      settings: {
        getHref: () => "/control/draw/settings",
      },
    },
  },
  uiKit: {
    getHref: () => "/ui-kit",
  },
} as const;
