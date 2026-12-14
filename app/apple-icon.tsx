import { renderIcon } from "./icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Home-screen icon for iPhone / iPad.
export default function AppleIcon() {
  return renderIcon(size.width);
}
