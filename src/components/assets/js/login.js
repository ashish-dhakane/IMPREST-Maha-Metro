window.addEventListener("load", () => {
  const loader = document.querySelector(".loaderWrap");
  setTimeout(function () {
    loader.style.display = "none";
  }, 10);
});

$(document).ready(function () {
  $(".pwdshow").click(function () {
    var pswdInput = $("#password");
    if (pswdInput.attr("type") == "password") {
      pswdInput.attr("type", "text");
      $(this).removeClass("icon-eye-open");
      $(this).addClass("icon-eye-closed");
    } else {
      pswdInput.attr("type", "password");
      $(this).removeClass("icon-eye-closed");
      $(this).addClass("icon-eye-open");
    }
  });
});
