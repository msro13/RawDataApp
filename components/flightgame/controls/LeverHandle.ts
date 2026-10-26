// Moves a lever from outside its touch gesture (the game controller): the
// drawn lever follows, without calling its onChange.
export type LeverHandle = { set: (value: number) => void };
