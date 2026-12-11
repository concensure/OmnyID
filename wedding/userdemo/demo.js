(() => {
  const tabs = [...document.querySelectorAll('[data-demo-tab]')];
  const panels = [...document.querySelectorAll('[data-demo-panel]')];
  const state = document.querySelector('.demo-state');

  function select(section) {
    const selectedPanel = panels.find((panel) => panel.dataset.demoPanel === section);
    if (!selectedPanel) return;

    tabs.forEach((tab) => {
      const active = tab.dataset.demoTab === section;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });
    panels.forEach((panel) => {
      const active = panel === selectedPanel;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
    state.textContent = `Showing the fictional ${section} sample. Exploring sections never saves anything.`;
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => select(tab.dataset.demoTab)));
})();
