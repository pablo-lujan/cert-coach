(() => {
  const app = document.getElementById("previewApp");
  const buttons = [...document.querySelectorAll("[data-layout]")].filter((b) => b.tagName === "BUTTON");
  const setLayout = (layout) => {
    if (!["triptych", "command"].includes(layout)) return;
    app.dataset.layout = layout;
    for (const b of buttons) b.classList.toggle("active", b.dataset.layout === layout);
    localStorage.setItem("certPreviewLayout", layout);
  };
  for (const b of buttons) b.addEventListener("click", () => setLayout(b.dataset.layout));
  setLayout(localStorage.getItem("certPreviewLayout") || "triptych");
})();
