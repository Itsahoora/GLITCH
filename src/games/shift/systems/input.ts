export type MoveDirection = "forward" | "back" | "left" | "right";

interface InputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  jumpQueued: boolean;
}

const state: InputState = {
  forward: false,
  back: false,
  left: false,
  right: false,
  jumpQueued: false,
};

export const inputState: Readonly<InputState> = state;

export function setMove(direction: MoveDirection, pressed: boolean): void {
  state[direction] = pressed;
}

export function queueJump(): void {
  state.jumpQueued = true;
}

export function consumeJump(): boolean {
  if (!state.jumpQueued) return false;
  state.jumpQueued = false;
  return true;
}

export function resetInput(): void {
  state.forward = false;
  state.back = false;
  state.left = false;
  state.right = false;
  state.jumpQueued = false;
}

export function isMoving(): boolean {
  return state.forward || state.back || state.left || state.right;
}
