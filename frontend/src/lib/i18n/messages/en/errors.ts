// Messages for API errors, by backend error code (backend libs/common/enums/errorCode.enum.ts).
export const errors = {
  generic: "Something went wrong. Please try again.",
  network: "Cannot reach the server. Check your connection and try again.",
  validation: "Some fields are not valid. Check them and try again.",
  participantNotFound: "This participant is no longer in the list. The list has been reloaded.",
  participantCodeExists: "This employee ID is already in the list.",
  rosterInvalid: "Some lines of the list cannot be read. Fix them and try again.",
  numberRangeInvalid: "The lowest number must not be above the highest.",
  boardNotFound: "There is no board yet. Make a new board first.",
  boardHidden: "The board is hidden on the screen. Show it first.",
  rerollInProgress: "A reroll is running. Finish it first.",
  rerollPhaseInvalid: "The reroll has already moved on. The screen now shows where it is.",
  cellNotRevealed: "Only cards already drawn can be rerolled.",
  notEnoughParticipants: "Nobody is left to draw.",
  cellNotFound: "That card is not on the board.",
  showRunning: "A show scene is on the screen. Go to Scene 04 first.",
};
