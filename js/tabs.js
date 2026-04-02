function initTabs() {
  const buttons = document.querySelectorAll(".tab-bar .nav-item");

  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      const tabId = btn.dataset.tab;
      showTab(tabId);
      setActiveButton(btn);
    });
  });
}

function showTab(tabId) {
  const tabs = ["pca_tab", "scree_tab", "values_tab", "loadings_tab"];

  tabs.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    el.style.display = (id === tabId) ? "block" : "none";
  });
}

function setActiveButton(activeBtn) {
  document.querySelectorAll(".tab-bar .nav-item")
    .forEach(btn => btn.classList.remove("active"));

  activeBtn.classList.add("active");
}