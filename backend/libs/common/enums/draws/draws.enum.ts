// Where the current board is: no cell (nobody left to draw), nothing revealed yet, some revealed, every cell revealed.
export enum DrawBoardPhase {
    Empty = 'Empty',
    Idle = 'Idle',
    Running = 'Running',
    Done = 'Done',
}

// A reroll on the display: the cancelled cards roll in the middle of the screen until the operator stops them (Rolling), then show the
// new winners until the operator sends them home (Stopping). No reroll is running when the stage has no phase.
export enum DrawRerollPhase {
    Rolling = 'Rolling',
    Stopping = 'Stopping',
}

// What one shot of the fire key did. Wait: the board is still coming in (its wipe); Unavailable: the board is out, a reroll runs, or a
// show scene covers the display.
export enum DrawRevealOutcome {
    Revealed = 'Revealed',
    Wait = 'Wait',
    Unavailable = 'Unavailable',
    BoardFinished = 'BoardFinished',
}

// The scene on the display (the show before the draw, Revision 11): the red background alone, the Milwaukee logo, the gift box dropping
// in, the box popping open (LUCKY DRAW and the prizes burst out), the first prize (consolation), then the board of the draw.
export enum DrawShowCue {
    Background = 'Background',
    Logo = 'Logo',
    GiftBox = 'GiftBox',
    GiftOpen = 'GiftOpen',
    Prize = 'Prize',
    Board = 'Board',
}
