/**
 * visual-tools — Windows/no-tmux port.
 *
 * Upstream (Eero) registered these six tools with the `interactive-subagents`
 * extension (tmux-only) through globalThis.__pi_interactive_subagents. This port
 * registers them directly, so they work in the main session and in any child
 * process that loads this extension.
 *
 *   write_mermaid / edit_mermaid / render_mermaid
 *   write_svg     / edit_svg     / render_svg
 *
 * Mermaid renders through the bundled @mermaid-js/mermaid-cli (Puppeteer).
 * SVG renders through @resvg/resvg-js — no rsvg-convert, ImageMagick, or
 * system Chrome required.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { registerMermaidTools } from "./tools/mermaid_tools.ts";
import { registerSvgTools } from "./tools/svg_tools.ts";

export default function visualTools(pi: ExtensionAPI) {
  registerMermaidTools(pi);
  registerSvgTools(pi);
}
