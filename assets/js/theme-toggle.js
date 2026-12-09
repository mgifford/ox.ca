(function () {
  var panel = document.getElementById('display-preferences');
  var controls = document.getElementById('display-preferences-controls');
  if (!panel || !controls) return;

  panel.hidden = false;

  var root = document.documentElement;
  var resetButton = document.getElementById('reset-display-preferences');
  var status = document.getElementById('display-preferences-status');
  var key = 'oxca.theme.v1';
  var legacyKey = 'theme';
  var allowed = ['system', 'light', 'dark'];

  function isTheme(value) {
    return allowed.indexOf(value) !== -1;
  }

  function readTheme() {
    try {
      var saved = localStorage.getItem(key);
      if (isTheme(saved)) return saved;

      var legacy = localStorage.getItem(legacyKey);
      if (legacy === 'light' || legacy === 'dark') {
        try {
          localStorage.setItem(key, legacy);
          localStorage.removeItem(legacyKey);
        } catch (error) {}
        return legacy;
      }
    } catch (error) {}
    return 'system';
  }

  function applyTheme(theme) {
    if (theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(key, theme);
      return true;
    } catch (error) {
      return false;
    }
  }

  function updateControls(theme) {
    var input = controls.querySelector(
      'input[name="theme"][value="' + theme + '"]'
    );
    if (input) input.checked = true;
  }

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  function applyAndSave(theme) {
    applyTheme(theme);
    updateControls(theme);
    setStatus(
      saveTheme(theme)
        ? ''
        : 'Your display preference is applied for this page but could not be saved on this device.'
    );
  }

  controls.addEventListener('change', function (event) {
    var theme =
      event.target && event.target.name === 'theme' ? event.target.value : '';
    if (isTheme(theme)) applyAndSave(theme);
  });

  if (resetButton) {
    resetButton.addEventListener('click', function () {
      applyTheme('system');
      updateControls('system');

      var cleared = true;
      try {
        localStorage.removeItem(key);
        localStorage.removeItem(legacyKey);
      } catch (error) {
        cleared = false;
      }

      setStatus(
        cleared
          ? 'Display preferences reset to follow your system settings.'
          : 'Defaults applied for this page, but saved preferences could not be cleared.'
      );
    });
  }

  var initial = readTheme();
  applyTheme(initial);
  updateControls(initial);
}());
