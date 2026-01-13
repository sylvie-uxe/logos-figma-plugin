figma.showUI(__html__, { width: 340, height: 360 });

type ImportMsg = { type: "IMPORT_SVG"; svgText: string; name?: string };

function postStatus(message: string) {
  figma.ui.postMessage({ type: "STATUS", message });
}

function niceName(fileName?: string) {
  if (!fileName) return "Logo 64";
  return fileName.replace(/\.svg$/i, "").trim() || "Logo 64";
}

function makeFrame64(name: string): FrameNode {
  const frame = figma.createFrame();
  frame.name = name;
  frame.resize(64, 64);
  frame.clipsContent = true;

  frame.x = figma.viewport.center.x - 32;
  frame.y = figma.viewport.center.y - 32;

  figma.currentPage.appendChild(frame);
  return frame;
}

function resizeProportionally(node: SceneNode, newW: number, newH: number) {
  const n: any = node as any;
  if (typeof n.resizeWithoutConstraints === "function") {
    n.resizeWithoutConstraints(newW, newH);
    return;
  }
  if (typeof n.resize === "function") {
    n.resize(newW, newH);
    return;
  }
}

function centerAndFit(frame: FrameNode, content: SceneNode, padding = 6) {
  content.x = 0;
  content.y = 0;

  const target = 64 - padding * 2;
  const w = content.width;
  const h = content.height;

  if (w <= 0 || h <= 0) return;

  const scale = Math.min(target / w, target / h);
  resizeProportionally(content, w * scale, h * scale);

  content.x = (64 - content.width) / 2;
  content.y = (64 - content.height) / 2;
}

figma.ui.onmessage = (msg: ImportMsg) => {
  if (msg.type !== "IMPORT_SVG") return;

  try {
    postStatus("Importing…");

    if (!msg.svgText || !msg.svgText.includes("<svg")) {
      throw new Error("No SVG markup found.");
    }

    const imported = figma.createNodeFromSvg(msg.svgText);

    const frame = makeFrame64(niceName(msg.name));
    frame.appendChild(imported);

    centerAndFit(frame, imported, 6);

    figma.currentPage.selection = [frame];
    figma.viewport.scrollAndZoomIntoView([frame]);

    postStatus("Done ✅");
  } catch (e: any) {
    const message = e?.message ?? String(e);
    figma.notify(`Import failed: ${message}`);
    postStatus(`Error: ${message}`);
  }
};
