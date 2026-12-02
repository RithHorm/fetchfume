/* Applies the saved language before the page paints (prevents a flash of the wrong language).
   Loaded synchronously from <head>. Must never throw: storage may be unavailable. */
(function () {
  try {
    var l = window.localStorage.getItem("ff-lang");
    if (l === "en" || l === "km") {
      var d = document.documentElement;
      d.setAttribute("lang", l);
      d.setAttribute("data-lang", l);
    }
  } catch (e) {
    /* storage unavailable: keep the default language */
  }
})();
