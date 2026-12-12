/** What the Mac menu bar item shows. The interface works it out; the menu bar mirrors it. */
export interface TrayState {
  /** Text beside the icon, e.g. "72°". Empty shows the icon alone. */
  title: string;
  /** Lines at the top of the menu: place, conditions, high and low. */
  lines: string[];
}

export const MAX_TRAY_LINES = 5;
